// Every shape is made of itself.
//
// Same peacock as ../one-line, whose curves are copied here unchanged. There, only the feather repeated. Here the rule
// covers every closed shape in the drawing:
//
//   Take a closed shape. Fill the plain colour left inside it with smaller copies of that shape, each with everything
//   that sits inside it.
//
// So a petal holds petals, the eye holds eyes, the central circle holds circles with the whole bird in them, and the
// body holds bodies, each carrying its young one.
//
// This file only says which shapes there are and what sits inside what. pack.mjs finds places for the copies.
//
// Units: the feather is 100 tall, its tip is at 0,0, and y points up. Angles are in degrees, clockwise from up.

const RAD = Math.PI / 180;
const H = [0, 57]; // middle of the feather's eye, and of the fan
const RING = 18.9; // radius of the disc behind the head; the fan grows from it
const SIZE = { fan: 0.192, young: 0.186, gap: 0.058, side: 0.088 }; // how large each kind of copy is
const polar = (deg, r, c = H) => [c[0] + r * Math.sin(deg * RAD), c[1] + r * Math.cos(deg * RAD)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mirror = pts => pts.map(([x, y, k]) => [-x, y, k]);

// ---- Curves. Every curve is a list of points. ----
const bez = (a, b, c, d, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(a0 + ((a1 - a0) * i) / n, r, c));
/** Join curves that follow on from each other. */
const join = (...curves) => curves.flatMap((c, i) => (i ? c.slice(1) : c));
/** Smooth line through points. A third value of 1 makes a corner. */
function through(P, n) {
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
/** The feather's outline: a circle drawn out into a curved tip. Clockwise, from the tip and back to it. */
function drop(R, tip, n) {
  const a = 118,
    p = polar(-a, R),
    k = R * 0.5,
    left = bez(
      [0, tip],
      [-R * 0.13, tip + R * 0.16],
      [p[0] - Math.cos(a * RAD) * k, p[1] - Math.sin(a * RAD) * k],
      p,
      Math.ceil(n / 4),
    );
  return join(left, arc(H, R, -a, a, n), mirror(left).reverse());
}
/** Turn 'l along direction deg from p, b to the side' into a point. */
const frame = (p, deg) => (l, b) => [
  p[0] + Math.sin(deg * RAD) * l + Math.cos(deg * RAD) * b,
  p[1] + Math.cos(deg * RAD) * l - Math.sin(deg * RAD) * b,
];
/** A leaf from p: full near its base, drawn out to a point. */
function leafShape(p, deg, len, wide, n) {
  const at = frame(p, deg),
    e = at(len, 0);
  return join(
    bez(p, at(len * 0.14, -wide * 1.4), at(len * 0.62, -wide * 0.7), e, n),
    bez(e, at(len * 0.62, wide * 0.7), at(len * 0.14, wide * 1.4), p, n),
  );
}
/** A crest feather from p: a thin stalk that opens into a round end. */
function spoonShape(p, deg, len, wide, n) {
  const at = frame(p, deg),
    side = k => [
      at(len * 0.45, 0.16 * k),
      at(len * 0.66, wide * 0.62 * k),
      at(len * 0.84, wide * k),
      at(len * 0.97, wide * 0.55 * k),
    ];
  return through([[...p, 1], ...side(-1), at(len, 0), ...side(1).reverse(), [...p, 1]], n);
}
/** Where a curve crosses height y. */
const xAt = (pts, y) => {
  for (let i = 1; i < pts.length; i++)
    if ((pts[i - 1][1] - y) * (pts[i][1] - y) <= 0 && pts[i][1] !== pts[i - 1][1])
      return mix(pts[i - 1], pts[i], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]))[0];
  return null;
};
const lengths = pts => {
  let t = 0;
  return pts.map((p, i) => (t += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
};
/** The point a share t (0..1) of the way along. */
const along = (pts, L, t) => {
  const g = t * L[L.length - 1];
  let a = 0,
    b = L.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    L[m] < g ? (a = m) : (b = m);
  }
  return mix(pts[a], pts[b], (g - L[a]) / (L[b] - L[a] || 1));
};

/** The point of a line nearest to p. Whatever hangs from a line must start exactly on it. */
const on = (line, p) =>
  line.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a));

/**
 * All shapes of the drawing.
 * @returns {Object<string, Shape>} Shape = {
 *   out      its outline, a closed list of points
 *   fill     which colour of the palette
 *   w        width of its line
 *   kids     what sits inside it: {id, and for feathers T: where, shift: which colours}
 *   turn     how its copies may be turned: 'same' = the same way up, 'fan' = pointing away from the middle of the fan
 *   even     true if left and right halves mirror each other
 *   flip     true if copies may be mirrored }
 */
