// Puts the page together, one file with everything in it.    Run: node atlas/build.mjs   (writes atlas/dist/index.html)
//     node atlas/build.mjs --fresh   also lays out all the drawings again (a few minutes) and redoes the small pictures
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ARTS, GROUPS } from './arts.mjs';
import { pack } from './pack.mjs';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'),
  plain = f =>
    read(f)
      .replace(/^import .*$/gm, '')
      .replace(/^export (?=const|function)/gm, '')
      .replace(/^export \{.*$/gm, ''),
  // each file gets a scope of its own, since some use the same names
  part = (file, names) => `const { ${names} } = (() => {\n${plain(file)}\nreturn { ${names} };\n})();\n`;
/** The engine as text. All of it runs in the page and in the workers. */
export const engine =
  part('../endless/place.mjs', 'HERE, move, then, undo') +
  part('styles.mjs', 'STYLES, dress') +
  part('world.mjs', 'world') +
  part('paint.mjs', 'painter') +
  part('travel.mjs', 'traveller, pick');

const CACHE = new URL('data/', import.meta.url);
/** The data of one drawing. Kept in atlas/data/, because laying out some of them takes twenty seconds. */
export async function data(id) {
  const art = ARTS.find(a => a.id === id),
    stamp = createHash('sha1');
  for (const f of ['pack.mjs', 'lines.mjs', art.from, '../mockups/ten/kit.mjs', '../mockups/carved/shapes.mjs'])
    stamp.update(read(f));
  stamp.update(JSON.stringify(art));
  const mark = stamp.digest('hex').slice(0, 12),
    file = new URL(id + '.json', CACHE);
  if (existsSync(file)) {
    const old = readFileSync(file, 'utf8');
    if (old.startsWith(`{"mark":"${mark}"`)) return old;
  }
  mkdirSync(CACHE, { recursive: true });
  const text = JSON.stringify({ mark, ...(await pack(id)) });
  writeFileSync(file, text);
  console.log(`laid out ${id}`);
  return text;
}
export async function build() {
  const all = [];
  for (const a of ARTS) all.push([a.id, await data(a.id)]);
  const small = new URL('thumbs.json', CACHE),
    thumbs = existsSync(small) ? JSON.parse(readFileSync(small, 'utf8')) : {},
    list = ARTS.map(({ from, ground, bare, ...a }) => ({
      ...a,
      thumb: thumbs[a.id]?.picture || '',
      accent: thumbs[a.id]?.accent || '#17386b',
    }));
  const html = read('page.html')
    .replace('/*ENGINE*/', () => engine)
    .replace('/*WORKER*/', () => read('worker.js'))
    .replace('/*ARTS*/', () => `const ARTS = ${JSON.stringify(list)}, GROUPS = ${JSON.stringify(GROUPS)};`)
    .replace('<!--DATA-->', () =>
      all.map(([id, text]) => `<script type="application/json" id="art-${id}">${text}</script>`).join('\n'),
    )
    .replace('/*PAGE*/', () => read('page.js'));
  mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('dist/index.html', import.meta.url), html);
  console.log(`atlas/dist/index.html ${(html.length / 1e6).toFixed(2)} MB`);
}
if (process.argv[1]?.endsWith('build.mjs')) await build();
