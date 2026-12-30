// Puts the mockup page together: out/index.html, one file.    Run: node mockups/every-shape/build.mjs   (after pack.mjs)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const plain = f =>
  read(f)
    .replace(/^export \{.*$/gm, '')
    .replace(/^export /gm, '');
// each file in a scope of its own, since some use the same names
const engine = `const { shapes } = (() => {${plain('shapes.mjs')}\nreturn { shapes }; })();
const { painter } = (() => {${plain('paint.mjs')}\nreturn { painter }; })();
const { PALETTES, INK } = (() => {${plain('palettes.mjs')}\nreturn { PALETTES, INK }; })();
const COPIES = ${JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(read('copies.json'))).map(([k, v]) => [k, v.map(c => c.slice(0, 5))])))};`;
mkdirSync(new URL('out/', import.meta.url), { recursive: true });
const html = read('page.html').replace('/*ENGINE*/', () => engine);
writeFileSync(new URL('out/index.html', import.meta.url), html);
console.log(`out/index.html ${(html.length / 1024).toFixed(0)} KB`);
