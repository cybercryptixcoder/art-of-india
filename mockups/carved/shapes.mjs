// What a stone-carver needs, on top of the kit of ../ten: figures from the friezes, a turned pillar, stairs, niches.
// All drawn here from scratch. Each is about 1 in size and stands on 0,0.
import {
  ANIMALS,
  HERE,
  STOCK,
  arc,
  away,
  bez,
  halves,
  join,
  loop,
  mix,
  move,
  polar,
  round,
  row,
  through,
  within,
} from '../ten/kit.mjs';

/** The same outline with points at even steps, corners kept, so that thin parts are tested too. */
export function even(P, n = 130) {
  const long = P.reduce((t, p, i) => t + Math.hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1]), 0);
  return P.flatMap((p, i) => {
    const q = P[(i + 1) % P.length],
      k = Math.max(1, Math.round((n * Math.hypot(q[0] - p[0], q[1] - p[1])) / long));
    return Array.from({ length: k }, (_, j) => mix(p, q, j / k));
  });
}
/** An outline that is the same left and right, from its right half, bottom to top. Parts may be curves. */
export const mirrored = (parts, n) => {
  const right = parts.flat().filter((p, i, A) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 1e-6),
    left = right.map(([x, y]) => [-x, y]).reverse();
  return even(
    [...right, ...left].filter((p, i, A) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 1e-6),
    n,
  );
};
const drawn = (P, foot, n = 8) => ({
  out: loop(
    P.map(([x, y, k]) => [x / 100, y / 100, k]),
    n,
  ),
  pen: 0.012,
  root: { ...HERE, y: -foot / 100 },
});
export const FIGURES = {
  elephant: { ...ANIMALS.elephant, pen: 0.012 },
  // prettier-ignore
  lion: drawn([[58, 22, 1], [53, 31], [43, 42], [31, 46], [20, 42], [13, 32], [8, 26, 1], [-4, 25], [-16, 28], [-28, 27], [-36, 32], [-36, 42], [-28, 49], [-15, 52, 1], [-28, 58], [-42, 51], [-46, 34], [-37, 16], [-34, 2], [-38, -12], [-36, -30, 1], [-24, -30, 1], [-27, -14], [-20, -2], [-10, 2], [10, 1], [18, -4], [18, -18], [16, -30, 1], [28, -30, 1], [27, -12], [31, -2], [40, -8], [50, -10, 1], [52, -3], [44, 2], [38, 8], [42, 14], [50, 14]], -30),
  // prettier-ignore
  horse: drawn([[60, 30, 1], [57, 37], [50, 46], [44, 56, 1], [40, 50], [32, 46], [22, 34], [12, 24], [-4, 22], [-22, 26], [-34, 22], [-44, 12], [-50, -4, 1], [-42, 2], [-36, 6], [-34, -4], [-42, -16], [-44, -30, 1], [-36, -30, 1], [-33, -18], [-24, -8], [-14, 0], [4, -1], [16, 0], [22, -10], [20, -22], [24, -30, 1], [32, -30, 1], [29, -18], [31, -6], [42, -10], [48, -22, 1], [53, -16], [46, -2], [36, 6], [34, 18], [40, 30], [50, 28], [56, 24, 1]], -30),
  // prettier-ignore
  makara: drawn([[60, 30, 1], [54, 40], [42, 38], [34, 31], [20, 32], [4, 27], [-14, 25], [-25, 31], [-26, 41], [-15, 45, 1], [-26, 54], [-40, 48], [-46, 32], [-42, 14], [-34, 0], [-31, -10], [-36, -22, 1], [-23, -22, 1], [-18, -10], [0, -8], [14, -10], [14, -22, 1], [27, -22, 1], [28, -8], [38, 0], [53, 2, 1], [46, 9], [38, 14], [47, 20]], -22),
  // prettier-ignore
  goose: drawn([[48, 37, 1], [38, 44], [29, 42], [25, 34], [29, 25], [28, 17], [16, 13], [0, 16], [-14, 19], [-25, 27], [-30, 38], [-22, 49, 1], [-37, 46], [-45, 33], [-41, 16], [-30, 3], [-18, -7], [-4, -12], [-3, -24, 1], [7, -24, 1], [10, -12], [26, -6], [38, 6], [41, 20], [37, 30], [39, 34]], -24),
  // a dancer: weight on one leg, one arm over her head. No goddess, just someone dancing
  // prettier-ignore
  dancer: drawn([[-1, 104, 1], [5, 97], [8, 90], [7, 83], [4, 79], [5, 76], [9, 76], [16, 82], [18, 90], [12, 98, 1], [16, 102], [24, 93], [23, 82], [17, 72], [12, 64], [8, 54], [15, 44], [17, 32], [13, 20], [10, 8], [15, 1], [14, 0, 1], [3, 0, 1], [3, 9], [4, 20], [0, 31, 1], [-6, 24], [-9, 16], [-7, 7], [-3, 0, 1], [-13, 0, 1], [-15, 8], [-22, 20], [-21, 34], [-16, 45], [-9, 54], [-10, 63, 1], [-17, 55], [-26, 46], [-38, 56], [-36, 64, 1], [-27, 56], [-21, 66], [-13, 75], [-5, 76], [-4, 79], [-7, 83], [-8, 90], [-6, 97]], 0, 6),
};
const corner = P => P.map(p => [p[0], p[1]]);
export const PARTS = {
  // a pillar turned on a lathe
  pillar: {
    out: mirrored(
      [
        [
          [0, 0],
          [0.11, 0],
          [0.11, 0.06],
          [0.08, 0.075],
          [0.08, 0.19],
          [0.1, 0.205],
          [0.1, 0.235],
          [0.06, 0.25],
        ],
        through(
          [
            [0.06, 0.25, 1],
            [0.05, 0.33],
            [0.058, 0.4],
            [0.1, 0.45],
            [0.058, 0.5],
            [0.05, 0.58],
            [0.058, 0.66],
            [0.095, 0.71],
            [0.055, 0.76, 1],
          ],
          5,
        ),
        [
          [0.055, 0.79],
          [0.1, 0.82],
          [0.1, 0.85],
          [0.13, 0.9],
          [0.13, 0.94],
          [0.16, 0.96],
          [0.16, 1],
          [0, 1],
        ],
      ],
      110,
    ),
    pen: 0.014,
    root: HERE,
  },
  // a recess with a cusped arch
  niche: {
    out: mirrored(
      [
        [
          [0, 0],
          [0.32, 0],
          [0.32, 0.62],
        ],
        arc([0.25, 0.66], 0.08, 120, 0, 8).map(([x, y]) => [x, y]),
        arc([0.155, 0.775], 0.095, 90, -10, 8),
        bez([0.13, 0.87], [0.1, 0.92], [0.03, 0.93], [0, 1], 6),
      ],
      110,
    ),
    pen: 0.022,
    root: HERE,
  },
  // two flights of stairs that meet at the top
  stairs: {
    out: mirrored(
      [
        [
          [0, 0],
          ...Array.from({ length: 8 }, (_, i) => [
            [0.5 - i / 16, i / 16],
            [0.5 - i / 16, (i + 1) / 16],
          ]).flat(),
          [0, 0.5],
        ],
      ],
      120,
    ),
    pen: 0.014,
    root: HERE,
  },
  // a pot of plenty, a bell
  pot: {
    out: mirrored(
      [
        [
          [0, 0],
          [0.16, 0],
          [0.13, 0.08],
        ],
        through(
          [
            [0.13, 0.08, 1],
            [0.36, 0.28],
            [0.36, 0.52],
            [0.16, 0.7, 1],
          ],
          10,
        ),
        [
          [0.26, 0.8],
          [0.12, 0.84],
        ],
        through(
          [
            [0.12, 0.84, 1],
            [0.09, 0.93],
            [0, 1, 1],
          ],
          6,
        ),
      ],
      90,
    ),
    pen: 0.03,
    root: HERE,
  },
  bell: {
    out: mirrored(
      [
        [
          [0, 0],
          [0.42, 0],
          [0.42, 0.09],
        ],
        through(
          [
            [0.42, 0.09, 1],
            [0.3, 0.26],
            [0.27, 0.6],
            [0.16, 0.8],
            [0.06, 0.86, 1],
          ],
          8,
        ),
        [
          [0.06, 1],
          [0, 1],
        ],
      ],
      80,
    ),
    pen: 0.035,
    root: HERE,
  },
};
const thin = Object.fromEntries(Object.entries(STOCK).map(([k, v]) => [k, { ...v, pen: 0.02 }]));
const SHAPES = { ...thin, ...FIGURES, ...PARTS };
export const pick = names => Object.fromEntries(names.split(' ').map(n => [n, SHAPES[n]]));
/** A row across, from -x to x, at height y. deg turns each shape; m = -1 mirrors it. */
export const across = (x, y, n, deg = 0, m = 1) => row([-x, y], [x, y], n).map(([p]) => [p, deg, m]);
/** A scroll: the same curl by turns from below and from above, tooth in tooth. */
export const scroll = (x, y0, y1, n) =>
  row([-x, 0], [x, 0], n).map(([p], i) => (i % 2 ? [[p[0], y1], 180, 1] : [[p[0], y0], 0, 1]));
export { arc, away, bez, corner, halves, join, mix, move, polar, round, row, STOCK, through, within };
