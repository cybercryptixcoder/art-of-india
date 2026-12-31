// What all ten drawings share: curves, a stock of shapes, and a sheet to draw level 1 on.
//
// The sheet offers only patterns, as in ../filled (its README has the rules):
//   one    a single figure            pair   the same shape left and right, mirrored
//   ring   the same shape at even steps around something or along a line, all one size
//   field  the same shape on a regular grid or in regular rows, wherever a WHOLE one fits, all one size
// Each kind of shape is filled in once, in its biggest ("big"). All others stay empty: the rule fills them.

import { HERE, move, then, undo } from '../../endless/place.mjs';
import { away, round, within } from '../filled/sheet.mjs';

export { HERE, move, then, undo, within, away, round };
export const RAD = Math.PI / 180;
export const polar = (deg, r, c = [0, 0]) => [c[0] + r * Math.sin(deg * RAD), c[1] + r * Math.cos(deg * RAD)];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const flipX = pts => pts.map(([x, y, k]) => [-x, y, k]);
export const at = (x, y, deg = 0, s = 1, m = 1) => ({ x, y, s, a: deg * RAD, m });
export const bez = (a, b, c, d, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
export const arc = (c, r, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => polar(a0 + ((a1 - a0) * i) / n, r, c));
export const join = (...curves) => curves.flatMap((c, i) => (i ? c.slice(1) : c));
/** A smooth line through points; [x, y, 1] is a corner. */
export function through(P, n = 12) {
  const parts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      d = P[Math.min(P.length - 1, i + 2)],
      t1 = b[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6],
      t2 = c[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(d[0] - b[0]) / 6, (d[1] - b[1]) / 6];
    parts.push(bez(b, [b[0] + t1[0], b[1] + t1[1]], [c[0] - t2[0], c[1] - t2[1]], c, n));
  }
  return join(...parts);
}
/** A closed smooth outline through points. */
export const loop = (P, n = 12) => {
  const k = P.length,
    Q = [P[k - 1], ...P, P[0], P[1]];
  return through(Q, n).slice(n, -n - 1);
};
/** A closed outline with straight sides, with points along them. */
export const poly = (P, n = 14) => P.flatMap((p, i) => Array.from({ length: n }, (_, j) => mix(p, P[(i + 1) % P.length], j / n)));
/** An outline that is the same left and right: give the right half from bottom to top. */
export const halves = right => join(right, flipX(right).reverse()).slice(0, -1);

// ---- the stock of shapes, each about 1 in size, standing on 0,0 and growing up (or centred, with a root that does that) ----
const centred = r => ({ ...HERE, y: r });
const lobes = (n, deep, sharp = 1) =>
  Array.from({ length: n * 16 }, (_, i) =>
    polar((i * 360) / (n * 16), 1 - deep + deep * Math.abs(Math.cos((i / 16) * Math.PI)) ** sharp),
  );
