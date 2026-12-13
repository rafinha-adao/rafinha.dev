import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SHARED = ['src/config', 'src/styles', 'src/components', 'src/layouts', 'src/lib', 'src/assets/fonts', 'src/pages/[...lang].astro'];

function files(root, entry) {
  const full = join(root, entry);
  if (!statSync(full).isDirectory()) return [full];
  return readdirSync(full, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => join(e.parentPath, e.name));
}

export function cvHash(locale, root = process.cwd()) {
  const list = [`src/content/profile/${locale}.yaml`, ...SHARED].flatMap((entry) => files(root, entry));
  const hash = createHash('sha256');
  for (const file of list.sort()) hash.update(relative(root, file)).update(readFileSync(file));
  return hash.digest('hex').slice(0, 16);
}
