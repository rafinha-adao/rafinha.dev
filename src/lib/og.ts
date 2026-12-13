import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { LOGO_PATH } from '@/lib/logo';

const WIDTH = 1200;
const HEIGHT = 630;
export const OG_COLORS = { ink: '#111111', muted: '#5F6166', paper: '#FFFFFF', red: '#FF5F57', yellow: '#FEBC2E', green: '#28C840' };

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[]> | undefined;

function loadFonts() {
  // Resolved from the project root: at build time this module runs from a bundled chunk.
  const dir = join(process.cwd(), 'src/assets/og-fonts');
  fonts ??= Promise.all([
    readFile(join(dir, 'SpaceGrotesk-Bold.ttf')),
    readFile(join(dir, 'JetBrainsMono-Regular.ttf')),
    readFile(join(dir, 'JetBrainsMono-Bold.ttf')),
  ]).then(([display, mono, monoBold]) => [
    { name: 'Space Grotesk', data: display, weight: 700, style: 'normal' },
    { name: 'JetBrains Mono', data: mono, weight: 400, style: 'normal' },
    { name: 'JetBrains Mono', data: monoBold, weight: 700, style: 'normal' },
  ]);
  return fonts;
}

const logo = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 1 12 14" shape-rendering="crispEdges"><path fill="${OG_COLORS.ink}" d="${LOGO_PATH}"/></svg>`,
).toString('base64')}`;

export async function renderOgImage({ name, subtitle, domain }: { name: string; subtitle: string; domain: string }): Promise<Buffer> {
  const dot = (color: string) => h('div', { width: 16, height: 16, borderRadius: 8, backgroundColor: color, marginRight: 10 });
  const tree = h(
    'div',
    { width: WIDTH, height: HEIGHT, display: 'flex', flexDirection: 'column', backgroundColor: OG_COLORS.paper, fontFamily: 'JetBrains Mono' },
    [
      h('div', { display: 'flex', flex: 1, padding: '64px 72px 56px 64px', justifyContent: 'space-between' }, [
        h('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, marginRight: 56 }, [
          h('div', { display: 'flex', alignItems: 'center', fontSize: 26, color: OG_COLORS.muted }, [
            dot(OG_COLORS.red),
            dot(OG_COLORS.yellow),
            dot(OG_COLORS.green),
            h('div', { display: 'flex', marginLeft: 14 }, 'rafaeladao@dev ~ % '),
            h('div', { display: 'flex', color: OG_COLORS.ink, fontWeight: 700 }, `open ${domain}`),
          ]),
          h('div', { display: 'flex', flexDirection: 'column' }, [
            h(
              'div',
              { display: 'flex', fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 84, letterSpacing: -3, lineHeight: 1.02, color: OG_COLORS.ink, maxWidth: 820 },
              name,
            ),
            h('div', { display: 'flex', marginTop: 26, fontSize: 26, lineHeight: 1.45, color: OG_COLORS.muted, maxWidth: 820 }, subtitle),
          ]),
          h('div', { display: 'flex', fontSize: 28, fontWeight: 700, color: OG_COLORS.ink }, domain),
        ]),
        h('div', { display: 'flex', alignItems: 'center' }, [{ type: 'img', props: { src: logo, width: 168, height: 196 } }]),
      ]),
      h('div', { display: 'flex', height: 14, backgroundColor: OG_COLORS.ink }),
    ],
  );

  const svg = await satori(tree as Parameters<typeof satori>[0], { width: WIDTH, height: HEIGHT, fonts: await loadFonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();
  return sharp(png).png({ palette: true, quality: 90, compressionLevel: 9, effort: 10 }).toBuffer();
}
