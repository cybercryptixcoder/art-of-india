// Makes new drawings out of the shapes of an art form: gateways, letters, the states on the map, patterns.
//
// It never cuts a shape. Shapes lie in rows, side by side, and a row follows an outline or runs straight across. Where there is
// no room for a whole shape, there is none. Everything else follows from the one rule, since these are the shapes of the art form:
// a feather in a letter holds the whole peacock too.

import { move } from './place.mjs';

/** Shapes of an art form, and what is made of them. data = what pack.mjs made. */
export function sheet(data) {
  const d = { ...data, looks: data.looks.map(l => [...l]), kinds: data.kinds.map(k => ({ ...k })), also: [] },
    find = Object.fromEntries(d.kinds.map((k, i) => [k.id, i])),
    sizes = [];
  /** The size of a kind: {out, w, h, c: middle, r}. */
  const size = id => {
    const i = find[id];
    if (sizes[i]) return sizes[i];
    const o = d.kinds[i].out,
      out = Array.from({ length: o.length / 2 }, (_, j) => [o[2 * j], o[2 * j + 1]]),
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      c = [(l + r) / 2, (b + t) / 2],
      few = out.filter((_, j) => j % Math.max(1, Math.round(out.length / 28)) === 0);
    return (sizes[i] = { out, few, w: r - l, h: t - b, c, r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) });
  };
  const it = {
    data: d,
    size,
    has: id => id in find,
    /** fill = a colour name of the art form; turn = how many colour sets further; cut = cut into the stone. */
    look(fill, turn = 0, cut = 0) {
      let f = d.fills.indexOf(fill);
      if (f < 0) f = 0;
      const i = d.looks.findIndex(l => l[0] === f && l[1] === turn && l[2] === -1 && l[3] === +!!cut);
      return i >= 0 ? i : d.looks.push([f, turn, -1, +!!cut]) - 1;
    },
    /** A new kind of shape. */
    kind(id, out, { pen = 0, lines = [], root = false } = {}) {
      find[id] = d.kinds.length;
      d.kinds.push({ id, out: out.flat(), pen, lines: lines.map(l => [l.w, l.closed ? 1 : 0, l.pts.flat()]), holds: [] });
      if (root) d.also.push(id);
      return id;
    },
    line(id, w, pts, closed = false) {
      d.kinds[find[id]].lines.push([w, closed ? 1 : 0, pts.flat()]);
    },
    /** Lay a kind into another. x, y = where its middle comes to lie, s = scale, a = turn, m = -1 mirrored. */
    put(host, id, x, y, s, a = 0, look = 0, m = 1) {
      const { c } = size(id),
        T = { x: 0, y: 0, s, a, m },
        [u, v] = move(T, ...c);
      d.kinds[find[host]].holds.push([find[id], x - u, y - v, s, a, m, look]);
    },
  };
  return it;
}

