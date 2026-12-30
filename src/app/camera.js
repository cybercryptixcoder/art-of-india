/*
 * Camera: where you are.
 *
 * You are always "in" one world N, at a point x,y, with a zoom z. Worlds are linked to the world around them (N.up), and
 * N.ln says how: child point = S * (parent point - b) + s. Going in or out swaps N and converts the point, so numbers
 * stay small however deep you go. That is why there is no depth limit.
 *
 * Zoom is counted in steps: 3 steps = a factor of 7 = one world deeper. z is relative to N; Z() is the total.
 */
const $ = i => document.getElementById(i),
  view = $('view'),
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** clamp: limit v to a..b. ease: smooth 0..1 ramp as x goes from a to b. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
/**
 * quality = highest pixel density allowed (drops to 1 after repeated graphics failures)   losses = such failures
 * W, H = window size in CSS pixels   dpr = pixel density in use   A = pixels per unit at zoom 0
 * now = time of the current frame   seed = which world this is. 39599 is the chosen opening view.
 */
let quality = 2,
  losses = 0,
  W = 0,
  H = 0,
  dpr = 1,
  A = 200,
  now = performance.now(),
  seed = 39599;
// ---- Where we are: a world N, a point x,y in it, and a zoom z. Worlds link to the one around them ----
// child point = S * (parent point - b) + s. Each factor of 7 is 3 zoom steps.
/**
 * TU, T(z) = side of a tile, in units, at zoom step z.
 * cam = the camera. carry = other points (dive target, glide goal) that must be converted along with it.
 * nodes = worlds visited, by key, so the same world is always the same object.
 */
const TU = [2, 1, 0.5],
  T = z => TU[z % 3] / 7 ** Math.floor(z / 3),
  cam = { N: null, x: 0, y: 0, z: 0.1 },
  carry = new Set(),
  nodes = new Map();
/** unit() = CSS pixels per unit right now. Z() = total zoom since the start. */
const unit = () => A * Math.pow(STEP, cam.z),
  Z = () => cam.z + cam.N.zoff;
/** The part of a world that workers need (no links upward). deep limits how many zoomed-out worlds are nested in it. */
const spec = (N, deep = 3) => ({
  id: N.id,
  ground: N.ground,
  dust: N.dust,
  special: N.special && {
    ...N.special,
    node: undefined,
    spec: deep ? spec(N.special.node, deep - 1) : { id: N.special.node.id, ground: N.special.node.ground },
  },
});
/** Get or create the child world called key, linked to N. */
const link = (N, key, make) => {
  let k = nodes.get(key);
  if (!k) {
    k = make();
    k.up = N;
    k.key = key;
    k.zoff = N.zoff + k.ln.dz;
    k.depth = N.depth + 1;
    if (nodes.size > 4000) nodes.clear();
    nodes.set(key, k);
  }
  return k;
};
/**
 * Every figure touching a rectangle of world N: {o: packed item, x, y, M: meta, kid(): the world in its window}.
 */