export function shapes() {
  const S = {},
    q = k => Math.ceil(k * 4), // cut curves finely: any of these shapes may one day fill the screen
    add = (id, out, fill, w, more = {}) => {
      const a = out[0],
        z = out[out.length - 1];
      if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-9) out = out.slice(0, -1);
      S[id] = { out, fill, w, kids: [], turn: 'same', ...more };
      return { id };
    },
    T = [0, 8],
    outer = drop(43, 0, q(90)),
    inner = drop(38.4, T[1], q(90)),
    gaps = [-115.5, -82.5, -49.5, -16.5, 16.5, 49.5, 82.5, 115.5],
    sh = 157,
    feather = (p, deg, s, shift = 1, m = 1) => ({ id: 'feather', T: { x: p[0], y: p[1], s, a: deg * RAD, m }, shift }),
    leaf = (id, p, deg, len, wide, c1, c2) => {
      const small = add(id + '-in', leafShape(p, deg, len * 0.62, wide * 0.5, q(7)), c2, 0.34);
      return add(id, leafShape(p, deg, len, wide, q(9)), c1, 0.52, { kids: [small] });
    };

  // ---- the border ----
  const N = 47,
    k = q(8),
    Lo = lengths(outer),
    Li = lengths(inner),
    petals = [];
  for (let i = 0; i < N; i++) {
    const near = Math.min(i, N - 1 - i),
      make = reach => {
        const r = reach * (near === 0 ? 0.42 : near === 1 ? 0.8 : 1),
          p = [];
        for (let j = 0; j <= k; j++) {
          const u = j / k,
            t = (i + u) / N;
          p.push(mix(along(inner, Li, t), along(outer, Lo, t), r * (1 - Math.abs(2 * u - 1) ** 1.9) ** 0.85));
        }
        // close it along the inner edge
        for (let j = 11; j > 0; j--) p.push(along(inner, Li, (i + j / 12) / N));
        return p;
      },
      small = add('petal-in-' + i, make(0.5), i % 2 ? 'b3' : 'b1', 0.34);
    petals.push(add('petal-' + i, make(0.93), i % 2 ? 'b1' : 'b2', 0.52, { kids: [small] }));
  }
  const quill = add(
    'quill',
    join(bez([0, 0], [-1.3, 3], [-1.3, 5], T, q(5)), bez(T, [1.3, 5], [1.3, 3], [0, 0], q(5))),
    'b2',
    0.52,
    { even: true },
  );

  // ---- the bird ----
  const SL = polar(-sh, RING),
    SR = polar(sh, RING),
    bodyL = through(
      [
        [...T, 1],
        [-5.4, 12.6],
        [-10.2, 19.5],
        [-10.9, 27],
        [-8.8, 34.4],
        [...SL, 1],
      ],
      q(9),
    ),
    bodyR = mirror(bodyL).reverse(),
    disc = arc(H, RING, -sh, sh, q(80)),
    K = [5.5, 62.2],
    C = [4.7, 58.4],
    neckR = through(
      [
        [...SR, 1],
        [5.5, 43.4],
        [2.7, 47.6],
        [1.6, 51.6],
        [2.5, 55.6],
        [...C, 1],
      ],
      q(7),
    ),
    beak = through(
      [
        [...C, 1],
        [7.4, 58.9],
        [10.6, 58.1, 1],
        [8.5, 61],
        [...K, 1],
      ],
      q(6),
    ),
    nape = through(
      [
        [...K, 1],
        [3.8, 64.7],
        [0.4, 66.2],
        [-3.4, 65.2],
        [-5.7, 61.8],
        [-5.6, 57.2],
        [-4.8, 52.4],
        [-5.4, 47.4],
        [-6.6, 43],
        [...SL, 1],
      ],
      q(8),
    ),
    collar = bez(SL, [-4, 36.6], [4, 36.6], SR, q(10)),
    /** A row of beads: see beads() in ../one-line. Here each bead is a shape of its own. */
    beads = (id, n, path, side, colors) => {
      const m = 24, // even, so that the widest point of a bead is one of its points
        ids = [];
      for (let b = 0; b < n; b++) {
        const up = [],
          down = [];
        for (let j = 0; j <= m; j++) {
          const t = (b + j / m) / n,
            [x, y] = path(t),
            [dx, dy] = side(t),
            f = Math.sin((Math.PI * j) / m);
          up.push([x + dx * f, y + dy * f]);
          down.push([x - dx * f, y - dy * f]);
        }
        ids.push(add(id + '-' + b, [...up, ...down.reverse().slice(1, -1)], colors[b % colors.length], 0.36));
      }
      return ids;
    };

  // the eye
  const cereL = bez(K, [4.3, 61.4], [3.9, 59.4], C, q(6)),
    cereR = bez(C, [4.9, 59.6], [5.4, 61], K, q(6)),
    eyeAt = on(cereL, [4.25, 60.4]),
    back = [-4, 61.6],
    lid = join(bez(eyeAt, [2.4, 64.3], [-1.6, 64.7], back, q(9)), bez(back, [-1.9, 58.8], [1.6, 58.2], eyeAt, q(9))),
    top = lid[Math.round(lid.length * 0.22)],
    glint = add('glint', arc([top[0], top[1] - 0.62], 0.62, 0, 360, q(10)), 'white', 0.24),
    iris = add('iris', arc([top[0], top[1] - 1.75], 1.75, 0, 360, q(16)), 'iris', 0.4, { kids: [glint] }),
    eye = add('eye', lid, 'white', 0.4, { kids: [iris], flip: true }),
    cere = add('cere', join(cereL, cereR), 'b1', 0.4),
    bill = add('beak', join(beak, cereR.slice().reverse()), 'beak', 0.52);

  const rows = [55.4, 52, 48.6, 45.2, 41.8].flatMap((y, i) => {
    const half = nape.slice(nape.length >> 1),
      l = [xAt(half, y), y],
      r = xAt(neckR, y);
    return beads(
      'necklace-' + i,
      i < 4 ? 4 : 5,
      t => [l[0] + (r - l[0]) * t, y - 0.5 * Math.sin(Math.PI * t)],
      () => [0, 1.12],
      i % 2 ? ['white', 'p1'] : ['p2', 'white'],
    );
  });
  const neck = add('neck', join(neckR, beak, nape, collar), 'neck', 0.52, { kids: [bill, cere, eye, ...rows] });

  // the circle behind her head
  const taper = t => Math.min(1, t * 45, (1 - t) * 45),
    pearls = beads(
      'pearl',
      50,
      t => polar(-sh + 2 * sh * t, RING - 1.15 * taper(t)),
      t => polar(-sh + 2 * sh * t, 1.05 * taper(t), [0, 0]),
      ['p1', 'white'],
    ),
    rays = [];
  for (let b = 0; b < 50; b++) {
    const g = -sh + (2 * sh * (b + 0.5)) / 50,
      long = b % 2;
    if (Math.abs(g) > 40 && Math.abs(g) < 142)
      rays.push(
        add('ray-' + b, leafShape(polar(g, RING - 2.2), g + 180, long ? 4.4 : 2.9, 0.74, q(6)), long ? 'r1' : 'r2', 0.36),
      );
  }
  const crest = [
    [3.5, 65, 32],
    [1.9, 65.9, 16],
    [0.2, 66.2, 0],
    [-1.6, 65.9, -16],
    [-3.3, 65.2, -32],
  ].map(([x, y, g], i) => {
    const p = on(nape, [x, y]);
    return add('crest-' + i, spoonShape(p, g, 6.6, 1.35, q(4)), i % 2 ? 'p2' : 'p1', 0.52);
  });
  const circle = add('circle', join(disc, collar.slice().reverse()), 'disc', 0.52, {
    kids: [...pearls, ...rays, ...crest, neck],
  });

  // the body
  const foot = [0, 12.6],
    stalk = add(
      'stalk',
      join(bez(T, [-0.9, 9.6], [-0.9, 11], foot, q(4)), bez(foot, [0.9, 11], [0.9, 9.6], T, q(4))),
      'p2',
      0.52,
      { even: true },
    ),
    b0 = [xAt(bodyL, 34.6), 34.6],
    breast = beads(
      'breast',
      7,
      t => [b0[0] * (1 - 2 * t), b0[1] + 1.2 * Math.sin(Math.PI * t)],
      () => [0, 1.3],
      ['p1', 'p2'],
    ),
    body = add('body', join(bodyL, collar, bodyR), 'body', 0.52, {
      kids: [stalk, ...breast, feather(foot, 0, SIZE.young, 1)],
      even: true,
    });

  // ---- the feather's eye, with everything in it ----
  const fan = [];
  for (let f = -4; f <= 4; f++)
    fan.push(feather(on(disc, polar(f * 33, RING)), f * 33, SIZE.fan, 1 + ((f + 4) % 2), f < 0 ? -1 : 1));
  for (const g of [...gaps, -146.5, 146.5])
    fan.push(
      leaf('leaf' + g, on(disc, polar(g, RING)), g, Math.abs(g) > 140 ? 4.8 : 6.6, Math.abs(g) > 140 ? 2 : 2.6, 'p1', 'p2'),
    );
  gaps.forEach((g, i) => fan.push(feather(on(inner, polar(g, 38.4)), g + 180, SIZE.gap, 1 + (i % 2))));
  fan.push(feather(on(inner, [-16.8, 20.4]), 4, SIZE.side, 2), feather(on(inner, [16.8, 20.4]), -4, SIZE.side, 2, -1));
  fan.push(
    leaf('flank-l', on(bodyL, [-9.9, 31.6]), -62, 4.3, 1.7, 'l1', 'l2'),
    leaf('flank-r', on(bodyR, [9.9, 31.6]), 62, 4.3, 1.7, 'l1', 'l2'),
  );
  const ground = add('ground', inner, 'ground', 0.52, { kids: [...fan, body, circle], turn: 'fan', flip: true });

  add('feather', outer, 'band', 0.52, { kids: [...petals, quill, ground], turn: 'fan' });
  return S;
}
export { H, RAD };
