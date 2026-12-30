// Twelve pictures from one dive of each design, for the README.    Run: node endless/stills.mjs
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../tests/lib.mjs';
import { engine } from './build.mjs';

mkdirSync(new URL('images/', import.meta.url), { recursive: true });
const browser = await launch();
for (const [name, dive] of [
  ['one-rule', 1],
  ['every-shape', 1],
]) {
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  const shots = await page.evaluate(
    ([src, dive]) => {
      (0, eval)(src.replace(/^const /gm, 'var '));
      const paint = painter(WORLD),
        way = traveller(WORLD),
        W = 840,
        H = 560,
        box = { x: 0, y: 0, w: W, h: H },
        out = [];
      let [p, T] = way.enclosing(way.first(), { x: 0, y: -258, s: 5.1, a: 0, m: 1 }, box);
      const d = way.diver(p, T, dive);
      for (let i = 0; i < 12; i++) {
        const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
        paint(c.getContext('2d', { willReadFrequently: true }), {
          id: p.id,
          look: p.look,
          T,
          left: -W / 2,
          top: H / 2,
          k: 1,
          W,
          H,
        });
        out.push(c.toDataURL('image/png').split(',')[1]);
        for (let j = 0; j < 60; j++) {
          const [x, y] = d.goal(p, T),
            f = 2 ** (1.9 / 60),
            near = 1 - f ** -0.55;
          T = { ...T, x: x + (T.x - x) * f - x * near, y: y + (T.y - y) * f - y * near, s: T.s * f };
          [p, T] = way.enclosing(p, T, box);
        }
      }
      return out;
    },
    [engine(name), dive],
  );
  await sharp({ create: { width: 3 * 850 - 10, height: 4 * 570 - 10, channels: 3, background: '#fff' } })
    .composite(shots.map((s, i) => ({ input: Buffer.from(s, 'base64'), left: (i % 3) * 850, top: Math.floor(i / 3) * 570 })))
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(fileURLToPath(new URL(`images/${name}-dive.jpg`, import.meta.url)));
}
await browser.close();