function figures(N, x0, y0, x1, y1) {
  const out = [],
    look = N.dust ? probe(N.dust.up, N.dust, [x0 - 3, y0 - 3, x1 + 3, y1 + 3]) : null;
  eachPatch(N, x0, y0, x1, y1, (P, X, Y, h, bx, by, sp) =>
    P.items.forEach((o, i) => {
      const x = X + o.x,
        y = Y + o.y;
      if (x > x1 || y > y1 || x + o.w < x0 || y + o.h < y0) return;
      const gd = look ? look.at(x, y, o.w, o.h) : N.ground;
      if (!gd) return;
      const own = sp && sp.i === i;
      out.push({
        o,
        x,
        y,
        M: o.meta,
        kid: () =>
          own
            ? sp.node
            : link(N, N.key + '/' + childId(N, bx, by, i), () => ({
                id: childId(N, bx, by, i),
                ground: ART.themes[dayOf(gd)].sets[setOf(gd, o.col + (h % 6))].body,
                ln: {
                  S: RATIO,
                  dz: 3,
                  b: [x, y],
                  s: [parity(RATIO, x), parity(RATIO, y)],
                  k: o.k,
                  w: o.w,
                  h: o.h,
                  flip: o.flip,
                },
              })),
      });
    }),
  );
  return out;
}
/** How far inside a figure's window a point is, in the figure's own units. 0 = outside. */
const depthIn = (L, lx, ly) => {
  if (L.flip) lx = L.w - lx;
  const M = meta(L.k, L.w, L.h),
    i = (lx * GR) | 0,
    j = (ly * GR) | 0;
  return lx < 0 || ly < 0 || i >= M.W || j >= M.H ? 0 : M.deep[j * M.W + i];
}; // how far inside the window, 0 = outside
/** The figure under a point of N, if any. */
const figAt = (N, x, y) => figures(N, x, y, x + 1e-9, y + 1e-9).find(f => x < f.x + f.o.w && y < f.y + f.o.h);
/** If a point of N is inside some figure's window: that figure, and how deep inside. */
const inWindow = (N, x, y) => {
  const f = figAt(N, x, y);
  if (!f || !f.M.belly.length) return null;
  const d = depthIn({ k: f.o.k, w: f.o.w, h: f.o.h, flip: f.o.flip }, x - f.x, y - f.y);
  return d ? { f, d } : null;
};
/** Answers of plain(), kept because each one means painting a tiny picture. */
const plainCache = new Map();
/** Is the square of N at zoom step q around x,y one flat colour? Returns the colour, or null. Dust lives on plain areas. */
function plain(N, x, y, q) {
  const t = T(q),
    i = Math.floor(x / t),
    j = Math.floor(y / t),
    key = N.key + '|' + q + '|' + i + '|' + j;
  if (plainCache.has(key)) return plainCache.get(key);
  const n = 12,
    g = pen((plain.c ||= mk(n, n))),
    u = n / t;
  under(g, spec(N, 0), u, -i * n, -j * n, [i * t, j * t, i * t + t, j * t + t], n, n);
  const p = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer),
    v = p[0],
    c = p.every(q => q === v)
      ? '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(k => k.toString(16).padStart(2, '0')).join('')
      : null,
    r = c === HOLE ? null : c;
  if (plainCache.size > 6000) plainCache.clear();
  plainCache.set(key, r);
  return r;
}
/** The plain colour around a point, tried on a coarse square first, then a finer one. */
const plainAt = (N, x, y) => plain(N, x, y, 9) || plain(N, x, y, 12);
/** The dust world at a point of N, as something the camera can be in. */
function dustNode(N, x, y, c) {
  const up = N.dust ? { id: N.id, ground: c } : spec(N, 0),
    d = dustOf(up, x, y);
  return link(N, N.key + '~' + d.id + (N.dust ? c : ''), () => ({
    id: d.id,
    ground: null,
    dust: d.dust,
    ln: { S: DUST, dz: 9, b: d.dust.b, s: d.dust.s, dust: true },
  }));
}
/** Does the tile centred on x,y with side t lie wholly inside world N, with a little margin? */
const inside = (N, z, x, y, t) => {
  const L = N.ln,
    px = (x - L.s[0]) / L.S,
    py = (y - L.s[1]) / L.S;
  return L.dust
    ? z >= 3 &&
        !!plainAt(N.up, px + L.b[0], py + L.b[1]) &&
        Math.floor((px + L.b[0]) / DUST) * DUST === L.b[0] &&
        Math.floor((py + L.b[1]) / DUST) * DUST === L.b[1]
    : depthIn(L, px, py) - 1.6 / GR > (t / L.S) * 0.7072;
};
const addr = new Map();
/**
 * Many worlds can describe the same square of screen. This gives the one everybody agrees on, so a painted tile is
 * reused when the camera moves in or out of a world. First climbs until the tile fits inside the world, then descends
 * as far as it still fits.
 */
