// Line work: what the pen adds inside a shape. An elephant gets an ear, a leaf its veins, a dancer a face and pleats.
//
// These lines belong to the KIND of shape, like its outline. So the one rule carries them along: every elephant has the ear,
// however small it is. They lie under everything the shape holds.
//
// Coordinates are those of the stock shapes, about 1 in size (figures: times 100).

import { STOCK, ANIMALS, away, contour, move, polar, through, undo, within } from '../mockups/ten/kit.mjs';
import { FIGURES, PARTS } from '../mockups/carved/shapes.mjs';

const line = (w, ...P) => ({ w, pts: P.length > 2 ? through(P, 6) : P }),
  ring = (w, ...P) => ({ w, pts: through([P[P.length - 1], ...P, P[0], P[1]], 6).slice(6, -6), closed: true }),
  dot = (w, x, y) => ({
    w,
    pts: [
      [x, y],
      [x + 0.01, y],
    ],
  }),
  /** Figures are drawn in hundredths. */
  small = list => list.flat().map(m => ({ ...m, w: m.w / 100, pts: m.pts.map(([x, y]) => [x / 100, y / 100]) })),
  eye = (x, y, s = 3, way = 1) => [
    ring(0.7, [x - s * way, y - s * 0.12], [x, y + s * 0.72], [x + s * 1.15 * way, y - s * 0.05], [x, y - s * 0.5]),
    dot(s * 0.62, x + 0.1 * s * way, y + s * 0.08),
  ],
  toes = (a, b, y, n = 3) =>
    Array.from({ length: n }, (_, i) =>
      line(
        0.6,
        [a + ((b - a) * i) / n + 0.5, y],
        [a + ((b - a) * (i + 0.5)) / n, y + 3.4],
        [a + ((b - a) * (i + 1)) / n - 0.5, y],
      ),
    ),
  bands = (a, b, ...ys) => ys.map(y => line(0.7, [a, y], [b, y]));

