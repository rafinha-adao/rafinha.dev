import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { LOGO_PATH } from '../src/lib/logo.ts';

const INK = '#111111';

const svg = (size, radius, unit, offset) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
  `<rect width="${size}" height="${size}" rx="${radius}" fill="${INK}"/>` +
  `<path transform="translate(${offset} ${offset}) scale(${unit})" fill="#FFFFFF" d="${LOGO_PATH}"/></svg>`;

const png = (markup) => sharp(Buffer.from(markup)).png({ compressionLevel: 9 }).toBuffer();

function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + i * 16;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

await writeFile('public/favicon.svg', svg(16, 3, 1, 0) + '\n');
await writeFile(
  'public/favicon.ico',
  ico([
    { size: 16, data: await png(svg(16, 3, 1, 0)) },
    { size: 32, data: await png(svg(32, 6, 2, 0)) },
    { size: 48, data: await png(svg(48, 9, 3, 0)) },
  ]),
);
await writeFile('public/apple-touch-icon.png', await png(svg(180, 0, 10, 10)));
console.log('public/favicon.svg, public/favicon.ico, public/apple-touch-icon.png');
