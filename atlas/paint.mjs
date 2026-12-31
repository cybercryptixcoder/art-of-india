// Paints one part of the picture at one size.
//
// It does only work that can be seen. A shape outside the part is skipped with everything in it, and a shape too small to
// make out becomes a dot of its average colour. So the cost depends on the size of the screen, never on how deep you are.
//
// Small copies of the same shape are everywhere, and at the size of a fingernail they are full of tiny things. Each is drawn
// once from its shapes at that size, and then used like a stamp.
//
// In the carved style, light falls from the upper left, whichever way a shape is turned. A raised shape throws a shadow to the
// lower right, and its own edge is lit on one side and dark on the other. In a shape that is cut in, the shadow lies inside.
// All of this is flat colour in proportion to the shape, so zooming changes its size and nothing else.

import { then } from '../endless/place.mjs';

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
    fine = Math.max(0.2, 2e-13 * Math.hypot(Q[0][0] - Q[n >> 1][0], Q[0][1] - Q[n >> 1][1])), // never millions of points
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
        fine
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
    rim = new Path2D();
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
      if (t0 > 0 || last !== a) rim.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
      rim.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
      last = t1 === 1 ? b : null;
    }
  }
  return { area, rim, empty: R.length < 3 };
}

/** The same, moved by d along the light: for shadows and lit edges. Each is traced on its own, and only where it crosses the screen. */
const trace = (o, on, W, H, lw, [lx, ly]) => {
  const done = {};
  o.curves ||= curves(o.out);
  return d =>
    (done[d] ||= huge(
      o,
      (X, Y) => {
        const p = on(X, Y);
        return [p[0] + d * lx, p[1] + d * ly];
      },
      W,
      H,
      lw,
    ));
};

/** The line work of a shape far larger than the screen: curves near the screen are cut into short lines, the rest is skipped. */
function hugeLine({ pts, closed }, place, W, H, lw) {
  const e = lw + 4,
    path = new Path2D(),
    Q = pts.map(p => place(p[0], p[1])),
    fine = Math.max(0.4, 2e-13 * Math.hypot(Q[0][0] - Q[Q.length >> 1][0], Q[0][1] - Q[Q.length >> 1][1])),
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    off = (a, b, c) =>
      Math.max(a[0], b[0], c[0]) < -e ||
      Math.min(a[0], b[0], c[0]) > W + e ||
      Math.max(a[1], b[1], c[1]) < -e ||
      Math.min(a[1], b[1], c[1]) > H + e;
  let last = null;
  /** A straight piece: only the part near the screen, since canvas has trouble with far-off points. */
  const to = (a, b) => {
    const d = [b[0] - a[0], b[1] - a[1]];
    let t0 = 0,
      t1 = 1;
    for (const [p, q] of [
      [-d[0], a[0] + e],
      [d[0], W + e - a[0]],
      [-d[1], a[1] + e],
      [d[1], H + e - a[1]],
    ]) {
      if (!p) {
        if (q < 0) t0 = 2;
      } else if (p < 0) t0 = Math.max(t0, q / p);
      else t1 = Math.min(t1, q / p);
    }
    if (t0 >= t1) return void (last = null);
    if (t0 > 0 || last !== a) path.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
    path.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
    last = t1 === 1 ? b : null;
  };
  const bend = (a, b, c, deep) => {
    if (off(a, b, c)) return void (last = null);
    if (deep > 20 || Math.abs(a[0] - 2 * b[0] + c[0]) + Math.abs(a[1] - 2 * b[1] + c[1]) < fine) return to(a, c);
    const l = mid(a, b),
      r = mid(b, c),
      m = mid(l, r);
    bend(a, l, m, deep + 1);
    bend(m, r, c, deep + 1);
  };
  const n = Q.length;
  if (closed) for (let i = 0; i < n; i++) bend(mid(Q[(i + n - 1) % n], Q[i]), Q[i], mid(Q[i], Q[(i + 1) % n]), 0);
  else if (n === 2) bend(Q[0], mid(Q[0], Q[1]), Q[1], 0);
  else
    for (let i = 1; i < n - 1; i++)
      bend(i === 1 ? Q[0] : mid(Q[i - 1], Q[i]), Q[i], i === n - 2 ? Q[n - 1] : mid(Q[i], Q[i + 1]), 0);
  return path;
}

/**
 * @returns paint(g, job): how many shapes were drawn.   g = canvas context. job = {
 *   id, look, T   the shape that fills this whole part of the picture, and where it is (see travel.mjs)
 *   e             how far it stands out of the stone
 *   left, top     the corner of the part, in the units that T leads to; y points up
 *   k             pixels per unit
 *   W, H          size of the part in pixels
 *   small         do not look inside shapes that reach less than this many pixels from their middle }
 */
