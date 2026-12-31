// Makes pictures from the engine. Two uses:
//   npm run stills                                          redo every picture used in the docs
//   npm run stills -- poster --seed 7 --across 14 --w 3840 --h 2160 --out wall.png     one large picture (wallpaper)
//     --seed which world   --across how many units wide   --x --y centre, in units   --night a dark world
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, settle, hideControls, sharp, PAGE, ROOT } from '../tests/lib.mjs';

const [mode = 'docs', ...rest] = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = rest.indexOf('--' + name);
  return i < 0 ? fallback : isNaN(rest[i + 1]) ? (rest[i + 1] ?? true) : +rest[i + 1];
};
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
page.on('pageerror', e => console.log('script error:', e.message));
await page.goto(PAGE);
await settle(page);

/** Paint any part of any world straight from the engine, at any size, without the page's tiles. */
async function still({ seed = 39599, across = 12, w = 1600, h = 900, x, y, night = false, marks = false }) {
  const url = await page.evaluate(
    ({ seed, across, w, h, x, y, night, marks }) => {
      const r = rng(hash(seed, 31)),
        cx = x ?? 40 + r() * 6,
        cy = y ?? 40 + r() * 6,
        u = w / across,
        grounds = MB_NIGHT.grounds,
        W = { id: hash(seed, 1), ground: night ? grounds[seed % grounds.length] : MB_DAY.grounds[0] },
        c = document.createElement('canvas'),
        g = c.getContext('2d'),
        px = 1000;
      c.width = w;
      c.height = h;
      const x0 = cx - w / u / 2,
        y0 = cy - h / u / 2;
      for (let j = 0; j * px < h; j++)
        for (let i = 0; i * px < w; i++)
          g.drawImage(renderTile(W, x0 + (i * px) / u, y0 + (j * px) / u, px / u, px, 1, false), i * px, j * px);
      if (marks) {
        // explain the picture: patches (dark lines), figure boxes (white), windows (orange)
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.fillRect(0, 0, w, h);
        eachPatch(W, x0, y0, x0 + w / u, y0 + h / u, (P, X, Y) => {
          for (const o of P.items) {
            const at = () => g.setTransform(u, 0, 0, u, (X + o.x - x0) * u, (Y + o.y - y0) * u);
            at();
            g.strokeStyle = '#fff';
            g.lineWidth = 5 / u;
            g.strokeRect(0.03, 0.03, o.w - 0.06, o.h - 0.06);
            if (o.flip) {
              g.translate(o.w, 0);
              g.scale(-1, 1);
            }
            g.fillStyle = 'rgba(255,140,0,.8)';
            for (const p of o.meta.belly) g.fill(p.p || p);
          }
          g.setTransform(u, 0, 0, u, (X - x0) * u, (Y - y0) * u);
          g.strokeStyle = '#19141f';
          g.lineWidth = 9 / u;
          g.strokeRect(0, 0, B, B);
        });
      }
      return c.toDataURL('image/png');
    },
    { seed, across, w, h, x, y, night, marks },
  );
  return Buffer.from(url.split(',')[1], 'base64');
}

/** Every figure by name, in both themes. */
async function figureSheet() {
  const url = await page.evaluate(() => {
    const names = Object.keys(MB),
      cell = 300,
      cols = 5,
      rows = Math.ceil(names.length / cols),
      c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = cols * cell;
    c.height = rows * 2 * cell;
    [MB_DAY, MB_NIGHT].forEach((T, t) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = T.grounds[0];
      g.fillRect(0, t * rows * cell, c.width, rows * cell);
      names.forEach((k, i) => {
        const [w, h] = MB[k].sizes[0],
          u = Math.min((cell - 60) / w, (cell - 80) / h),
          X = (i % cols) * cell,
          Y = (t * rows + ((i / cols) | 0)) * cell,
          col = T.sets[i % T.sets.length];
        g.setTransform(u, 0, 0, u, X + (cell - w * u) / 2, Y + 20 + (cell - 80 - h * u) / 2);
        const m = MB[k].draw(g, w, h, rng(i + 3), col);
        shut(new Brush(g), g, m.belly, m.rim, col, m.top && (() => m.top(g)), 1);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = t ? '#f8ecd2' : '#19141f';
        g.font = '600 22px Mukta, sans-serif';
        g.textAlign = 'center';
        g.fillText(k, X + cell / 2, Y + cell - 22);
      });
    });
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1], 'base64');
}

/** Screenshots of the live page at several zooms, side by side. */
async function strip(zooms, aim) {
  const p = await browser.newPage({ viewport: { width: 520, height: 520 } }),
    shots = [];
  await p.goto(PAGE);
  await hideControls(p);
  await settle(p);
  for (const z of zooms) {
    await p.evaluate(
      ([z, aim]) => {
        const A = __art,
          c = A.cam;
        if (!window.goal) {
          for (let r = 3, hit = null; r < 90 && !hit; r += 3) {
            eachPatch(c.N, c.x - r, c.y - r, c.x + r, c.y + r, (P, X, Y) => {
              for (const o of P.items)
                if (!hit && o.k === aim && o.w === Math.max(...MB[aim].sizes.map(s => s[0])))
                  hit = [X + o.x + (o.flip ? o.w - o.meta.spot[0] : o.meta.spot[0]), Y + o.y + o.meta.spot[1]];
            });
            if (hit) [c.x, c.y] = hit;
          }
          window.goal = true;
        }
        A.zoomAt(z - A.Z(), innerWidth / 2, innerHeight / 2);
        document.getElementById('view').dispatchEvent(new WheelEvent('wheel', { cancelable: true }));
      },
      [z, aim],
    );
    await settle(p);
    shots.push(await p.screenshot());
  }
  await p.close();
  return sharp({ create: { width: shots.length * 530 - 10, height: 520, channels: 3, background: '#fff' } })
    .composite(shots.map((input, i) => ({ input, left: i * 530, top: 0 })))
    .png()
    .toBuffer();
}

if (mode === 'poster') {
  const out = resolve(opt('out', 'poster.png'));
  writeFileSync(
    out,
    await still({
      seed: opt('seed', 39599),
      across: opt('across', 12),
      w: opt('w', 3840),
      h: opt('h', 2160),
      x: opt('x'),
      y: opt('y'),
      night: rest.includes('--night'),
    }),
  );
  console.log('wrote', out);
} else {
  const save = async (name, png, width) => {
    const f = resolve(ROOT, 'docs/images', name);
    await sharp(png).resize({ width, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(f);
    console.log('wrote docs/images/' + name);
  };
  await save('hero.jpg', await still({ across: 11, w: 2000, h: 1000 }), 1600);
  await save('night.jpg', await still({ seed: 12, across: 11, w: 2000, h: 1000, night: true }), 1400);
  await save('figures.jpg', await figureSheet(), 1500);
  await save('patches-and-windows.jpg', await still({ across: 15, w: 1800, h: 1200, marks: true }), 1200);
  await save('zoom-into-a-fish.jpg', await strip([1, 2.2, 3.4, 4.6], 'fish'), 1600);
  const p = await browser.newPage({ viewport: { width: 760, height: 640 }, deviceScaleFactor: 2 });
  await p.goto(PAGE.replace('first/index.html', 'docs/interactive/fractal-types.html'));
  await p.locator('main').screenshot({ path: '/tmp/fractal-types.png' });
  await save('fractal-types.png'.replace('png', 'jpg'), '/tmp/fractal-types.png', 1200);
}
await browser.close();
