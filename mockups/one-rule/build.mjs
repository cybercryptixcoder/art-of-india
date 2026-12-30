// Joins the files into one script that needs nothing else.    Run: node mockups/one-rule/build.mjs   (writes out/index.html)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const plain = f =>
  read(f)
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '');
const part = (file, names) => `const { ${names} } = (() => {\n${plain(file)}\nreturn { ${names} };\n})();\n`;
export const ENGINE =
  part('plan.mjs', 'SHAPES, PEN, plan') +
  part('rule.mjs', 'read, holds, then, undo, move') +
  part('paint.mjs', 'painter') +
  part('palettes.mjs', 'PALETTES, INK');
if (process.argv[1]?.endsWith('one-rule/build.mjs') || process.argv[1]?.endsWith('build.mjs')) {
  mkdirSync(new URL('out/', import.meta.url), { recursive: true });
  if (existsSync(new URL('page.html', import.meta.url))) {
    const html = read('page.html').replace('/*ENGINE*/', () => ENGINE);
    writeFileSync(new URL('out/index.html', import.meta.url), html);
    console.log(`out/index.html ${(html.length / 1024).toFixed(0)} KB`);
  }
}
