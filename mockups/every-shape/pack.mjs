// Finds places for the copies. For every shape: look at the plain colour left inside it, find the largest smaller copy
// that fits there and touches a line that is already drawn, put it there, and look again.
//
// Touching matters. It is what keeps the whole drawing one line: a closed loop that touches the drawing can always be
// drawn as a detour on the way past, whatever is inside it.
//
// Run: node mockups/every-shape/pack.mjs        (writes copies.json)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { shapes, H } from './shapes.mjs';
import { SLIM } from './paint.mjs';

const BIGGEST = 0.42, // a copy is never larger than this share of its shape, or the shape itself would be lost
  SMALLEST = { feather: 0.02, ground: 0.022, neck: 0.024, circle: 0.03, body: 0.028 }, // nor smaller than this; others 0.035
  MOST = { feather: 150, ground: 90, circle: 70, body: 60, neck: 90, eye: 30, beak: 30 }, // how many copies; others get 14
  CELLS = { feather: 700, ground: 700, circle: 520, body: 420, neck: 620, eye: 300, beak: 260 }; // fineness of the grid; others 220

const area = P => P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
export const move = (T, [x, y]) => {
  const c = Math.cos(T.a),
    s = Math.sin(T.a),
    X = T.m * x;
  return [T.x + T.s * (X * c + y * s), T.y + T.s * (-X * s + y * c)];
};
/** n points at even distances along a closed outline. */
function even(P, n) {
  const L = [0];
  for (let i = 0; i < P.length; i++)
    L.push(L[i] + Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]));
  const out = [];
  for (let k = 0, i = 0; k < n; k++) {
    const g = (k / n) * L[P.length];
    while (L[i + 1] < g) i++;
    const t = (g - L[i]) / (L[i + 1] - L[i] || 1),
      a = P[i],
      b = P[(i + 1) % P.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}
/** The sharp points of an outline. A copy often hangs by one of these. */
const corners = P =>
  P.filter((p, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length];
    const t = Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]);
    return Math.cos(t) < 0.75;
  });
/** Distance from every cell to the nearest cell that is taken. (Felzenszwalb and Huttenlocher's method.) */
function distances(free, w, h) {
  const d = new Float32Array(w * h),
    n = Math.max(w, h),
    f = new Float64Array(n),
    v = new Int32Array(n),
    z = new Float64Array(n + 1);
  for (let i = 0; i < d.length; i++) d[i] = free[i] ? 1e9 : 0;
  const pass = (len, at) => {
    for (let i = 0; i < len; i++) f[i] = d[at(i)];
    let k = 0;
    v[0] = 0;
    z[0] = -1e18;
    z[1] = 1e18;
    for (let i = 1; i < len; i++) {
      let s;
      while ((s = (f[i] + i * i - f[v[k]] - v[k] * v[k]) / (2 * i - 2 * v[k])) <= z[k]) k--;
      v[++k] = i;
      z[k] = s;
      z[k + 1] = 1e18;
    }
    k = 0;
    for (let i = 0; i < len; i++) {
      while (z[k + 1] < i) k++;
      d[at(i)] = (i - v[k]) ** 2 + f[v[k]];
    }
  };
  for (let x = 0; x < w; x++) pass(h, i => i * w + x);
  for (let y = 0; y < h; y++) pass(w, i => y * w + i);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}

