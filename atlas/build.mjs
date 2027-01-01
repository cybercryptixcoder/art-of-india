// Puts the site together: node build.mjs              -> dist/, ready to be served by any plain web server
//                         node build.mjs --one-file   -> one-file/index.html, everything in a single file
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARTS, GROUPS } from './arts.mjs';
import { OWN } from './landing/examples.mjs';
import { SPRAYS, markup } from './landing/sprays.mjs';

export const SITE = JSON.parse(readFileSync(new URL('site.json', import.meta.url), 'utf8')); // its name, title and address
const here = f => new URL(f, import.meta.url),
  read = f => readFileSync(here(f), 'utf8'),
  hash = text => createHash('sha256').update(text).digest('hex').slice(0, 10),
  plain = f =>
    read(f)
      .replace(/^import .*$/gm, '')
      .replace(/^export (?=const|function)/gm, '')
      .replace(/^export \{.*$/gm, ''),
  // each file gets a scope of its own, since some use the same names
  part = (file, names) => `const { ${names} } = (() => {\n${plain(file)}\nreturn { ${names} };\n})();\n`;
/** The engine as text. All of it runs in the page and in the workers. */
export const engine =
  part('place.mjs', 'HERE, move, then, undo') +
  part('styles.mjs', 'STYLES, dress') +
  part('world.mjs', 'world') +
  part('paint.mjs', 'painter') +
  part('travel.mjs', 'traveller, pick');

/** What makes new drawings out of the shapes, as text. */
const loom =
  part('compose.mjs', 'sheet, region, field, along, floor, row, frieze, weave') + part('landing/cloths.mjs', 'PRINTED');

/**
 * The data of one drawing, from data/. It is laid out anew when its drawing has changed, which takes up to twenty seconds.
 * Where the drawings themselves are not there, as in a repository that holds only the site, data/ is all there is.
 */
export async function data(id) {
  const art = ARTS.find(a => a.id === id),
    file = here(`data/${id}.json`),
    old = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (!existsSync(here(art.from))) {
    if (!old) throw Error(`data/${id}.json is missing, and so is the drawing it is made from`);
    return old;
  }
  const { mark, lay } = await import('./pack.mjs'),
    now = mark(art);
  if (old.startsWith(`{"mark":"${now}"`)) return old;
  const text = JSON.stringify({ mark: now, ...(await lay(art)) });
  mkdirSync(here('data/'), { recursive: true });
  writeFileSync(file, text);
  console.log(`laid out ${id}`);
  return text;
}

const COUNT = { 19: 'nineteen', 20: 'twenty', 21: 'twenty-one', 22: 'twenty-two' }[ARTS.length] || String(ARTS.length),
  ABOUT = `Zoom for ever through ${COUNT} Indian art forms, from Madhubani and Warli painting to the carved wheel of Konark. Every picture holds itself, again and again.`;
/** For link previews, search engines and browser tabs. */
const head = `<meta name="description" content="${ABOUT}">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${SITE.url}/">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${SITE.title}">
<meta property="og:description" content="${ABOUT}">
<meta property="og:url" content="${SITE.url}/">
<meta property="og:image" content="${SITE.url}/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Endless, on white paper, with flowers, leaves and birds from Indian art forms in two corners">
<meta name="twitter:card" content="summary_large_image">`;

/** The script of the page. host = where it finds its workers and the shapes. */
const script = (host, list) => `${engine}
(() => {
  const words = document.getElementById('note');
  try {
    if (![].findLast || !window.HTMLDialogElement || !new OffscreenCanvas(1, 1).getContext('2d')) throw 0;
  } catch {
    words.style.animation = 'none';
    words.textContent = 'Please open this page in a recent version of Chrome, Safari, Firefox or Edge.';
    return;
  }
  words.textContent = '';
  document.body.classList.add('on');
const NAME = ${JSON.stringify(SITE.name)}, GROUPS = ${JSON.stringify(GROUPS)}, ARTS = ${JSON.stringify(list)};
const HOST = ${host};
${read('page.js')}
})();
`;

// ---- the front page ----
const word = n =>
    ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n),
  up = text => text[0].toUpperCase() + text.slice(1);