function address(N, z, i, j) {
  const key0 = N.key + '|' + z + '|' + i + '|' + j;
  let r = addr.get(key0);
  if (r) return r;
  const t0 = T(z);
  let t = t0;
  while (N.up && !inside(N, z, (i + 0.5) * t, (j + 0.5) * t, t)) {
    const L = N.ln;
    i += Math.round((L.S * L.b[0] - L.s[0]) / t);
    j += Math.round((L.S * L.b[1] - L.s[1]) / t);
    z += L.dz;
    t /= L.S;
    N = N.up;
  }
  for (;;) {
    const x = (i + 0.5) * t,
      y = (j + 0.5) * t;
    let k = null;
    if (z >= 3) {
      const w = inWindow(N, x, y);
      if (w && w.d - 1.6 / GR > t * 0.7072) {
        k = w.f.kid();
        if (z < k.ln.dz) k = null;
      }
      if (!k && !w && z >= 12) {
        const c = plainAt(N, x, y);
        if (c) k = dustNode(N, x, y, c);
      }
    }
    if (!k) break;
    const L = k.ln;
    z -= L.dz;
    t *= L.S;
    i -= Math.round((L.S * L.b[0] - L.s[0]) / t);
    j -= Math.round((L.S * L.b[1] - L.s[1]) / t);
    N = k;
  }
  r = { N, z, i, j, t, key: N.key + '|' + z + '|' + i + '|' + j };
  if (addr.size > 20000) addr.clear();
  addr.set(key0, r);
  return r;
}
/** Convert a point from a child world to its parent, and back. */
const toUp = (p, L) => {
    p.x = (p.x - L.s[0]) / L.S + L.b[0];
    p.y = (p.y - L.s[1]) / L.S + L.b[1];
  },
  toKid = (p, L) => {
    p.x = (p.x - L.b[0]) * L.S + L.s[0];
    p.y = (p.y - L.b[1]) * L.S + L.s[1];
  };
/** Move the camera out to the surrounding world / into child world k. The picture does not change. */
const rise = () => {
    const L = cam.N.ln;
    for (const p of [cam, ...carry]) toUp(p, L);
    cam.z += L.dz;
    cam.N = cam.N.up;
  },
  sink = k => {
    for (const p of [cam, ...carry]) toKid(p, k.ln);
    cam.z -= k.ln.dz;
    cam.N = k;
  };
/** Keep the camera filed under the world its centre is really in: out if it left the window, in if it entered one. */
function settleIn() {
  for (let n = 0; n < 40; n++) {
    const N = cam.N;
    if (cam.z < 0) {
      if (!N.up) surround(N);
      rise();
      continue;
    }
    if (N.up) {
      const L = N.ln,
        x = (cam.x - L.s[0]) / L.S,
        y = (cam.y - L.s[1]) / L.S;
      if (L.dust ? cam.z < 3 || !plainAt(N.up, x + L.b[0], y + L.b[1]) : !depthIn(L, x, y)) {
        rise();
        continue;
      }
    }
    if (cam.z >= 3) {
      const w = inWindow(N, cam.x, cam.y);
      if (w) {
        const k = w.f.kid();
        if (cam.z >= k.ln.dz) {
          sink(k);
          continue;
        }
      } else if (cam.z >= 12) {
        const c = plainAt(N, cam.x, cam.y);
        if (c) {
          sink(dustNode(N, cam.x, cam.y, c));
          continue;
        }
      }
    }
    break;
  }
}
// Zooming out past the outermost world: it turns out to live inside a figure too, one big enough to hold all you have seen.
let seen = null;
/** Remember everything seen so far in the outermost world. */
function look() {
  let p = { x: cam.x, y: cam.y },
    N = cam.N,
    u = unit(),
    n = 0;
  while (N.up && n++ < 2) {
    toUp(p, N.ln);
    u *= N.ln.S;
    N = N.up;
  }
  if (N.up) return;
  const w = W / 2 / u,
    h = H / 2 / u;
  if (!seen || seen.id !== N.id) seen = { id: N.id, a: p.x - w, b: p.y - h, c: p.x + w, d: p.y + h };
  else {
    seen.a = Math.min(seen.a, p.x - w);
    seen.b = Math.min(seen.b, p.y - h);
    seen.c = Math.max(seen.c, p.x + w);
    seen.d = Math.max(seen.d, p.y + h);
  }
}
/**
 * Give the outermost world R a parent. Nothing outside R had been decided yet, so we are free to decide now: pick a
 * figure whose window can hold everything already seen, at a ratio of 7, 49, 343 or 2401, and build the parent around it.
 * Once made it is fixed, so zooming back in returns to exactly the same place.
 */
