// The pictures.    Run: node mockups/filled/stills.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../../tests/lib.mjs';
import { round } from './sheet.mjs';

const out = f => fileURLToPath(new URL('out/' + f, import.meta.url)),
  code = ['../../endless/place.mjs', './paint.mjs']
    .map(f =>
      readFileSync(new URL(f, import.meta.url), 'utf8')
        .replace(/^import .*$/gm, '')
        .replace(/^export /gm, ''),
    )
    .join('\n');
const browser = await launch(),
  page = await browser.newPage();
page.on('pageerror', e => console.log('script error:', e.message));
await page.setContent('<body></body>');
/** Paint twice as large and shrink, so that the smallest details come out right. */
async function shot(d, view, W, H, level, only) {
  const table = {};
  const fills = new Set(Object.values(d.shapes).flatMap(s => [s.fill, ...s.holds.map(h => h.fill)]));
  for (let set = 0; set < (d.all || d.sets); set++) for (const f of fills) table[set + f] = d.colour(set, f);
  const url = await page.evaluate(
    ([code, d, table, view, W, H, level, only]) =>
      (0, eval)(`(d, table, view, W, H, level, only) => {
        ${code}
        d.colour = (set, fill) => table[set + fill];
        const c = Object.assign(document.createElement('canvas'), { width: 2 * W, height: 2 * H }), g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#fbf0d9';
        g.fillRect(0, 0, 2 * W, 2 * H);
        painter(d)(g, 2 * W, 2 * H, view, level, only);
        return c.toDataURL().split(',')[1];
      }`)(d, table, view, W, H, level, only),
    [code, { shapes: d.shapes, first: d.first, sets: d.sets, ink: d.ink }, table, view, W, H, level, only],
  );
  return sharp(Buffer.from(url, 'base64')).resize(W, H).png().toBuffer();
}
const board = (tiles, W, H, file) =>
  sharp({ create: { width: W, height: H, channels: 3, background: '#fff' } })
    .composite(tiles)
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(out(file));
const text = (words, w, h, size) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fbf0d9"/><text x="50%" y="${h / 2 + size * 0.35}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="${size}" fill="#1b1320">${words}</text></svg>`,
  );

for (const [name, file] of [
  ['same-drawing', 'same-drawing'],
  ['denser', 'denser'],
]) {
  const { design } = await import(`./${name}.mjs`),
    d = design(),
    W = 1500,
    H = 1700,
    view = [-46, -4, 92];
  const two = await Promise.all([1, 2].map(level => shot(d, view, W, H, level)));
  await board(
    [
      ...two.map((input, i) => ({ input, left: i * (W + 14), top: 70 })),
      { input: text('Level 1: the drawing', W, 70, 34), left: 0, top: 0 },
      { input: text('Level 2: the rule, used once', W, 70, 34), left: W + 14, top: 0 },
    ],
    2 * W + 14,
    H + 70,
    file + '-levels.jpg',
  );
  if (name !== 'denser') continue;
  // the key: each kind of shape with the one layer that it holds
  const kinds = [
      ['feather', 'Feather'],
      ['circle', 'Circle'],
      ['eye', 'Eye'],
      ['leaf', 'Leaf'],
      ['petal', 'Petal'],
      ['fish', 'Fish'],
      ['head', 'Head'],
      ['body', 'Body'],
      ['beak', 'Beak'],
    ],
    S = 760,
    tiles = [];
  for (const [i, [k, label]] of kinds.entries()) {
    const { c, r } = round(d.shapes[k].out),
      w = r * 2.12;
    tiles.push({
      input: await shot(d, [c[0] - w / 2, c[1] - w / 2, w], S, S, 1, k),
      left: (i % 3) * (S + 14),
      top: Math.floor(i / 3) * (S + 74),
    });
    tiles.push({ input: text(label, S, 60, 32), left: (i % 3) * (S + 14), top: Math.floor(i / 3) * (S + 74) + S });
  }
  await board(tiles, 3 * S + 28, 3 * (S + 74) - 14, 'denser-key.jpg');
}
await browser.close();