/** What drifts past the peacock: a print, how wide (in pixels), where across (%), when (0 to 1), how near, how it is turned. */
const DRIFT = [
  ['fish', 76, 21, 0.2, 0.8, -14],
  ['gold', 58, 79, 0.1, 0.7, 24],
  ['elephant', 104, 84, 0.24, 1.15, 5],
  ['bud', 52, 12, 0.36, 0.7, -30],
  ['coral', 92, 9, 0.47, 1.1, 8],
  ['deer', 96, 88, 0.56, 1, -6],
  ['paisley', 72, 78, 0.68, 0.75, 20],
  ['parrot', 88, 24, 0.79, 1.15, 10],
  ['carp', 74, 9, 0.9, 0.85, -74],
  ['lotus', 100, 82, 0.78, 1, 9],
];
/** asset(name, ending, bytes) puts a file into the site and returns its address. */
function frontPage({ asset, page, list, worker, files }) {
  const front = JSON.parse(read('landing/front.json')),
    kept = {},
    pic = name => (kept[name] ||= asset(name, 'webp', readFileSync(here(`landing/pictures/${name}.webp`)))),
    spray = (which, cls, eager) => markup(SPRAYS[which], { sizes: front.prints, src: n => pic('print-' + n), cls, eager }),
    [W, H] = front.size,
    homes = front.states.filter(s => s.arts.length),
    first = { Rajasthan: 'rajasthani', 'Tamil Nadu': 'gopuram' }, // what a state with several wears at first
    at = id => front.cloths[id],
    arts = Object.fromEntries(
      list.map(a => [
        a.id,
        {
          name: a.name,
          place: a.place,
          holds: a.holds,
          whole: pic('whole-' + a.id),
          cloth: pic('cloth-' + a.id),
          it: front.wholes[a.id],
        },
      ]),
    ),
    map =
      `<svg class="all" viewBox="0 0 ${W} ${H}" aria-hidden="true">${front.states.map(s => `<path d="${s.d}"/>`).join('')}</svg>` +
      homes
        .map(s => {
          const id = first[s.name] || s.arts[0],
            [x, y, w, h] = at(id),
            pc = (v, of) => +((v / of) * 100).toFixed(3) + '%';
          return `<div class="cloth" data-state="${s.name}" data-x="${((x + w / 2) / W).toFixed(3)}" data-y="${((y + h / 2) / H).toFixed(3)}" style="left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};height:${pc(h, H)}"><img class="on" alt="" data-art="${id}" src="${pic('cloth-' + id)}" loading="lazy"></div>`;
        })
        .join('') +
      `<svg class="over" viewBox="0 0 ${W} ${H}">${homes.map(s => `<path d="${s.d}" data-state="${s.name}" tabindex="0" role="button" aria-label="${s.name}: ${s.arts.map(id => arts[id].name).join(', ')}"/>`).join('')}</svg>`,
    wall = list
      .map(a => {
        const { w, h } = front.wholes[a.id];
        return `<a href="view#${a.id}" data-art="${a.id}"><span class="pic"><span style="width:${((w / Math.max(w, h)) * 100).toFixed(1)}%"><img alt="" src="${arts[a.id].whole}" width="${w}" height="${h}" loading="lazy"></span></span><b>${a.name}</b><small>${a.place}</small></a>`;
      })
      .join('\n'),
    peacock = front.wholes.madhubani,
    script = `(() => {
const ARTS = ${JSON.stringify(arts)},
  MAP = { text: ${JSON.stringify(`${up(COUNT)} art forms, from ${word(homes.length)} states.`)}, states: ${JSON.stringify(Object.fromEntries(homes.map(s => [s.name, s.arts])))} },
  LOOKS = ${JSON.stringify(Object.fromEntries(list.map(a => [a.id, a.style || 'painted'])))},
  HOST = {
    worker: new URL(${JSON.stringify(worker)}, document.baseURI).href,
    style: id => LOOKS[id],
    shapes: async id => (await fetch(${JSON.stringify(files)}[id])).text(),
  };
${read('lens.js')}
${read('front.js')}
})();
`;
  return page('front.html')
    .replace('<!--FIRST-->', () => spray('first', 'tl', true))
    .replace('<!--SECOND-->', () => spray('second', 'br', true))
    .replace('<!--DRIFT-->', () =>
      DRIFT.map(
        ([name, size, x, t, z, a]) =>
          `<div class="drift" aria-hidden="true" data-x="${x}" data-at="${t}" data-z="${z}" data-a="${a}" style="left:${x}%;width:clamp(${Math.round(size * 0.55)}px,${(size / 13.6).toFixed(1)}vw,${Math.round(size * 1.25)}px)"><img alt="" src="${pic('print-' + name)}" width="${front.prints[name][0]}" height="${front.prints[name][1]}" loading="lazy"></div>`,
      ).join(''),
    )
    .replace('<!--LENS-SHAPE-->', `${peacock.w}/${peacock.h}`)
    .replace(
      '<!--LENS-->',
      () =>
        `<img alt="A peacock whose feathers are peacocks" src="${arts.madhubani.whole}" width="${peacock.w}" height="${peacock.h}"><canvas id="deep" aria-hidden="true"></canvas>`,
    )
    .replace('<!--MAP-->', () => map)
    .replace('<!--WALL-->', () => wall)
    .replace('<!--OWN-->', () =>
      Object.entries(OWN)
        .map(([name, { hash, says }], i) => {
          const file = here(`landing/own/${name}.webp`);
          return existsSync(file) ? `<a href="make#${hash.replaceAll('&', '&amp;')}" style="--r:${[-5, 0, 4.5][i]}deg"><img alt="${says}" src="${asset('own-' + name, 'webp', readFileSync(file))}" loading="lazy" width="${i === 1 ? 750 : 645}" height="${i === 1 ? 1050 : 1398}"></a>` : ''; // prettier-ignore
        })
        .join(''),
    )
    .replace('<!--SCRIPTS-->', () => `<script src="${asset('front', 'js', script)}" defer></script>`);
}

