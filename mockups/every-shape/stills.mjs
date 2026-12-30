// Pictures of the mockup, for the README.    Run: node mockups/every-shape/stills.mjs   (after build.mjs)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../../tests/lib.mjs';

const out = f => fileURLToPath(new URL('out/' + f, import.meta.url));
const engine = readFileSync(out('index.html'), 'utf8').match(/<script id="engine"[^>]*>([\s\S]*?)<\/script>/)[1];
const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', e => console.log('script error:', e.message));
await page.setContent(`<script>${engine}; window.paint = painter(shapes(), COPIES, PALETTES, INK);</script>`);
/** view = [left, bottom, width] in drawing units */
const shot = async (view, w, h) =>
  Buffer.from(
    await page.evaluate(
      ([view, w, h]) => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#fbf0d9';
        g.fillRect(0, 0, w, h);
        paint(g, w, h, view, { small: 0.8 });
        return c.toDataURL('image/png').split(',')[1];
      },
      [view, w, h],
    ),
    'base64',
  );
await sharp(await shot([-47, -4, 94], 1741, 2000))
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(out('peacock.jpg'));
const views = [
    [-4, 58.6, 8],
    [-7, 55, 20],
    [-14, 8, 28],
    [8, 80, 22],
    [-20, 40, 14],
    [4.4, 56.6, 6.6],
  ],
  tiles = await Promise.all(views.map(v => shot(v, 900, 720)));
await sharp({ create: { width: 2720, height: 1450, channels: 3, background: '#fff' } })
  .composite(tiles.map((input, i) => ({ input, left: (i % 3) * 910, top: i < 3 ? 0 : 730 })))
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(out('close-ups.jpg'));
await browser.close();
