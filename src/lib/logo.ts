const GRID = [
  '................',
  '..####...####...',
  '..####..#####...',
  '..####.#######..',
  '..############..',
  '..#######.####..',
  '..######..####..',
  '..#####...####..',
  '..####..........',
  '..####..........',
  '..####..........',
  '..####..........',
  '..####..........',
  '..####..........',
  '..####..........',
  '................',
];

type Rect = { x: number; y: number; w: number; h: number };

function rects(): Rect[] {
  const done: Rect[] = [];
  let open: Rect[] = [];
  GRID.forEach((row, y) => {
    const runs = [...row.matchAll(/#+/g)].map((m) => ({ x: m.index, w: m[0].length }));
    const next: Rect[] = [];
    for (const run of runs) {
      const above = open.find((r) => r.x === run.x && r.w === run.w);
      if (above) {
        above.h += 1;
        next.push(above);
      } else next.push({ x: run.x, y, w: run.w, h: 1 });
    }
    done.push(...open.filter((r) => !next.includes(r)));
    open = next;
  });
  return [...done, ...open];
}

export const LOGO_PATH = rects()
  .map((r) => `M${r.x} ${r.y}h${r.w}v${r.h}h-${r.w}z`)
  .join('');

export const LOGO_VIEWBOX = '2 1 12 14';