// ---- regions ----
/** Inside how far from the edge? A region is some loops of points (holes too). gives dist(x, y): > 0 inside. */
export function region(loops, step, pad = 3 * step) {
  const edges = loops.flatMap(Q => Q.map((p, i) => [p, Q[(i + 1) % Q.length]])),
    all = loops.flat(),
    x0 = Math.min(...all.map(p => p[0])) - pad,
    y0 = Math.min(...all.map(p => p[1])) - pad,
    nx = Math.ceil((Math.max(...all.map(p => p[0])) + pad - x0) / step) + 1,
    ny = Math.ceil((Math.max(...all.map(p => p[1])) + pad - y0) / step) + 1,
    grid = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * step,
        y = y0 + j * step;
      let best = Infinity,
        inn = false;
      for (const [a, b] of edges) {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
          d = (a[0] + dx * t - x) ** 2 + (a[1] + dy * t - y) ** 2;
        if (d < best) best = d;
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inn = !inn;
      }
      grid[j * nx + i] = Math.sqrt(best) * (inn ? 1 : -1);
    }
  return field(grid, nx, ny, x0, y0, step);
}
export function field(grid, nx, ny, x0, y0, step) {
  const dist = (x, y) => {
    const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / step)),
      v = Math.max(0, Math.min(ny - 1.001, (y - y0) / step)),
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      k = j * nx + i;
    return (grid[k] * (1 - f) + grid[k + 1] * f) * (1 - g) + (grid[k + nx] * (1 - f) + grid[k + nx + 1] * f) * g;
  };
  /** The loops on which everything is a certain distance from the edge. The region lies to the left of each. */
  const loops = at => {
    const next = new Map(),
      spot = (i, j, q) => {
        // a point on the edge of a cell: q = 0 to the right of i, j; 1 above it
        const a = grid[j * nx + i] - at,
          b = grid[q ? (j + 1) * nx + i : j * nx + i + 1] - at,
          t = a / (a - b);
        return q ? [x0 + i * step, y0 + (j + t) * step] : [x0 + (i + t) * step, y0 + j * step];
      },
      key = (i, j, q) => (j * nx + i) * 2 + q,
      pts = new Map();
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const c = [grid[j * nx + i], grid[j * nx + i + 1], grid[(j + 1) * nx + i + 1], grid[(j + 1) * nx + i]].map(v => v >= at),
          n = c[0] + 2 * c[1] + 4 * c[2] + 8 * c[3];
        if (!n || n === 15) continue;
        const B = [i, j, 0],
          R = [i + 1, j, 1],
          U = [i, j + 1, 0],
          L = [i, j, 1];
        const go = {
          1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[U, R]], 5: [[B, R], [U, L]], 6: [[U, B]], 7: [[U, L]],
          8: [[L, U]], 9: [[B, U]], 10: [[R, U], [L, B]], 11: [[R, U]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
        }[n]; // prettier-ignore
        for (const [a, b] of go) {
          next.set(key(...a), key(...b));
          pts.set(key(...a), spot(...a));
        }
      }
    const out = [];
    while (next.size) {
      const loop = [];
      let k = next.keys().next().value;
      while (next.has(k)) {
        const n = next.get(k);
        loop.push(pts.get(k));
        next.delete(k);
        k = n;
      }
      if (loop.length > 7) out.push(loop);
    }
    return out;
  };
  return { dist, loops, x0, y0, nx, ny, step, grid };
}
/** Points evenly spaced along a loop or a line: {at(t): [x, y, direction], length}. */
export function along(pts, closed) {
  const Q = closed ? [...pts, pts[0]] : pts,
    L = [0];
  for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const length = L[L.length - 1],
    spot = t => {
      t = closed ? ((t % length) + length) % length : Math.max(0, Math.min(length, t));
      let a = 0,
        b = L.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (L[m] <= t) a = m;
        else b = m;
      }
      const f = (t - L[a]) / (L[b] - L[a] || 1);
      return [Q[a][0] + (Q[b][0] - Q[a][0]) * f, Q[a][1] + (Q[b][1] - Q[a][1]) * f];
    };
  return {
    length,
    at(t, reach) {
      const p = spot(t),
        a = spot(t - reach),
        b = spot(t + reach);
      return [...p, Math.atan2(b[1] - a[1], b[0] - a[0])];
    },
  };
}

// ---- laying out ----
/** Remembers where shapes lie, so that none ever touches another. clear(x, y) = is the ground free there? */
export function floor(s, clear = () => true, cell = 4) {
  const taken = new Map(),
    within = (Q, x, y) => {
      let c = false;
      for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
        if (Q[i][1] > y !== Q[j][1] > y && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c;
      return c;
    },
    cells = P => {
      const xs = P.map(p => p[0]),
        ys = P.map(p => p[1]),
        out = [];
      for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.floor(Math.max(...xs) / cell); i++)
        for (let j = Math.floor(Math.min(...ys) / cell); j <= Math.floor(Math.max(...ys) / cell); j++) out.push(i + ',' + j);
      return out;
    },
    poly = (id, x, y, k, a, m, grow) => {
      const { few, c } = s.size(id);
      return few.map(p => move({ x, y, s: k * grow, a, m }, p[0] - c[0], p[1] - c[1]));
    };
  const it = {
    free(id, x, y, k, a = 0, m = 1, air = 1.05) {
      const P = poly(id, x, y, k, a, m, air);
      if (!P.every(p => clear(p[0], p[1]))) return false;
      for (const q of cells(P))
        for (const O of taken.get(q) || []) {
          if (P.some(p => within(O, p[0], p[1])) || O.some(p => within(P, p[0], p[1]))) return false;
        }
      return true;
    },
    take(P) {
      for (const q of cells(P)) (taken.get(q) || taken.set(q, []).get(q)).push(P);
    },
    /** Put a shape down if there is room for all of it. */
    put(host, id, x, y, k, a = 0, look = 0, m = 1, air) {
      if (!it.free(id, x, y, k, a, m, air)) return false;
      it.take(poly(id, x, y, k, a, m, 1));
      s.put(host, id, x, y, k, a, look, m);
      return true;
    },
  };
  return it;
}
/**
 * A row of shapes along a path. items = [{id, look, h: height, turn: extra angle, m}] take turns.
 * face: 'in' (their tops point away from the edge), 'out', 'up' (all upright).
 */
