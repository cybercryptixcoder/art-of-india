// Builds the site, serves it with its real headers, and uses it the way a person would, in a real browser.
//     node test.mjs                                          everything, about 20 minutes
//     node test.mjs front | make | site | page | phone | tour | engine      one part;   ONLY=gond,wall for some art forms
//     BROWSER=webkit (the engine of Safari) or firefox       another browser: npx playwright install webkit firefox
//     URL=https://...                                        a site that is already up, instead of dist/
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARTS } from './arts.mjs';
import { SITE, build, data, engine } from './build.mjs';
import { serve } from './serve.mjs';
import { BROWSER, launch, sharp } from './tools.mjs';

const OUT = fileURLToPath(new URL('shots/', import.meta.url)),
  host = process.env.URL ? { url: process.env.URL, close() {} } : await serve(fileURLToPath(await build())),
  PAGE = host.url,
  VIEW = PAGE + 'view'; // where the pictures are live. PAGE itself is the front page
mkdirSync(OUT, { recursive: true });
let bad = 0;
const say = (ok, what, detail = '') => {
  if (!ok) bad++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ': ' + detail : ''}`);
};
const parts = process.argv.slice(2).filter(a => !a.startsWith('-')),
  part = name => !parts.length || parts.includes(name),
  arts = ARTS.filter(a => !process.env.ONLY || process.env.ONLY.split(',').includes(a.id));
const raw = async (img, f = x => x) => (await f(sharp(img).removeAlpha()).raw().toBuffer({ resolveWithObject: true })).data;
/** Average difference between two pictures of the same size, 0 to 255. */
const apart = (a, b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length;
/** How much there is to see: the spread of the colours. */
const spread = async img => (await sharp(img).stats()).channels.slice(0, 3).reduce((t, c) => t + c.stdev, 0) / 3;
const browser = await launch();

if (part('engine')) {
  console.log('\nThe engine, on every art form');
  const page = await browser.newPage();
  page.on('pageerror', e => say(false, 'script error', e.message));
  await page.setContent('<body></body>');
  await page.evaluate(src => void (0, eval)(src.replace(/^const /gm, 'var ')), engine);
  for (const a of arts)
    for (const style of [a.style || 'painted', a.style ? 'painted' : 'carved', 'drawn']) {
      const r = await page.evaluate(
        ([text, style]) => {
          const w = world(dress(JSON.parse(text), style, 0)),
            paint = painter(w),
            way = traveller(w),
            W = 420,
            H = 300,
            box = { x: 0, y: 0, w: W, h: H };
          const draw = (p, T) => {
            const g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
            paint(g, { id: p.id, look: p.look, T, e: way.height(p), left: -W / 2, top: H / 2, k: 1, W, H });
            return g.getImageData(0, 0, W, H).data;
          };
          const zoomed = (T, f, x, y) => ({ ...T, x: x + (T.x - x) * f, y: y + (T.y - y) * f, s: T.s * f }),
            begin = { x: 0, y: -150, s: 3, a: 0, m: 1 };
          let worst = 0,
            places = 0,
            blank = 0,
            ms = 0;
          for (let dive = 1; dive <= 3; dive++) {
            let [p, T] = way.enclosing(way.first(), begin, box);
            const d = way.diver(p, T, dive);
            for (let i = 0; i < 200; i++) {
              T = zoomed(T, 1.25, ...d.goal(p, T));
              [p, T] = way.enclosing(p, T, box);
              if (i % 14) continue;
              const t = performance.now(),
                a = draw(p, T);
              ms = Math.max(ms, performance.now() - t);
              let q = p,
                U = T;
              while (U.s / T.s < 1e6) [q, U] = way.outward(q, U);
              const b = draw(q, U);
              let n = 0,
                same = 0;
              for (let j = 0; j < a.length; j += 4) {
                if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]) > 30) n++;
                if (a[j] === a[0] && a[j + 1] === a[1] && a[j + 2] === a[2]) same++;
              }
              worst = Math.max(worst, n / (a.length / 4));
              if (same > (a.length / 4) * 0.995) blank++;
              places++;
            }
          }
          // a long way in, and back out by the same steps
          let [p, T] = way.enclosing(way.first(), begin, box);
          const from = { ...T },
            id = p.id,
            d = way.diver(p, T, 9),
            steps = [];
          for (let i = 0; i < 2000; i++) {
            const at = d.goal(p, T);
            steps.push(at);
            [p, T] = way.enclosing(p, zoomed(T, 1.25, ...at), box);
          }
          for (const at of steps.reverse()) [p, T] = way.enclosing(p, zoomed(T, 1 / 1.25, ...at), box);
          return {
            worst,
            places,
            blank,
            ms,
            miss: Math.hypot(T.x - from.x, T.y - from.y) + 50 * Math.abs(T.s - from.s),
            same: p.id === id,
          };
        },
        [await data(a.id), style],
      );
      say(
        r.worst < 0.004 && r.same && r.miss < 0.5 && r.blank <= (a.bare ? 3 : 0), // Warli is sparse: it may take a breath
        `${a.name}, ${style}`,
        `painted from the nearest shape or from one a million times larger, at most ${(r.worst * 100).toFixed(2)}% of pixels differ; ` +
          `in by 10^194 and back: ${r.miss.toExponential(0)} pixels off; ${r.blank} empty of ${r.places} places; slowest ${r.ms.toFixed(0)} ms`,
      );
    }
  await page.close();
}

const errors = {
  all: [],
  // a hidden window skips the soft change from one page to the next, and Firefox says so
  push: text => /Skipped ViewTransition/.test(text) || errors.all.push(text),
};
const open = async (size, hash = '', more = {}) => {
  const context = await browser.newContext({ viewport: size, ...more }),
    page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(VIEW + hash);
  await page.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  return page;
};
/** Any page of the site, in a browser of its own. */
const tab = async (path, size, more = {}) => {
  const context = await browser.newContext({ viewport: size, ...more }),
    page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(PAGE + path);
  return page;
};
const settle = async (page, max = 30000) => {
  const t = Date.now();
  do await page.waitForTimeout(60);
  while (!(await page.evaluate(() => window.art?.done)) && Date.now() - t < max);
  return Date.now() - t;
};
const size = { width: 1280, height: 760 },
  middle = { x: 280, y: 0, width: 720, height: 640 }, // the part of the screen without buttons
  shot = page => page.screenshot({ clip: middle }),
  now = page => page.evaluate(() => ({ ...art.chosen, depth: art.depth, id: art.place.id, T: art.T, trace: { ...art.trace } }));

if (part('front'))
  await (await import('./test-front.mjs')).front({ browser, open: tab, PAGE, say, raw, apart, spread, OUT, BROWSER });
if (part('make'))
  await (await import('./test-front.mjs')).make({ browser, open: tab, PAGE, say, raw, apart, spread, OUT, BROWSER });

if (part('site')) {
  console.log('\nThe site itself');
  const get = async path => {
      const r = await fetch(new URL(path, PAGE));
      return { status: r.status, type: r.headers.get('content-type'), head: r.headers, text: await r.text() };
    },
    home = await get(''),
    meta = name => home.text.match(RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1] || '';
  say(home.status === 200 && home.type.startsWith('text/html'), 'the page is there');
  const policy = home.head.get('content-security-policy') || '';
  say(
    /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/.test(policy) && home.head.get('x-frame-options') === 'DENY',
    'it is sent with the standard security headers',
  );
  const app = (await get('view')).text.match(/assets\/app\.\w+\.js/)[0],
    script = await get(app);
  say(/immutable/.test(script.head.get('cache-control')), 'browsers may keep the files in assets/');
  say(
    (await get('no/such/page')).status === 404 && /nothing at this address/.test((await get('no/such/page')).text),
    'a wrong address says so',
  );
  say((await get('robots.txt')).text.startsWith('User-agent'), 'robots.txt');
  say(
    home.text.includes(`<title>${SITE.title}</title>`) &&
      meta('description').length > 60 &&
      meta('description').length < 200 &&
      meta('og:title') &&
      meta('og:url') === SITE.url + '/' &&
      meta('og:image') === SITE.url + '/share.jpg' &&
      home.text.includes(`rel="canonical" href="${SITE.url}/"`),
    'title, description and link preview',
  );
  const picture = Buffer.from(await (await fetch(new URL('share.jpg', PAGE))).arrayBuffer()),
    { width, height } = await sharp(picture).metadata();
  say(width === 1200 && height === 630 && picture.length < 6e5, 'the preview picture', `${(picture.length / 1e3).toFixed(0)} KB`);

  // what the first visit costs
  const context = await browser.newContext({ viewport: size }),
    page = await context.newPage(),
    asked = [];
  page.on('request', r => asked.push(r.url()));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(VIEW);
  await page.waitForFunction(() => window.art?.pictures.length, {}, { timeout: 40000 });
  const own = asked.filter(u => u.startsWith('http')),
    shapes = own.filter(u => u.endsWith('.json'));
  say(
    own.every(u => u.startsWith(PAGE)),
    'nothing is asked of anyone else',
  );
  say(shapes.length === 1 && own.length <= 10, 'the first picture needs one drawing only', `${own.length} files`);
  await settle(page);
  await page.waitForTimeout(2200);
  const later = asked.filter(u => u.endsWith('.json')).length;
  say(later === 3, 'then its two neighbours are fetched, ready for a switch', `${later} drawings`);
  const names = await page.evaluate(() =>
    [...document.querySelectorAll('button, [role=radio], canvas, dialog, a')]
      .filter(b => !(b.getAttribute('aria-label') || b.textContent).trim())
      .map(b => b.outerHTML.slice(0, 80)),
  );
  say(!names.length, 'every button has a name for screen readers', names.join(' '));

  // a slow line, and a broken one
  let answer = 'slow';
  await page.route(/kolam\.\w+\.json/, async r => {
    if (answer === 'none') return r.abort();
    await new Promise(done => setTimeout(done, 1800));
    await r.continue();
  });
  const words = () => page.textContent('#note'),
    visit = async id => {
      await page.click('#open');
      await page.click(`[data-art=${id}]`);
    };
  await visit('kolam');
  await page.waitForTimeout(1100);
  say(
    (await words()) === 'Loading Kolam' && (await page.evaluate(() => art.pictures.length > 0)),
    'a slow line: it says so, the old picture stays',
  );
  await page.screenshot({ path: OUT + 'slow.png' });
  await settle(page);
  say((await now(page)).art === 'kolam' && !(await words()) && (await now(page)).depth === 0, 'and then the picture comes');
  const other = await browser.newContext({ viewport: size }),
    lost = await other.newPage();
  await lost.route(/wheel\.\w+\.json/, r => r.abort());
  await lost.goto(VIEW);
  await lost.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  await lost.click('#open');
  await lost.click('[data-art=wheel]');
  await lost
    .waitForFunction(() => /did not load/.test(document.getElementById('note').textContent), {}, { timeout: 9000 })
    .catch(() => {});
  say(
    /Sun wheel did not load/.test(await lost.textContent('#note')) &&
      (await lost.textContent('#name')) === 'Madhubani' &&
      (await lost.evaluate(() => art.done && location.hash.startsWith('#madhubani'))),
    'a broken line: it says so and stays where it was',
  );
  await lost.screenshot({ path: OUT + 'lost.png' });
  await lost.unroute(/wheel\.\w+\.json/);
  await lost.click('#open');
  await lost.click('[data-art=wheel]');
  await settle(lost);
  say(
    (await lost.textContent('#name')) === 'Sun wheel' && (await lost.evaluate(() => art.chosen.art)) === 'wheel',
    'trying again works',
  );
  // quicker than the line: only the last choice counts
  await lost.route(/(kolam|warli)\.\w+\.json/, async r => (await new Promise(done => setTimeout(done, 900)), r.continue()));
  for (const id of ['kolam', 'warli', 'kolam']) await lost.evaluate(id => (location.hash = id), id);
  await lost.click('#colours');
  await lost.click('[data-style=drawn]');
  await settle(lost);
  const end = await now(lost);
  say(
    end.art === 'kolam' && end.start === 1 && end.style === 'drawn' && end.depth === 0,
    'impatient clicks on a slow line: the last choice wins',
  );
  const fresh = await other.newPage();
  await fresh.goto(VIEW + '#kolam/drawn/1');
  await fresh.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  say(apart(await raw(await shot(lost)), await raw(await shot(fresh))) < 0.05, 'and it is the right picture');
  await other.close();
  await context.close();

  // browsers that cannot show it
  const old = await browser.newContext({ viewport: size });
  await old.addInitScript(() => delete window.OffscreenCanvas);
  const relic = await old.newPage();
  await relic.goto(VIEW);
  await relic.waitForTimeout(400);
  say(
    /recent version/.test(await relic.textContent('#note')) &&
      (await relic.isVisible('#note')) &&
      !(await relic.isVisible('.dock')),
    'an old browser is told so, and shows no buttons that cannot work',
  );
  await old.close();
  const none = await browser.newContext({ viewport: size, javaScriptEnabled: false }),
    bare = await none.newPage();
  await bare.goto(VIEW);
  say(await bare.locator('#note').isVisible(), 'without scripts there is a message too');
  await none.close();
}

if (part('page')) {
  console.log('\nEvery button and key');
  const page = await open(size),
    first = await shot(page);
  say((await now(page)).art === 'madhubani', 'opens with Madhubani');
  await page.click('#next');
  await settle(page);
  say(
    (await now(page)).art === 'gond' &&
      (await page.textContent('#name')) === 'Gond' &&
      (await page.title()) === 'Gond · ' + SITE.name,
    'next: Gond, with its own label and title',
  );
  await page.click('#prev');
  await settle(page);
  say(apart(await raw(first), await raw(await shot(page))) < 0.05, 'previous: exactly the first picture again');
  await page.click('#prev');
  await settle(page);
  say((await now(page)).art === 'stepwell', 'previous from the first one: the last one');
  await page.keyboard.press(']');
  await settle(page);
  say((await now(page)).art === 'madhubani', 'the ] key');
  await page.keyboard.press('[');
  await settle(page);
  say((await now(page)).art === 'stepwell', 'the [ key');

  // the gallery
  await page.click('#open');
  say((await page.locator('#rooms button').count()) === ARTS.length, `the gallery shows all ${ARTS.length}`);
  const fine = await page.evaluate(async () => {
    const all = [...document.querySelectorAll('.wall img')];
    for (const i of all) i.scrollIntoView(), await i.decode().catch(() => {}); // they are fetched as they come into view
    document.activeElement.scrollIntoView({ block: 'center' });
    return all.every(i => i.naturalWidth === 260 && Math.abs(i.clientWidth - i.clientHeight) < 1.5);
  });
  say(fine, 'every small picture is there and not stretched');
  say(await page.evaluate(() => document.activeElement.dataset.art === 'stepwell'), 'it opens at the one on the screen');
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'gallery.png' });
  await page.keyboard.press('Escape');
  say(!(await page.evaluate(() => document.getElementById('gallery').open)), 'Escape closes it');
  await page.keyboard.press('g');
  await page.click('#close');
  say(!(await page.evaluate(() => document.getElementById('gallery').open)), 'the G key opens it, the cross closes it');

  // styles and colours change the look and never the place
  await page.click('#open');
  await page.click('[data-art=gond]');
  await settle(page);
  for (let i = 0; i < 9; i++) await page.evaluate(() => art.zoom(1.7, 40, 30));
  await settle(page);
  const a = await now(page),
    looks = [await shot(page)];
  for (const [how, style] of [
    ['[data-style=carved]', 'carved'],
    ['[data-style=drawn]', 'drawn'],
    ['[data-style=painted]', 'painted'],
  ]) {
    await page.click(how);
    await settle(page);
    const b = await now(page),
      img = await shot(page),
      still = Math.hypot(b.T.x - a.T.x, b.T.y - a.T.y) < 1e-6 && b.depth === a.depth && b.id === a.id,
      change = apart(await raw(looks[0]), await raw(img));
    looks.push(img);
    say(
      b.style === style && still && (style === 'painted' ? change < 0.05 : change > 4),
      `${style}: another look, the same place`,
      `average difference ${change.toFixed(1)}`,
    );
    say((await page.getAttribute(how, 'aria-checked')) === 'true', `the ${style} button is marked`);
  }
  await page.focus('[data-style=painted]');
  await page.keyboard.press('ArrowRight');
  await settle(page);
  say((await now(page)).style === 'carved', 'arrow keys choose a style');
  await page.keyboard.press('3');
  await settle(page);
  say((await now(page)).style === 'drawn', 'the 3 key');
  await page.keyboard.press('1');
  await settle(page);
  const n = 4;
  for (let i = 1; i <= n; i++) {
    await (i % 2 ? page.click('#colours') : page.keyboard.press('c'));
    await settle(page);
    const b = await now(page),
      change = apart(await raw(looks[0]), await raw(await shot(page)));
    say(
      b.start === i % n && Math.hypot(b.T.x - a.T.x, b.T.y - a.T.y) < 1e-6 && (i % n ? change > 4 : change < 0.05),
      i % n ? `colours ${i + 1}: other colours, the same place` : 'after all colours, the first again',
      `average difference ${change.toFixed(1)}`,
    );
  }
  // a style that was chosen stays when the art form changes
  await page.click('[data-style=drawn]');
  await page.click('#next');
  await settle(page);
  say((await now(page)).style === 'drawn' && (await now(page)).art === 'warli', 'a chosen style stays for the next art form');

  // zoom, drag, keys
  await page.click('[data-style=painted]');
  await page.keyboard.press('h');
  await settle(page);
  let d = (await now(page)).depth;
  await page.click('#in');
  await settle(page);
  say(Math.abs((await now(page)).depth - d - 1) < 0.01, 'the + button doubles the size');
  await page.click('#out');
  await page.click('#out');
  await settle(page);
  say(Math.abs((await now(page)).depth - d + 1) < 0.01, 'the - button halves it');
  await page.keyboard.press('+');
  await settle(page);
  say(Math.abs((await now(page)).depth - d) < 0.01, 'the + key');
  let t = (await now(page)).trace;
  await page.keyboard.press('ArrowRight');
  await settle(page);
  say((await now(page)).trace.x < t.x - 40, 'the arrow keys move');
  t = (await now(page)).trace;
  await page.mouse.move(600, 300);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(600 + i * 12, 300 + i * 6), await page.waitForTimeout(16);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await settle(page);
  const u = (await now(page)).trace;
  say(Math.hypot(u.x - t.x - 120, u.y - t.y + 60) < 1, 'dragging moves the picture exactly with the pointer');
  d = (await now(page)).depth;
  await page.mouse.dblclick(640, 330);
  await settle(page);
  say((await now(page)).depth - d > 1.5, 'double click zooms in');
  await page.click('#home');
  await settle(page);
  say((await now(page)).depth === 0, 'Home goes back to the start');

  // the wheel of a mouse zooms, two fingers on a trackpad slide
  const apple = await page.context().newPage();
  await apple.addInitScript(() => Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }));
  await apple.goto(VIEW);
  await settle(apple);
  for (const [what, how, zooms] of [
    ['a mouse', { deltaY: -120 }, true],
    ['a mouse, counting in lines', { deltaY: -3, deltaMode: 1 }, true],
    ['a slow mouse on a Mac', { deltaY: -4.000244140625, wheelDeltaY: 12 }, true],
    ['a trackpad', { deltaY: -4, wheelDeltaY: 12 }, false],
    ['a trackpad, sideways', { deltaY: -2, deltaX: 6 }, false],
  ]) {
    if (BROWSER === 'firefox' && what === 'a trackpad') continue; // its made-up events carry other numbers than its real ones
    await apple.waitForTimeout(300); // a new movement
    const x = await now(apple);
    await apple.evaluate(how => {
      const e = new WheelEvent('wheel', { cancelable: true, clientX: 640, clientY: 300, ...how });
      for (let i = 0; i < 4; i++) document.getElementById('view').dispatchEvent(e);
    }, how);
    await settle(apple);
    const y = await now(apple);
    say(
      zooms ? y.depth > x.depth + 0.1 : y.depth === x.depth && y.trace.y !== x.trace.y,
      `${what} ${zooms ? 'zooms' : 'slides'}`,
    );
  }
  await apple.close();

  // the dive hides everything but the picture, until the mouse moves
  await page.keyboard.press(' ');
  await page.waitForTimeout(4200);
  const hidden = await page.evaluate(() => getComputedStyle(document.querySelector('.dock')).opacity);
  await page.mouse.move(640, 300);
  await page.waitForTimeout(900);
  const back = await page.evaluate(() => getComputedStyle(document.querySelector('.dock')).opacity);
  say(+hidden < 0.05 && +back === 1, 'diving hides the buttons, moving the mouse brings them back');
  await page.click('#dive');
  await settle(page);
  d = (await now(page)).depth;
  await page.waitForTimeout(500);
  say(d > 1 && (await now(page)).depth === d, 'Pause stops it', `at ${(2 ** d).toFixed(0)} times`);
  // a switch in the middle of a dive
  await page.click('#dive');
  await page.waitForTimeout(1200);
  await page.click('[data-style=carved]');
  await page.waitForTimeout(1200);
  const on = (await page.textContent('#dive')) === 'Pause';
  await page.click('#next');
  await settle(page);
  say(
    on && (await page.textContent('#dive')) === 'Dive' && (await now(page)).depth === 0,
    'changing the style keeps a dive going, another art form ends it',
  );
  // quick switching
  for (let i = 0; i < 12; i++) await page.click('#next'), await page.waitForTimeout(40);
  await settle(page);
  const q = await now(page),
    one = await shot(page),
    alone = await open(size, `#${q.art}/${q.style}/${q.start}`);
  say(
    apart(await raw(one), await raw(await shot(alone))) < 0.05,
    'twelve quick switches end in the right picture, and its address opens the same one',
    q.art,
  );
  await alone.context().close();
  await page.setViewportSize({ width: 900, height: 620 });
  await settle(page);
  await page.screenshot({ path: OUT + 'medium.png' });
  const clash = await page.evaluate(() => {
    const r = ['.label', '.dock', '.styles'].map(s => document.querySelector(s).getBoundingClientRect());
    return (
      r.some((a, i) => r.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)) ||
      r.some(a => a.left < 0 || a.right > innerWidth)
    );
  });
  say(!clash, 'a smaller window: nothing overlaps');
  await page.context().close();

  // everything in one file, on a host that forbids eval and anything from outside
  const rules = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:">`,
    html = readFileSync(new URL('index.html', await build(true)), 'utf8').replace('<meta charset="utf-8">', '$&' + rules),
    context = await browser.newContext({ viewport: size }),
    strict = await context.newPage(),
    errs = [];
  strict.on('pageerror', e => errs.push(e.message));
  strict.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await strict.route('https://strict.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
  await strict.goto('https://strict.test/');
  await strict.waitForFunction(() => window.art?.done, {}, { timeout: 30000 }).catch(() => errs.push('never finished'));
  await strict.click('#next');
  await settle(strict);
  say(
    !errs.length && (await spread(await shot(strict))) > 20,
    'the one-file version works where eval and outside files are forbidden',
    errs.slice(0, 2).join(' | '),
  );
  await context.close();
}

