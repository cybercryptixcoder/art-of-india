// The test that keeps the zoom honest. For every kind of movement: take frame N, move it on paper by exactly as much as
// the camera moved, and compare it with frame N+1. If anything faded, swapped or jumped, they differ.
// Run: npm run test:zoom            One run only: node tests/true-zoom.mjs dive          Frames are saved in tests/out/
import { launch, settle, poke, hideControls, changed, small, sharp, PAGE, OUT } from './lib.mjs';

const VW = 735,
  VH = 825,
  LIMIT = 4, // % of the picture. Real zooms stay near 1 or below; the old faked zoom scored 32 and 65.
  only = process.argv[2];
let failed = 0;
const browser = await launch();
const p = await browser.newPage({ viewport: { width: VW, height: VH } });
p.on('pageerror', e => (failed++, console.log('FAIL script error:', e.message)));
await p.goto(PAGE);
await hideControls(p);
await settle(p);

const mark = () =>
  p.evaluate(() => {
    const A = __art;
    A.carry.delete(window.mark);
    window.mark = { x: A.cam.x, y: A.cam.y };
    window.markZ = A.Z();
    A.carry.add(window.mark);
  });
const moved = () =>
  p.evaluate(() => {
    const A = __art,
      u = A.unit(),
      m = window.mark;
    return [(m.x - A.cam.x) * u, (m.y - A.cam.y) * u, Math.cbrt(7) ** (A.Z() - window.markZ), A.cam.N.depth];
  });

async function run(name, steps, act) {
  if (only && name !== only) return;
  await p.evaluate(() => __art.setSeed(39599));
  await settle(p);
  let prev = await p.screenshot();
  const scores = [],
    depths = [];
  for (let i = 0; i < steps; i++) {
    await mark();
    await act(i);
    await settle(p);
    const cur = await p.screenshot({ path: `${OUT}/${name}-${String(i).padStart(2, '0')}.png` }),
      [dx, dy, k, depth] = await moved();
    depths.push(depth);
    // where the previous frame lands on the current one, and the part of it still on screen
    const w = Math.round(VW * k),
      h = Math.round(VH * k),
      x0 = Math.round(VW / 2 + dx - w / 2),
      y0 = Math.round(VH / 2 + dy - h / 2),
      L = Math.max(0, x0),
      T = Math.max(0, y0),
      R = Math.min(VW, x0 + w),
      B = Math.min(VH, y0 + h);
    if (R - L > 20 && B - T > 20) {
      const left = Math.round((L - x0) / k),
        top = Math.round((T - y0) / k),
        was = sharp(prev).extract({
          left,
          top,
          width: Math.max(1, Math.min(VW - left, Math.round((R - L) / k))),
          height: Math.max(1, Math.min(VH - top, Math.round((B - T) / k))),
        }),
        is = sharp(cur).extract({ left: L, top: T, width: R - L, height: B - T });
      scores.push(await changed(await small(was, 200, 200), await small(is, 200, 200)));
    } else scores.push(null); // moved too far to overlap: nothing to compare
    prev = cur;
  }
  const seen = scores.filter(v => v !== null),
    worst = Math.max(0, ...seen);
  if (worst >= LIMIT || !seen.length) failed++;
  console.log(
    `${worst < LIMIT && seen.length ? 'PASS' : 'FAIL'} ${name.padEnd(8)} worst ${worst.toFixed(1)}% (${seen.length} of ${steps} steps compared) | ` +
      `${scores.map(v => (v === null ? '-' : v.toFixed(1))).join(' ')} | worlds ${depths[0]} to ${depths.at(-1)}`,
  );
}

const zoom = async d => {
  await p.evaluate(d => __art.zoomAt(d, innerWidth / 2, innerHeight / 2), d);
  await poke(p);
};
await run('in', 34, () => zoom(0.6)); // straight into whatever is in the middle, plain colour included
await run('out', 16, () => zoom(-0.6)); // past the first world, into ones made on the way
await run('outback', 18, i => zoom(i < 9 ? -0.6 : 0.6));
await run('dive', 26, async () => {
  await p.evaluate(() => __art.setDive(true));
  await p.waitForTimeout(1300);
  await p.evaluate(() => __art.setDive(false));
});
await run('pan', 14, async i => {
  await p.evaluate(i => __art.move(i % 2 ? -260 : -180, i % 3 ? -120 : 90), i);
  await poke(p);
});
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
await browser.close();
process.exitCode = failed ? 1 : 0;