export function row(s, ground, host, path, closed, items, { gap = 0.12, face = 'in', from = 0, air } = {}) {
  const way = along(path, closed),
    wide = items.map(i => {
      const z = s.size(i.id),
        k = i.h / z.h;
      return { ...i, k, w: (Math.abs(Math.sin(i.turn || 0)) > 0.7 ? z.h : z.w) * k }; // one that lies down is as wide as it was high
    }),
    cycle = wide.reduce((t, i) => t + i.w * (1 + gap), 0);
  let n = way.length / cycle;
  n = closed ? Math.max(1, Math.floor(n + 0.08)) : Math.floor(n * wide.length + 0.08) / wide.length;
  if (n <= 0) return 0;
  const stretch = closed ? way.length / (n * cycle) : (way.length / (n * cycle)) * 1;
  let t = from * way.length,
    done = 0;
  for (let i = 0; i < Math.round(n * wide.length); i++) {
    const it = wide[i % wide.length],
      step = it.w * (1 + gap) * stretch,
      [x, y, dir] = way.at(t + step / 2, it.w / 3);
    t += step;
    // the region lies to the left of the path
    const a = face === 'up' ? 0 : face === 'in' ? -dir : Math.PI - dir;
    if (ground.put(host, it.id, x, y, it.k, a + (it.turn || 0), it.look, it.m || 1, air)) done++;
  }
  return done;
}
/** Shapes that stand side by side, upright, from the middle to both sides. mirror = those on the left look the other way. */
export function frieze(s, ground, host, y, x0, x1, items, { gap = 0.12, mirror = true, middle = null, air } = {}) {
  const wide = items.map(i => {
    const z = s.size(i.id),
      k = i.h / z.h;
    return { ...i, k, w: z.w * k };
  });
  const mid = (x0 + x1) / 2;
  let x = 0;
  if (middle) {
    const z = s.size(middle.id),
      k = middle.h / z.h;
    ground.put(host, middle.id, mid, y, k, middle.turn || 0, middle.look, 1, air);
    x = (z.w * k) / 2;
  }
  for (let i = 0; ; i++) {
    const it = wide[i % wide.length],
      step = it.w * (1 + gap);
    if (mid + x + step > x1 + it.w * gap) break;
    for (const side of [1, -1])
      ground.put(
        host,
        it.id,
        mid + side * (x + step / 2),
        y,
        it.k,
        side * (it.turn || 0),
        it.look,
        (it.m || 1) * (mirror ? side : 1),
        air,
      );
    x += step;
  }
}

/**
 * Cloth: rows of large shapes, every other row moved by half, and a small one in each space between. Only whole ones are laid.
 * Where a large one has no room, a small one may have. land = a region; big, small = [kind, look].
 */
export function weave(s, host, land, { big, small, size, wide = 1.62, high = 0.84, margin, less = 0.46, tries = 8 }) {
  const fit = (kind, h) => ((z = s.size(kind)) => h / Math.max(z.w, z.h))(),
    dx = size * wide,
    dy = size * high,
    room = floor(s, (x, y) => land.dist(x, y) > margin, size * 0.9),
    kb = fit(big[0], size),
    ks = fit(small[0], size * less),
    [right, top] = [land.x0 + land.nx * land.step, land.y0 + land.ny * land.step],
    lattice = ([cx, cy], lay) => {
      let n = 0;
      for (let j = Math.floor((land.y0 - cy) / dy) - 1; cy + j * dy < top + dy; j++)
        for (let i = Math.floor((land.x0 - cx) / dx) - 1; cx + i * dx < right + dx; i++)
          for (const q of [0, 1]) {
            const x = cx + (i + (j & 1 ? 0.5 : 0) + q / 2) * dx,
              y = cy + j * dy;
            if (land.dist(x, y) > 0) n += lay(x, y, q);
          }
      return n;
    };
  // move the cloth until as many as possible lie on it whole
  let best = [-1];
  for (let u = 0; u < tries; u++)
    for (let v = 0; v < tries; v++) {
      const at = [land.x0 + (u / tries) * dx, land.y0 + (v / tries) * 2 * dy],
        n = lattice(at, (x, y, q) => (!q && room.free(big[0], x, y, kb) ? 1 : 0.2 * room.free(small[0], x, y, ks)));
      if (n > best[0]) best = [n, at];
    }
  lattice(best[1], (x, y, q) => {
    if (q || !room.put(host, big[0], x, y, kb, 0, big[1])) room.put(host, small[0], x, y, ks, 0, small[1]);
    return 0;
  });
}
