import { writeFile, mkdir } from 'node:fs/promises';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const minScore = Number(process.env.MIN_SCORE ?? 90);
const pages = (process.env.PAGES ?? '/,/en,/es').split(',');
const categories = ['performance', 'accessibility', 'best-practices', 'seo'];
const labels = { performance: 'Desempenho', accessibility: 'Acessibilidade', 'best-practices': 'Boas práticas', seo: 'SEO' };

const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
const failures = [];
const rows = [];
await mkdir('lighthouse-report', { recursive: true });

try {
  for (const formFactor of ['mobile', 'desktop']) {
    for (const path of pages) {
      const result = await lighthouse(
        base + path,
        { port: chrome.port, output: 'html', logLevel: 'error', onlyCategories: categories },
        formFactor === 'desktop' ? desktopConfig : undefined,
      );
      const lhr = result.lhr;
      const scores = Object.fromEntries(categories.map((c) => [c, Math.round((lhr.categories[c]?.score ?? 0) * 100)]));
      rows.push({ formFactor, path, ...scores });
      await writeFile(`lighthouse-report/${formFactor}${path === '/' ? '-home' : path.replaceAll('/', '-')}.html`, result.report);
      for (const c of categories) {
        if (scores[c] < minScore) {
          const failed = Object.values(lhr.audits)
            .filter((a) => a.score !== null && a.score < 1 && lhr.categories[c].auditRefs.some((r) => r.id === a.id && r.weight > 0))
            .map((a) => `${a.id} (${a.displayValue ?? a.score})`);
          failures.push(`${formFactor} ${path} ${labels[c]} ${scores[c]}: ${failed.join(', ')}`);
        }
      }
    }
  }
} finally {
  chrome.kill();
}

console.table(rows);
if (failures.length) {
  console.error(`\nBelow ${minScore}:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`\nAll ${rows.length} runs scored ${minScore}+ in every category. HTML reports: lighthouse-report/`);
