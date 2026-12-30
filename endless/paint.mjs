// Paints one part of the picture at one size.
//
// It does only work that can be seen. A shape outside the part is skipped with everything in it, and a shape too small to
// make out becomes a dot of its average colour. So the cost depends on the size of the screen, never on how deep you are.
//
// Small copies of the same shape are everywhere, and at the size of a fingernail they are full of tiny things. Each is drawn
// once from its shapes at that size, and then used like a stamp.

import { then } from './place.mjs';

// ---- Outlines ----
// An outline is a list of points. Joined by straight lines it would show corners once it is enlarged enough, so each piece
// is a curve instead: it leaves a point in the same direction in which the piece before it arrived. Only a real corner,
// where the outline turns sharply, stays a corner.
const SHARP = Math.cos((28 * Math.PI) / 180);
/** For each point: the curve to the next one, as the two handles of a Bezier curve [x1, y1, x2, y2]. */
function curves(out) {
  const n = out.length,
    to = out.map((p, i) => {
      const q = out[(i + 1) % n],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-12;
      return [(q[0] - p[0]) / L, (q[1] - p[1]) / L, L];
    }),
    ways = out.map((_, i) => {
      const a = to[(i + n - 1) % n],
        b = to[i];
      if (a[0] * b[0] + a[1] * b[1] < SHARP) return null; // a corner
      // the direction of the circle through this point and its neighbours
      const x = a[0] * b[2] + b[0] * a[2],
        y = a[1] * b[2] + b[1] * a[2],
        L = Math.hypot(x, y);
      return [x / L, y / L];
    });
  return out.map((p, i) => {
    const q = out[(i + 1) % n],
      [dx, dy, L] = to[i],
      a = ways[i] || [dx, dy],
      b = ways[(i + 1) % n] || [dx, dy],
      turn = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))),
      h = turn < 1e-4 ? L / 3 : ((4 / 3) * Math.tan(turn / 4) * L) / (2 * Math.sin(turn / 2)); // right for a piece of a circle
    return [p[0] + a[0] * h, p[1] + a[1] * h, q[0] - b[0] * h, q[1] - b[1] * h];
  });
}

/**
 * A shape far larger than the screen. Canvas works with short numbers and would draw it in the wrong place. So its points are
 * placed here in full precision, curves near the screen are cut into short lines, and only the part near the screen is kept.
 */
function huge(o, place, W, H, lw) {
  const e = lw / 2 + 8,
    X0 = -e,
    Y0 = -e,
    X1 = W + e,
    Y1 = H + e,
    n = o.out.length,
    Q = o.out.map(p => place(p[0], p[1])),
    points = [];
  const cut = (a, b, c, d, deep) => {
    // the curve lies within its four points: if these are off the screen, or in line, a straight line will do
    if (
      deep > 24 ||
      Math.max(a[0], b[0], c[0], d[0]) < X0 ||
      Math.min(a[0], b[0], c[0], d[0]) > X1 ||
      Math.max(a[1], b[1], c[1], d[1]) < Y0 ||
      Math.min(a[1], b[1], c[1], d[1]) > Y1 ||
      Math.abs(a[0] - 2 * b[0] + c[0]) +
        Math.abs(a[1] - 2 * b[1] + c[1]) +
        Math.abs(b[0] - 2 * c[0] + d[0]) +
        Math.abs(b[1] - 2 * c[1] + d[1]) <
        0.2
    )
      return void points.push(a);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      ab = mid(a, b),
      bc = mid(b, c),
      cd = mid(c, d),
      l = mid(ab, bc),
      r = mid(bc, cd),
      m = mid(l, r);
    cut(a, ab, l, m, deep + 1);
    cut(m, r, cd, d, deep + 1);
  };
  o.curves.forEach((h, i) => cut(Q[i], place(h[0], h[1]), place(h[2], h[3]), Q[(i + 1) % n], 0));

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
  let last = null;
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
      if (t0 > 0 || last !== a) edge.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
      edge.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
      last = t1 === 1 ? b : null;
    }
  }
  return { area, edge, empty: R.length < 3 };
}

/**
 * @returns paint(g, job): how many shapes were drawn.   g = canvas context. job = {
 *   id, look, T   the shape that fills this whole part of the picture, and where it is (see travel.mjs)
 *   left, top     the corner of the part, in the units that T leads to; y points up
 *   k             pixels per unit
 *   W, H          size of the part in pixels
 *   small         do not look inside shapes that reach less than this many pixels from their middle }
 */