const FIGURE_LINES = {
  elephant: small([
    ring(0.9, [27, 36], [16, 30], [13, 16], [19, 4], [27, 8], [32, 19], [32, 30]),
    line(0.6, [24, 31], [18, 24], [17.5, 14], [22, 9]),
    eye(41, 24, 3.4),
    ring(0.7, [44, 12], [49.5, 7.5], [55.6, 8.4], [49.5, 3.2], [44.5, 6]),
    line(0.6, [50, -1], [55.8, 0]),
    line(0.6, [50.4, -5.5], [55.6, -4.6]),
    line(0.6, [51.6, -10], [55.4, -9.4]),
    line(0.6, [54.4, 14], [49.4, 13]),
    line(0.6, [53, 20], [48.6, 17.6]),
    toes(22.6, 36.4, -35.6),
    toes(-32.6, -18.6, -35.6),
    bands(22.6, 35.4, -24, -27),
    bands(-33.2, -19, -24, -27),
    line(0.8, [-38, 19], [-33.6, 9], [-34, -4], [-32, -10]),
    line(0.6, [-32, -10], [-33.4, -14]),
    line(0.6, [-32, -10], [-30.6, -14]),
    line(0.6, [36, 38], [31, 41], [27, 39]),
  ]),
  lion: small([
    eye(47, 30.5, 2.8),
    dot(1.6, 54.4, 25.6),
    line(0.6, [54, 22.4], [50, 19.6], [46.4, 20.6]),
    Array.from({ length: 11 }, (_, i) => {
      const g = 196 + i * 16.5,
        c = [40, 27];
      return line(0.75, polar(g, 10.4, c), polar(g + 7, 14, c), polar(g + 1, i > 8 ? 16 : 18, c));
    }),
    line(0.8, ...Array.from({ length: 9 }, (_, i) => polar(188 + i * 21, 9.6, [40, 27]))),
    line(0.8, [-16, 14], [-25, 18], [-33, 11], [-32, 1], [-25, -2], [-21, 4], [-25, 8]),
    line(0.7, [-3, 19], [-1, 12], [-3, 6]),
    line(0.7, [2, 19], [4, 12], [2, 6]),
    line(0.7, [-33, 27], [-41, 37], [-38, 50], [-26, 54.6]),
    toes(16.6, 27.6, -29.6),
    toes(-35.6, -24.4, -29.6),
    line(0.6, [46.6, -8], [48.8, -4.6]),
    line(0.6, [50, -7], [50.8, -4]),
  ]),
  horse: small([
    eye(49, 37.6, 2.6),
    dot(1.5, 56.6, 31.4),
    line(0.7, [54.6, 40], [51.4, 28]),
    line(0.7, [42.6, 51], [41.4, 40], [42, 30.4]),
    line(0.6, [52.8, 33.6], [42, 36.6]),
    [
      [37, 48, 37, 41],
      [32.4, 45.8, 33.6, 39],
      [28, 41.6, 30, 35.4],
      [23.8, 36, 26.4, 30.4],
      [19, 30, 22, 25],
      [14, 25.4, 17.4, 20.8],
    ].map(([a, b, c, d]) => line(0.8, [a, b], [(a + c) / 2 + 1.4, (b + d) / 2], [c, d])),
    line(0.8, [15, 24.6], [27, 8], [33.4, 14]),
    line(0.7, [-14, 23], [-13, 10], [-14, 1]),
    line(0.7, [10, 22.6], [11, 10], [10, 0]),
    bands(-43.4, -36, -23, -26),
    bands(23.6, 30.4, -23, -26),
    line(0.7, [48, -15], [51.4, -17]),
    line(0.6, [-36, 17], [-43, 7], [-47.6, -1]),
    line(0.6, [-34, 12], [-38, 7]),
  ]),
  makara: small([
    eye(42, 30.6, 3.2),
    line(0.7, [57, 32], [53.4, 34.4], [52.6, 31], [55, 30.4]),
    {
      w: 0.7,
      pts: [
        [56, 28.6],
        [54.6, 24.6],
        [52, 26.4],
        [50.2, 22],
        [47.6, 23.6],
        [45.6, 19.4],
        [43, 20.6],
        [41.4, 16.6],
      ],
    },
    {
      w: 0.7,
      pts: [
        [50, 3],
        [48.4, 6.4],
        [46, 4.6],
        [44, 8.4],
        [41.6, 7.2],
        [39.6, 11.4],
      ],
    },
    line(0.7, [35, 28], [30.6, 23], [35, 19], [38, 22.4]),
    line(0.8, [33, 3], [14, -1], [-10, 1], [-26, 8]),
    line(0.8, [30, 27.4], [12, 27], [-8, 22], [-24, 23], [-35, 32], [-33, 45], [-24, 49]),
    line(0.7, [-33, 8], [-40, 24], [-40, 40]),
    toes(14.6, 26.4, -21.6),
    toes(-34, -23.6, -21.6),
  ]),
  goose: small([
    eye(34.6, 39.6, 2.2),
    line(0.7, [40.6, 42], [40, 35]),
    line(0.6, [41, 38.4], [46.6, 37]),
    line(0.7, [25.8, 31], [31, 28.6], [37.2, 29.6]),
    line(0.7, [28, 27], [33, 25], [38.6, 25.6]),
    line(0.8, [17, 10], [0, 12], [-16, 14.6], [-27, 23], [-32.4, 36]),
    line(0.8, [14, 4], [-4, 5], [-20, 8], [-32, 18], [-37, 34]),
    line(0.8, [10, -5], [-8, -4], [-24, 2], [-36, 14], [-41, 30]),
    line(0.7, [19, 11], [24, 2], [16, -5]),
  ]),
  dancer: small([
    line(0.8, [-7.4, 87], [-4.6, 93.6], [0.4, 95], [5, 93.4], [7.4, 87]),
    line(0.7, [-4.8, 98], [0, 99.4], [4, 98]),
    line(0.6, [-2.6, 101], [1, 101.4]),
    line(0.5, [-5, 90.8], [-3.2, 91.6], [-1.4, 90.8]),
    line(0.5, [1.8, 90.8], [3.6, 91.6], [5.4, 90.8]),
    eye(-3.2, 88.6, 1.5),
    eye(3.6, 88.6, 1.5),
    line(0.45, [0.4, 89.4], [-0.2, 86.4], [1.2, 86.2]),
    line(0.6, [-1.6, 84], [0.2, 83.2], [2, 84]),
    dot(1.3, -6.4, 84.4),
    dot(1.3, 6.4, 84.4),
    line(0.7, [-6.4, 76], [0, 72], [7, 76]),
    line(0.7, [-9, 75], [0.4, 68.6], [11, 75.4]),
    dot(1.6, 0.3, 67.4),
    line(0.8, [-10, 65.6], [-4.6, 61.4], [0.4, 64.4], [5.4, 61.4], [12, 66]),
    line(0.5, [0.2, 60], [-0.2, 52.4]),
    dot(0.9, -0.1, 50.6),
    line(0.8, [-12.4, 49.4], [0, 45.6], [11, 49.4]),
    line(0.8, [-15.4, 45.6], [0, 41], [14.2, 45.4]),
    Array.from({ length: 5 }, (_, i) => dot(1.1, -9.6 + i * 4.8, [45.4, 43.8, 43.2, 43.8, 45.4][i])),
    line(0.6, [10, 41.6], [13, 30], [9.4, 17], [9.4, 7.4]),
    line(0.6, [5.6, 40.6], [8.6, 28], [6.6, 16], [6.6, 7]),
    line(0.6, [2, 39.8], [4.4, 30], [4.4, 20]),
    line(0.6, [-11, 41.6], [-17, 31], [-18, 20], [-12.6, 8]),
    line(0.6, [-6, 40.6], [-12, 29], [-14, 18], [-10, 8]),
    line(0.6, [-2, 39.8], [-6, 30], [-9.6, 20]),
    bands(3.6, 10.4, 5, 6.6),
    bands(-14.4, -7.6, 5, 6.6),
    line(0.7, [15.6, 95], [20.2, 97.6]),
    line(0.7, [16.6, 93.4], [21.6, 96]),
    line(0.7, [16.6, 83.4], [22.4, 80.6]),
    line(0.7, [-35.6, 60.4], [-31.6, 60.6]),
    line(0.7, [-22.6, 57.4], [-19.4, 60.4]),
  ]),
  cow: small([
    bands(26, 33, -30, -33),
    bands(-29, -22, -30, -33),
    line(0.8, [-37.4, 18], [-33, 6], [-34, -6]),
    line(0.6, [-34, -6], [-35, -10]),
    line(0.6, [-34, -6], [-32.4, -10]),
    line(0.7, [31, 26], [36, 16], [37.4, 24]),
    line(0.7, [27, 22], [33, 8]),
    line(0.6, [54, 33], [50, 31.4]),
    dot(1.2, 55.6, 36),
  ]),
  deer: small([
    bands(26, 30.6, -19, -21.6),
    bands(-24.6, -20.4, -19, -21.6),
    line(0.6, [57, 57], [52, 56.6], [49, 55]),
    dot(1.2, 54.6, 59.6),
    line(0.8, [27, 66], [31, 61], [34.6, 66]),
    line(0.7, [-36, 32], [-41, 34.6]),
  ]),
  bird: small([
    line(1.1, [22, 24], [8, 10], [-12, -2], [-34, -16]),
    line(1, [20, 12], [6, 0], [-14, -8]),
    line(1, [43, 34], [41, 29], [42, 25]),
  ]),
};

