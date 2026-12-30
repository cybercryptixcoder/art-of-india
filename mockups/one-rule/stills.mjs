// Pictures of the mockup, for the README.    Run: node mockups/one-rule/stills.mjs
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../../tests/lib.mjs';
import { ENGINE } from './build.mjs';

const out = f => fileURLToPath(new URL('out/' + f, import.meta.url));
const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', e => console.log('script error:', e.message));
await page.setContent(`<script>${ENGINE}; const paint = painter(read(), PALETTES, INK);</script>`);
/** view = [left, bottom, width] in units of the plan; level 0 means endless */
const shot = async (view, w, h, level = 0) =>
  Buffer.from(
    await page.evaluate(
      ([view, w, h, level]) => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#fbf0d9';
        g.fillRect(0, 0, w, h);
        paint(g, w, h, view, { small: 0.8, level: level || Infinity });
        return c.toDataURL('image/png').split(',')[1];
      },
      [view, w, h, level],
    ),
    'base64',
  );
const sheet = (tiles, w, h, cols, name) =>
  sharp({
    create: {
      width: cols * (w + 10) - 10,
      height: Math.ceil(tiles.length / cols) * (h + 10) - 10,
      channels: 3,
      background: '#fff',
    },
  })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (w + 10), top: Math.floor(i / cols) * (h + 10) })))
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(out(name));
const whole = [-47, -4, 94];
await sharp(await shot(whole, 1741, 2000))
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(out('peacock.jpg'));
await sheet(await Promise.all([1, 2, 3].map(l => shot(whole, 850, 977, l))), 850, 977, 3, 'levels.jpg');
const views = [
  [-5.5, 56, 11.5],
  [-1.95, 58.4, 4.5],
  [-4.2, 0.6, 8.4],
  [-14, 6, 28],
  [10, 78, 18],
  [-21, 56, 20],
];
await sheet(await Promise.all(views.map(v => shot(v, 900, 720))), 900, 720, 3, 'close-ups.jpg');
await browser.close();
