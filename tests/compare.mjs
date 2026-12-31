// Did a clean-up change the picture? Paints the same tiles with two builds and compares every pixel.
// Run: git show main:first/index.html > /tmp/before.html && npm run first:build && npm run compare -- /tmp/before.html
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, PAGE } from './lib.mjs';

const other = process.argv[2];
if (!other) throw new Error('Give the page to compare with: npm run compare -- path/to/other.html');
const browser = await launch();
const results = [];
for (const url of [pathToFileURL(resolve(other)).href, PAGE]) {
  const p = await browser.newPage({ viewport: { width: 735, height: 825 } });
  p.on('pageerror', e => console.log('script error in', url, e.message));
  await p.goto(url);
  await p.waitForFunction(() => __art.done >= 640, null, { timeout: 60000 });
  results.push(
    await p.evaluate(async () => {
      const list = [];
      const print = async c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const h = await crypto.subtle.digest('SHA-1', d);
        return Array.from(new Uint8Array(h).slice(0, 8), v => v.toString(16).padStart(2, '0')).join('');
      };
      // tiles from 20 worlds, on every ground colour, from whole patches down to deep inside one figure
      const grounds = [...MB_DAY.grounds, ...MB_NIGHT.grounds];
      for (let s = 0; s < 20; s++) {
        const W = { id: hash(s, 5), ground: grounds[s % grounds.length] };
        for (const [size, px] of [
          [6, 600],
          [2, 400],
          [0.5, 400],
          [1 / 7, 400],
          [2 / 49, 400],
          [0.02, 400],
        ])
          list.push(await print(renderTile(W, ((s * 3.7) % 6) + 0.01 * s, (s * 2.3) % 6, size, px, 1, s % 5 === 4)));
      }
      // the camera: the same journey in and out must pass through the same tiles and end in the same place
      const A = __art;
      A.setSeed(39599);
      for (let i = 0; i < 50; i++) {
        A.zoomAt(i < 6 ? 0.6 : i < 20 ? 1 : -1, 360, 400);
        for (const t of A.cover(Math.floor(A.cam.z)).slice(0, 3)) list.push(t.key);
      }
      list.push([A.cam.x, A.cam.y, A.cam.z, A.cam.N.depth].join());
      return list;
    }),
  );
  await p.close();
}
const [a, b] = results;
const different = a.filter((v, i) => v !== b[i]).length + Math.abs(a.length - b.length);
console.log(`${a.length} checks, ${different} different`);
await browser.close();
process.exitCode = different ? 1 : 0;
