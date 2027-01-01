// Tests of the front page and of /make. Started by test.mjs:  node test.mjs front make
import { readFileSync } from 'node:fs';
import { ARTS } from './arts.mjs';
import { sharp } from './tools.mjs';

const big = { width: 1440, height: 860 };
/** Scroll there at once and let everything come to rest. */
const go = (page, y) => page.evaluate(y => ((document.documentElement.style.scrollBehavior = 'auto'), scrollTo(0, y)), y);
const top = (page, css) => page.evaluate(css => document.querySelector(css).getBoundingClientRect().top + scrollY, css);

/** How many flowers of the opening lie over words, and how many lines of words over each other? */
const covered = page =>
  page.evaluate(() => {
    const at = e => e.getBoundingClientRect(),
      cross = (a, b, x = 0, y = 0) =>
        a.left < b.right - x && a.right > b.left + x && a.top < b.bottom - y && a.bottom > b.top + y,
      words = [...document.querySelectorAll('.hero h1, .hero .say, .hero .go a, .hero nav a')].flatMap(e => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return [...r.getClientRects()];
      });
    return [...document.querySelectorAll('.hero .spray img')].filter(i => words.some(b => cross(at(i), b, 9, b.height * 0.22)))
      .length;
  });

export async function front({ browser, open, PAGE, say, raw, apart, OUT, BROWSER }) {
  console.log('\nThe front page');
  const context = await browser.newContext({ viewport: big }),
    first = await context.newPage(),
    sent = [];
  first.on('response', async r =>
    sent.push([r.url(), +(r.headers()['content-length'] || 0) || (await r.body().catch(() => '')).length]),
  );
  await first.goto(PAGE);
  await first.waitForTimeout(1200);
  const bytes = sent.reduce((t, [, n]) => t + n, 0);
  say(sent.every(([u]) => u.startsWith(PAGE)) && bytes < 9e5, 'the opening asks nobody else and is light', `${sent.length} files, ${(bytes / 1e3).toFixed(0)} KB before compression`); // prettier-ignore
  await context.close();

  const page = await open('', big);
  await page.waitForTimeout(3600);
  const grown = await page.evaluate(() =>
    [...document.querySelectorAll('.hero .spray')].map(s => ({
      p: +s.style.getPropertyValue('--p'),
      all: [...s.querySelectorAll('img')].every(
        i =>
          i.naturalWidth &&
          new DOMMatrix(getComputedStyle(i).transform).a ** 2 + new DOMMatrix(getComputedStyle(i).transform).b ** 2 > 0.98,
      ),
    })),
  );
  say(grown.length === 2 && grown.every(g => g.p >= 1 && g.all), 'the flowers have grown, all of them');
  say(
    await page.evaluate(() => document.fonts.check('40px Gotu', 'Endless') && document.fonts.check('40px Gotu', 'अनंत')),
    'the typeface is there, for both scripts',
  );
  await page.screenshot({ path: OUT + 'front.png' });

  // into the peacock
  const from = await top(page, '.inside'),
    way = await page.evaluate(() => document.querySelector('.inside').offsetHeight - innerHeight),
    lens = async q => {
      await go(page, Math.round(from + way * q));
      for (let i = 0, good = 0; i < 90 && good < 4; i++) {
        await page.waitForTimeout(70);
        good = (await page.evaluate(() => front.at === scrollY && front.deep?.pictures > 0 && front.deep.blur < 0.002))
          ? good + 1
          : 0;
      }
      const box = await page.locator('#lens').boundingBox();
      return {
        u: await page.evaluate(() => front.deep.u),
        blur: await page.evaluate(() => front.deep.blur),
        img: await page.screenshot({ clip: box }),
      };
    },
    seen = [];
  for (const q of [0.0001, 1 / 6, 1 / 3, 1 / 2, 2 / 3, 1]) seen.push(await lens(q));
  say(
    seen.every((s, i) => s.blur < 0.01 && (!i || s.u > seen[i - 1].u)),
    'scrolling goes into the peacock, and it is sharp at every stop',
    seen.map(s => s.u.toFixed(2)).join(', '),
  );
  const same = apart(await raw(seen[0].img), await raw(seen[5].img)),
    other = apart(await raw(seen[0].img), await raw(seen[2].img));
  say(
    Math.abs(seen[5].u - 3) < 1e-6 && same < 1.2 && other > 12,
    'three feathers in, the very same peacock lies in the same place',
    `${same.toFixed(2)} apart; after one it has other colours: ${other.toFixed(0)}`,
  );
  const back = await lens(1 / 6);
  say(apart(await raw(back.img), await raw(seen[1].img)) < 0.6, 'and scrolling back shows the same again');

  // the map
  await go(page, (await top(page, '#map')) + 30);
  await page.waitForTimeout(1500);
  const states = await page.$$eval('.over path', p => p.map(x => x.dataset.state)),
    made = [];
  let wrong = '';
  for (const name of states) {
    // a point that really lies inside the state
    const at = await page.evaluate(name => {
      const p = document.querySelector(`.over path[data-state="${name}"]`),
        b = p.getBoundingClientRect();
      let best = null;
      for (let i = 1; i < 30; i++)
        for (let j = 1; j < 30; j++) {
          const x = b.left + (b.width * i) / 30,
            y = b.top + (b.height * j) / 30;
          if (document.elementFromPoint(x, y) !== p) continue;
          const d = Math.hypot(i - 15, j - 15);
          if (!best || d < best[0]) best = [d, x, y];
        }
      return best;
    }, name);
    await page.mouse.move(at[1], at[2]);
    await page.waitForTimeout(260);
    const told = await page.evaluate(() => ({
      h: document.querySelector('.told h2').textContent,
      arts: [...document.querySelectorAll('.told a')].map(a => a.dataset.art),
      up: [...document.querySelectorAll('.cloth.up')].map(c => c.dataset.state),
    }));
    if (told.h !== name || told.up.join() !== name || !told.arts.length) wrong += ` ${name}:${told.h}`;
    made.push(...told.arts);
  }
  say(
    !wrong && made.length === ARTS.length && new Set(made).size === ARTS.length,
    `resting on each of the ${states.length} states tells what is made there; all ${ARTS.length} are on the map`,
    wrong,
  );
  const middle = async name => {
    const b = await page.locator(`.cloth[data-state="${name}"]`).boundingBox();
    return [b.x + b.width * 0.45, b.y + b.height * 0.45];
  };
  await page.mouse.click(...(await middle('Rajasthan')));
  await page.mouse.move(...(await middle('Madhya Pradesh')), { steps: 8 });
  await page.waitForTimeout(300);
  say((await page.textContent('.told h2')) === 'Rajasthan', 'a click keeps a state while you go to its list');
  const before = await page.screenshot({ clip: await page.locator('.cloth[data-state=Rajasthan]').boundingBox() });
  await page.hover('.told [data-art=pichwai]');
  await page.waitForTimeout(900);
  say(
    (await page.evaluate(() => document.querySelector('.cloth[data-state=Rajasthan] img.on').dataset.art)) === 'pichwai' &&
      apart(
        await raw(before),
        await raw(await page.screenshot({ clip: await page.locator('.cloth[data-state=Rajasthan]').boundingBox() })),
      ) > 12,
    'pointing at an art form in the list prints the state with it',
  );
  await page.screenshot({ path: OUT + 'front-map.png' });
  await page.mouse.click(1400, 30);
  say((await page.textContent('.told h2')) === 'Where it comes from', 'a click beside the map lets go');
  await page.mouse.move(...(await middle('Bihar')));
  await page.waitForTimeout(300);
  await page.mouse.click(...(await middle('Bihar')));
  await page.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  say(
    page.url().includes('/view#madhubani') && (await page.textContent('#name')) === 'Madhubani',
    'a click on a state with one art form opens it',
  );
  await page.click('#front');
  await page.waitForFunction(() => window.front, {}, { timeout: 20000 });
  say(new URL(page.url()).pathname === '/', 'its label leads back here');

  // all of them
  await go(page, await top(page, '#all'));
  await page.waitForTimeout(700);
  const links = await page.$$eval('.wall a', a => a.map(x => [x.dataset.art, x.getAttribute('href')]));
  say(
    links.length === ARTS.length && links.every(([id, href]) => href === 'view#' + id),
    `all ${ARTS.length} are there to choose from`,
  );
  let lame = '';
  for (const a of ARTS) {
    const tile = page.locator(`.wall [data-art=${a.id}]`);
    await tile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await tile.hover();
    await page
      .waitForFunction(() => front.fall?.u > 0.15 && front.fall.glass.pictures > 1, {}, { timeout: 15000 })
      .catch(() => (lame += ' ' + a.id));
    const [whole, now] = await page.evaluate(id => {
      const pic = document.querySelector(`.wall [data-art=${id}] .pic > span`),
        c = pic.querySelector('canvas'),
        d = c?.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let solid = 0;
      for (let i = 3; d && i < d.length; i += 4) solid += d[i] > 250;
      return [pic.querySelector('img').naturalWidth, d ? solid / (d.length / 4) : 0];
    }, a.id);
    if (!whole || now < 0.35) lame += ` ${a.id}(${now.toFixed(2)})`;
  }
  say(!lame, 'resting on each picture makes it fall into itself', lame);
  await page.mouse.move(5, 300);
  await page.waitForTimeout(200);
  say(await page.evaluate(() => !front.fall && !document.querySelector('.wall canvas')), 'and it stops when you leave');
  const wall = page.locator('.wall [data-art=wheel]');
  await wall.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200); // the page glides there
  const y = await page.evaluate(() => scrollY);
  await wall.click();
  await page.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  say((await page.evaluate(() => art.chosen.art)) === 'wheel', 'choosing one opens it');
  await page.goBack();
  await page.waitForFunction(() => window.front, {}, { timeout: 20000 });
  await page.waitForTimeout(900);
  say(Math.abs((await page.evaluate(() => scrollY)) - y) < 60, 'and Back returns to where you were');
  await page.goto(PAGE + '#gond/drawn/2');
  await page.waitForFunction(() => window.art?.done, {}, { timeout: 40000 });
  say(
    JSON.stringify(await page.evaluate(() => art.chosen)) === '{"art":"gond","style":"drawn","start":2}',
    'addresses from before the front page still work',
  );
  await page.context().close();

  // with the keyboard
  const keys = await open('', big);
  await keys.waitForTimeout(500);
  await keys.focus('.over path[data-state=Gujarat]');
  await keys.keyboard.press('Enter');
  say(
    await keys.evaluate(
      () => document.querySelector('.told h2').textContent === 'Gujarat' && document.activeElement.dataset.art === 'ajrakh',
    ),
    'the map works with the keyboard',
  );
  const names = await keys.evaluate(
    () =>
      [...document.querySelectorAll('a, button, [role=button]')].filter(
        b => !(b.getAttribute('aria-label') || b.textContent || b.querySelector('img')?.alt).trim(),
      ).length,
  );
  say(!names, 'every link has a name for screen readers');
  await keys.context().close();

  // those who want no movement, and those without scripts
  const calm = await open('', big, { reducedMotion: 'reduce' });
  await calm.waitForTimeout(700);
  await go(calm, await top(calm, '.inside'));
  await calm.waitForTimeout(500);
  const a = await calm.screenshot();
  await calm.waitForTimeout(500);
  say(
    (await calm.evaluate(
      () =>
        [...document.querySelectorAll('.line')].every(l => getComputedStyle(l).opacity === '1') &&
        [...document.querySelectorAll('.line')].every((l, i, all) =>
          all.every(
            (m, j) =>
              j <= i ||
              l.getBoundingClientRect().bottom <= m.getBoundingClientRect().top ||
              l.getBoundingClientRect().right <= m.getBoundingClientRect().left,
          ),
        ),
    )) && apart(await raw(a), await raw(await calm.screenshot())) < 0.01,
    'with less movement asked for, nothing moves and all words are there',
  );
  await calm.screenshot({ path: OUT + 'front-calm.png' });
  await calm.context().close();
  const bare = await open('', big, { javaScriptEnabled: false });
  say(
    (await bare.locator('.wall a').count()) === ARTS.length && (await bare.locator('.hero .spray img').first().isVisible()),
    'without scripts the flowers and links are there',
  );
  await bare.screenshot({ path: OUT + 'front-bare.png' });
  await bare.context().close();

  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [768, 1024],
    [1024, 700],
    [1280, 720],
    [1440, 860],
    [1920, 1080],
    [2560, 1300],
  ]) {
    // prettier-ignore
    const small = await open('', { width, height }, width < 800 ? { hasTouch: true, ...(BROWSER !== 'firefox' && { isMobile: true }) } : {});
    await small.waitForTimeout(3000);
    const wide = await small.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      fits = await small.evaluate(() => {
        const r = ['.hero h1', '.hero .say', '.hero .go', '.hero nav'].map(q =>
          document.querySelector(q).getBoundingClientRect(),
        );
        return (
          r.every(b => b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight) &&
          (r[3].top >= r[2].bottom || r[3].bottom <= r[0].top + 40)
        );
      });
    await small.screenshot({ path: OUT + `front-${width}.png` });
    const over = await covered(small);
    let touch = true;
    if (width === 390) {
      await go(small, (await top(small, '#map')) - 20);
      await small.waitForTimeout(1500);
      const b = await small.locator('.cloth[data-state="Madhya Pradesh"]').boundingBox();
      await small.touchscreen.tap(b.x + b.width * 0.5, b.y + b.height * 0.62);
      await small.waitForTimeout(900);
      touch = (await small.textContent('.told h2')) === 'Madhya Pradesh' && (await small.locator('.told a').count()) === 3;
      await small.screenshot({ path: OUT + 'front-390-map.png' });
    }
    say(
      wide <= 0 && fits && touch && !over,
      `everything fits at ${width} by ${height}${width === 390 ? ', and the map works by touch' : ''}`,
      `${wide > 0 ? wide + ' too wide ' : ''}${over ? over + ' flowers over words' : ''}`,
    );
    await small.context().close();
  }
}

