// The map: every state that has an art form here is filled with it, like cloth printed with its shapes and cut to the state.
// Shapes stand in even rows. Only whole ones are there.
import fs from 'node:fs';
import { sheet, region, weave } from '../compose.mjs';
import { art, paint } from './draw.mjs';
import { ARTS } from '../arts.mjs';
import { PRINTED } from './cloths.mjs';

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
/** A state in one art form: {png, x, y: its left and top in kilometres, w, h}. k = pixels per kilometre. */
export async function cloth(id, k) {
  const way = PRINTED[id],
    { loops } = STATES.find(s => s.name === way.state),
    s = sheet(await art(id)),
    L = ([name, by = 0]) => s.look(name, by),
    root = s.kind('my paper', [[-9e3, -9e3], [9e3, -9e3], [9e3, 9e3], [-9e3, 9e3]], { root: true }), // prettier-ignore
    PEN = 4;
  s.data.deep = 60;
  for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.5);
  loops.forEach((loop, n) => {
    if (area(loop) < 0) return;
    const me = s.kind(`my ${n}`, loop, { pen: PEN });
    s.put(root, me, ...s.size(me).c, 1, 0, L(way.on));
    weave(s, me, region([loop], 6), {
      big: [way.big[0], L(way.big[1])],
      small: [way.small[0], L(way.small[1])],
      size: 66,
      margin: 11,
    });
  });
  const all = loops.flat(),
    [x0, x1, y0, y1] = [
      Math.min(...all.map(p => p[0])),
      Math.max(...all.map(p => p[0])),
      Math.min(...all.map(p => p[1])),
      Math.max(...all.map(p => p[1])),
    ],
    m = PEN,
    box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  const png = await paint(s.data, { root, style: 'painted', box, k, keep: loops, pen: PEN, small: 2 });
  return { png, x: x0 - m, y: y1 + m, w: box.w, h: box.h };
}
/** The size of the whole map, in kilometres. */
export const EDGE = (pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) }))(STATES.flatMap(s => s.loops.flat())); // prettier-ignore
export { ARTS, PRINTED };