/** The page where you make your own. */
function makePage({ asset, page, list, files }) {
  const front = JSON.parse(read('landing/front.json')),
    pic = name => asset(name, 'webp', readFileSync(here(`landing/pictures/${name}.webp`))),
    used = new Set([...Object.values(SPRAYS).flatMap(s => s.items.map(i => i.name)), 'marigold', 'rose', 'lotus', 'olive', 'aster', 'bud', 'teal', 'saffron', 'forest', 'poppy', 'indigo', 'plum']), // prettier-ignore
    prints = Object.fromEntries([...used].map(n => [n, { src: pic('print-' + n), size: front.prints[n] }])),
    cut = (file, range, family = 'Baloo 2') => `@font-face { font-family: "${family}";${family === 'Gotu' ? '' : ' font-weight: 400 800;'} src: url(${'/' + asset(file, 'woff2', readFileSync(here(`landing/type/${file}.woff2`)))}) format("woff2"); font-display: block;${range} }`, // prettier-ignore
    buttons = list.map(a => `<button role="radio" data-v="${a.id}" aria-label="${a.name}" title="${a.name}"><img alt="" src="${pic('whole-' + a.id)}" loading="lazy"></button>`).join(''), // prettier-ignore
    script = `${engine}(() => {
const ARTS = ${JSON.stringify(list.map(({ id, name, place, style }) => ({ id, name, place, style })))},
  PRINTS = ${JSON.stringify(prints)},
  SPRAYS = ${JSON.stringify(SPRAYS)},
  HOST = {
    worker: new URL(${JSON.stringify(asset('make-worker', 'js', engine + loom + 'const { lightness } = (() => {\n' + plain('styles.mjs') + '\nreturn { lightness };\n})();\n' + read('make-worker.js')))}, document.baseURI).href,
    shapes: async id => {
      const answer = await fetch(${JSON.stringify(files)}[id]);
      if (!answer.ok) throw Error('HTTP ' + answer.status);
      return answer.text();
    },
  };
${read('make.js')}
})();
`;
  return page('make.html')
    .replace(
      '/*CUT*/',
      () =>
        cut('baloo-latin', ' unicode-range: U+0000-00FF, U+2000-206F, U+20B9;') +
        '\n  ' +
        cut('baloo-devanagari', ' unicode-range: U+0900-097F, U+200C-200D, U+A8E0-A8FF;') +
        '\n  ' +
        cut('gotu-devanagari', ' unicode-range: U+0900-097F, U+200C-200D, U+A8E0-A8FF;', 'Gotu'),
    )
    .replace('<!--ARTS-->', () => buttons)
    .replace('<!--SCRIPTS-->', () => `<script src="${asset('make', 'js', script)}" defer></script>`);
}