export function painter({ S, ink }) {
  const paths = {};
  /** The outline as a path. A small one is made of a few straight lines, a large one of curves. Made when first needed. */
  const outline = (o, r) => {
    const size = r < 4 ? 10 : r < 12 ? 24 : r < 60 ? 90 : 1e9,
      key = o.id + size;
    if (!paths[key]) {
      const p = (paths[key] = new Path2D()),
        { out } = o,
        step = Math.max(1, Math.floor(out.length / size));
      p.moveTo(out[0][0], out[0][1]);
      if (size === 1e9) (o.curves ||= curves(out)).forEach((h, i) => p.bezierCurveTo(...h, ...out[(i + 1) % out.length]));
      else for (let i = step; i < out.length; i += step) p.lineTo(out[i][0], out[i][1]);
      p.closePath();
    }
    return paths[key];
  };

  const stamps = {},
    BIGGEST = 32; // pixels from the middle to the edge
  /** A stamp of a shape, at most 1.4 times larger than needed: {canvas, half: half its width, in units of the shape}. */
  const stamp = (o, look, r) => {
    const step = Math.floor(2 * Math.log2(BIGGEST / r)), // 0 for the biggest, then each 1.4 times smaller
      key = o.id + ' ' + look + ' ' + step;
    if (stamps[key]) return stamps[key];
    const R = BIGGEST / 2 ** (step / 2),
      s = R / o.r,
      half = Math.ceil(R + (o.pen[look] * s) / 2) + 1,
      canvas = new OffscreenCanvas(2 * half, 2 * half);
    // upside down, since y points up in a shape
    const T = { x: -o.c[0] * s, y: o.c[1] * s, s, a: Math.PI, m: -1 };
    draw(
      canvas.getContext('2d', { willReadFrequently: true }),
      [[o.id, look, T]],
      -half,
      half,
      1,
      2 * half,
      2 * half,
      1.4,
      false,
    );
    return (stamps[key] = { canvas, half: half / s });
  };

  /** Draw a few shapes, each [id, look, T], with all that is in them. */
  function draw(g, list, left, top, k, W, H, small, stamping) {
    let drawn = 0;
    const shape = (id, look, T) => {
      const o = S[id],
        z = T.s * k, // pixels per unit of this shape
        r = o.r * z;
      if (r < small * 0.28) return;
      const c = Math.cos(T.a),
        n = Math.sin(T.a),
        mx = (T.x + T.s * (T.m * o.c[0] * c + o.c[1] * n) - left) * k,
        my = (top - T.y - T.s * (-T.m * o.c[0] * n + o.c[1] * c)) * k;
      if (mx + r < -2 || mx - r > W + 2 || my + r < -2 || my - r > H + 2) return;
      const lw = o.pen[look] * z,
        far =
          r > 4000 &&
          ((o.curves ||= curves(o.out)),
          huge(
            o,
            (X, Y) => [(T.x + T.s * (T.m * X * c + Y * n) - left) * k, (top - T.y - T.s * (-T.m * X * n + Y * c)) * k],
            W,
            H,
            lw,
          ));
      if (far && far.empty) return;
      const ready = () =>
          far
            ? g.setTransform(1, 0, 0, 1, 0, 0)
            : g.setTransform(z * T.m * c, z * T.m * n, z * n, -z * c, (T.x - left) * k, (top - T.y) * k),
        path = far ? far.area : outline(o, r),
        open = r > small;
      ready();
      if (stamping && open && r < BIGGEST && o.kids.length > 4) {
        const { canvas, half } = stamp(o, look, r);
        g.drawImage(canvas, o.c[0] - half, o.c[1] - half, 2 * half, 2 * half);
        drawn++;
        return;
      }
      g.fillStyle = open ? o.fill[look] : o.mean[look];
      g.fill(path);
      drawn++;
      if (open && o.kids.length) {
        for (const kid of o.kids) shape(kid.id, kid.look[look], then(T, kid.T));
        ready();
      }
      if (lw < 0.07) return;
      g.lineWidth = far ? lw : lw / z;
      g.stroke(far ? far.edge : path);
    };
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = ink;
    for (const [id, look, T] of list) shape(id, look, T);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  }

  return function paint(g, { id, look, T, left, top, k, W, H, small = 2.2 }) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = S[id].fill[look];
    g.fillRect(0, 0, W, H);
    const kids = S[id].kids.map(kid => [kid.id, kid.look[look], then(T, kid.T)]);
    return draw(g, kids, left, top, k, W, H, small, !globalThis.NO_STAMPS);
  };
}
