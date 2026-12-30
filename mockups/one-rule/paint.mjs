// Paints the picture, or any part of it, at any size, by following the rule for as long as there is something to see.
//
// A shape outside the view is skipped with everything in it, and so is one too small to make out. So the cost depends on
// the size of the screen, not on how deep the picture goes.

import { PEN } from './plan.mjs';
import { holds, then } from './rule.mjs';

/** A shape far larger than the screen: place its points here, in full precision, and hand over only the part near the screen. */
function huge(points, W, H, lw) {
  const e = lw / 2 + 8,
    X0 = -e,
    Y0 = -e,
    X1 = W + e,
    Y1 = H + e;
  let R = points;
  for (const [i, lim, sign] of [
    [0, X0, 1],
    [0, X1, -1],
    [1, Y0, 1],
    [1, Y1, -1],
  ]) {
    const next = [];
    for (let j = 0; j < R.length; j++) {
      const a = R[j],
        b = R[(j + 1) % R.length],
        A = (a[i] - lim) * sign,
        B = (b[i] - lim) * sign;
      if (A >= 0) next.push(a);
      if (A >= 0 !== B >= 0) next.push([a[0] + ((b[0] - a[0]) * A) / (A - B), a[1] + ((b[1] - a[1]) * A) / (A - B)]);
    }
    R = next;
  }
  const area = new Path2D(),
    edge = new Path2D();
  R.forEach((p, i) => (i ? area.lineTo(p[0], p[1]) : area.moveTo(p[0], p[1])));
  for (let j = 0; j < points.length; j++) {
    const a = points[j],
      b = points[(j + 1) % points.length],
      d = [b[0] - a[0], b[1] - a[1]];
    let t0 = 0,
      t1 = 1;
    for (const [p, q] of [
      [-d[0], a[0] - X0],
      [d[0], X1 - a[0]],
      [-d[1], a[1] - Y0],
      [d[1], Y1 - a[1]],
    ]) {
      if (!p) {
        if (q < 0) t0 = 2;
        continue;
      }
      if (p < 0) t0 = Math.max(t0, q / p);
      else t1 = Math.min(t1, q / p);
    }
    if (t0 < t1) {
      edge.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
      edge.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
    }
  }
  return { area, edge, empty: R.length < 3 };
}

/**
 * @param read what rule.mjs read from the plan   @param palettes colour sets   @param ink line colour
 * @returns paint(g, W, H, view, options)   g = canvas context, view = [left, bottom, width] in units of the plan. Options:
 *   level  how often to use the rule: 1 = the plan as drawn, 2 = every empty shape filled once, ... Infinity = never stop
 *   small  leave out what is smaller than this many pixels
 *   start  move the whole picture first   plain  no colours, for the tests
 */
export function painter({ first, big }, palettes, ink) {
  // One set of outlines for each shape: those of its biggest one. All others are the same, moved.
  const P = {};
  for (const id in big) {
    const out = big[id].line,
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
      path = step => {
        const p = new Path2D();
        for (let i = 0; i < out.length; i += step) i ? p.lineTo(out[i][0], out[i][1]) : p.moveTo(out[i][0], out[i][1]);
        p.closePath();
        return p;
      },
      thin = n => path(Math.max(1, Math.floor(out.length / n)));
    P[id] = {
      out,
      pen: PEN[id],
      c,
      r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))),
      fine: path(1),
      middle: thin(90),
      rough: thin(24),
    };
  }
  const RING = palettes.length - 1; // the last set is only used where the plan names it; the others take turns

  return function paint(
    g,
    W,
    H,
    [left, bottom, width],
    { level = Infinity, small = 1.1, plain = false, start = { x: 0, y: 0, s: 1, a: 0, m: 1 } } = {},
  ) {
    const k = W / width,
      topY = bottom + H / k;
    let drawn = 0;
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = ink;
    /** Paint one shape of the plan. M = where its surroundings have been moved to, set = their colours, depth = uses of the rule so far. */
    const shape = (item, M, set, depth) => {
      const T = then(M, item.to),
        o = P[item.shape],
        c = Math.cos(T.a),
        n = Math.sin(T.a),
        z = T.s * k, // pixels per unit
        r = o.r * z;
      if (r < small * 0.5) return;
      const mx = (T.x + T.s * (T.m * o.c[0] * c + o.c[1] * n) - left) * k,
        my = (topY - T.y - T.s * (-T.m * o.c[0] * n + o.c[1] * c)) * k;
      if (mx + r < -2 || mx - r > W + 2 || my + r < -2 || my - r > H + 2) return;
      if (item.pal !== undefined) set = item.pal;
      else if (item.turn) set = ((set === RING ? 0 : set) + item.turn) % RING;
      const lw = Math.max(o.pen * z, 0.1), // the line shrinks with the shape
        far =
          r > 4000 &&
          huge(
            o.out.map(([X, Y]) => [
              (T.x + T.s * (T.m * X * c + Y * n) - left) * k,
              (topY - T.y - T.s * (-T.m * X * n + Y * c)) * k,
            ]),
            W,
            H,
            lw,
          );
      if (far && far.empty) return;
      const ready = () =>
          far
            ? g.setTransform(1, 0, 0, 1, 0, 0)
            : g.setTransform(z * T.m * c, z * T.m * n, z * n, -z * c, (T.x - left) * k, (topY - T.y) * k),
        path = far ? far.area : r < 14 ? o.rough : r < 90 ? o.middle : o.fine;
      ready();
      g.fillStyle = plain ? '#fff' : palettes[set][item.fill];
      g.fill(path);
      drawn++;
      // The rule. The biggest one is drawn in full by the plan itself; every other one is one more use of the rule.
      const next = item.isBig ? depth : depth + 1;
      if (next <= level && r > small * 1.6) {
        for (const kid of holds(big, item)) shape(kid, T, set, next);
        ready();
      }
      g.lineWidth = far ? lw : lw / z;
      g.stroke(far ? far.edge : path);
    };
    shape(first, start, 0, 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  };
}
