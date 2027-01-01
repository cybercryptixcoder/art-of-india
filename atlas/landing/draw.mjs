// Turns the landing page's drawings into pictures, with the engine itself.
import { launch, sharp } from '../tools.mjs';
import { data, engine } from '../build.mjs';

let browser, page;
async function start() {
  browser = await launch();
  page = await browser.newPage();
  page.on('pageerror', e => console.log('script error:', e.message));
  await page.setContent('<body></body>');
  await page.evaluate(src => void (0, eval)(src.replace(/^const /gm, 'var ')), engine);
}
export const close = () => browser?.close();
const kept = {};
export const art = async id => (kept[id] ||= JSON.parse(await data(id)));
/**
 * Paints part of a sheet. box = {x, y: middle, w, h} in its units, k = pixels per unit.
 * keep, drop: outlines. Nothing outside all of keep remains, and nothing inside drop. Returns a PNG, see-through there.
 */
export async function paint(
  data,
  { root, style = 'painted', start: first = 0, box, k, keep = null, drop = null, pen = 0, small = 1.6 },
) {
  if (!page) await start();
  const url = await page.evaluate(
    ({ data, root, style, first, box, k, keep, drop, pen, small }) => {
      const w = world(dress(data, style, first)),
        W = Math.round(box.w * k),
        H = Math.round(box.h * k),
        c = Object.assign(document.createElement('canvas'), { width: W, height: H }),
        g = c.getContext('2d', { willReadFrequently: true }),
        o = root
          ? { id: root, look: w.also.find(a => a.id === root).looks[0], e: 0 }
          : { id: w.whole.id, look: w.whole.looks[0], e: 0 };
      painter(w)(g, {
        ...o,
        T: { x: 0, y: 0, s: 1, a: 0, m: 1 },
        left: box.x - box.w / 2,
        top: box.y + box.h / 2,
        k,
        W,
        H,
        small,
      });
      const path = loops => {
        const p = new Path2D();
        for (const Q of loops) {
          Q.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo']((x - box.x + box.w / 2) * k, (box.y + box.h / 2 - y) * k));
          p.closePath();
        }
        return p;
      };
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.lineJoin = 'round';
      g.lineWidth = pen * k;
      if (keep) {
        const m = Object.assign(document.createElement('canvas'), { width: W, height: H }),
          q = m.getContext('2d');
        q.lineJoin = 'round';
        q.lineWidth = pen * k;
        q.fill(path(keep), 'evenodd');
        if (pen) q.stroke(path(keep));
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(m, 0, 0);
      }
      if (drop) {
        g.globalCompositeOperation = 'destination-out';
        g.fill(path(drop));
      }
      return c.toDataURL().split(',')[1];
    },
    { data, root, style, first, box, k, keep, drop, pen, small },
  );
  return Buffer.from(url, 'base64');
}
export { sharp };