if (part('tour')) {
  console.log('\nA visit to every art form: switch, zoom, wheel, dive, out');
  const page = await open(size);
  for (const a of arts) {
    await page.evaluate(id => (location.hash = id), a.id === 'madhubani' ? 'madhubani/painted/0' : a.id);
    const ready = await settle(page),
      right = (await now(page)).art === a.id,
      start = await shot(page);
    await page.screenshot({ path: OUT + `${a.id}.png` });
    // zooming changes scale and nothing else: shrink the next picture back and lay it over this one
    let worst = 0,
      off = 0;
    for (let i = 0; i < 4; i++) {
      const one = await shot(page),
        f = 1.6;
      await page.evaluate(f => art.zoom(f, 0, 60), f);
      const spot = await page.evaluate(() => art.spot);
      await settle(page);
      const two = await shot(page),
        cx = size.width / 2 + spot[0] - middle.x,
        cy = size.height / 2 - spot[1],
        w = Math.round(middle.width / f),
        h = Math.round(middle.height / f),
        x = Math.round(cx - cx / f),
        y = Math.round(cy - cy / f),
        small = await sharp(two).resize(w, h, { fit: 'fill' }).png().toBuffer();
      if (Math.hypot(spot[0], spot[1] - 60) > 0.42 * size.height) continue; // the page brings a far-off spot nearer on purpose
      if (x < 0 || y < 0 || x + w > middle.width || y + h > middle.height) continue;
      const at = async (dx, dy) =>
        apart(
          await raw(one, s => s.extract({ left: x + 6 + dx, top: y + 6 + dy, width: w - 12, height: h - 12 }).blur(3)),
          await raw(small, s => s.extract({ left: 6, top: 6, width: w - 12, height: h - 12 }).blur(3)),
        );
      const here = await at(0, 0),
        beside = await Promise.all([at(3, 0), at(-3, 0), at(0, 3), at(0, -3)]);
      worst = Math.max(worst, here);
      if (beside.some(d => d < here)) off++;
    }
    // the wheel, at random spots
    let seed = 7,
      dull = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 8; i++) {
      await page.mouse.move(320 + rnd() * 640, 60 + rnd() * 520);
      for (let j = 0; j < 6; j++) await page.mouse.wheel(0, -160), await page.waitForTimeout(25);
      await settle(page);
      if ((await spread(await shot(page))) < 6) dull++;
    }
    const deep = (await now(page)).depth;
    // the dive
    await page.click('#home');
    await settle(page);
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
            else done({ n, bare, q: q / n, mid: gaps.sort((a, b) => a - b)[gaps.length >> 1], depth: art.depth });
          };
          requestAnimationFrame(tick);
        }),
      +(process.env.DIVE_SECONDS || 12),
    );
    await page.mouse.move(640, 300);
    await page.click('#dive');
    await settle(page);
    const end = await shot(page);
    await sharp(end).toFile(OUT + `${a.id}-dive.png`);
    // out, past the start
    await page.click('#home');
    await settle(page);
    const again = apart(await raw(start), await raw(await shot(page)));
    let lost = 0;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) await page.mouse.wheel(0, 160), await page.waitForTimeout(25);
      await settle(page);
      if ((await spread(await shot(page))) < 6) lost++;
    }
    say(
      right && worst < 8 && !off && !dull && !lost && !r.bare && again < 0.05 && (await spread(end)) > 6,
      a.name,
      `shown after ${ready} ms; scale only: ${worst.toFixed(1)}${off ? ', MOVED ' + off : ''}; wheel to 10^${Math.round(deep * 0.301)}, ${dull} empty; ` +
        `dive ${r.n} frames, ${r.bare} bare, ${r.mid.toFixed(0)} ms each, ${(r.q * 100).toFixed(0)}% sharp; out: ${lost} empty; home again: ${again.toFixed(2)}`,
    );
  }
  await page.context().close();
}