export async function build(oneFile = false) {
  const out = here(oneFile ? 'one-file/' : 'dist/'),
    thumbs = JSON.parse(read('data/thumbs.json')),
    texts = {},
    files = {};
  rmSync(out, { recursive: true, force: true });
  mkdirSync(new URL('assets/', out), { recursive: true });
  /** Writes a file whose name changes with what is in it, so that browsers can keep it for ever. */
  const asset = (name, ending, body) => {
    const file = `assets/${name}.${hash(body)}.${ending}`;
    writeFileSync(new URL(file, out), body);
    return file;
  };
  const list = [];
  for (const { from, ground, bare, ...a } of ARTS) {
    texts[a.id] = await data(a.id);
    const picture = Buffer.from(thumbs[a.id].picture.split(',')[1], 'base64');
    list.push({
      ...a,
      sets: JSON.parse(texts[a.id]).sets, // how many colourings
      thumb: oneFile ? thumbs[a.id].picture : asset(a.id, 'webp', picture),
    });
    if (!oneFile) files[a.id] = asset(a.id, 'json', texts[a.id]);
  }
  const face = (file, more = '') => {
      const body = readFileSync(here(`landing/type/${file}.woff2`));
      return `@font-face { font-family: Gotu; src: url(/${asset(file, 'woff2', body)}) format("woff2"); font-display: swap;${more} }`;
    },
    type = oneFile ? '' : face('gotu-latin') + '\n  ' + face('gotu-anant', ' unicode-range: U+0900-097F;'), // one file takes what the device has
    worker = engine + read('worker.js'),
    fill = (file, head) =>
      read(file)
        .replaceAll('{{name}}', SITE.name)
        .replaceAll('{{title}}', SITE.title)
        .replaceAll('{{count}}', up(COUNT))
        .replaceAll('{{count-low}}', COUNT)
        .replace('/*FONTS*/', () => type)
        .replace('<!--HEAD-->', () => head),
    page = (head, scripts) => fill('page.html', head).replace('<!--SCRIPTS-->', () => scripts);
  if (oneFile) {
    rmSync(new URL('assets/', out), { recursive: true });
    const host = `{
      worker: URL.createObjectURL(new Blob([document.getElementById('worker').textContent], { type: 'text/javascript' })),
      shapes: async id => document.getElementById('art-' + id).textContent,
    }`;
    writeFileSync(
      new URL('index.html', out),
      page(
        `<meta name="claude:search" content="${ABOUT}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(read('public/favicon.svg').trim())}">`,
        Object.entries(texts)
          .map(([id, text]) => `<script type="application/json" id="art-${id}">${text}</script>\n`)
          .join('') + `<script id="worker" type="text/plain">${worker}</script>\n<script>\n${script(host, list)}</script>`,
      ).replace(/<a href="\.\/" id="front">.*?<\/a>/, ''), // there is no front page to go back to
    );
  } else {
    cpSync(here('public/'), out, { recursive: true });
    const crew = asset('worker', 'js', worker),
      host = `{
      worker: new URL(${JSON.stringify(crew)}, document.baseURI).href,
      shapes: async id => {
        const answer = await fetch(${JSON.stringify(files)}[id]);
        if (!answer.ok) throw Error('HTTP ' + answer.status);
        return answer.text();
      },
    }`;
    writeFileSync(
      new URL('view.html', out),
      page(head, `<script src="${asset('app', 'js', script(host, list))}" defer></script>`),
    );
    writeFileSync(new URL('index.html', out), frontPage({ asset, list, worker: crew, files, page: file => fill(file, head) }));
    writeFileSync(new URL('make.html', out), makePage({ asset, list, files, page: file => fill(file, head) }));
    writeFileSync(new URL('404.html', out), fill('404.html', ''));
  }
  return out;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const oneFile = process.argv.includes('--one-file');
  await build(oneFile);
  console.log(oneFile ? 'one-file/index.html is ready' : 'dist/ is ready');
}
