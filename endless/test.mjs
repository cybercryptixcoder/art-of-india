// Opens both pages in a real browser and uses them the way a person would.
//     node endless/build.mjs && node endless/test.mjs            (or name one: node endless/test.mjs one-rule)
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../tests/lib.mjs';
import { engine } from './build.mjs';

const OUT = fileURLToPath(new URL('../tests/out/', import.meta.url));
mkdirSync(OUT, { recursive: true });
let bad = 0;
const say = (ok, what, detail = '') => {
  if (!ok) bad++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ': ' + detail : ''}`);
};
const raw = async (img, f = x => x) => (await f(sharp(img).removeAlpha()).raw().toBuffer({ resolveWithObject: true })).data;
/** Average difference between two pictures of the same size, 0 to 255. */
const apart = (a, b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length;
/** How much there is to see: [spread of colours, share of the largest single colour]. */
const variety = async img => {
  const d = await raw(img, s => s.resize(200, 130, { fit: 'fill', kernel: 'nearest' })),
    n = {};
  for (let i = 0; i < d.length; i += 3) {
    const k = [d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join();
    n[k] = (n[k] || 0) + 1;
  }
  const { channels } = await sharp(img).stats();
  return [channels.slice(0, 3).reduce((t, c) => t + c.stdev, 0) / 3, Math.max(...Object.values(n)) / (d.length / 3)];
};

const browser = await launch();
const only = process.env.ONLY; // ONLY=engine skips the page
const wanted = process.argv.slice(2).filter(a => !a.startsWith('-'));
for (const name of wanted.length ? wanted : ['one-rule', 'every-shape']) {
  console.log('\n' + name);

  // ---- 1. The engine alone: does it matter which shape it starts from? ----
  {
    const page = await browser.newPage();
    page.on('pageerror', e => say(false, 'script error', e.message));
    await page.setContent('<body></body>');
    const r = await page.evaluate(src => {
      (0, eval)(src.replace(/^const /gm, 'var '));
      const paint = painter(WORLD),
        way = traveller(WORLD),
        W = 420,
        H = 300,
        box = { x: 0, y: 0, w: W, h: H };
      const draw = (p, T) => {
        const g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
        paint(g, { id: p.id, look: p.look, T, left: -W / 2, top: H / 2, k: 1, W, H });
        return g.getImageData(0, 0, W, H).data;
      };
      const zoomed = (T, f, x, y) => ({ ...T, x: x + (T.x - x) * f, y: y + (T.y - y) * f, s: T.s * f });
      let worst = 0,
        places = 0,
        far = 0;
      for (let dive = 1; dive <= 6; dive++) {
        let [p, T] = way.enclosing(way.first(), { x: 0, y: -150, s: 3, a: 0, m: 1 }, box);
        const d = way.diver(p, T, dive);
        for (let i = 0; i < 240; i++) {
          T = zoomed(T, 1.25, ...d.goal(p, T));
          [p, T] = way.enclosing(p, T, box);
          if (i % 12) continue;
          // paint it from the shape that fills the screen, and again from shapes further and further out
          const a = draw(p, T);
          let q = p,
            U = T;
          while (U.s / T.s < 1e6) [q, U] = way.outward(q, U);
          const b = draw(q, U);
          let n = 0;
          for (let j = 0; j < a.length; j += 4)
            if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]) > 24) n++;
          worst = Math.max(worst, n / (a.length / 4));
          far = Math.max(far, U.s / T.s);
          places++;
        }
      }
      // in 3000 steps, and back out by the same steps
      let [p, T] = way.enclosing(way.first(), { x: 0, y: -150, s: 3, a: 0, m: 1 }, box);
      const from = { ...T },
        id = p.id,
        d = way.diver(p, T, 3),
        steps = [];
      let deep = 0;
      for (let i = 0; i < 3000; i++) {
        const at = d.goal(p, T);
        steps.push(at);
        [p, T] = way.enclosing(p, zoomed(T, 1.25, ...at), box);
        deep += Math.log10(1.25);
      }
      for (const at of steps.reverse()) [p, T] = way.enclosing(p, zoomed(T, 1 / 1.25, ...at), box);
      const miss = Math.hypot(T.x - from.x, T.y - from.y) + 50 * Math.abs(T.s - from.s);
      return { worst, places, far, deep, miss, same: p.id === id };
    }, engine(name));
    say(
      r.worst < 0.002,
      `painted from the nearest shape or from one up to ${r.far.toExponential(0)} times larger, it is the same picture`,
      `${r.places} places, at most ${(r.worst * 100).toFixed(2)}% of pixels differ`,
    );
    say(
      r.same && r.miss < 0.5,
      `in by 10^${Math.round(r.deep)} times and back out by the same steps ends where it began`,
      `${r.miss.toExponential(1)} pixels off`,
    );
    await page.close();
  }

  // ---- Is it still the same drawing as the mockup? ----
  {
    const html = readFileSync(new URL(`../mockups/${name}/out/index.html`, import.meta.url), 'utf8'),
      old = html.match(/<script id="engine"[^>]*>([^]*?)<\/script>/)[1],
      page = await browser.newPage(),
      // all inside the peacock's outline: outside it the mockup has paper, and here there is a bigger peacock
      views = [
        [-26, 40, 52],
        [-13, 50, 26],
        [-8, 15, 16],
        [-3.5, 58, 7],
      ];
    // both three times finer and then shrunk, so that the finest details count for what they are
    const paintAll = (setup, one) =>
      page.evaluate(
        ([setup, one, views]) =>
          (0, eval)(`(() => { ${setup}; return ${JSON.stringify(views)}.map(v => {
            const c = Object.assign(document.createElement('canvas'), { width: 2700, height: 1800 }), g = c.getContext('2d', { willReadFrequently: true });
            (${one})(g, v);
            return c.toDataURL().split(',')[1];
          }); })()`),
        [setup, one, views],
      );
    const A = await paintAll(
        old +
          (name === 'one-rule'
            ? ';const paint = painter(read(), PALETTES, INK)'
            : ';const paint = painter(shapes(), COPIES, PALETTES, INK)'),
        '(g, v) => paint(g, 2700, 1800, v, { small: 0.8 })',
      ),
      B = await paintAll(
        engine(name) + ';const paint = painter(WORLD)',
        '(g, [l, b, w]) => paint(g, { id: WORLD.whole.id, look: WORLD.whole.looks[0], T: HERE, left: l, top: b + (w * 600) / 900, k: 2700 / w, W: 2700, H: 1800 })',
      );
    const shrunk = async s => raw(await sharp(Buffer.from(s, 'base64')).resize(900, 600).png().toBuffer(), s => s.blur(3));
    let worst = 0;
    for (let i = 0; i < A.length; i++) worst = Math.max(worst, apart(await shrunk(A[i]), await shrunk(B[i])));
    say(
      worst < 2.5,
      'it is the same drawing as the mockup',
      `average difference at most ${worst.toFixed(1)} of 255 (finest details)`,
    );
    await page.close();
  }

  if (only === 'engine') continue;

  // ---- 2. The page ----
  const page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const settle = async (max = 25000) => {
    const t = Date.now();
    do await page.waitForTimeout(60);
    while (!(await page.evaluate(() => window.art?.done)) && Date.now() - t < max);
  };
  const shot = () => page.screenshot({ clip: { x: 0, y: 0, width: 1100, height: 600 } }); // without the buttons
  const depth = () => page.evaluate(() => art.depth);
  const t0 = Date.now();
  await page.goto(new URL(`dist/${name}.html`, import.meta.url).href);
  await page.waitForFunction(() => window.art?.pictures.length, {}, { timeout: 20000 });
  console.log(`       first picture after ${Date.now() - t0} ms`);
  await settle();
  const begin = await shot();
  await sharp(begin).toFile(OUT + `endless-${name}-start.png`);

  // zooming changes scale and nothing else
  {
    let worst = 0,
      off = 0;
    for (let i = 0; i < 6; i++) {
      const a = await shot(),
        f = 1.6;
      await page.evaluate(f => art.zoom(1.0000001, 0, 60) || art.zoom(f, 0, 60), f);
      const spot = await page.evaluate(() => art.spot);
      await settle();
      const b = await shot();
      // shrink the second picture back and lay it over the first
      const w = Math.round(1100 / f),
        h = Math.round(600 / f),
        x = Math.round(550 + spot[0] - (550 + spot[0]) / f),
        y = Math.round(360 - spot[1] - (360 - spot[1]) / f);
      const small = await sharp(b).resize(w, h, { fit: 'fill' }).png().toBuffer(),
        at = async (dx, dy) =>
          apart(
            await raw(a, s => s.extract({ left: x + 4 + dx, top: y + 4 + dy, width: w - 8, height: h - 8 }).blur(3)),
            await raw(small, s => s.extract({ left: 4, top: 4, width: w - 8, height: h - 8 }).blur(3)),
          );
      const here = await at(0, 0),
        beside = await Promise.all([at(2, 0), at(-2, 0), at(0, 2), at(0, -2)]);
      worst = Math.max(worst, here);
      if (beside.some(d => d < here)) off++; // it would fit better two pixels further on: then something moved that should not
    }
    say(
      worst < 6 && !off,
      'zooming changes scale and nothing else',
      `shrunk back it lies exactly on the picture before; average difference at most ${worst.toFixed(1)} of 255 (finest details)`,
    );
  }

  // the mouse wheel, at random spots, for a long way
  {
    let seed = 5,
      dull = 0,
      plain = 0,
      n = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(80 + rnd() * 940, 60 + rnd() * 540);
      for (let j = 0; j < 6; j++) await page.mouse.wheel(0, -160), await page.waitForTimeout(25);
      await settle();
      const [spread, most] = await variety(await shot());
      if (spread < 12) dull++;
      plain = Math.max(plain, most);
      n++;
      if (i % 10 === 9) await sharp(await shot()).toFile(OUT + `endless-${name}-wheel-${i}.png`);
    }
    const d = await depth();
    say(
      d > 50 && !dull,
      `mouse wheel to 10^${Math.round(d * 0.30103)} times, at ${n} random spots: always something to see`,
      `${dull} empty views; plainest view ${(plain * 100).toFixed(0)}% one colour`,
    );
  }

  // plus and minus buttons, keys
  {
    let a = await depth();
    await page.click('#in');
    await settle();
    let b = await depth();
    say(Math.abs(b - a - 1) < 0.01, 'the + button doubles the size', (b - a).toFixed(3));
    await page.click('#out');
    await page.click('#out');
    await settle();
    a = await depth();
    say(Math.abs(a - b + 2) < 0.01, 'the - button halves it, twice if pressed twice', (a - b).toFixed(3));
    await page.keyboard.press('+');
    await settle();
    say(Math.abs((await depth()) - a - 1) < 0.01, 'the + key');
    const T = await page.evaluate(() => art.trace);
    await page.keyboard.press('ArrowRight');
    await settle();
    const U = await page.evaluate(() => art.trace);
    say(U.x < T.x - 40, 'the arrow keys', `${Math.round(U.x - T.x)} pixels`);
  }

  // dragging, letting go while moving, double click
  {
    const T = await page.evaluate(() => art.trace);
    await page.mouse.move(500, 300);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(500 + i * 12, 300 + i * 6), await page.waitForTimeout(16);
    await page.waitForTimeout(150);
    await page.mouse.up();
    await settle();
    const U = await page.evaluate(() => art.trace);
    say(
      Math.hypot(U.x - T.x - 120, U.y - T.y + 60) < 1,
      'dragging moves the picture exactly with the pointer',
      `${(U.x - T.x).toFixed(1)}, ${(T.y - U.y).toFixed(1)}`,
    );
    await page.mouse.move(500, 300);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(500 - i * 20, 300), await page.waitForTimeout(12);
    await page.mouse.up();
    await settle();
    const V = await page.evaluate(() => art.trace);
    say(V.x - U.x < -200, 'letting go while moving lets it glide on', `${Math.round(V.x - U.x)} pixels`);
    const d = await depth();
    await page.mouse.dblclick(400, 260);
    await settle();
    say((await depth()) - d > 1.5, 'double click zooms in', ((await depth()) - d).toFixed(2));
  }

  // the dive: is the screen always covered, and does it run smoothly?
  {
    await page.click('#home');
    await settle();
    await page.click('#dive');
    const r = await page.evaluate(
      seconds =>
        new Promise(done => {
          const t0 = performance.now(),
            gaps = [];
          let last = t0,
            bare = 0,
            n = 0,
            q = 0;
          const tick = now => {
            gaps.push(now - last);
            last = now;
            n++;
            const s = art.sharpness;
            if (!s) bare++;
            q += s;
            if (now - t0 < seconds * 1000) requestAnimationFrame(tick);
            else
              done({
                n,
                bare,
                q: q / n,
                mid: gaps.sort((a, b) => a - b)[gaps.length >> 1],
                slow: gaps[Math.floor(gaps.length * 0.98)],
                depth: art.depth,
              });
          };
          requestAnimationFrame(tick);
        }),
      +(process.env.DIVE_SECONDS || 40),
    );
    await page.click('#dive');
    say(
      !r.bare,
      `dive: ${r.n} frames, the screen was always covered`,
      `${r.bare} bare; ${r.mid.toFixed(0)} ms a frame, ${r.slow.toFixed(0)} at the slow end; sharpness while moving ${(r.q * 100).toFixed(0)}% on average; reached ${Math.round(2 ** r.depth).toLocaleString('en')} times`,
    );
    await settle();
    const d = await depth();
    await page.waitForTimeout(500);
    say((await depth()) === d, 'Pause stops it');
    await sharp(await shot()).toFile(OUT + `endless-${name}-dive.png`);
  }

  // home, from far and from near
  {
    await page.click('#home');
    await settle();
    say(
      (await depth()) === 0 && apart(await raw(begin), await raw(await shot())) < 0.02,
      'Home from far away: exactly the first picture again',
    );
    for (let i = 0; i < 3; i++) await page.click('#in');
    await settle();
    await page.click('#home');
    await settle();
    say(
      (await depth()) === 0 && apart(await raw(begin), await raw(await shot())) < 0.02,
      'Home from nearby: exactly the first picture again',
    );
  }

  // out and out
  {
    let bare = 0,
      dull = 0;
    await page.mouse.move(550, 330);
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 6; j++) {
        await page.mouse.wheel(0, 160);
        await page.waitForTimeout(25);
        if (!(await page.evaluate(() => art.sharpness))) bare++;
      }
      await settle();
      if ((await variety(await shot()))[0] < 12) dull++;
    }
    const d = await depth();
    say(
      d < -40 && !dull && !bare,
      `zooming out to 10^${Math.round(-d * 0.30103)} times: always something to see`,
      `${dull} empty views, ${bare} of 144 checks found the edge of a picture`,
    );
    await sharp(await shot()).toFile(OUT + `endless-${name}-out.png`);
  }
  say(!errors.length, 'no script errors', errors.slice(0, 3).join(' | '));
  await page.close();

  // ---- With the strict rules of a host that allows no eval and nothing from outside ----
  {
    const rules = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:">`,
      html = readFileSync(new URL(`dist/${name}.html`, import.meta.url), 'utf8').replace('<meta charset="utf-8">', '$&' + rules),
      strict = await browser.newPage({ viewport: { width: 760, height: 820 } }),
      errs = [];
    strict.on('pageerror', e => errs.push(e.message));
    strict.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await strict.route('https://strict.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
    await strict.goto('https://strict.test/');
    await strict.waitForFunction(() => window.art?.done, {}, { timeout: 25000 }).catch(() => errs.push('never finished'));
    const [spread] = await variety(await strict.screenshot());
    say(!errs.length && spread > 30, 'works where eval and outside files are forbidden', errs.slice(0, 2).join(' | '));
    await strict.close();
  }

  // ---- 3. A phone: two fingers ----
  {
    const context = await browser.newContext({
        viewport: { width: 390, height: 780 },
        deviceScaleFactor: 3,
        hasTouch: true,
        isMobile: true,
      }),
      phone = await context.newPage(),
      errs = [];
    phone.on('pageerror', e => errs.push(e.message));
    await phone.goto(new URL(`dist/${name}.html`, import.meta.url).href);
    await phone.waitForFunction(() => window.art?.done, {}, { timeout: 25000 });
    const cdp = await context.newCDPSession(phone),
      touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [
      [170, 380],
      [220, 380],
    ]);
    for (let i = 1; i <= 15; i++)
      await touch('touchMove', [
        [170 - i * 7, 380],
        [220 + i * 7, 380],
      ]),
        await phone.waitForTimeout(20);
    await touch('touchEnd', []);
    await phone.waitForFunction(() => window.art.done, {}, { timeout: 25000 });
    const d = await phone.evaluate(() => art.depth),
      fits = await phone.evaluate(() => {
        const b = document.querySelector('.bar').getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
      });
    say(
      Math.abs(d - Math.log2(260 / 50)) < 0.15,
      'phone: pinching zooms as much as the fingers move apart',
      `${(2 ** d).toFixed(2)} times for 5.20`,
    );
    say(fits && !errs.length, 'phone: the buttons fit, no errors', errs.join(' | '));
    await phone.screenshot({ path: OUT + `endless-${name}-phone.png` });
    await context.close();
  }
}
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nAll fine.');
process.exitCode = bad ? 1 : 0;
