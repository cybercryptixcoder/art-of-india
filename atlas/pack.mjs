// Turns a drawing into plain data: the outline, line work and contents of each kind of shape, and the colours.
// Laying out a drawing takes seconds, reading the data takes milliseconds.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { linesOf } from './lines.mjs';

const fix = (v, n) => +v.toFixed(n),
  flat = pts => pts.flatMap(p => [fix(p[0], 4), fix(p[1], 4)]);
/** What a drawing needs before it can go on for ever. */
const FIXES = {
  // seen from outside, the disc is itself a mirror: so a mirror has the colour of the disc it holds
  lippan: d => (d.colours[0] = { ...d.colours[0], mirror: d.colours[0].ground }),
};
/** Changes whenever the data would. */
export function mark(art) {
  const all = createHash('sha1');
  for (const f of ['pack.mjs', 'lines.mjs', art.from, '../mockups/ten/kit.mjs', '../mockups/carved/shapes.mjs'])
    all.update(readFileSync(new URL(f, import.meta.url), 'utf8'));
  return all.update(JSON.stringify(art)).digest('hex').slice(0, 12);
}
export async function lay(art) {
  const d = (await import(art.from)).design(),
    kinds = Object.keys(d.shapes),
    fills = [...new Set(['ground', ...kinds.flatMap(k => d.shapes[k].holds.map(h => h.fill))])];
  let { colours } = d;
  if (d.colour)
    colours = Array.from({ length: d.all }, (_, set) =>
      Object.fromEntries([...fills.map(f => [f, d.colour(set, f, 0)]), ['line', d.ink]]),
    );
  d.colours = colours.map(c => ({ ...c }));
  FIXES[art.id]?.(d);
  const looks = [], // [fill, turn, pal or -1, cut]
    find = {};
  const lookOf = h => {
    const l = [fills.indexOf(h.fill), h.pal === undefined ? h.turn || 0 : 0, h.pal ?? -1, h.cut ? 1 : 0],
      key = l.join();
    return (find[key] ??= looks.push(l) - 1);
  };
  return {
    id: art.id,
    first: kinds.indexOf(d.first),
    sets: d.sets, // colour sets that take turns
    fills,
    ...(art.ground && { ground: fills.indexOf(art.ground) }), // the colour of the whole where it lies inside itself
    colours: d.colours,
    looks,
    kinds: kinds.map(k => {
      const o = d.shapes[k];
      return {
        id: k,
        out: flat(o.out),
        pen: fix(o.pen, 5),
        lines: (art.bare
          ? []
          : linesOf(
              k,
              o.out.map(p => [p[0], p[1]]),
              o.pen,
              k === d.first,
            )
        ).map(m => [fix(m.w, 5), m.closed ? 1 : 0, flat(m.pts)]),
        holds: o.holds.map(h => [
          kinds.indexOf(h.shape),
          fix(h.T.x, 5),
          fix(h.T.y, 5),
          +h.T.s.toPrecision(8),
          fix(h.T.a, 7),
          h.T.m,
          lookOf(h),
        ]),
      };
    }),
  };
}
