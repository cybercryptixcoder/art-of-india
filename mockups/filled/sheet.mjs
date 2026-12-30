// A sheet to draw level 1 on. It only offers patterns, so nothing can be put down without a reason:
//
//   one    a single figure, such as her head or her eye
//   pair   the same shape left and right, mirrored
//   ring   the same shape at even steps around something, or along a line
//   field  the same shape on a regular grid, wherever a WHOLE one fits
//
// Everything in a pattern has the same size. Nothing may overlap, be cut off or stick out: what you see of a shape is
// the shape. check.mjs tests all of this again on the finished drawing.

import { move, then } from '../../endless/place.mjs';

const RAD = Math.PI / 180;
export const within = (p, Q) => {
  let c = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
    if (Q[i][1] > p[1] !== Q[j][1] > p[1] && p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0])
      c = !c;
  return c;
};
export const away = (p, Q) => {
  let m = Infinity;
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, (p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2);
  }
  return Math.sqrt(m);
};
export const round = pts => {
  const x = pts.map(p => p[0]),
    y = pts.map(p => p[1]),
    c = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
  return { c, r: Math.max(...pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) };
};
const thin = (pts, n) => {
  const step = Math.max(1, pts.length / n);
  return Array.from({ length: Math.min(n, pts.length) }, (_, i) => pts[Math.floor(i * step)]);
};

/** @param out outline to draw in  @param pen width of its line  @param kinds {name: {out, pen, root}}  @param axis x of the mirror line */
export function sheet(name, out, pen, kinds, axis = 0) {
  const items = [];
  const make = (shape, T) => {
    const pts = kinds[shape].out.map(p => move(T, ...p));
    return { shape, T, pts, half: (kinds[shape].pen * T.s) / 2, ...round(pts) };
  };
  /** Is there room for a whole one? foot = where it stands: there it may touch. */
  const whole = (it, foot, gap, others = items) => {
    const mine = thin(it.pts, 64),
      near = p => foot && Math.hypot(p[0] - foot[0], p[1] - foot[1]) < it.r * 0.55;
    for (const p of mine) {
      if (!within(p, out)) return false;
      if (!near(p) && away(p, out) < pen / 2 + it.half + gap) return false;
    }
    for (const o of others) {
      if (Math.hypot(o.c[0] - it.c[0], o.c[1] - it.c[1]) > o.r + it.r + gap + 0.3) continue;
      for (const p of mine) if (within(p, o.pts) || (!near(p) && away(p, o.pts) < o.half + it.half + gap)) return false;
      if (thin(o.pts, 90).some(p => within(p, it.pts))) return false;
    }
    return true;
  };
  const stand = (shape, p, deg, s, m = 1) => then({ x: p[0], y: p[1], s, a: deg * RAD, m }, kinds[shape].root);
  const keep = (it, group, look) => (items.push({ ...it, group, look }), it);
  const flip = T => ({ x: 2 * axis - T.x, y: T.y, s: T.s, a: -T.a, m: -T.m });
  return {
    name,
    out,
    pen,
    items,
    /** Would a whole one fit there? */
    fits: (shape, T, gap) => whole(make(shape, T), null, gap),
    one: (shape, T, look, big = false) => keep({ ...make(shape, T), big }, 'one', look),
    pair: (group, shape, T, look, big = false) => [
      keep({ ...make(shape, T), big }, 'pair: ' + group, look),
      keep(make(shape, flip(T)), 'pair: ' + group, look),
    ],
    /**
     * The same shape standing at each of these feet [[x, y], direction, mirrored?].
     * size: a number, or {max, gap}: then the largest size at which every one of them is whole and clear of everything else.
     */
    ring(group, shape, feet, size, look) {
      let s = size;
      if (typeof size === 'object') {
        const { max, gap = 0.15 } = size,
          fine = s => {
            const all = feet.map(([p, deg, m]) => make(shape, stand(shape, p, deg, s, m)));
            return all.every(
              (it, i) =>
                whole(it, feet[i][0], gap) &&
                whole(
                  it,
                  feet[i][0],
                  gap,
                  all.filter((_, j) => j !== i),
                ),
            );
          };
        // from large to small: a very small one would stand too close to its own line
        for (s = max; !fine(s); s *= 0.97) if (s < max * 0.2) throw new Error(`${name}: no room for the ring "${group}"`);
      }
      return feet.map(([p, deg, m], i) => keep(make(shape, stand(shape, p, deg, s, m)), 'ring: ' + group, look(i)));
    },
    /** The same shape on a grid of places [[x, y], direction, which colour]. Only whole ones are kept. */
    field(group, shape, grid, size, gap, look) {
      const all = grid.map(([p, deg, n]) => [make(shape, stand(shape, p, deg, size)), n]).filter(([it]) => whole(it, null, gap));
      all.forEach(([it, n]) => keep(it, 'field: ' + group, look(n)));
      return all.length;
    },
  };
}
/** n places at even steps along a line, each with the direction away from it. side = 1 or -1: which side is out. */
export function along(line, n, side, lift = 0, ends = 0.5) {
  const L = [0];
  for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: n }, (_, k) => {
    const g = ((k + ends) / (n - 1 + 2 * ends)) * L[L.length - 1];
    let i = 1;
    while (L[i] < g && i < L.length - 1) i++;
    const a = line[i - 1],
      b = line[i],
      t = (g - L[i - 1]) / (L[i] - L[i - 1]),
      d = [(b[0] - a[0]) / (L[i] - L[i - 1]), (b[1] - a[1]) / (L[i] - L[i - 1])],
      out = [d[1] * side, -d[0] * side];
    return [
      [a[0] + (b[0] - a[0]) * t + out[0] * lift, a[1] + (b[1] - a[1]) * t + out[1] * lift],
      Math.atan2(out[0], out[1]) / RAD,
    ];
  });
}
