import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

export const DIST = join(process.cwd(), 'dist');

if (!existsSync(join(DIST, 'index.html'))) {
  throw new Error('dist/ não existe: rode `npm run build` antes de `npm run test:build`.');
}

export type Page = { file: string; path: string; html: string; doc: HTMLElement };

export function fileToPath(file: string): string {
  const rel = relative(DIST, file).replace(/\\/g, '/').replace(/\.html$/, '');
  return rel === 'index' ? '/' : `/${rel}`;
}

export function resolveInternal(path: string): string | null {
  const clean = decodeURIComponent(path.split('#')[0]!.split('?')[0]!);
  if (clean === '/' || clean === '') return join(DIST, 'index.html');
  const direct = join(DIST, clean);
  if (/\.[a-z0-9]+$/i.test(clean)) return existsSync(direct) ? direct : null;
  for (const candidate of [`${direct}.html`, join(direct, 'index.html')]) if (existsSync(candidate)) return candidate;
  return null;
}

export function loadPages(): Page[] {
  return readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.html'))
    .map((e) => join(e.parentPath, e.name))
    .map((file) => {
      const html = readFileSync(file, 'utf8');
      return { file, path: fileToPath(file), html, doc: parse(html) };
    });
}

export function meta(doc: HTMLElement, selector: string): string | undefined {
  return doc.querySelector(selector)?.getAttribute('content') ?? undefined;
}

export function pngSize(file: string): [number, number] {
  const png = readFileSync(file);
  if (png.subarray(1, 4).toString() !== 'PNG') throw new Error(`${file} não é PNG`);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}