/** Lines that follow from the shape itself. o = its outline at size 1. */
const inside = (o, list) =>
  list.map(m => ({ ...m, pts: m.pts.filter(p => within(p, o) && away(p, o) > 0.02) })).filter(m => m.pts.length > 1);
const veins = (o, n, wide, up) =>
  inside(o, [
    {
      w: 0.014,
      pts: [
        [0, 0.05],
        [0, 0.4],
        [0, 0.93],
      ],
    },
    ...Array.from({ length: n }, (_, i) => 0.1 + (0.66 * i) / n).flatMap(y =>
      [1, -1].map(m => ({
        w: 0.009,
        pts: through(
          [
            [0, y],
            [m * wide * 0.55, y + up * 0.62],
            [m * wide, y + up * 1.3],
          ],
          9,
        ),
      })),
    ),
  ]);
const PART_LINES = {
  leaf: o => veins(o, 8, 0.4, 0.15),
  petal: o =>
    inside(
      o,
      [-2, -1, 0, 1, 2].map(i => ({
        w: 0.01,
        pts: through(
          [
            [i * 0.05, 0.03],
            [i * 0.15, 0.34],
            [i * 0.13, 0.7],
            [i * 0.04, 0.9],
          ],
          10,
        ),
      })),
    ),
  scale: o =>
    inside(
      o,
      [-3, -2, -1, 0, 1, 2, 3].map(i => ({
        w: 0.01,
        pts: through(
          [
            [i * 0.09, 0.02],
            [i * 0.105, 0.3],
            [i * 0.05, 0.66],
          ],
          10,
        ),
      })),
    ),
  drop: o =>
    inside(
      o,
      [-1, 0, 1].map(i => ({
        w: 0.012,
        pts: through(
          [
            [i * 0.02, 0.1],
            [i * 0.1, 0.45],
            [i * 0.15, 0.85],
          ],
          10,
        ),
      })),
    ),
  dash: () => [
    {
      w: 0.02,
      pts: [
        [0, 0.12],
        [0, 0.88],
      ],
    },
  ],
  flower: () =>
    Array.from({ length: 8 }, (_, i) => ({ w: 0.014, pts: [polar(i * 45 + 22.5, 0.54), polar(i * 45 + 22.5, 0.7)] })).concat(
      Array.from({ length: 8 }, (_, i) => ({ w: 0.01, pts: [polar(i * 45, 0.66), polar(i * 45, 0.88)] })),
    ),
  star: () =>
    Array.from({ length: 16 }, (_, i) => ({ w: 0.01, pts: [polar(i * 22.5, 0.6), polar(i * 22.5, i % 2 ? 0.7 : 0.9)] })),
  fish: () => [
    {
      w: 0.014,
      pts: through(
        [
          [0.25, 0.165],
          [0.18, 0],
          [0.25, -0.165],
        ],
        8,
      ),
    },
    {
      w: 0.01,
      pts: through(
        [
          [0.215, 0.175],
          [0.145, 0],
          [0.215, -0.175],
        ],
        8,
      ),
    },
    ...[0.09, 0.03, -0.03, -0.09].map(y => ({
      w: 0.01,
      pts: [
        [-0.34, y * 0.35],
        [-0.455, y * 1.5],
      ],
    })),
    {
      w: 0.012,
      pts: [
        [0.49, 0],
        [0.43, -0.025],
      ],
    },
  ],
  pillar: () => [
    ...[-0.05, -0.017, 0.017, 0.05].map(x => ({
      w: 0.006,
      pts: [
        [x, 0.08],
        [x, 0.19],
      ],
    })),
    ...[-0.025, 0, 0.025].flatMap(x => [
      {
        w: 0.006,
        pts: [
          [x, 0.27],
          [x, 0.42],
        ],
      },
      {
        w: 0.006,
        pts: [
          [x, 0.49],
          [x, 0.68],
        ],
      },
    ]),
    {
      w: 0.008,
      pts: [
        [-0.1, 0.06],
        [0.1, 0.06],
      ],
    },
    {
      w: 0.008,
      pts: [
        [-0.08, 0.205],
        [0.08, 0.205],
      ],
    },
    {
      w: 0.008,
      pts: [
        [-0.09, 0.835],
        [0.09, 0.835],
      ],
    },
    {
      w: 0.008,
      pts: [
        [-0.13, 0.955],
        [0.13, 0.955],
      ],
    },
  ],
  pot: () => [
    {
      w: 0.014,
      pts: [
        [-0.13, 0.08],
        [0.13, 0.08],
      ],
    },
    {
      w: 0.014,
      pts: [
        [-0.17, 0.7],
        [0.17, 0.7],
      ],
    },
    {
      w: 0.014,
      pts: [
        [-0.12, 0.84],
        [0.12, 0.84],
      ],
    },
  ],
};