export function painter({ S, all }) {
  const paths = {},
    TAU = 2 * Math.PI;
  /** The outline as a path. A small one is made of a few straight lines, a large one of curves. Made when first needed. */
  const outline = (o, r) => {
    const size = r < 4 ? 10 : r < 12 ? 24 : r < 60 ? 90 : 1e9,
      key = o.id + size;
    if (!paths[key]) {
      const p = new Path2D(),
        { out } = o,
        step = Math.max(1, Math.floor(out.length / size));
      p.moveTo(out[0][0], out[0][1]);
      if (size === 1e9) (o.curves ||= curves(out)).forEach((h, i) => p.bezierCurveTo(...h, ...out[(i + 1) % out.length]));
      else for (let i = step; i < out.length; i += step) p.lineTo(out[i][0], out[i][1]);
      p.closePath();
      // everything around the shape, for the shadow on its inner edge
      const around = new Path2D();
      around.rect(o.c[0] - 3 * o.r, o.c[1] - 3 * o.r, 6 * o.r, 6 * o.r);
      around.addPath(p);
      paths[key] = { p, around };
    }
    return paths[key];
  };
  /** The line work of a shape, one path for each width: [[width, path]]. */
  const work = o => {
    if (o.work) return o.work;
    const by = {},
      mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const { w, pts, closed } of o.lines) {
      const p = (by[w] ||= new Path2D()),
        n = pts.length;
      if (closed) {
        p.moveTo(...mid(pts[n - 1], pts[0]));
        pts.forEach((q, i) => p.quadraticCurveTo(...q, ...mid(q, pts[(i + 1) % n])));
        p.closePath();
      } else {
        p.moveTo(...pts[0]);
        if (n === 2) p.lineTo(...pts[1]);
        else
          for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...pts[i], ...(i === n - 2 ? pts[n - 1] : mid(pts[i], pts[i + 1])));
      }
    }
    return (o.work = Object.entries(by).map(([w, p]) => [+w, p]));
  };

  let stamps = new Map(),
    stored = 0;
  const BIGGEST = 32, // pixels from the middle to the edge
    ROOM = 9e6; // pixels of stamps kept at most
  /**
   * A stamp of a shape, at most 1.4 times larger than needed: {canvas, half: half its width, in units of the shape}.
   * With depth it also depends on where the light comes from, as seen by the shape: 16 directions are told apart.
   */
  const stamp = (o, look, r, e, light) => {
    const step = Math.floor(2 * Math.log2(BIGGEST / r)), // 0 for the biggest, then each 1.4 times smaller
      R = BIGGEST / 2 ** (step / 2),
      s = R / o.r,
      high = e * s > 0.7 ? Math.round(2 * Math.log2(e / o.r)) : null,
      way = high === null ? 0 : (Math.round((Math.atan2(light[1], light[0]) / TAU) * 16) + 16) % 16,
      key = `${o.id} ${look} ${step} ${high} ${way}`;
    let it = stamps.get(key);
    if (it) return it;
    const E = high === null ? 0 : o.r * 2 ** (high / 2),
      half = Math.ceil(R + (o.pen * s) / 2) + 1,
      canvas = new OffscreenCanvas(2 * half, 2 * half),
      // upside down, since y points up in a shape
      T = { x: -o.c[0] * s, y: o.c[1] * s, s, a: Math.PI, m: -1 },
      a = (way / 16) * TAU;
    draw(
      canvas.getContext('2d', { willReadFrequently: true }),
      [[o.id, look, T, E]],
      -half,
      half,
      1,
      2 * half,
      2 * half,
      1.4,
      false,
      [Math.SQRT2 * Math.cos(a), Math.SQRT2 * Math.sin(a)],
    );
    if ((stored += 4 * half * half) > ROOM) (stamps = new Map()), (stored = 0);
    stamps.set(key, (it = { canvas, half: half / s }));
    return it;
  };

  /** Draw a few shapes, each [id, look, T, e: how far it stands out], with all that is in them. */
  function draw(g, list, left, top, k, W, H, small, stamping, light, ground) {
    let drawn = 0;
    /** Where a shape lies, or null if nothing of it can be seen. more = how far around it to look, in its own units. */
    const find = ([id, , T], more) => {
      const o = S[id],
        z = T.s * k, // pixels per unit of this shape
        r = o.r * z;
      if (r < small * 0.28) return null;
      const c = Math.cos(T.a),
        n = Math.sin(T.a),
        m = r + more * z,
        mx = (T.x + T.s * (T.m * o.c[0] * c + o.c[1] * n) - left) * k,
        my = (top - T.y - T.s * (-T.m * o.c[0] * n + o.c[1] * c)) * k;
      if (mx + m < -2 || mx - m > W + 2 || my + m < -2 || my - m > H + 2) return null;
      const lw = o.pen * z,
        on = (X, Y) => [(T.x + T.s * (T.m * X * c + Y * n) - left) * k, (top - T.y - T.s * (-T.m * X * n + Y * c)) * k],
        far = r > 4000 && trace(o, on, W, H, lw, light);
      return {
        o,
        T,
        z,
        r,
        c,
        n,
        lw,
        on,
        far,
        /** Get ready to draw the shape, moved by d along the light, and give its path. */
        ready: (d = 0) => {
          if (far) return g.setTransform(1, 0, 0, 1, 0, 0), far(d).area;
          g.setTransform(
            z * T.m * c,
            z * T.m * n,
            z * n,
            -z * c,
            (T.x - left) * k + d * light[0],
            (top - T.y) * k + d * light[1],
          );
          return outline(o, r).p;
        },
      };
    };
    /**
     * Shapes that lie side by side. In stone they stand equally high, so they throw no shadow on each other, only on the ground
     * between them. That is why all shadows and lit edges come first, and then the shapes.
     */
    const group = items => {
      for (const it of items) {
        const e = it[3];
        if (!e) continue;
        const f = find(it, 3 * e);
        if (!f) continue;
        const E = e * f.z,
          { dark, light: lit, cut } = all[it[1]];
        if (E < 0.25 || f.r < small) continue;
        if (cut) {
          g.fillStyle = lit;
          g.fill(f.ready(E * 0.8));
        } else {
          g.fillStyle = dark;
          g.globalAlpha = 0.38;
          g.fill(f.ready(E * 2.1));
          g.globalAlpha = 1;
          g.fill(f.ready(E));
          g.fillStyle = lit;
          g.fill(f.ready(-E * 0.7));
        }
      }
      for (const it of items) shape(it);
    };
    const shape = it => {
      const f = find(it, 0);
      if (!f) return;
      const [, look, T, e] = it,
        { o, z, r, c, n, lw, on, far, ready } = f,
        { fill, line, tone } = all[look],
        E = e * z,
        open = r > small;
      if (far && far(0).empty) return;
      if (stamping && open && r < BIGGEST && (o.kids.length > 4 || E > 0.7)) {
        const { canvas, half } = stamp(o, look, r, e, [T.m * c * light[0] + T.m * n * light[1], n * light[0] - c * light[1]]);
        ready();
        g.drawImage(canvas, o.c[0] - half, o.c[1] - half, 2 * half, 2 * half);
        drawn++;
        return;
      }
      const path = ready();
      g.fillStyle = open ? fill : o.mean[look];
      g.fill(path);
      drawn++;
      if (open) {
        if (E > 0.7) edges(all[look], E, ready, far ? null : outline(o, r).around);
        inner(o, tone, z, on, far);
        if (o.kids.length) group(o.kids.map(kid => [kid.id, kid.look[look], then(T, kid.T), kid.e]));
      }
      if (lw < 0.07) return;
      ready();
      g.strokeStyle = line;
      g.lineWidth = far ? lw : o.pen;
      g.stroke(far ? far(0).rim : path);
    };
    /** The inner edges of a carved shape: light on one side, shadow on the other. around = everything around it, as a path. */
    const edges = ({ dark, light: lit, cut }, E, ready, around) => {
      g.save();
      g.clip(ready());
      const strip = (d, colour, alpha) => {
        g.fillStyle = colour;
        g.globalAlpha = alpha;
        const path = ready(d);
        let all = around;
        if (!all) {
          all = new Path2D();
          all.rect(-20, -20, W + 40, H + 40);
          all.addPath(path);
        }
        g.fill(all, 'evenodd');
      };
      if (cut) strip(E * 3.2, dark, 0.45), strip(E * 1.4, dark, 0.6);
      else strip(-E * 1.2, dark, 0.3), strip(E * 0.9, lit, 0.55);
      g.restore();
      ready();
    };
    /** The line work inside a shape. The transform must be ready. */
    const inner = (o, tone, z, on, far) => {
      if (!o.lines.length || o.r * z < 9) return;
      g.strokeStyle = tone;
      if (far) {
        for (const l of o.lines) {
          g.lineWidth = l.w * z;
          g.stroke(hugeLine(l, on, W, H, l.w * z));
        }
      } else
        for (const [w, path] of work(o)) {
          if (w * z < 0.1) continue;
          g.lineWidth = w;
          g.stroke(path);
        }
    };
    g.lineJoin = g.lineCap = 'round';
    if (ground) {
      // the shape that fills everything: its colour is there already, now its edges if they are near, and its line work
      const [id, look, T, e] = ground,
        o = S[id],
        z = T.s * k,
        E = e * z,
        c = Math.cos(T.a),
        n = Math.sin(T.a),
        on = (X, Y) => [(T.x + T.s * (T.m * X * c + Y * n) - left) * k, (top - T.y - T.s * (-T.m * X * n + Y * c)) * k];
      if (E > 0.7) {
        const far = trace(o, on, W, H, 0, light);
        edges(all[look], E, (d = 0) => (g.setTransform(1, 0, 0, 1, 0, 0), far(d).area), null);
      }
      inner(o, all[look].tone, z, on, true);
      group(list);
    } else for (const it of list) shape(it); // for a stamp: its shadow is drawn where it is used
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  }

  return function paint(g, { id, look, T, e = 0, left, top, k, W, H, small = 2.2 }) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = all[look].fill;
    g.fillRect(0, 0, W, H);
    const kids = S[id].kids.map(kid => [kid.id, kid.look[look], then(T, kid.T), kid.e]);
    return draw(g, kids, left, top, k, W, H, small, !globalThis.NO_STAMPS, [1, 1], [id, look, T, e]);
  };
}