export const STOCK = {
  circle: { out: arc([0, 0], 1, 0, 360, 96).slice(0, -1), pen: 0.03, root: centred(1) },
  square: {
    out: poly([
      [-0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
      [0.5, -0.5],
    ]),
    pen: 0.03,
    root: centred(0.5),
  },
  diamond: {
    out: poly([
      [0, 0],
      [-0.36, 0.5],
      [0, 1],
      [0.36, 0.5],
    ]),
    pen: 0.04,
    root: HERE,
  },
  triangle: {
    out: poly([
      [-0.5, 0],
      [0, 0.86],
      [0.5, 0],
    ]),
    pen: 0.03,
    root: HERE,
  },
  stick: {
    out: poly(
      [
        [-0.035, 0],
        [-0.035, 1],
        [0.035, 1],
        [0.035, 0],
      ],
      4,
    ),
    pen: 0,
    root: HERE,
  },
  leaf: { out: halves(bez([0, 0], [0.46, 0.22], [0.36, 0.66], [0, 1], 40)), pen: 0.045, root: HERE },
  drop: {
    out: halves(join(bez([0, 0], [0.1, 0.34], [0.33, 0.5], [0.33, 0.7]), bez([0.33, 0.7], [0.33, 0.9], [0.17, 1], [0, 1]))),
    pen: 0.045,
    root: HERE,
  },
  petal: {
    out: halves(
      join(
        [
          [0, 0],
          [0.12, 0],
          [0.25, 0],
        ],
        bez([0.25, 0], [0.52, 0.3], [0.42, 0.68], [0, 1], 40),
      ),
    ),
    pen: 0.045,
    root: HERE,
  },
  scale: {
    out: halves(
      join(
        [
          [0, 0],
          [0.25, 0],
          [0.5, 0],
        ],
        bez([0.5, 0], [0.52, 0.4], [0.27, 0.68], [0, 0.8], 40),
      ),
    ),
    pen: 0.05,
    root: HERE,
  },
  dash: { out: halves(bez([0, 0], [0.17, 0.25], [0.17, 0.75], [0, 1], 24)), pen: 0.03, root: HERE },
  flower: { out: lobes(8, 0.24, 0.7), pen: 0.045, root: centred(1) },
  star: {
    out: Array.from({ length: 16 }, (_, i) => polar(i * 22.5, i % 2 ? 0.76 : 1)).flatMap((p, i, A) =>
      [0, 1, 2, 3, 4].map(j => mix(p, A[(i + 1) % 16], j / 5)),
    ),
    pen: 0.04,
    root: centred(1),
  },
  paisley: {
    out: loop([
      [0, 0],
      [0.3, 0.06],
      [0.45, 0.3],
      [0.38, 0.58],
      [0.2, 0.8],
      [0.12, 0.97],
      [0.24, 1.08, 1],
      [0.03, 1.1],
      [-0.14, 0.92],
      [-0.24, 0.66],
      [-0.36, 0.38],
      [-0.28, 0.1],
    ]),
    pen: 0.04,
    root: HERE,
  },
  fish: {
    out: (() => {
      const b = through(
        [
          [0.5, 0, 1],
          [0.38, 0.12],
          [0.17, 0.2],
          [-0.06, 0.17],
          [-0.24, 0.075],
          [-0.31, 0.055],
          [-0.4, 0.13],
          [-0.5, 0.2, 1],
          [-0.42, 0, 1],
        ],
        14,
      );
      return join(b, b.map(([x, y]) => [x, -y]).reverse()).slice(0, -1);
    })(),
    pen: 0.035,
    root: { x: 0, y: 0.42, s: 1, a: -Math.PI / 2, m: 1 },
  },
};

const drawn = (P, foot, n = 10) => ({
  out: loop(
    P.map(([x, y, k]) => [x / 100, y / 100, k]),
    n,
  ),
  pen: 0.02,
  root: { ...HERE, y: -foot / 100 },
});
/** A limb: a line that gets thinner from one end to the other, as an outline. */
export function limb(points, w0, w1, n = 14) {
  const L = through(points, n),
    side = m =>
      L.map((p, i) => {
        const a = L[Math.max(0, i - 1)],
          b = L[Math.min(L.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          w = (w0 + ((w1 - w0) * i) / (L.length - 1)) / 2;
        return [p[0] + ((b[1] - a[1]) / l) * w * m, p[1] - ((b[0] - a[0]) / l) * w * m];
      });
  return { mid: L, right: side(1), left: side(-1), out: [...side(1), ...side(-1).reverse()] };
}
/** Animals from the side, looking right, about 1 long, with their feet on 0,0 when they stand in a ring. */
export const ANIMALS = {
  elephant: drawn(
    [
      [42, 38],
      [53, 24],
      [57, 6],
      [56, -10],
      [63, -15, 1],
      [56, -22],
      [49, -12],
      [47, 0],
      [43, 9],
      [38, 4],
      [36, -6],
      [36, -20],
      [37, -36, 1],
      [22, -36, 1],
      [21, -20],
      [14, -11],
      [0, -12],
      [-13, -11],
      [-18, -20],
      [-18, -36, 1],
      [-33, -36, 1],
      [-34, -18],
      [-38, 0],
      [-39, 18],
      [-35, 30],
      [-22, 38],
      [0, 41],
      [18, 39],
      [28, 45],
      [36, 45],
    ],
    -36,
  ),
  deer: drawn(
    [
      [58, 57, 1],
      [50, 53],
      [43, 48],
      [38, 38],
      [34, 24],
      [31, 12],
      [30, -6],
      [31, -24, 1],
      [26, -24, 1],
      [25, -6],
      [21, 8],
      [6, 10],
      [-12, 9],
      [-20, 6],
      [-19, -6],
      [-20, -24, 1],
      [-25, -24, 1],
      [-27, -6],
      [-33, 8],
      [-38, 22],
      [-37, 31],
      [-45, 36, 1],
      [-34, 39],
      [-10, 37],
      [12, 39],
      [23, 48],
      [28, 60],
      [23, 69, 1],
      [34, 68],
      [42, 67],
      [50, 63],
    ],
    -24,
  ),
  cow: drawn(
    [
      [58, 34, 1],
      [52, 29],
      [44, 30],
      [39, 22],
      [36, 6],
      [33, -4],
      [32, -20],
      [33, -36, 1],
      [26, -36, 1],
      [25, -20],
      [22, -8],
      [4, -10],
      [-14, -8],
      [-22, -10],
      [-22, -36, 1],
      [-29, -36, 1],
      [-31, -16],
      [-36, 0],
      [-38, 14],
      [-36, 24],
      [-24, 28],
      [2, 26],
      [16, 30],
      [24, 37],
      [31, 34],
      [36, 42],
      [32, 50],
      [35, 58, 1],
      [40, 49],
      [45, 49],
      [52, 57, 1],
      [51, 47],
      [54, 40],
    ],
    -36,
  ),
  bird: drawn(
    [
      [50, 26, 1],
      [42, 24],
      [37, 14],
      [30, 0],
      [16, -12],
      [0, -16],
      [-20, -14],
      [-50, -30, 1],
      [-44, -12],
      [-24, 4],
      [-6, 14],
      [10, 22],
      [20, 34],
      [32, 40],
      [42, 36],
    ],
    -16,
  ),
};

// ---- the sheet ----
const thin = (pts, n) =>
  Array.from({ length: Math.min(n, pts.length) }, (_, i) => pts[Math.floor((i * pts.length) / Math.min(n, pts.length))]);
const reach = pts => Math.max(...pts.map(p => Math.hypot(...p)));
export function art({ first, kinds = {}, colours, sets = colours.length, relief, paper = '#fbf0d9' }) {
  const K = { ...STOCK, ...kinds },
    known = {},
    sheets = {},
    notes = [],
    // where the biggest of each shape lies. If the drawing does not say which one it is, it is the largest so far
    big = new Proxy(known, {
      get(_, name) {
        if (!known[name]) {
          const all = Object.values(sheets).flatMap(s => s.items.filter(i => i.shape === name));
          if (!all.length) return undefined;
          const b = all.reduce((a, b) => (b.T.s > a.T.s * 1.0001 ? b : a));
          b.big = true;
          known[name] = b.T;
        }
        return known[name];
      },
    });
  const open = (name, T = big[name], axis = null) => {
    if (!T) throw new Error(`${name} is opened, but the biggest one is not drawn yet`);
    big[name] = T;
    const out = K[name].out.map(p => move(T, ...p)),
      pen = K[name].pen * T.s,
      items = [];
    const make = (shape, T) => {
      if (!K[shape]) throw new Error('no such shape: ' + shape);
      const pts = K[shape].out.map(p => move(T, ...p));
      return { shape, T, pts, half: (K[shape].pen * T.s) / 2, ...round(pts) };
    };
    const whole = (it, foot, gap, others) => {
      const mine = thin(it.pts, 56),
        near = p => foot && Math.hypot(p[0] - foot[0], p[1] - foot[1]) < it.r * 0.6;
      for (const p of mine) if (!within(p, out) || (!near(p) && away(p, out) < pen / 2 + it.half + gap)) return false;
      for (const o of others) {
        if (Math.hypot(o.c[0] - it.c[0], o.c[1] - it.c[1]) > o.r + it.r + gap + 0.3) continue;
        for (const p of mine) if (within(p, o.pts) || (!near(p) && away(p, o.pts) < o.half + it.half + gap)) return false;
        if (thin(o.pts, 72).some(p => within(p, it.pts))) return false;
      }
      return true;
    };
    const stand = (shape, p, deg, s, m = 1) => then({ x: p[0], y: p[1], s, a: deg * RAD, m }, K[shape].root || HERE),
      ax = axis ?? 0,
      flip = T => ({ x: 2 * ax - T.x, y: T.y, s: T.s, a: -T.a, m: -T.m }),
      seen = look => (n, i) => {
        const l = typeof look === 'function' ? look(n, i) : Array.isArray(look) ? look[n % look.length] : look;
        return typeof l === 'string' ? { fill: l } : l;
      },
      keep = (it, group, look, isBig) => {
        if (isBig) big[it.shape] = it.T;
        items.push({ ...it, group, look, big: !!isBig });
        return it;
      };
    const S = {
      out,
      pen,
      /** The ink edge of the line around this shape: things that stand on it start here. */
      edge: pen / 2,
      one: (shape, T, look, isBig) => keep(make(shape, T), 'one', seen(look)(0, 0), isBig),
      pair: (group, shape, T, look, isBig) => [
        keep(make(shape, T), 'pair: ' + group, seen(look)(0, 0), isBig),
        keep(make(shape, flip(T)), 'pair: ' + group, seen(look)(0, 0)),
      ],
      /** feet: [[x, y], direction, mirrored?]. size: a number, or {max, gap}: the largest at which all are whole and clear. big: which one is filled in. */
      ring(group, shape, feet, size, look, isBig = -1) {
        let s = size;
        if (typeof size === 'object') {
          const { max, gap = 0.15 } = size,
            fine = s => {
              const all = feet.map(([p, deg, m]) => make(shape, stand(shape, p, deg, s, m)));
              return all.every(
                (it, i) =>
                  whole(it, feet[i][0], gap, items) &&
                  whole(
                    it,
                    feet[i][0],
                    gap,
                    all.filter((_, j) => j !== i),
                  ),
              );
            };
          for (s = max; !fine(s); s *= 0.96)
            if (s < max * 0.2) {
              notes.push(`${name}: no room for the ring "${group}"`); // drawn all the same, to see where it clashes
              break;
            }
        }
        const f = seen(look);
        return feet.map(([p, deg, m], i) =>
          keep(make(shape, stand(shape, p, deg, s, m)), 'ring: ' + group, f(i, i), i === isBig),
        );
      },
      /** grid: [[x, y], direction, which colour]. Only whole ones are kept. */
      field(group, shape, grid, size, gap, look) {
        const f = seen(look);
        let n = 0;
        for (const [p, deg, j] of grid) {
          const it = make(shape, stand(shape, p, deg, size));
          if (whole(it, null, gap, items)) keep(it, 'field: ' + group, f(j, n++));
        }
        if (!n) notes.push(`${name}: nothing fits in the field "${group}"`);
        return n;
      },
    };
    sheets[name] = { ...S, items };
    return S;
  };
  const done = () => {
    const shapes = {},
      all = Object.values(sheets).flatMap(s => s.items);
    // (a shape that is used but never opened holds nothing)
    for (const n of new Set([first, ...all.map(i => i.shape)]))
      shapes[n] = {
        out: K[n].out.map(p => move(big[n], ...p)),
        pen: K[n].pen * big[n].s,
        holds: (sheets[n]?.items || []).map(({ shape, T, look, group, big: isBig }) => ({
          shape,
          ...look,
          group,
          big: isBig,
          T: isBig ? HERE : then(T, undo(big[shape])),
        })),
      };
    return { shapes, first, colours, sets, relief, paper, notes };
  };
  /**
   * Fill a kind of shape with a full pattern that follows its own outline: beads along the rim, a row of leaves inside them,
   * a ring of petals, and at its heart the whole picture.
   * whole: [shape, look]; the others: [shape, look] or null to leave them out.
   */
  const enrich = (name, { whole, beads, row, petals, n = 8, heart = 0.38 }) => {
    const T = big[name],
      S = open(name),
      room = roomiest(S.out),
      { c, r } = room,
      deg = facing(T);
    if (beads)
      S.field(
        'beads along the rim',
        beads[0],
        contour(S.out, [S.edge + 0.08 * r], 0.135 * r),
        (beads[2] ?? 0.045) * r,
        0.012 * r,
        beads[1],
      );
    if (row)
      S.field(
        'row inside the rim',
        row[0],
        contour(S.out, [S.edge + 0.16 * r], 0.19 * r),
        (row[2] ?? 0.17) * r,
        0.012 * r,
        row[1],
      );
    if (whole) {
      const w = round(K[whole[0]].out),
        s = (heart * r) / w.r,
        [x, y] = move({ x: 0, y: 0, s, a: deg * RAD, m: 1 }, ...w.c);
      S.one(whole[0], at(c[0] - x, c[1] - y, deg, s), whole[1]);
    }
    if (petals)
      S.ring(
        'petals around the heart',
        petals[0],
        around(n, (whole ? heart + 0.04 : 0.1) * r, c, { from: deg }),
        { max: (petals[2] ?? 0.36) * r, gap: 0.012 * r },
        petals[1],
      );
    return { S, c, r, deg };
  };
  return { open, done, enrich, big, K };
}

/** The roomiest spot in an outline: {c, r: how far its edge is}. */
export function roomiest(out) {
  const b = round(out);
  let best = { c: b.c, r: 0 };
  for (let step = b.r / 8, from = b.c, n = 8; step > b.r / 300; step /= 4, from = best.c, n = 4)
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const p = [from[0] + i * step, from[1] + j * step];
        if (!within(p, out)) continue;
        const r = away(p, out);
        if (r > best.r + 1e-9) best = { c: p, r };
      }
  return best;
}

// ---- places for patterns ----
/** n places on a circle, facing out (or in). */
export const around = (n, r, c = [0, 0], { from = 0, face = 0, span = 360, half = false } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const g = from + (span * (i + (half ? 0.5 : 0))) / (span === 360 || half ? n : n - 1);
    return [polar(g, r, c), g + face, 1];
  });
/** n equal cells side by side from a to b, facing deg. */
export const row = (a, b, n, deg = 0) => Array.from({ length: n }, (_, i) => [mix(a, b, (i + 0.5) / n), deg, 1]);
/** n places at even steps along a line, facing away from it. side = 1 or -1; lift = how far from it. */
export function along(line, n, side = 1, lift = 0, ends = 0.5, turn = 0) {
  const L = [0];
  for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: n }, (_, k) => {
    const g = ((k + ends) / (n - 1 + 2 * ends)) * L[L.length - 1];
    let i = 1;
    while (L[i] < g && i < L.length - 1) i++;
    const a = line[i - 1],
      b = line[i],
      t = (g - L[i - 1]) / (L[i] - L[i - 1] || 1),
      l = L[i] - L[i - 1] || 1,
      o = [((b[1] - a[1]) / l) * side, (-(b[0] - a[0]) / l) * side];
    return [
      [a[0] + (b[0] - a[0]) * t + o[0] * lift, a[1] + (b[1] - a[1]) * t + o[1] * lift],
      Math.atan2(o[0], o[1]) / RAD + turn,
      1,
    ];
  });
}
/** Rows that follow an outline inwards: lifts = how deep each row lies, step = the distance within a row, even all the way round. */
export function contour(out, lifts, step, turn = 0) {
  const turning =
    out.reduce((t, p, i) => t + p[0] * out[(i + 1) % out.length][1] - out[(i + 1) % out.length][0] * p[1], 0) > 0 ? -1 : 1;
  return lifts.flatMap((d, j) => {
    // the line that lies d inside the outline, and then even steps along that line
    const line = along([...out, out[0]], 900, turning, d).filter(([p]) => within(p, out) && away(p, out) > d * 0.97);
    if (line.length < 2) return [];
    const L = [0],
      next = i => line[(i + 1) % line.length];
    line.forEach(([p], i) => L.push(L[i] + Math.hypot(next(i)[0][0] - p[0], next(i)[0][1] - p[1])));
    const n = Math.max(1, Math.floor(L[line.length] / step));
    return Array.from({ length: n }, (_, k) => {
      const g = ((k + (j % 2 ? 0.5 : 0)) / n) * L[line.length];
      let i = 0;
      while (L[i + 1] < g) i++;
      return [mix(line[i][0], next(i)[0], (g - L[i]) / (L[i + 1] - L[i] || 1)), line[i][1] + turn, j];
    });
  });
}
/** The paper's direction of a direction in a shape that lies at T. */
export const facing = (T, deg = 0) => T.a / RAD + T.m * deg;
/** A regular grid over a box. every other row is shifted by half a step if stagger is set. */
export const grid = (x0, y0, x1, y1, dx, dy, { stagger = false, deg = 0 } = {}) => {
  const list = [],
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  for (let j = -Math.ceil((y1 - y0) / 2 / dy); j <= (y1 - y0) / 2 / dy; j++)
    for (let i = -Math.ceil((x1 - x0) / 2 / dx) - 1; i <= (x1 - x0) / 2 / dx + 1; i++)
      list.push([[cx + (i + (stagger && j % 2 ? 0.5 : 0)) * dx, cy + j * dy], deg, Math.abs(j)]);
  return list;
};
/** Points of a line between two heights. */
export const between = (line, lo, hi) => line.filter(p => p[1] >= lo && p[1] <= hi);
export const both = (feet, x = 0) =>
  feet.flatMap(([p, g, m]) => [
    [p, g, m ?? 1],
    [[2 * x - p[0], p[1]], -g, -(m ?? 1)],
  ]);
