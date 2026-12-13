import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { minifySync } from 'rolldown/utils';

const SCRIPT_RE = /<script(?<attrs>[^>]*)>(?<body>[\s\S]*?)<\/script>/g;
const COMMENT_RE = /<!--[\s\S]*?-->/g;
const JSON_TYPES = new Set(['application/ld+json', 'speculationrules', 'application/json']);
const EXECUTABLE_TYPES = new Set([null, 'module', 'text/javascript', 'speculationrules']);

function scriptType(attrs: string): string | null {
  const match = /(?:^|\s)type=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/.exec(attrs);
  return match ? (match[1] ?? match[2] ?? match[3] ?? null) : null;
}

function minifyScript(body: string, type: string | null, file: string): string {
  // The file name only picks the parser: classic scripts keep their top-level names (they are globals).
  const result = minifySync(type === 'module' ? 'inline.mjs' : 'inline.js', body, {
    compress: { target: 'es2015' },
    mangle: true,
  });
  if (result.errors.length) throw new Error(`Could not minify an inline script in ${file}: ${result.errors[0]?.message}`);
  return result.code.trim();
}

export function optimizeHtml(html: string, file = 'page.html'): string {
  let out = '';
  let last = 0;
  for (const match of html.matchAll(SCRIPT_RE)) {
    out += html.slice(last, match.index).replace(COMMENT_RE, '');
    last = match.index + match[0].length;
    const attrs = match.groups?.attrs ?? '';
    const body = match.groups?.body ?? '';
    if (!body.trim() || /(?:^|\s)src=/.test(attrs)) {
      out += match[0];
      continue;
    }
    const type = scriptType(attrs);
    if (type && JSON_TYPES.has(type)) {
      let data: unknown;
      try {
        data = JSON.parse(body);
      } catch (error) {
        throw new Error(`Invalid JSON in a <script type="${type}"> in ${file}: ${(error as Error).message}`);
      }
      out += `<script${attrs}>${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
    } else if (type && type !== 'module' && type !== 'text/javascript') {
      out += match[0];
    } else {
      out += `<script${attrs}>${minifyScript(body, type, file)}</script>`;
    }
  }
  return out + html.slice(last).replace(COMMENT_RE, '');
}

export function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  for (const match of html.matchAll(SCRIPT_RE)) {
    const attrs = match.groups?.attrs ?? '';
    const body = match.groups?.body ?? '';
    if (!body || /(?:^|\s)src=/.test(attrs) || !EXECUTABLE_TYPES.has(scriptType(attrs))) continue;
    hashes.push(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return hashes;
}

// 'unsafe-inline' and https: are ignored by browsers that understand hashes and 'strict-dynamic'; they only keep old ones working.
export function scriptSrc(hashes: Iterable<string>): string {
  return ["script-src 'strict-dynamic'", ...[...new Set(hashes)].sort(), "'inline-speculation-rules' 'unsafe-inline' https:"].join(' ');
}

export function withScriptSrc(headers: string, directive: string): string {
  const csp = /^(\s*Content-Security-Policy:\s*)(.*)$/m;
  if (!csp.test(headers)) throw new Error('_headers has no Content-Security-Policy line to complete');
  return headers.replace(csp, (_line, name: string, value: string) => `${name}${directive}; ${value}`);
}

async function htmlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries.filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => join(e.parentPath, e.name));
}

export default function optimizeHtmlIntegration(): AstroIntegration {
  return {
    name: 'optimize-html',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        const hashes = new Set<string>();
        let before = 0;
        let after = 0;
        for (const file of files) {
          const html = await readFile(file, 'utf8');
          const optimized = optimizeHtml(html, file);
          before += html.length;
          after += optimized.length;
          if (optimized !== html) await writeFile(file, optimized);
          for (const hash of inlineScriptHashes(optimized)) hashes.add(hash);
        }
        logger.info(`${files.length} HTML files, ${before - after} bytes smaller (inline scripts, JSON, comments)`);

        const headersFile = join(root, '_headers');
        await writeFile(headersFile, withScriptSrc(await readFile(headersFile, 'utf8'), scriptSrc(hashes)));
        logger.info(`Content-Security-Policy: script-src with ${hashes.size} inline script hashes`);
      },
    },
  };
}