/** The kinds that have a second line inside their outline, and how deep it lies (as a part of their size). */
const DOUBLE = {
  circle: 0.09,
  square: 0.035,
  diamond: 0.07,
  triangle: 0.06,
  leaf: 0.045,
  petal: 0.045,
  scale: 0.045,
  drop: 0.05,
  flower: 0.07,
  star: 0.06,
  paisley: 0.05,
  elephant: 0.022,
  lion: 0,
  cow: 0.02,
  makara: 0,
  niche: 0.03,
  pot: 0.04,
  stairs: 0,
};

/** An outline drawn again a little further in. It may come in pieces, where the shape is too narrow. */
export function inner(out, depth, w) {
  const size = Math.max(...out.map(p => Math.hypot(p[0] - out[0][0], p[1] - out[0][1]))),
    step = size / 90,
    rows = contour(out, [depth], step).map(f => f[0]),
    parts = [];
  let now = [];
  rows.forEach((p, i) => {
    const q = rows[i - 1];
    if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) > step * 2.6) parts.push(now), (now = []);
    now.push(p);
  });
  parts.push(now);
  if (parts.length === 1 && Math.hypot(rows[0][0] - rows[rows.length - 1][0], rows[0][1] - rows[rows.length - 1][1]) < step * 2.6)
    return [{ w, pts: rows, closed: true }];
  return parts.filter(p => p.length > 3).map(pts => ({ w, pts }));
}
const UNIT = { ...STOCK, ...ANIMALS, ...FIGURES, ...PARTS };
/** Where does the stock shape lie in this drawing? Found from two points far apart, and whether it is mirrored. */
function place(unit, out) {
  if (!unit || unit.length !== out.length) return null;
  const a = unit[0],
    A = out[0];
  let j = 0;
  unit.forEach((p, i) => Math.hypot(p[0] - a[0], p[1] - a[1]) > Math.hypot(unit[j][0] - a[0], unit[j][1] - a[1]) && (j = i));
  for (const m of [1, -1]) {
    const u = [m * (unit[j][0] - a[0]), unit[j][1] - a[1]],
      v = [out[j][0] - A[0], out[j][1] - A[1]],
      s = Math.hypot(...v) / Math.hypot(...u),
      T = { x: 0, y: 0, s, a: Math.atan2(v[0], v[1]) - Math.atan2(u[0], u[1]), m },
      [x, y] = move(T, ...a);
    T.x = A[0] - x;
    T.y = A[1] - y;
    if (
      unit.every((p, i) => {
        const [X, Y] = move(T, ...p);
        return Math.hypot(X - out[i][0], Y - out[i][1]) < s * 0.004;
      })
    )
      return T;
  }
  return null;
}
/** The blunt end of a fish: the end where it is narrow is the tail. */
const NOSE = (out, far, end) => {
  const a = end(out[0]),
    b = end(a),
    near = p => out.filter(q => far(p, q) < far(a, b) * 0.12).length;
  return near(a) < near(b) ? a : b;
};
/** All the line work of one kind of shape in a drawing: [{w: width, pts, closed}], in the units of that drawing. */
export function linesOf(kind, out, pen, whole) {
  const unit = UNIT[kind]?.out,
    list = [];
  let T = place(unit, out),
    own = [];
  if (whole)
    T = null; // the whole picture has enough in it: only the second line
  else if (T) own = [...(FIGURE_LINES[kind] || []), ...(PART_LINES[kind]?.(unit) || [])];
  else if (kind === 'leaf' || kind === 'petal' || kind === 'fish') {
    // not the stock shape, but one like it: find its base and its tip
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
      end = p => out.reduce((q, o) => (far(p, o) > far(p, q) ? o : q)),
      tip = kind === 'fish' ? NOSE(out, far, end) : end(out[0]),
      base = kind === 'fish' ? end(tip) : out[0],
      s = far(base, tip),
      a = Math.atan2(tip[0] - base[0], tip[1] - base[1]);
    T =
      kind === 'fish'
        ? { x: (base[0] + tip[0]) / 2, y: (base[1] + tip[1]) / 2, s, a: a - Math.PI / 2, m: 1 }
        : { x: base[0], y: base[1], s, a, m: 1 };
    const here = undo(T);
    own = PART_LINES[kind](out.map(p => move(here, ...p)));
  }
  if (T) {
    for (const m of own) list.push({ ...m, w: m.w * T.s, pts: m.pts.map(p => move(T, ...p)) });
    if (DOUBLE[kind]) list.push(...inner(out, pen / 2 + DOUBLE[kind] * T.s, 0.011 * T.s));
  } else {
    // a shape of its own, such as an arch or a tower: only the second line
    const xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    list.push(...inner(out, pen / 2 + 0.011 * size, 0.0032 * size));
  }
  return list;
}
export { UNIT };