if (part('phone')) {
  console.log('\nA phone');
  const page = await open({ width: 390, height: 780 }, '#gopuram', {
    deviceScaleFactor: 3,
    hasTouch: true,
    ...(BROWSER !== 'firefox' && { isMobile: true }),
  });
  await page.screenshot({ path: OUT + 'phone.png' });
  if (BROWSER === 'chromium') {
    const cdp = await page.context().newCDPSession(page),
      touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [
      [170, 330],
      [220, 330],
    ]);
    for (let i = 1; i <= 15; i++)
      await touch('touchMove', [
        [170 - i * 7, 330],
        [220 + i * 7, 330],
      ]),
        await page.waitForTimeout(20);
    await touch('touchEnd', []);
    await settle(page);
    const d = (await now(page)).depth;
    say(
      Math.abs(d - Math.log2(260 / 50)) < 0.15,
      'pinching zooms as much as the fingers move apart',
      `${(2 ** d).toFixed(2)} times for 5.20`,
    );
  }
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await settle(page);
    const fits = await page.evaluate(() => {
      const r = ['.label', '.dock', '.styles'].map(s => document.querySelector(s).getBoundingClientRect());
      return (
        r.every(b => b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight) &&
        r[1].top >= r[2].bottom &&
        document.documentElement.scrollWidth <= innerWidth
      );
    });
    say(fits, `everything fits at ${width} pixels wide`);
  }
  await page.tap('#open');
  const straight = await page.evaluate(() =>
    [...document.querySelectorAll('.wall')].every(wall => {
      const tops = [...wall.querySelectorAll('img')].map(i => i.getBoundingClientRect()),
        rows = tops.filter((r, i) => !i || r.left < tops[i - 1].left).length;
      return new Set(tops.map(r => Math.round(r.top))).size === rows;
    }),
  );
  say(straight, 'the pictures in the gallery stand in straight rows');
  await page.tap('[data-art=kolam]');
  await settle(page);
  say((await now(page)).art === 'kolam', 'the gallery works by touch');
  await page.tap('[data-style=drawn]');
  await settle(page);
  say((await now(page)).style === 'drawn', 'so do the styles');
  await page.screenshot({ path: OUT + 'phone-2.png' });
  await page.context().close();
}
say(!errors.all.length, 'no script errors', errors.all.slice(0, 3).join(' | '));
await browser.close();
host.close();
console.log(bad ? `\n${bad} FAILED` : '\nAll fine.');
process.exitCode = bad ? 1 : 0;