function surround(R) {
  look();
  const E = seen,
    cx = (E.a + E.c) / 2,
    cy = (E.b + E.d) / 2,
    r = rng(hash(R.id, 91)),
    day = dayOf(R.ground) ? 0 : 1,
    sets = ART.themes[day].sets,
    ci = Math.max(
      0,
      sets.findIndex(s => s.body === R.ground),
    );
  let hit = null;
  for (const [S, dz] of [
    [7, 3],
    [49, 6],
    [343, 9],
    [2401, 12],
  ]) {
    const fits = [];
    for (const [k, w, h] of [
      ['tree', 2, 3],
      ['turtle', 2, 2],
      ['fish', 3, 2],
      ['elephant', 3, 2],
      ['lotus', 2, 2],
      ['bird', 2, 2],
    ]) {
      const M = meta(k, w, h);
      let ok = true;
      for (let n = 0; n < 16 && ok; n++) {
        const m = (n % 4) / 2 - 1 + 0.25,
          e = [
            [-1, m],
            [1, m],
            [m, -1],
            [m, 1],
          ][n >> 2];
        for (const f of [e, [Math.sign(e[0]), Math.sign(e[1])]])
          if (depthIn({ k, w, h }, M.spot[0] + (f[0] * (E.c - E.a)) / 2 / S, M.spot[1] + (f[1] * (E.d - E.b)) / 2 / S) < 0.03)
            ok = false;
      }
      if (ok) fits.push([k, w, h, S, dz]);
    }
    if (fits.length) {
      hit = pick(r, fits);
      break;
    }
  }
  const [k, w, h, S, dz] = hit || ['tree', 2, 3, 2401, 12];
  let n = 0,
    i = -1;
  for (let t = 0; i < 0; t++) {
    n = hash(R.id, t, 17) % DESIGNS;
    i = design(n).items.findIndex(o => o.k === k && o.w === w && o.h === h && o.x > 0 && o.x + o.w < B);
    if (t > 900) i = design(n).items.findIndex(o => o.k === k && o.w === w);
  }
  const o = design(n).items[i],
    sp = o.meta.spot,
    b = [o.x, o.y],
    s = [cx, cy].map((c, q) => {
      let v = Math.round(c - S * (q ? sp[1] : o.flip ? o.w - sp[0] : sp[0]));
      if ((((S * b[q] - v) % 2) + 2) % 2) v++;
      return v;
    }),
    id = hash(R.id, 77, 5);
  const Q = {
    id,
    key: 'r' + id,
    ground: ART.themes[day ? 1 : 0].grounds[hash(id, 3) % ART.themes[day ? 1 : 0].grounds.length],
    up: null,
    zoff: R.zoff - dz,
    depth: R.depth - 1,
    special: { bx: 0, by: 0, n, i, ci, S, s, node: R },
  };
  R.up = Q;
  R.ln = { S, dz, b, s, k: o.k, w: o.w, h: o.h, flip: o.flip };
  seen = null;
  addr.clear();
}
/** Slide the view by dx,dy CSS pixels. */
function move(dx, dy) {
  const u = unit();
  cam.x -= dx / u;
  cam.y -= dy / u;
  settleIn();
}
/** Zoom by dz steps, keeping the point under px,py (CSS pixels) still. */
function zoomAt(dz, px, py) {
  const u0 = unit();
  if (dz < 0 && !cam.N.up && cam.z + dz < 0.28) surround(cam.N);
  cam.x += (px - W / 2) / u0;
  cam.y += (py - H / 2) / u0;
  if (dz > 0 && cam.z + dz > 13.3) dz = Math.max(0, 13.3 - cam.z);
  cam.z += dz;
  const u1 = unit();
  cam.x -= (px - W / 2) / u1;
  cam.y -= (py - H / 2) / u1;
  settleIn();
}
// A line has no inside to fall into: if you aim exactly at one, ease off to the nearer side of it.
let nudgeN = 0;
function easeOffLines() {
  if (cam.z < 9.3 || nudgeN++ % 2) return;
  const n = 15,
    g = pen((easeOffLines.c ||= mk(n, n))),
    u = unit(),
    k = n / Math.max(W, H),
    v = [cam.x - n / 2 / (u * k), cam.y - n / 2 / (u * k)];
  under(g, spec(cam.N, 0), u * k, -v[0] * u * k, -v[1] * u * k, [v[0], v[1], v[0] + n / (u * k), v[1] + n / (u * k)], n, n);
  const p = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer);
  if (p.every(q => q === p[0])) return;
  const c = p[(n * n) >> 1];
  let sx = 0,
    sy = 0,
    m = 0;
  p.forEach((q, i) => {
    if (q === c) {
      sx += (i % n) - 7;
      sy += ((i / n) | 0) - 7;
      m++;
    }
  });
  if (m > 3) move((-sx / m / k) * 0.07, (-sy / m / k) * 0.07);
  dirty = true;
}