export function pack(S, id) {
  const me = S[id],
    P = me.out,
    xs = P.map(p => p[0]),
    ys = P.map(p => p[1]);
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    W = Math.max(...xs) - x0,
    G = Math.max(...ys) - y0;
  const cells = CELLS[id] || 220,
    u = cells / Math.max(W, G),
    pad = 2,
    w = Math.ceil(W * u) + 2 * pad,
    h = Math.ceil(G * u) + 2 * pad;
  const gx = x => (x - x0) * u + pad,
    gy = y => (y - y0) * u + pad;
  const free = new Uint8Array(w * h);
  /** Mark the cells inside a closed outline. */
  const stamp = (Q, value) => {
    const R = Q.map(p => [gx(p[0]), gy(p[1])]);
    const lo = Math.max(0, Math.floor(Math.min(...R.map(p => p[1])))),
      hi = Math.min(h - 1, Math.ceil(Math.max(...R.map(p => p[1]))));
    for (let y = lo; y <= hi; y++) {
      const X = [];
      for (let i = 0; i < R.length; i++) {
        const a = R[i],
          b = R[(i + 1) % R.length];
        if (a[1] > y !== b[1] > y) X.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2)
        for (let x = Math.max(0, Math.ceil(X[i])); x <= Math.min(w - 1, X[i + 1]); x++) free[y * w + x] = value;
    }
  };
  stamp(P, 1);
  /** Points of a line that copies may hang from, each with the direction that leads away from the line, and half its width. */
  const hooks = [];
  const hang = (Q, n, inwards, half) => {
    const E = even(Q, n),
      turn = (area(Q) > 0 ? 1 : -1) * (inwards ? 1 : -1);
    E.forEach((p, i) => {
      const a = E[(i + n - 1) % n],
        b = E[(i + 1) % n],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      hooks.push({ p, half, n: [(-(b[1] - a[1]) / L) * turn, ((b[0] - a[0]) / L) * turn] });
    });
  };
  const big = MOST[id] ? 1 : 0;
  hang(P, big ? 360 : 60, true, me.w / 2);
  // sharp corners are good places too: there the copy sits right in the corner
  for (const p of corners(P)) {
    const i = P.indexOf(p),
      a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      turn = area(P) > 0 ? 1 : -1;
    const u1 = [a[0] - p[0], a[1] - p[1]],
      u2 = [b[0] - p[0], b[1] - p[1]],
      open = Math.acos((u1[0] * u2[0] + u1[1] * u2[1]) / (Math.hypot(...u1) * Math.hypot(...u2)));
    hooks.push({
      p,
      half: me.w / 2 / Math.max(0.2, Math.sin(open / 2)),
      n: [(-(b[1] - a[1]) / L) * turn, ((b[0] - a[0]) / L) * turn],
    });
  }
  for (const kid of me.kids) {
    const Q = kid.T ? S[kid.id].out.map(p => move(kid.T, p)) : S[kid.id].out;
    stamp(Q, 0);
    hang(
      Q,
      kid.T || kid.id === 'body' || kid.id === 'circle' || kid.id === 'neck' ? 90 : 24,
      false,
      (S[kid.id].w * (kid.T ? kid.T.s : 1)) / 2,
    );
  }
  const span = Math.max(W, G),
    unit = [...even(P, 44), ...corners(P)],
    copies = [];
  const line = me.w;
  let D = distances(free, w, h);
  const far = (x, y) => {
    const i = Math.round(gx(x)),
      j = Math.round(gy(y));
    return i < 0 || j < 0 || i >= w || j >= h ? 0 : D[j * w + i] / u;
  };
  /** Does the shape, at scale s, hanging by its point v from p, stay in free space? Returns its smallest clearance, or -1. */
  const fits = (hook, v, R, s) => {
    const p = edge(hook, s),
      clear = 0.75 * Math.min(hook.half, me.w / 2); // never under the line it hangs from
    let least = 1e9;
    const air = line * (0.55 + 0.5 * s) + 0.012 * span * s,
      r = 0.3 * span * s;
    for (const q of R) {
      const x = p[0] + s * (q[0] - v[0]),
        y = p[1] + s * (q[1] - v[1]),
        d = far(x, y) + 1 / u,
        k = Math.hypot(x - p[0], y - p[1]);
      // near the point it hangs from it may come close to the line; further away it must keep clear
      if (d < Math.min(air, Math.max(clear, k > 1.8 * r ? 0.42 * k : k > r ? 0.14 * k : 0))) return -1;
      if (k > r) least = Math.min(least, d);
    }
    return least;
  };
  /** Where a copy of scale s hangs: not on the middle of the line but at its edge, so that ink meets ink and nothing is hidden. */
  const edge = ({ p, n, half }, s) => {
    const h = Math.max(0, half - (me.w * SLIM * s) / 2);
    return [p[0] + n[0] * h, p[1] + n[1] * h];
  };
  const turned = new Map();
  const turnedUnit = (a, m) => {
    const key = a.toFixed(2) + m;
    if (!turned.has(key))
      turned.set(
        key,
        unit.map(p => move({ x: 0, y: 0, s: 1, a, m }, p)),
      );
    return turned.get(key);
  };
  let tilt = [0]; // copies stand the same way up as their shape; if that finds no place at all, lean them a little
  const most = MOST[id] || 14,
    least = Math.max(SMALLEST[id] || 0.035, Math.min(0.28, (1.5 * line) / span)); // smaller ones would vanish under the line they hang from
  while (copies.length < most) {
    let best = null;
    for (const hook of hooks) {
      const { p, n } = hook;
      if (far(p[0] + n[0] * 0.02 * span, p[1] + n[1] * 0.02 * span) < 0.004 * span) continue; // no room beside this point
      const angles =
        me.turn === 'fan' ? [Math.atan2(p[0] - H[0], p[1] - H[1]), Math.atan2(p[0] - H[0], p[1] - H[1]) + Math.PI] : tilt;
      for (const a0 of angles)
        for (const m of me.flip ? [1, -1] : [1]) {
          const a = Math.round(a0 * 50) / 50,
            R = turnedUnit(a, m);
          let v = R[0],
            low = 1e9;
          for (const q of R) {
            const t = q[0] * n[0] + q[1] * n[1];
            if (t < low) {
              low = t;
              v = q;
            }
          }
          let s = best ? best.s * (best.s >= BIGGEST ? 1 : 1.015) : least,
            c = fits(hook, v, R, s);
          if (c < 0) continue;
          while (s < BIGGEST) {
            const t = Math.min(BIGGEST, s * 1.05),
              d = fits(hook, v, R, t);
            if (d < 0) break;
            s = t;
            c = d;
          }
          if (!best || s > best.s || c > best.c) best = { s, c, hook, p: edge(hook, s), v, a, m };
        }
    }
    if (!best && !copies.length && tilt.length === 1) {
      tilt = [0.2, -0.2, 0.5, -0.5];
      continue;
    }
    if (!best) break;
    const put = b => {
      // Where the shape's own 0,0 lands, so that its point v lands exactly on p.
      const T = { x: b.p[0] - b.s * b.v[0], y: b.p[1] - b.s * b.v[1], s: b.s, a: b.a, m: b.m };
      copies.push({ ...T, at: b.p });
      const Q = P.map(q => move(T, q));
      stamp(Q, 0);
      hang(Q, big ? 40 : 24, false, (me.w * SLIM * b.s) / 2);
    };
    put(best);
    D = distances(free, w, h);
    if (me.even && Math.abs(best.p[0]) > 0.02 * span) {
      const o = {
        ...best,
        hook: { ...best.hook, p: [-best.hook.p[0], best.hook.p[1]], n: [-best.hook.n[0], best.hook.n[1]] },
        p: [-best.p[0], best.p[1]],
        v: [-best.v[0], best.v[1]],
        a: -best.a,
        m: -best.m,
      };
      const held = far(...o.p) < o.hook.half + 1 / u; // is there a line on that side to hang from?
      if (held && fits(o.hook, o.v, turnedUnit(o.a, o.m), o.s) >= 0) {
        put(o);
        D = distances(free, w, h);
      }
    }
  }
  return copies;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const S = shapes(),
    all = {},
    only = process.argv[2];
  const t0 = Date.now();
  for (const id in S) {
    if (only && !id.startsWith(only)) continue;
    const t = Date.now();
    all[id] = pack(S, id).map(c => [c.x, c.y, c.s, c.a, c.m, c.at[0], c.at[1]].map(v => +v.toFixed(8)));
    if (MOST[id])
      console.log(
        id,
        all[id].length,
        'copies, largest',
        all[id][0]?.[2].toFixed(3),
        'smallest',
        all[id].at(-1)?.[2].toFixed(3),
        Date.now() - t,
        'ms',
      );
  }
  const n = Object.values(all);
  console.log(
    n.length,
    'shapes,',
    n.reduce((a, b) => a + b.length, 0),
    'copies,',
    n.filter(c => !c.length).length,
    'without any,',
    Date.now() - t0,
    'ms',
  );
  if (!only) writeFileSync(new URL('copies.json', import.meta.url), JSON.stringify(all));
}
