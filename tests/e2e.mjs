// Uses the finished page the way a person would, in a real browser, and checks what is on screen.
// Run: npm run test:e2e      Shorter dive: DIVE_SECONDS=30 npm run test:e2e
import { launch, settle, black, colours, state, poke, hideControls, changed, small, sharp, PAGE, OUT } from './lib.mjs';

const DIVE_SECONDS = +(process.env.DIVE_SECONDS || 180);
let failed = 0;
const ok = (name, pass, note = '') => {
  if (!pass) failed++;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${note !== '' ? `  (${note})` : ''}`);
};
const browser = await launch();
const errors = [];
const open = async (options = {}, before) => {
  const ctx = await browser.newContext({ viewport: { width: 595, height: 668 }, deviceScaleFactor: 2, ...options });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  if (before) await page.addInitScript(before);
  await page.goto(PAGE);
  await settle(page);
  return page;
};
let p, a, s;

// ---- Controls ----
p = await open();
s = await state(p);
ok(
  'opens and paints',
  (await colours(p)) > 30 && (await black(p)) === 0,
  'renderer ' + (await p.evaluate(() => __art.Screen.kind)),
);

a = s;
await p.click('#in');
await p.waitForTimeout(900);
s = await state(p);
ok('+ zooms in', s.z > a.z + 0.3, (s.z - a.z).toFixed(2));

a = s;
await p.click('#out');
await p.waitForTimeout(900);
s = await state(p);
ok('- zooms out', s.z < a.z - 0.3);

a = s;
const box = await p.locator('#in').boundingBox();
await p.mouse.move(box.x + 20, box.y + 20);
await p.mouse.down();
await p.waitForTimeout(1400);
await p.mouse.up();
await p.waitForTimeout(700);
s = await state(p);
ok('hold + keeps going', s.z > a.z + 1, (s.z - a.z).toFixed(2));

a = s;
await p.mouse.move(300, 300);
await p.mouse.down();
for (let i = 0; i < 10; i++) await p.mouse.move(300 - i * 15, 300);
await p.mouse.up();
await p.waitForTimeout(500);
s = await state(p);
ok('drag moves', s.x > a.x);

a = s;
await p.keyboard.down('ArrowDown');
await p.waitForTimeout(500);
await p.keyboard.up('ArrowDown');
s = await state(p);
ok('arrow key moves', s.y > a.y);

a = await state(p);
await p.keyboard.down('+');
await p.waitForTimeout(700);
await p.keyboard.up('+');
await p.waitForTimeout(500);
s = await state(p);
ok('+ key zooms', s.z > a.z + 0.3);

const wheel = o =>
  p.evaluate(
    o =>
      document
        .getElementById('view')
        .dispatchEvent(new WheelEvent('wheel', { clientX: 300, clientY: 300, cancelable: true, ...o })),
    o,
  );
await p.waitForTimeout(800);
a = await state(p);
for (let i = 0; i < 8; i++) {
  await wheel({ deltaX: 12, deltaY: 0 });
  await p.waitForTimeout(16);
}
s = await state(p);
ok('two-finger scroll moves, not zooms', s.x !== a.x && Math.abs(s.z - a.z) < 0.02);

await p.waitForTimeout(400);
a = await state(p);
for (let i = 0; i < 10; i++) {
  await wheel({ ctrlKey: true, deltaY: -8 });
  await p.waitForTimeout(16);
}
await p.waitForTimeout(2500);
s = await state(p);
ok('trackpad pinch zooms', s.z > a.z + 0.5, (s.z - a.z).toFixed(2));

// ---- A hard flick must not throw you far away ----
p = await open({ viewport: { width: 1337, height: 713 }, deviceScaleFactor: 1 });
const place = () => p.evaluate(() => __art.cam.x * __art.unit());
a = await place();
await p.mouse.move(1000, 300);
await p.mouse.down();
await p.mouse.move(632, 300, { steps: 2 });
await p.mouse.up();
await p.waitForTimeout(2500);
{
  const d = Math.round((await place()) - a);
  ok('a hard flick stays within one screen', d > 368 && d < 1337, `368 px flick moved ${d} px`);
}

// ---- Stepping inside, diving, a new world ----
p = await open();
await p.mouse.dblclick(300, 250);
await p.waitForTimeout(2500);
await settle(p);
s = await state(p);
ok('double-click steps inside', s.depth === '1 world in', s.depth);
ok('  no black after', (await black(p)) === 0);
await p.keyboard.press(' ');
await p.waitForTimeout(400);
ok('space starts the dive', (await state(p)).dive === 'Pause');
await p.keyboard.press(' ');
ok('space pauses it', (await state(p)).dive === 'Dive');

const thumb = async () =>
  sharp(await p.screenshot())
    .resize(8, 8)
    .raw()
    .toBuffer();
const before = await thumb();
await p.click('#new');
await p.waitForTimeout(150);
ok('New world: no black during change', (await black(p)) === 0);
await p.waitForTimeout(3500);
await settle(p);
ok(
  'New world: different picture, cover removed',
  !before.equals(await thumb()) && (await p.evaluate(() => !document.querySelector('.snap'))),
);

// ---- Resizing ----
await p.evaluate(() => {
  window.blanks = 0;
  new ResizeObserver(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    const g = c.getContext('2d');
    g.drawImage(document.getElementById('view'), 100, 100, 400, 400, 0, 0, 4, 4);
    const d = g.getImageData(0, 0, 4, 4).data;
    for (let i = 0; i < 64; i += 4) if (!(d[i] + d[i + 1] + d[i + 2])) window.blanks++;
  }).observe(document.documentElement);
});
let dark = 0;
for (let w = 560; w < 900; w += 20) {
  await p.setViewportSize({ width: w, height: 668 });
  await p.waitForTimeout(40);
  if (w % 60 === 20) dark += await black(p);
}
ok('resizing the panel never shows black', dark === 0 && (await p.evaluate(() => window.blanks)) === 0);
await p.setViewportSize({ width: 595, height: 668 });
await settle(p);

// ---- The graphics chip fails in the middle of a dive ----
await p.click('#dive');
await p.waitForTimeout(2500);
await p.evaluate(() => __art.Screen.lose());
await p.waitForTimeout(250);
ok('graphics crash: paper shown, not black', (await black(p)) === 0);
await p.waitForTimeout(6000);
ok(
  'graphics crash: picture comes back, dive continues',
  (await colours(p)) > 30 && (await black(p)) === 0 && (await state(p)).dive === 'Pause',
);
await p.evaluate(() => __art.Screen.lose());
await p.waitForTimeout(6000);
ok(
  'second crash: recovers at lighter setting',
  (await colours(p)) > 30 && (await black(p)) === 0,
  'pixels ' + (await state(p)).size.slice(0, 2).join('x'),
);

// ---- A long dive ----
p = await open();
await p.click('#dive');
{
  const t0 = Date.now();
  let blackSum = 0,
    flat = 0,
    most = 0,
    shots = 0;
  while (Date.now() - t0 < DIVE_SECONDS * 1000) {
    await p.waitForTimeout(2500);
    blackSum += await black(p);
    if ((await colours(p)) < 25) flat++;
    most = Math.max(most, (await state(p)).tiles);
    shots++;
  }
  s = await state(p);
  ok(`${DIVE_SECONDS} s dive: no black, no blank frames`, blackSum === 0 && flat === 0, `${shots} frames, reached ${s.depth}`);
  ok(
    `${DIVE_SECONDS} s dive: tile memory stays capped`,
    most <= s.size[3],
    `${most} tiles, ${Math.round((most * 4 * s.size[2][0] ** 2) / 1e6)} MB at most`,
  );
  ok('  background painters still alive', s.size[4] >= 2, s.size[4] + ' workers');
}

// ---- 60 worlds down and back up again ----
p = await open();
await hideControls(p);
const home = await p.screenshot({ path: OUT + '/home.png' });
const reached = await p.evaluate(() => {
  const A = __art,
    C = A.cam;
  window.home = { x: C.x, y: C.y }; // carried along through every world on the way
  window.homeZ = A.Z();
  A.carry.add(window.home);
  A.setDive(true);
  for (let i = 0; i < 9000 && C.N.depth < 60; i++) A.stepDive(0.1);
  A.setDive(false);
  return C.N.depth;
});
await settle(p);
ok('60 worlds deep, still a full picture', reached === 60 && (await colours(p)) > 25 && (await black(p)) === 0);
await p.screenshot({ path: OUT + '/deep.png' });
const off = await p.evaluate(() => {
  const A = __art,
    C = A.cam,
    h = window.home;
  for (let n = 0; A.Z() > window.homeZ + 1e-6 && n < 4000; n++) {
    A.zoomAt(Math.max(-0.5, window.homeZ - A.Z()), innerWidth / 2, innerHeight / 2);
    const u = A.unit(),
      dx = (h.x - C.x) * u,
      dy = (h.y - C.y) * u,
      m = Math.hypot(dx, dy);
    if (m < 1e7 && m > 1) A.move(-dx * Math.min(1, 300 / m), -dy * Math.min(1, 300 / m));
  }
  return Math.hypot(h.x - C.x, h.y - C.y) * A.unit();
});
await poke(p);
await settle(p);
{
  const back = await p.screenshot({ path: OUT + '/back.png' }),
    shrink = b => sharp(b).resize(150, 168).removeAlpha().raw().toBuffer(),
    A = await shrink(home),
    B = await shrink(back);
  let most = 0;
  for (let i = 0; i < A.length; i++) most = Math.max(most, Math.abs(A[i] - B[i]));
  ok('climbs back to the identical picture', most < 40, `off by ${off.toFixed(3)} px, largest colour difference ${most} of 255`);
}

// ---- The zoom is real: enlarge one frame and it must match the next ----
p = await open({ viewport: { width: 735, height: 825 }, deviceScaleFactor: 1 });
await hideControls(p);
await p.evaluate(() => {
  // start on the belly of a big fish
  const c = __art.cam;
  for (let r = 2, hit = null; r < 60 && !hit; r += 4) {
    eachPatch(c.N, c.x - r, c.y - r, c.x + r, c.y + r, (P, X, Y) => {
      for (const o of P.items)
        if (o.k === 'fish' && o.w === 3)
          hit = [X + o.x + (o.flip ? 3 - o.meta.spot[0] : o.meta.spot[0]), Y + o.y + o.meta.spot[1]];
    });
    if (hit) [c.x, c.y, c.z] = [...hit, 0.9];
  }
});
const zoom = async d => {
  await p.evaluate(d => __art.zoomAt(d, innerWidth / 2, innerHeight / 2), d);
  await poke(p);
  await settle(p);
};
await zoom(0);
{
  let prev = await p.screenshot(),
    worst = 0;
  const k = Math.cbrt(7) ** 0.5,
    w = Math.round(735 / k),
    h = Math.round(825 / k);
  for (let n = 0; n < 14; n++) {
    await zoom(0.5);
    const cur = await p.screenshot(),
      middle = sharp(prev).extract({ left: Math.round((735 - w) / 2), top: Math.round((825 - h) / 2), width: w, height: h });
    worst = Math.max(worst, await changed(await small(middle, 184, 206), await small(sharp(cur), 184, 206)));
    prev = cur;
  }
  ok('zoom is real: every step is the last one, enlarged', worst < 3, `worst step changed ${worst.toFixed(2)}% of the picture`);
}

// ---- Bare ground right beside a figure (this used to crash the painters) ----
{
  let stuck = 0;
  for (let k = 0; k < 8; k++) {
    await p.evaluate(k => {
      const A = __art,
        c = A.cam;
      A.setSeed(39599 + k);
      let hit = null,
        m = 0;
      eachPatch(c.N, c.x - 5, c.y - 5, c.x + 5, c.y + 5, (P, X, Y) => {
        for (const o of P.items) if (!hit && o.meta.belly.length && m++ === k) hit = [X + o.x - 0.04, Y + o.y + o.h / 2];
      });
      [c.x, c.y] = hit;
      A.zoomAt(7.4 - c.z, innerWidth / 2, innerHeight / 2);
    }, k);
    await poke(p);
    await settle(p, 12000);
    const left = await p.evaluate(() => [__art.queue.length + __art.busy, __art.size[4]]);
    if (left[0] || left[1] < 2) stuck++;
  }
  ok('zooming in beside a figure keeps painting', stuck === 0, `${8 - stuck} of 8 places`);
}

// ---- Weaker browsers and phones ----
p = await open({}, () => {
  const real = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return /webgl/.test(type) ? null : real.call(this, type, ...rest);
  };
});
ok('works without WebGL', (await colours(p)) > 30 && (await black(p)) === 0, await p.evaluate(() => __art.Screen.kind));
await p.click('#dive');
await p.waitForTimeout(5000);
ok('  and dives', (await black(p)) === 0 && (await state(p)).z > 0.8);

p = await open({}, () => {
  window.Worker = class {
    constructor() {
      throw new Error('blocked');
    }
  };
});
ok('works without background workers', (await colours(p)) > 30 && (await black(p)) === 0);

p = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
ok('phone size paints', (await colours(p)) > 30 && (await black(p)) === 0);
await p.touchscreen.tap(195, 300);
await p.waitForTimeout(90);
await p.touchscreen.tap(195, 300);
await p.waitForTimeout(3500);
ok('phone double-tap steps inside', (await state(p)).depth === '1 world in');
ok('phone: nothing wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

ok('no script errors anywhere', !errors.length, [...new Set(errors)].join(' / '));
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
await browser.close();
process.exitCode = failed ? 1 : 0;
