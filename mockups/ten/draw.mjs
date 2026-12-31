// Draws the pictures and tests the drawings.
//     node mockups/ten/draw.mjs             all ten: out/<name>.jpg (levels 1 and 2), and the overview
//     node mockups/ten/draw.mjs warli       just one
//     QUICK=1 for small ones while drawing
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sharp } from '../../tests/lib.mjs';
import { away, move, round, within } from './kit.mjs';

export const ORDER = [
  'warli',
  'gond',
  'rajasthani',
  'temple',
  'pichwai',
  'kalamkari',
  'kolam',
  'ajrakh',
  'pattachitra',
  'lippan',
];
const out = f => fileURLToPath(new URL('out/' + f, import.meta.url)),
  strip = f =>
    readFileSync(new URL(f, import.meta.url), 'utf8')
      .replace(/^import .*$/gm, '')
      .replace(/^export /gm, ''),
  code = strip('../../endless/place.mjs') + strip('./paint.mjs'),
  quick = !!process.env.QUICK;

/** Do two outlines cross anywhere? */
function crossed(A, B) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return A.some((a, i) => {
    const b = A[(i + 1) % A.length];
    return B.some((c, j) => {
      const d = B[(j + 1) % B.length];
      return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    });
  });
}
/** The rules of level 1, tested on the finished drawing. */
function check(name, { shapes, first, notes }) {
  const used = {},
    opened = { [first]: 1 },
    bad = [...notes];
  for (const home in shapes) {
    const box = shapes[home].out,
      size = {},
      kids = shapes[home].holds.map(h => {
        const pts = shapes[h.shape].out.map(p => move(h.T, ...p));
        return { ...h, pts, ...round(pts), name: `${h.shape} (${h.group}) at ${round(pts).c.map(v => v.toFixed(1))}` };
      });
    for (const k of kids) {
      used[k.shape] = (used[k.shape] || 0) + 1;
      if (k.big) opened[k.shape] = (opened[k.shape] || 0) + 1;
      if (k.T.s > 1.0001) bad.push(`${k.name} in ${home} is ${k.T.s.toFixed(2)} times the "biggest"`);
      const far = Math.max(0, ...k.pts.filter(p => !within(p, box)).map(p => away(p, box)));
      if (far > 0.08) bad.push(`${k.name} sticks out of ${home} by ${far.toFixed(2)}`);
      if (/^(ring|field)/.test(k.group)) {
        const s = (size[k.group] ||= k.T.s);
        if (Math.abs(s - k.T.s) > 1e-9) bad.push(`${k.name}: not the same size as its pattern`);
      }
      for (const o of kids) {
        if (o === k || Math.hypot(o.c[0] - k.c[0], o.c[1] - k.c[1]) > o.r + k.r) continue;
        const deep = Math.max(0, ...k.pts.filter(p => within(p, o.pts)).map(p => away(p, o.pts)));
        if (deep > 0.08) bad.push(`${k.name} covers ${o.name} by ${deep.toFixed(2)}`);
        // thin shapes can cross without a corner of one lying deep in the other
        else if (kids.indexOf(o) > kids.indexOf(k) && crossed(k.pts, o.pts)) bad.push(`${k.name} crosses ${o.name}`);
      }
    }
  }
  for (const k in shapes) if (opened[k] !== 1) bad.push(`${k} is opened ${opened[k] || 0} times`);
  const back = k => {
    const f = new Set(),
      t = [k];
    while (t.length) for (const h of shapes[t.pop()].holds) if (!f.has(h.shape)) f.add(h.shape), t.push(h.shape);
    return f.has(first);
  };
  const lost = Object.keys(shapes).filter(k => !back(k));
  console.log(
    `${name}: ${Object.values(used).reduce((a, b) => a + b, 1)} shapes of ${Object.keys(shapes).length} kinds. ${lost.length ? 'Do not lead back: ' + lost.join(', ') : 'All lead back to the whole.'} ${bad.length ? bad.length + ' PROBLEMS' : 'Rules kept.'}`,
  );
  bad.slice(0, 14).forEach(b => console.log('     ' + b));
  return bad.length;
}

const browser = await launch(),
  page = await browser.newPage();
page.on('pageerror', e => console.log('script error:', e.message));
await page.setContent('<body></body>');
/** Paint twice as large and shrink, so that the smallest details come out right. */
async function shot(d, view, W, H, level) {
  const url = await page.evaluate(
    ([code, d, view, W, H, level]) =>
      (0, eval)(`(d, view, W, H, level) => {
        ${code}
        const c = Object.assign(document.createElement('canvas'), { width: 2 * W, height: 2 * H }), g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = d.paper; g.fillRect(0, 0, 2 * W, 2 * H);
        painter(d)(g, 2 * W, 2 * H, view, level);
        return c.toDataURL().split(',')[1];
      }`)(d, view, W, H, level),
    [code, d, view, W, H, level],
  );
  return sharp(Buffer.from(url, 'base64')).resize(W, H).png().toBuffer();
}
const names = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ORDER.filter(n => existsSync(new URL(`arts/${n}.mjs`, import.meta.url)));
let bad = 0;
const small = [];
for (const name of names) {
  let d;
  try {
    d = (await import(`./arts/${name}.mjs`)).design();
  } catch (e) {
    console.log(`${name}: ${e.stack.split('\n').slice(0, 4).join(' ')}`);
    bad++;
    continue;
  }
  bad += check(name, d);
  const pts = d.shapes[d.first].out,
    x = pts.map(p => p[0]),
    y = pts.map(p => p[1]),
    pad = 4,
    view = [Math.min(...x) - pad, Math.min(...y) - pad, Math.max(...x) - Math.min(...x) + 2 * pad],
    tall = Math.max(...y) - Math.min(...y) + 2 * pad,
    H = quick ? 900 : 1700,
    W = Math.round((H * view[2]) / tall),
    two = await Promise.all([1, 2].map(level => shot(d, view, W, H, level)));
  await sharp({ create: { width: 2 * W + 14, height: H, channels: 3, background: '#fff' } })
    .composite(two.map((input, i) => ({ input, left: i * (W + 14), top: 0 })))
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(out(name + '.jpg'));
  small.push([name, d.title, two, W, H, d.paper]);
}
await browser.close();
if (!quick && names.length === ORDER.length) {
  const S = 620,
    B = 58,
    label = (t, w) =>
      Buffer.from(
        `<svg width="${w}" height="${B}" xmlns="http://www.w3.org/2000/svg"><text x="50%" y="38" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="27" fill="#1b1320">${t}</text></svg>`,
      );
  for (const level of [0, 1]) {
    const tiles = [];
    for (const [i, [, title, two, , , paper]] of small.entries()) {
      const left = (i % 5) * (S + 12),
        top = Math.floor(i / 5) * (S + B + 12);
      tiles.push({ input: await sharp(two[level]).resize(S, S, { fit: 'contain', background: paper }).toBuffer(), left, top });
      tiles.push({ input: label(title, S), left, top: top + S });
    }
    await sharp({ create: { width: 5 * S + 48, height: 2 * (S + B) + 12, channels: 3, background: '#fff' } })
      .composite(tiles)
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(out(`all-level-${level + 1}.jpg`));
  }
}
process.exitCode = bad ? 1 : 0;
