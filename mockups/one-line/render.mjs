// Pictures and the pen page for this mockup.   Run: node mockups/one-line/render.mjs      (writes into out/)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { draw, polar, SIZE } from './design.mjs';
import { PALETTES, INK } from './palettes.mjs';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const PAPER = '#fbf0d9';
const n = v => v.toFixed(2);

/** view = [left, bottom, width, height] in drawing units; h = height in pixels. */
export function svg({ depth = 4, h = 1600, view = [-47, -4, 94, 108], color = true, minPx = 5 }) {
  const k = h / view[3],
    W = Math.round(k * view[2]),
    X = x => n((x - view[0]) * k),
    Y = y => n((view[1] + view[3] - y) * k),
    { line, fills, lifts } = draw({ depth, size: k * 100, palettes: PALETTES, minPx, view: [view[0], view[1], view[0] + view[2], view[1] + view[3]] }),
    out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}"><rect width="100%" height="100%" fill="${PAPER}"/>`];
  if (color) for (const f of fills) out.push(`<path fill="${f.color}" d="M${f.pts.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z"/>`);
  // the line, in stretches of equal width; each stretch begins at the point where the last one ended
  let run = [line[0]];
  const flush = () =>
    run.length > 1 &&
    out.push(`<polyline fill="none" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${n(Math.max(0.12, run[1][2] * k))}" points="${run.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`);
  for (let i = 1; i < line.length; i++) {
    if (run.length > 1 && line[i][2] !== run[1][2]) {
      flush();
      run = [line[i - 1]];
    }
    run.push(line[i]);
  }
  flush();
  return { svg: out.join('') + '</svg>', points: line.length, lifts };
}
export const png = o => sharp(Buffer.from(svg(o).svg), { unlimited: true }).png().toBuffer();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(here('out'), { recursive: true });
  const { points, lifts } = svg({ depth: 4, h: 1800 });
  console.log(`one line, ${points} points, pen lifted ${lifts} times`);
  if (lifts) process.exitCode = 1;

  await sharp(await png({ h: 2000 })).jpeg({ quality: 90, mozjpeg: true }).toFile(here('out/peacock.jpg'));
  await sharp(await png({ h: 2000, depth: 2, color: false, minPx: 30 })).png({ palette: true }).toFile(here('out/peacock-line-only.png'));

  // Zoom into the top feather until it has taken the place of the whole: it must be the same picture.
  const s = SIZE.fan,
    tip = polar(0, 18.9),
    fixed = tip[1] / (1 - s), // the one height that stays where it is while zooming
    frames = [];
  for (let i = 0; i < 4; i++) {
    const z = s ** (i / 3);
    frames.push(await png({ h: 700, view: [-47 * z, fixed + (-4 - fixed) * z, 94 * z, 108 * z] }));
  }
  const w = Math.round((700 / 108) * 94);
  await sharp({ create: { width: w * 4 + 30, height: 700, channels: 3, background: '#fff' } })
    .composite(frames.map((input, i) => ({ input, left: i * (w + 10), top: 0 })))
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(here('out/zoom.jpg'));

  const code = ['design.mjs', 'palettes.mjs'].map(f => readFileSync(here(f), 'utf8').replace(/^export /gm, '')).join('\n');
  writeFileSync(here('out/pen.html'), readFileSync(here('pen.html'), 'utf8').replace('/*DESIGN*/', () => `const { draw, PALETTES, INK } = (() => {\n${code}\nreturn { draw, PALETTES, INK };\n})();`));
}