export async function make({ open, say, raw, apart, spread, OUT, BROWSER }) {
  console.log('\nMake your own');
  const page = await open('make', big, { acceptDownloads: true }),
    ready = async () => {
      await page.waitForTimeout(330);
      await page.waitForFunction(() => studio.done, {}, { timeout: 60000 });
    },
    sheet = async () =>
      Buffer.from((await page.evaluate(() => document.getElementById('view').toDataURL())).split(',')[1], 'base64'),
    look = async () =>
      await sharp(await sheet())
        .resize(300, 300, { fit: 'fill' })
        .removeAlpha()
        .png()
        .toBuffer(),
    differ = async (x, y) => apart(await raw(x), await raw(y)),
    to = async hash => {
      await page.goto('about:blank');
      await page.goto(base + '#' + hash);
      await page.waitForFunction(() => window.studio, {}, { timeout: 20000 });
      await ready();
    },
    base = page.url().split('#')[0];
  await ready();
  const empty = await look();
  await page.screenshot({ path: OUT + 'make.png' });
  say((await spread(empty)) > 8, 'it opens with a card');
  await page.fill('#text', 'Happy birthday');
  await ready();
  const hello = await look();
  say((await differ(empty, hello)) > 1, 'what you type appears on it');
  await page.click('[data-v=cloth]');
  await ready();
  const cloth = await look();
  say((await differ(hello, cloth)) > 2 && (await page.isVisible('#arts')), 'letters can be cut from cloth');

  // every control changes the sheet
  let last = cloth;
  for (const [what, css] of [
    ['another art form', '#arts [data-v=ajrakh]'],
    ['other colours', '#colours'],
    ['other shapes', '#shapes'],
    ['strewn flowers', '#flowers [data-v=strewn]'],
    ['no flowers', '#flowers [data-v=none]'],
  ]) {
    // prettier-ignore
    await page.click(css);
    await ready();
    const next = await look(),
      d = await differ(last, next);
    say(d > 0.5, `${what}: a different sheet`, d.toFixed(1));
    last = next;
  }
  await page.locator('#scale').fill('90');
  await ready();
  say((await differ(last, await look())) > 0.3, 'larger shapes: a different sheet');
  for (const [v, w, h] of [
    ['phone', 1290, 2796],
    ['desktop', 2880, 1800],
    ['square', 2048, 2048],
    ['card', 1500, 2100],
  ]) {
    // prettier-ignore
    await page.click(`#format [data-v=${v}]`);
    await ready();
    const box = await page.locator('#sheet').boundingBox(),
      desk = await page.locator('.desk').boundingBox();
    say(
      Math.abs(box.width / box.height - w / h) < 0.01 && box.width <= desk.width && box.height <= desk.height,
      `${v}: the sheet has the right shape and fits`,
    );
  }

  // downloads
  const load = async (css = '#save') => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.click(css)]),
      file = readFileSync(await d.path());
    return { file, name: d.suggestedFilename(), ...(await sharp(file).metadata()) };
  };
  for (const [hash, w, h] of [
    ['make=words&art=kalamkari&text=Meera+%26+Arjun&letters=cloth&size=card', 1500, 2100],
    [
      'make=words&text=%E0%A4%B6%E0%A5%81%E0%A4%AD+%E0%A4%A6%E0%A4%BF%E0%A4%B5%E0%A4%BE%E0%A4%B2%E0%A5%80&letters=plain&size=desktop',
      2880,
      1800,
    ],
    ['make=pattern&art=rajasthani&layout=rows&size=square', 2048, 2048],
    ['make=picture&art=gond&size=phone&place=3', 1290, 2796],
  ]) {
    await to(hash);
    const seen = await look(),
      got = await load(),
      small = await sharp(got.file).resize(300, 300, { fit: 'fill' }).removeAlpha().png().toBuffer(),
      d = await differ(seen, small);
    say(
      got.width === w && got.height === h && got.format === 'png' && d < 7,
      `download ${got.name}: ${w} by ${h}, the same as on the screen`,
      `${d.toFixed(1)} apart, ${(got.file.length / 1e6).toFixed(1)} MB`,
    );
    await sharp(got.file)
      .resize(700)
      .jpeg()
      .toFile(OUT + `make-${hash.match(/make=(\w+)/)[1]}-${w}.jpg`);
    const again = await look();
    await to(await page.evaluate(() => location.hash.slice(1)));
    say((await differ(again, await look())) < 0.05, 'its address makes the same again');
  }
  // one repeat: its edges must join up
  for (const layout of ['strewn', 'rows'])
    for (const art of ['ajrakh', 'madhubani']) {
      await to(`make=pattern&art=${art}&layout=${layout}&size=square`);
      const got = await load('#tile'),
        d = await raw(got.file),
        [w, h] = [got.width, got.height],
        col = (a, b) => { let t = 0; for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) t += Math.abs(d[(y * w + a) * 3 + c] - d[(y * w + b) * 3 + c]); return t / h / 3; }, // prettier-ignore
        line = (a, b) => { let t = 0; for (let x = 0; x < w * 3; x++) t += Math.abs(d[a * w * 3 + x] - d[b * w * 3 + x]); return t / w / 3; }, // prettier-ignore
        usual = f => [...Array(40)].map((_, i) => f(i * 5 + 20, i * 5 + 21)).sort((a, b) => a - b)[36];
      say(
        col(0, w - 1) < usual(col) * 1.6 + 2 && line(0, h - 1) < usual(line) * 1.6 + 4,
        `one repeat of ${art}, ${layout}: its edges join`,
        `${w} by ${h}; seams ${col(0, w - 1).toFixed(1)} and ${line(0, h - 1).toFixed(1)}, inside up to ${usual(col).toFixed(1)} and ${usual(line).toFixed(1)}`,
      );
      await sharp({ create: { width: 2 * w, height: 2 * h, channels: 3, background: '#fff' } }).composite([[0, 0], [w, 0], [0, h], [w, h]].map(([left, top]) => ({ input: got.file, left, top }))).png().toFile(OUT + `make-tile-${art}-${layout}.png`); // prettier-ignore
    }

  // every art form in every way
  for (const a of ARTS.filter(a => !process.env.ONLY || process.env.ONLY.split(',').includes(a.id))) {
    let dull = '',
      n = 0;
    for (const hash of [
      `make=words&letters=cloth&flowers=none&text=Endless&art=${a.id}`,
      `make=words&letters=cloth&flowers=none&text=Endless&shapes=5&art=${a.id}`,
      ...[0, 2, 7].flatMap(s => [`make=pattern&shapes=${s}&art=${a.id}`, `make=pattern&layout=rows&shapes=${s}&art=${a.id}`]),
      `make=picture&size=phone&place=2&art=${a.id}`,
      `make=picture&size=desktop&place=6&art=${a.id}`,
    ]) {
      await to(hash);
      const s = await spread(await sheet());
      n++;
      if (s < 8) dull += ` ${hash}(${s.toFixed(0)})`;
    }
    say(!dull, `${a.name}: words, patterns and pictures, ${n} sheets`, dull);
  }

  // words that are hard to set
  for (const text of [
    'A',
    'MMMMMMMMMMMM',
    'a b c d e f g h',
    'Supercalifragilisticexpialidocious',
    'வணக்கம்',
    '🌸',
    'Anna\nund\nOtto',
    '<b>"&amp;',
  ]) {
    for (const letters of ['cloth', 'plain']) {
      await to('make=words&letters=' + letters);
      await page.fill('#text', text);
      await ready();
      // nothing may lie outside the sheet or be missing: compare with a sheet without words
      const img = await sharp(await sheet())
        .resize(300)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let edge = 0;
      for (let y = Math.round(img.info.height * 0.42); y < img.info.height * 0.52; y++)
        for (const x of [0, 1, img.info.width - 2, img.info.width - 1]) edge += img.data[(y * img.info.width + x) * 3] < 200;
      say(!edge && !(await page.textContent('#say')), `"${text.replace(/\n/g, ' / ')}", ${letters}`);
    }
  }

  // a picture at any place
  await to('make=picture&art=pattachitra&size=square');
  const at = await page.locator('#view').boundingBox(),
    start = await look();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 - 120, at.y + at.height / 2 + 60, { steps: 6 });
  await page.mouse.up();
  await ready();
  const slid = await look();
  say((await differ(start, slid)) > 8, 'dragging moves it');
  let flat = 0;
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 9; j++) await page.mouse.wheel(0, -160), await page.waitForTimeout(18);
    await ready();
    if ((await spread(await sheet())) < 5) flat++;
  }
  say(
    !flat && (await differ(slid, await look())) > 8,
    'the wheel goes in, 10^18 times and further, and there is always something',
    `${flat} empty`,
  );
  const got = await load();
  say(got.width === 2048, 'and it can be saved from there');
  await page.click('a[href="./"]');
  await page.waitForFunction(() => window.front, {}, { timeout: 20000 });
  say(true, 'its name leads back to the front page');
  await page.context().close();

  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [1024, 700],
  ]) {
    // prettier-ignore
    const small = await open('make#make=pattern&art=warli', { width, height }, width < 800 ? { hasTouch: true, ...(BROWSER !== 'firefox' && { isMobile: true }) } : {});
    await small.waitForFunction(() => window.studio?.done, {}, { timeout: 40000 });
    const fits = await small.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('.tools button, .tools textarea, .tools input')].every(
          b => b.offsetParent === null || (b.getBoundingClientRect().left >= 0 && b.getBoundingClientRect().right <= innerWidth),
        ),
    );
    await small.locator('#arts [data-v=lippan]').click();
    await small.waitForTimeout(300);
    await small.waitForFunction(() => studio.done, {}, { timeout: 40000 });
    say(
      fits && (await small.evaluate(() => studio.state.art)) === 'lippan',
      `everything fits and works at ${width} by ${height}`,
    );
    await small.screenshot({ path: OUT + `make-${width}.png` });
    await small.context().close();
  }
}
