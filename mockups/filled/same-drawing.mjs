// PLAN A. Exactly the level 1 of ../every-shape: her drawing, without the copies that a program had packed into it.
//
// Shapes of the same kind are made exactly the same here (a petal is a petal, a bead is a bead), and only the biggest of
// each kind keeps what is drawn in it. The rule does the rest.

import { shapes as old } from '../every-shape/shapes.mjs';
import { PALETTES, INK } from '../every-shape/palettes.mjs';
import { within } from './sheet.mjs';
import { HERE, move, then, undo } from '../../endless/place.mjs';

/** Which kind of shape is it? Names in ../every-shape are like "petal-12". */
const kind = id => {
  const n = +(id.match(/-(\d+)$/) || [])[1];
  if (/^petal/.test(id)) return id.replace(/-\d+$/, '');
  if (/^(necklace|breast|pearl)/.test(id)) return 'bead';
  if (/^ray/.test(id)) return n % 2 ? 'ray' : 'ray-short';
  if (/^crest/.test(id)) return 'crest';
  if (/^(leaf|flank).*-in$/.test(id)) return 'leaf-in';
  if (/^(leaf|flank)/.test(id)) return 'leaf';
  if (id === 'iris' || id === 'glint') return 'round'; // both are circles, so they are the same shape
  return id;
};
const nearest = (line, p) =>
  line.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a));
const area = P => Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2);
/** The placement that lays outline A on outline B as well as possible, given the points i and j of each that must meet. */
function lay(A, B, i, j) {
  const [a, b, c, d] = [A[i], A[j], B[i], B[j]],
    s = Math.hypot(d[0] - c[0], d[1] - c[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
    turn = Math.atan2(d[0] - c[0], d[1] - c[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]),
    T = { x: 0, y: 0, s, a: turn, m: 1 },
    [x, y] = move(T, ...a);
  return { ...T, x: c[0] - x, y: c[1] - y };
}

/** Which one the others are copied from. The petal at the very top is the only kind that is not skewed. */
const MODEL = { petal: 'petal-23', 'petal-in': 'petal-in-23', bead: 'breast-3' };

export function design() {
  const S = old(),
    byKind = {};
  // In the old drawing a few shapes lay partly over others. A shape that is half covered is not the same shape any more, so:
  for (const id of ['iris', 'glint']) S[id].out = S[id].out.map(([x, y]) => [x, y - (id === 'iris' ? 0.13 : 0.36)]);
  for (const kid of S.ground.kids) if (kid.T && kid.T.s < 0.06) kid.T.s = 0.051; // small feathers between the large ones
  S.body.out = S.body.out.map(p => (within(p, S.ground.out) ? p : nearest(S.ground.out, p))); // her body ends on the line around it
  for (const id in S) (byKind[kind(id)] ||= []).push(id);
  const shapes = {},
    T = {}, // from the biggest of its kind to this one
    big = {};
  for (const k in byKind) {
    const model = MODEL[k] || byKind[k].reduce((a, b) => (area(S[b].out) > area(S[a].out) * 1.0001 ? b : a)),
      M = S[model].out,
      ends = /^petal/.test(k) ? [0, 32] : [0, M.length >> 1], // two points that must stay where they were
      laid = {};
    for (const id of byKind[k]) laid[id] = id === model ? HERE : lay(M, S[id].out, ...ends);
    big[k] = byKind[k].reduce((a, b) => (laid[b].s > laid[a].s * 1.0001 ? b : a));
    // the first and the last pearl get the room that is left beside her shoulders
    for (const id of ['pearl-0', 'pearl-49'])
      if (laid[id]) {
        const c = S[id].out[id === 'pearl-0' ? M.length >> 1 : 0]; // the end it shares with the next pearl
        laid[id] = then({ ...HERE, x: c[0] * 0.55, y: c[1] * 0.55, s: 0.45 }, laid[id]);
      }
    const L = laid[big[k]],
      back = undo(L);
    for (const id of byKind[k]) T[id] = id === big[k] ? HERE : then(laid[id], back);
    shapes[k] = { out: M.map(p => move(L, ...p)), pen: S[model].w, fill: S[model].fill, holds: [] };
  }
  for (const k in shapes)
    for (const kid of S[big[k]].kids)
      shapes[k].holds.push(
        kid.T
          ? { shape: 'feather', T: kid.T, fill: 'band', turn: kid.shift }
          : { shape: kind(kid.id), T: T[kid.id], fill: S[kid.id].fill, big: big[kind(kid.id)] === kid.id },
      );
  return { shapes, first: 'feather', sets: PALETTES.length, ink: INK, colour: (set, fill) => PALETTES[set][fill] };
}
