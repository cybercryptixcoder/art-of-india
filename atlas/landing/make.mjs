// Draws every picture of the landing page with the engine, and writes down where things are:
//     node landing/make.mjs            -> landing/pictures/*.webp and landing/front.json
// The build only copies them, so it needs no browser. Run this after changing a drawing, a print, a spray or the map.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { ARTS } from '../arts.mjs';
import { data } from '../build.mjs';
import { dress } from '../styles.mjs';
import { then, HERE } from '../place.mjs';
import { world } from '../world.mjs';
import { art, close, paint, sharp } from './draw.mjs';
import { EDGE, PRINTED, STATES, cloth } from './map.mjs';
import { print } from './prints.mjs';
import { SPRAYS } from './sprays.mjs';

const here = f => new URL(f, import.meta.url),
  save = async (name, png, quality = 84) => {
    const w = await sharp(png).webp({ quality, alphaQuality: 90, effort: 6 }).toBuffer();
    writeFileSync(here(`pictures/${name}.webp`), w);
    return w.length;
  },
  r = (v, n = 0) => +v.toFixed(n);
rmSync(here('pictures/'), { recursive: true, force: true });
mkdirSync(here('pictures/'), { recursive: true });
const front = { prints: {}, wholes: {}, cloths: {}, states: [] };
let bytes = 0;

// ---- flowers, leaves, birds: only those that are used, about twice as large as they are shown ----
const largest = {};
for (const s of Object.values(SPRAYS)) for (const i of s.items) largest[i.name] = Math.max(largest[i.name] || 0, i.size);
for (const [name, px] of Object.entries({
  elephant: 190,
  deer: 190,
  parrot: 170,
  fish: 150,
  gold: 130,
  coral: 190,
  paisley: 150,
  carp: 150,
}))
  largest[name] = Math.max(largest[name] || 0, px / 13); // those that drift past
for (const [name, size] of Object.entries(largest)) {
  const px = Math.min(440, Math.round(Math.max(110, size * 13))),
    q = await print(name, px, 3);
  bytes += await save('print-' + name, q.png);
  front.prints[name] = [q.w, q.h];
}

// ---- all whole pictures in their own outline, and where each holds itself the right way up ----
for (const a of ARTS) {
  const text = await data(a.id),
    w = world(dress(JSON.parse(text), a.style || 'painted', 0)),
    o = w.S[w.whole.id],
    xs = o.out.map(p => p[0]),
    ys = o.out.map(p => p[1]),
    [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    side = Math.max(x1 - x0, y1 - y0),
    // the copy of itself that the picture falls into
    inner = w.exits
      .map(way => {
        let id = w.whole.id,
          T = HERE;
        for (const i of way) (T = then(T, w.S[id].kids[i].T)), (id = w.S[id].kids[i].id);
        return { ...T, way };
      })
      .filter(T => T.m === 1 && Math.abs(T.a) < 1e-3)
      .sort((p, q) => q.s - p.s)[0],
    pen = Math.min(o.pen || 0, side * 0.008),
    box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 2 * pen, h: y1 - y0 + 2 * pen },
    k = 520 / Math.max(box.w, box.h),
    png = await paint(await art(a.id), { style: a.style || 'painted', box, k, keep: [o.out], pen: pen * 1.6, small: 2.4 });
  bytes += await save('whole-' + a.id, png, 80);
  // after how many times does it have its first colours again?
  let period = 0,
    look = w.whole.looks[0];
  do {
    let id = w.whole.id;
    for (const i of inner.way) (look = w.S[id].kids[i].look[look]), (id = w.S[id].kids[i].id);
    period++;
  } while (look !== w.whole.looks[0] && period < 12);
  front.wholes[a.id] = {
    w: Math.round(box.w * k),
    h: Math.round(box.h * k),
    id: w.whole.id,
    look: w.whole.looks[0],
    line: w.all[w.whole.looks[0]].line,
    pen: r(pen, 3),
    box: [r(box.x, 3), r(box.y, 3), r(box.w, 3), r(box.h, 3)],
    inner: [inner.x, inner.y, inner.s],
    period,
    out: o.out.flat().map(v => r(v, 2)),
  };
}

// ---- the map, in units of two kilometres, y down ----
const U = 2,
  X = x => r((x - EDGE.x0) / U),
  Y = y => r((EDGE.y1 - y) / U),
  path = loops =>
    loops
      .map(L => {
        let [px, py] = [X(L[0][0]), Y(L[0][1])],
          d = `M${px} ${py}l`;
        for (const [x, y] of L.slice(1)) {
          const [a, b] = [X(x), Y(y)];
          if (a === px && b === py) continue;
          d += `${d.endsWith('l') ? '' : ' '}${a - px} ${b - py}`;
          [px, py] = [a, b];
        }
        return d + 'z';
      })
      .join('');
front.size = [X(EDGE.x1), Y(EDGE.y0)];
for (const s of STATES)
  front.states.push({ name: s.name, d: path(s.loops), arts: ARTS.filter(a => PRINTED[a.id].state === s.name).map(a => a.id) });
for (const id in PRINTED) {
  const q = await cloth(id, 0.5);
  bytes += await save('cloth-' + id, q.png, 82);
  front.cloths[id] = [q.x - EDGE.x0, EDGE.y1 - q.y, q.w, q.h].map(v => r(v / U, 1));
}
writeFileSync(here('front.json'), JSON.stringify(front));
console.log(`${(bytes / 1e6).toFixed(2)} MB of pictures`);
await close();
process.exit(0);
