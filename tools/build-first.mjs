// Builds the first version, Endless Madhubani: src/ -> first/index.html, one self-contained page.   Run: npm run first:build
// It is kept as a record and is not deployed. The site is in atlas/ and is built by build.mjs.
//
// The engine files are joined into <script id="engine">, which the page runs itself AND hands to its background
// workers as text. The app files are joined into a second script, wrapped in one block so nothing leaks out.
// Order matters: these are plain scripts sharing one scope, not modules.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL('src/' + f, root), 'utf8');

export const ENGINE = ['kit', 'madhubani', 'patches', 'worlds', 'paint'].map(f => `engine/${f}.js`);
export const APP = ['camera', 'screen', 'tiles', 'frame', 'motion', 'main'].map(f => `app/${f}.js`);

const engine = ENGINE.map(read).join('\n');
const app = '{\n' + APP.map(read).join('\n') + '}\n';
for (const [name, code] of Object.entries({ engine, app }))
  if (/<\/script/i.test(code)) throw new Error(`${name} contains a closing script tag, which would end the script early`);

// Functions as replacements, so "$&" and friends in the code are not treated as patterns.
const html = read('page.html')
  .replace('/*ENGINE*/', () => engine)
  .replace('/*APP*/', () => app);

mkdirSync(new URL('first/', root), { recursive: true });
writeFileSync(new URL('first/index.html', root), html);
console.log(`first/index.html  ${(html.length / 1024).toFixed(0)} KB`);
