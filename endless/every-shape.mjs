// The every-shape peacock, as the engine wants it. The design is in ../mockups/every-shape and is used as it is: 247 shapes,
// each filled with copies of itself at the places that pack.mjs found.

import { shapes } from '../mockups/every-shape/shapes.mjs';
import { PALETTES, INK } from '../mockups/every-shape/palettes.mjs';

// These three are the same as in ../mockups/every-shape/paint.mjs, which is kept as it was.
const SLIM = 0.6; // copies have slightly finer lines than the shape they fill
/** Mix two #rrggbb colours. */
const blend = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const light = c =>
  (0.3 * parseInt(c.slice(1, 3), 16) + 0.59 * parseInt(c.slice(3, 5), 16) + 0.11 * parseInt(c.slice(5, 7), 16)) / 255;
/** The second tone of a colour: a little darker if it is light, a little lighter if it is dark. */
const tone = c =>
  light(c) > 0.62 ? blend(c, '#c8702a', 0.27) : light(c) > 0.3 ? blend(c, '#1b1320', 0.24) : blend(c, '#7fb2e0', 0.25);

/** @param copies what pack.mjs wrote: {shape: [[x, y, scale, angle, mirrored], ...]} */
export function design(copies) {
  const S = shapes(),
    N = PALETTES.length,
    cols = PALETTES.map(p => Object.fromEntries(Object.entries(p).map(([k, c]) => [k, [c, tone(c)]]))),
    shifts = { feather: 1, ground: 1 }, // these copies take the next colour set; the others keep theirs, in a second tone
    // a look is: which colour set, first or second tone, normal or slim line
    look = (set, tone, slim) => (set % N) * 4 + tone * 2 + slim,
    each = f => Array.from({ length: N * 4 }, (_, l) => f(l >> 2, (l >> 1) & 1, l & 1)),
    all = {};
  for (const id in S)
    all[id] = {
      out: S[id].out,
      kids: [
        ...copies[id].map(([x, y, s, a, m]) => ({
          id,
          T: { x, y, s, a, m },
          look: each((set, tone) => (shifts[id] ? look(set + shifts[id], 0, 0) : look(set, 1 - tone, 1))),
        })),
        ...S[id].kids.map(kid => ({
          id: kid.id,
          T: kid.T || { x: 0, y: 0, s: 1, a: 0, m: 1 },
          look: each((set, tone, slim) => (kid.T ? look(set + kid.shift, 0, 0) : look(set, 0, slim))),
        })),
      ],
    };
  return {
    shapes: all,
    looks: N * 4,
    ink: INK,
    colour: (id, l) => cols[l >> 2][S[id].fill][(l >> 1) & 1],
    pen: (id, l) => S[id].w * (l & 1 ? SLIM : 1),
    whole: { id: 'feather', looks: Array.from({ length: N }, (_, set) => look(set, 0, 0)) },
  };
}
