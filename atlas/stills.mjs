// Pictures made with the engine itself.
//     node stills.mjs thumbs           the small pictures of the gallery -> data/thumbs.json
//     node stills.mjs sheet            every art form in every style      -> images/styles.jpg
//     node stills.mjs dive             three dives, each in twelve steps  -> images/dive-*.jpg
//     node stills.mjs share            the picture for link previews and the icon for phones  -> public/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from './tools.mjs';
import { ARTS } from './arts.mjs';
import { data, engine } from './build.mjs';

const browser = await launch(),
  page = await browser.newPage();
page.on('pageerror', e => console.log('script error:', e.message));
await page.setContent('<body></body>');
await page.evaluate(src => void (0, eval)(src.replace(/^const /gm, 'var ')), engine);
/** The whole picture in a box, as it lies in the bigger one. room = how much of the box it fills. */
export async function still(id, style, start, W, H, { room = 0.94, paper = false } = {}) {
  const text = await data(id);
  const url = await page.evaluate(
    ([text, style, start, W, H, room]) => {
      const w = world(dress(JSON.parse(text), style, start)),
        way = traveller(w),
        o = w.S[w.whole.id],
        xs = o.out.map(p => p[0]),
        ys = o.out.map(p => p[1]),
        [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
        s = Math.min((W * room) / (r - l), (H * room) / (t - b)),
        [p, T] = way.enclosing(
          way.first(),
          { x: (-s * (l + r)) / 2, y: (-s * (b + t)) / 2, s, a: 0, m: 1 },
          { x: 0, y: 0, w: W, h: H },
        ),
        c = Object.assign(document.createElement('canvas'), { width: 2 * W, height: 2 * H });
      painter(w)(c.getContext('2d', { willReadFrequently: true }), {
        id: p.id,
        look: p.look,
        T,
        e: way.height(p),
        left: -W / 2,
        top: H / 2,
        k: 2,
        W: 2 * W,
        H: 2 * H,
      });
      return c.toDataURL().split(',')[1];
    },
    [text, style, start, W, H, room],
  );
  return sharp(Buffer.from(url, 'base64')).resize(W, H).png().toBuffer();
}
const what = process.argv[2];
if (what === 'thumbs') {
  const all = {};
  for (const a of ARTS) {
    const img = await still(a.id, a.style || 'painted', 0, 260, 260, { room: 1.02 }),
      webp = await sharp(img).webp({ quality: 74 }).toBuffer();
    all[a.id] = { picture: 'data:image/webp;base64,' + webp.toString('base64') };
    console.log(a.id, (webp.length / 1024).toFixed(0) + ' KB');
  }
  writeFileSync(new URL('data/thumbs.json', import.meta.url), JSON.stringify(all));
}
if (what === 'sheet') {
  mkdirSync(new URL('images/', import.meta.url), { recursive: true });
  const S = +(process.env.SIZE || 240),
    names = process.argv.slice(3).length ? process.argv.slice(3) : ARTS.map(a => a.id),
    styles = (process.env.STYLES || 'painted,carved,drawn').split(','),
    across = Math.min(10, names.length), // art forms beside each other, their styles below each other
    down = Math.ceil(names.length / across),
    tall = styles.length * (S + 8) + 16,
    tiles = [];
  for (const [i, id] of names.entries())
    for (const [j, style] of styles.entries())
      tiles.push({
        input: await still(id, style, +(process.env.START || 0), S, S),
        left: (i % across) * (S + 8),
        top: Math.floor(i / across) * tall + j * (S + 8),
      });
  const out = process.env.OUT || fileURLToPath(new URL('images/styles.jpg', import.meta.url));
  await sharp({ create: { width: across * (S + 8) - 8, height: down * tall - 24, channels: 3, background: '#fff' } })
    .composite(tiles)
    .jpeg({ quality: 88 })
    .toFile(out);
}
if (what === 'dive') {
  mkdirSync(new URL('images/', import.meta.url), { recursive: true });
  const [W, H, C, N] = [360, 240, 4, 12];
  for (const [id, style, dive] of [
    ['doorway', 'carved', 2],
    ['gond', 'painted', 1],
    ['stepwell', 'drawn', 1],
  ]) {
    const steps = await page.evaluate(
      ([text, style, dive, W, H, N]) => {
        const w = world(dress(JSON.parse(text), style, 0)),
          way = traveller(w),
          paint = painter(w),
          box = { x: 0, y: 0, w: W, h: H },
          out = [];
        let [p, T] = way.enclosing(way.first(), { x: 0, y: -115, s: 2.3, a: 0, m: 1 }, box);
        const d = way.diver(p, T, dive);
        for (let i = 0; i < N; i++) {
          const c = Object.assign(document.createElement('canvas'), { width: 2 * W, height: 2 * H });
          paint(c.getContext('2d', { willReadFrequently: true }), {
            id: p.id,
            look: p.look,
            T,
            e: way.height(p),
            left: -W / 2,
            top: H / 2,
            k: 2,
            W: 2 * W,
            H: 2 * H,
          });
          out.push(c.toDataURL().split(',')[1]);
          for (let j = 0; j < 6; j++) {
            const [x, y] = d.goal(p, T),
              f = 1.25;
            T = { ...T, x: x + (T.x - x) * f, y: y + (T.y - y) * f, s: T.s * f };
            [p, T] = way.enclosing(p, T, box);
          }
        }
        return out;
      },
      [await data(id), style, dive, W, H, N],
    );
    const tiles = await Promise.all(
      steps.map(async (u, i) => ({
        input: await sharp(Buffer.from(u, 'base64')).resize(W, H).png().toBuffer(),
        left: (i % C) * (W + 8),
        top: Math.floor(i / C) * (H + 8),
      })),
    );
    await sharp({ create: { width: C * (W + 8) - 8, height: (N / C) * (H + 8) - 8, channels: 3, background: '#fff' } })
      .composite(tiles)
      .jpeg({ quality: 88 })
      .toFile(fileURLToPath(new URL(`images/dive-${id}.jpg`, import.meta.url)));
  }
}
if (what === 'share') {
  const gap = 8,
    big = 630,
    [w, h] = [(1200 - big - 2 * gap) / 2, (big - gap) / 2],
    at = (x, y) => ({ left: big + gap + x * (w + gap), top: y * (h + gap) }),
    tiles = [
      { input: await still('madhubani', 'painted', 0, big, big, { room: 1 }), left: 0, top: 0 },
      { input: await still('gond', 'painted', 0, w, h, { room: 0.98 }), ...at(0, 0) },
      { input: await still('doorway', 'carved', 0, w, h, { room: 1.04 }), ...at(1, 0) },
      { input: await still('gopuram', 'carved', 0, w, h, { room: 1 }), ...at(0, 1) },
      { input: await still('stepwell', 'carved', 0, w, h, { room: 1.08 }), ...at(1, 1) },
    ],
    file = name => fileURLToPath(new URL(name, new URL('public/', import.meta.url)));
  await sharp({ create: { width: 1200, height: big, channels: 3, background: '#1c1524' } })
    .composite(tiles)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(file('share.jpg'));
  // phones round the corners themselves
  const square = readFileSync(file('favicon.svg'), 'utf8').replace(' rx="14"', '');
  await sharp(Buffer.from(square), { density: 300 }).resize(180, 180).png({ palette: true }).toFile(file('apple-touch-icon.png'));
}
await browser.close();
