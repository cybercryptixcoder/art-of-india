// A small web server for trying the site out. It sends the same headers as Cloudflare Pages, from _headers.
//     node serve.mjs        dist/ at http://localhost:8080      PORT=3000 for another port
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
/** Reads _headers: a path, then its headers, each indented. A star stands for anything. */
function rules(text) {
  const all = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (/^\S/.test(line))
      all.push({
        path: RegExp(
          '^' +
            line
              .trim()
              .split('*')
              .map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
              .join('.*') +
            '$',
        ),
        set: [],
      });
    else
      all.at(-1).set.push(
        line
          .trim()
          .split(/:\s*(.*)/s)
          .slice(0, 2),
      );
  }
  return all;
}
/** Serves a folder. Port 0 = any free one. */
export function serve(folder, port = 0) {
  const all = rules(readFileSync(join(folder, '_headers'), 'utf8'));
  const server = createServer((ask, answer) => {
    const path = decodeURIComponent(new URL(ask.url, 'http://x').pathname),
      asked = join(folder, normalize(path), path.endsWith('/') ? 'index.html' : ''),
      wanted = !extname(asked) && existsSync(asked + '.html') ? asked + '.html' : asked, // /view is view.html, as on Cloudflare Pages
      found = path !== '/_headers' && wanted.startsWith(folder) && existsSync(wanted) && statSync(wanted).isFile(),
      file = found ? wanted : join(folder, '404.html');
    answer.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream');
    for (const r of all) if (r.path.test(path)) for (const [name, value] of r.set) answer.setHeader(name, value);
    answer.writeHead(found ? 200 : 404);
    createReadStream(file).pipe(answer);
  });
  return new Promise(done =>
    server.listen(port, () => done({ url: `http://localhost:${server.address().port}/`, close: () => server.close() })),
  );
}
if (process.argv[1]?.endsWith('serve.mjs')) {
  const { url } = await serve(fileURLToPath(new URL('dist/', import.meta.url)), +(process.env.PORT || 8080));
  console.log(`Endless is at ${url}`);
}
