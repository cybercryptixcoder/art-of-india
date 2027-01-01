// The map: every state that has an art form here is filled with it, like cloth printed with its shapes and cut to the state.
// Shapes stand in even rows. Only whole ones are there.
import fs from 'node:fs';
import { sheet, region, floor } from '../compose.mjs';
import { art, paint } from './draw.mjs';
import { ARTS } from '../arts.mjs';

const raw = JSON.parse(fs.readFileSync(new URL('states.json', import.meta.url)));
const NAMES = {
  'Andaman & Nicobar Island': 'Andaman and Nicobar Islands',
  'Arunanchal Pradesh': 'Arunachal Pradesh',
  'Dadara & Nagar Havelli': 'Dadra and Nagar Haveli',
  'Daman & Diu': 'Daman and Diu',
  'Jammu & Kashmir': 'Jammu, Kashmir and Ladakh',
  'NCT of Delhi': 'Delhi',
};
const area = L => L.reduce((t, p, i) => { const q = L[(i + 1) % L.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2; // prettier-ignore
/** All states: {name, loops in kilometres, y up; the land lies to the left of every loop}. */
export const STATES = raw.features.map(f => {
  const g = f.geometry,
    parts = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates],
    loops = parts.flatMap(P =>
      P.map((Q, i) => {
        const L = Q.slice(0, -1).map(([x, y]) => [x / 1000, y / 1000]);
        return area(L) > 0 === (i === 0) ? L : L.reverse();
      }),
    );
  return { name: NAMES[f.properties.ST_NM] || f.properties.ST_NM, loops: loops.filter(L => Math.abs(area(L)) > 60) };
});
/** Which art form belongs to which state, and how it is printed there: ground, large shape, small shape between: [shape, colour, size]. */
export const PRINTED = {
  madhubani: { state: 'Bihar', on: ['b1'], big: ['feather', ['body']], small: ['fish', ['fish']] },
  gond: { state: 'Madhya Pradesh', on: ['ground'], big: ['leaf', ['sun']], small: ['bird', ['bird']] },
  warli: { state: 'Maharashtra', on: ['ground'], big: ['circle', ['ground', 1]], small: ['triangle', ['ground', 1]] },
  pattachitra: { state: 'Odisha', on: ['ground'], big: ['flower', ['white']], small: ['leaf', ['a']] },
  pichwai: { state: 'Rajasthan', on: ['ground'], big: ['lotus', ['pink']], small: ['drop', ['rose']] },
  rajasthani: { state: 'Rajasthan', on: ['ground'], big: ['flower', ['b']], small: ['elephant', ['a']] },
  kalamkari: { state: 'Andhra Pradesh', on: ['ground'], big: ['paisley', ['ground', 1]], small: ['flower', ['d']] },
  ajrakh: { state: 'Gujarat', on: ['ground'], big: ['star', ['a']], small: ['diamond', ['d']] },
  kolam: { state: 'Tamil Nadu', on: ['ground', 1], big: ['flower', ['ground']], small: ['gap', ['dot']] },
  lippan: { state: 'Gujarat', on: ['red'], big: ['flower', ['ground', 1]], small: ['diamond', ['gold']] },
  tower: { state: 'Madhya Pradesh', on: ['a'], big: ['tower', ['d']], small: ['diamond', ['d']] },
  wall: { state: 'Karnataka', on: ['ground'], big: ['flower', ['d']], small: ['elephant', ['d']] },
  ceiling: { state: 'Rajasthan', on: ['ground'], big: ['circle', ['d']], small: ['leaf', ['d']] },
  wheel: { state: 'Odisha', on: ['ground'], big: ['circle', ['a']], small: ['leaf', ['d']] },
  doorway: { state: 'Madhya Pradesh', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  gopuram: { state: 'Tamil Nadu', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  palace: { state: 'Rajasthan', on: ['ground'], big: ['palace', ['d']], small: ['flower', ['d']] },
  window: { state: 'Gujarat', on: ['ground'], big: ['flower', ['stone']], small: ['leaf', ['b']] },
  stepwell: { state: 'Rajasthan', on: ['a'], big: ['square', ['ground']], small: ['scale', ['b']] },
};
/** A state in one art form: {png, x, y: its left and top in kilometres, w, h}. k = pixels per kilometre. */
export async function cloth(id, k) {
  const way = PRINTED[id],
    { loops } = STATES.find(s => s.name === way.state),
    s = sheet(await art(id)),
    L = ([name, by = 0]) => s.look(name, by),
    root = s.kind('my paper', [[-9e3, -9e3], [9e3, -9e3], [9e3, 9e3], [-9e3, 9e3]], { root: true }), // prettier-ignore
    PEN = 4,
    BIG = way.size || 66,
    SMALL = BIG * 0.46;
  s.data.deep = 60;
  for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.5);
  loops.forEach((loop, n) => {
    if (area(loop) < 0) return;
    const me = s.kind(`my ${n}`, loop, { pen: PEN });
    s.put(root, me, ...s.size(me).c, 1, 0, L(way.on));
    const land = region([loop], 6),
      fit = (kind, h) => ((z = s.size(kind)) => h / Math.max(z.w, z.h))(),
      dx = BIG * (way.wide || 1.62),
      dy = BIG * (way.high || 0.84),
      clear = (x, y) => land.dist(x, y) > 11,
      // rows of large shapes, every other row moved by half, and a small one in each space between.
      // Where a large one has no room, a small one may have
      lattice = ([cx, cy], lay) => {
        const spots = [];
        for (let j = Math.floor((land.y0 - cy) / dy) - 1; cy + j * dy < land.y0 + land.ny * 6 + dy; j++)
          for (let i = Math.floor((land.x0 - cx) / dx) - 1; cx + i * dx < land.x0 + land.nx * 6 + dx; i++)
            for (const q of [0, 1]) spots.push([cx + (i + (j & 1 ? 0.5 : 0) + q / 2) * dx, cy + j * dy, q]);
        return spots.reduce((t, [x, y, q]) => t + (land.dist(x, y) > 0 ? lay(x, y, q) : 0), 0);
      },
      room = floor(s, clear, 60),
      [big, small] = [way.big, way.small],
      kb = fit(big[0], BIG * (big[2] || 1)),
      ks = fit(small[0], SMALL * (small[2] || 1));
    // move the cloth until as many as possible lie on it whole
    let best = [-1];
    for (let u = 0; u < 1; u += 0.125)
      for (let v = 0; v < 1; v += 0.125) {
        const at = [land.x0 + u * dx, land.y0 + v * 2 * dy],
          n = lattice(at, (x, y, q) => (q ? 0.2 * room.free(small[0], x, y, ks) : room.free(big[0], x, y, kb) ? 1 : 0.2 * room.free(small[0], x, y, ks)));
        if (n > best[0]) best = [n, at];
      }
    lattice(best[1], (x, y, q) => {
      if (q || !room.put(me, big[0], x, y, kb, 0, L(big[1]))) room.put(me, small[0], x, y, ks, 0, L(small[1]));
      return 0;
    });
  });
  const all = loops.flat(),
    [x0, x1, y0, y1] = [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))],
    m = PEN,
    box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  const png = await paint(s.data, { root, style: 'painted', box, k, keep: loops, pen: PEN, small: 2 });
  return { png, x: x0 - m, y: y1 + m, w: box.w, h: box.h };
}
/** The size of the whole map, in kilometres. */
export const EDGE = (pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) }))(STATES.flatMap(s => s.loops.flat())); // prettier-ignore
export { ARTS };
