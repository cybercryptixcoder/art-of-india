// Builds dist/index.html: one self-contained page, no dependencies.   Run: node build.mjs
// Also writes what the live site needs beside it: dist/_headers (with the scripts' hashes) and the files in public/.
//
// The engine files are joined into <script id="engine">, which the page runs itself AND hands to its background
// workers as text. The app files are joined into a second script, wrapped in one block so nothing leaks out.
// Order matters: these are plain scripts sharing one scope, not modules.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('./', import.meta.url);
const read = f => readFileSync(new URL('src/' + f, root), 'utf8');

export const ENGINE = ['kit', 'madhubani', 'patches', 'worlds', 'paint'].map(f => `engine/${f}.js`);
export const APP = ['camera', 'screen', 'tiles', 'frame', 'motion', 'main'].map(f => `app/${f}.js`);

const engine = ENGINE.map(read).join('\n');
const app = '{\n' + APP.map(read).join('\n') + '}\n';
for (const [name, code] of Object.entries({ engine, app }))
  if (/<\/script/i.test(code)) throw new Error(`${name} contains a closing script tag, which would end the script early`);

// The font (Mukta, SIL Open Font License, see src/fonts/OFL-Mukta.txt) and the icon go inside the page,
// so the one file still works on its own, offline, with nothing fetched from anywhere.
const font = w =>
  `@font-face{font-family:Mukta;font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(
    new URL(`src/fonts/mukta-${w}.woff2`, root),
  ).toString('base64')}) format('woff2')}`;
const fonts = [500, 600].map(font).join('\n');
const favicon = 'data:image/svg+xml,' + encodeURIComponent(read('favicon.svg').trim());

// Functions as replacements, so "$&" and friends in the code are not treated as patterns.
const html = read('page.html')
  .replace('/*FONTS*/', () => fonts)
  .replace('/*FAVICON*/', () => favicon)
  .replace('/*ENGINE*/', () => engine)
  .replace('/*APP*/', () => app);

// The live site allows only these exact inline scripts (Content-Security-Policy), so the hashes follow every build.
const hashes = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
  .join(' ');

mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/index.html', root), html);
writeFileSync(new URL('dist/_headers', root), read('_headers').replace('SCRIPT_HASHES', hashes));
cpSync(new URL('public/', root), new URL('dist/', root), { recursive: true });
console.log(`dist/index.html  ${(html.length / 1024).toFixed(0)} KB`);
