// Puts the site together: node build.mjs              -> dist/, ready to be served by any plain web server
//                         node build.mjs --one-file   -> one-file/index.html, everything in a single file
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARTS, GROUPS } from './arts.mjs';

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
<meta name="theme-color" content="#2a2233">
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
<meta property="og:image:alt" content="A peacock filled with smaller peacocks, and beside it a deer, a carved doorway, a temple tower and a stepwell">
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
  const worker = engine + read('worker.js'),
    page = (head, scripts) =>
      read('page.html')
        .replaceAll('{{name}}', SITE.name)
        .replaceAll('{{title}}', SITE.title)
        .replaceAll('{{count}}', COUNT[0].toUpperCase() + COUNT.slice(1))
        .replace('<!--HEAD-->', () => head)
        .replace('<!--SCRIPTS-->', () => scripts);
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
      ),
    );
  } else {
    cpSync(here('public/'), out, { recursive: true });
    const host = `{
      worker: new URL(${JSON.stringify(asset('worker', 'js', worker))}, document.baseURI).href,
      shapes: async id => {
        const answer = await fetch(${JSON.stringify(files)}[id]);
        if (!answer.ok) throw Error('HTTP ' + answer.status);
        return answer.text();
      },
    }`;
    writeFileSync(
      new URL('index.html', out),
      page(head, `<script src="${asset('app', 'js', script(host, list))}" defer></script>`),
    );
    writeFileSync(new URL('404.html', out), read('404.html').replaceAll('{{name}}', SITE.name));
  }
  return out;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const oneFile = process.argv.includes('--one-file');
  await build(oneFile);
  console.log(oneFile ? 'one-file/index.html is ready' : 'dist/ is ready');
}
