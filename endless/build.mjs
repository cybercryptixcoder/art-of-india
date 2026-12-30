// Puts the two pages together, one file each.    Run: node endless/build.mjs   (writes endless/dist/*.html)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const plain = f =>
  read(f)
    .replace(/^import .*$/gm, '')
    .replace(/^export (?=const|function)/gm, '')
    .replace(/^export \{.*$/gm, '');
// Each file gets a scope of its own, since some use the same names. All of it runs in the page and in the workers.
const part = (file, names, more = '') => `const { ${names} } = (() => {\n${plain(file)}\n${more}\nreturn { ${names} };\n})();\n`;
const common = part('place.mjs', 'HERE, move, then, undo');
const A = '../mockups/one-rule/',
  B = '../mockups/every-shape/';
const DESIGNS = {
  'one-rule': () =>
    `const DESIGN = (() => {\n${part(A + 'plan.mjs', 'SHAPES, PEN, plan')}${part(A + 'rule.mjs', 'read')}${part(A + 'palettes.mjs', 'PALETTES, INK')}${plain('one-rule.mjs')}\nreturn design();\n})();\n`,
  'every-shape': () => {
    const copies = Object.entries(JSON.parse(read(B + 'copies.json'))).map(([id, all]) => [id, all.map(c => c.slice(0, 5))]);
    return `const DESIGN = (() => {\n${part(B + 'shapes.mjs', 'shapes')}${part(B + 'palettes.mjs', 'PALETTES, INK')}${plain('every-shape.mjs')}\nreturn design(${JSON.stringify(Object.fromEntries(copies))});\n})();\n`;
  },
};
/** The engine for one design, as text: everything except the page itself. */
export const engine = name =>
  common +
  part('world.mjs', 'world') +
  part('paint.mjs', 'painter') +
  part('travel.mjs', 'traveller, pick') +
  DESIGNS[name]() +
  'const WORLD = world(DESIGN);\n';

const PAGES = {
  'one-rule': [
    'One-rule peacock, endless',
    'made from one drawing and one rule: every shape holds whatever the biggest one of that shape holds',
  ],
  'every-shape': ['Every-shape peacock, endless', 'in which every closed shape is filled with smaller copies of itself'],
};
if (process.argv[1]?.endsWith('build.mjs')) {
  mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
  for (const [name, [title, about]] of Object.entries(PAGES)) {
    const html = read('page.html')
      .replaceAll('%TITLE%', title)
      .replaceAll('%ABOUT%', about)
      .replace('/*ENGINE*/', () => engine(name))
      .replace('/*WORKER*/', () => read('worker.js'))
      .replace('/*PAGE*/', () => read('page.js'));
    writeFileSync(new URL(`dist/${name}.html`, import.meta.url), html);
    console.log(`endless/dist/${name}.html ${(html.length / 1024).toFixed(0)} KB`);
  }
}
