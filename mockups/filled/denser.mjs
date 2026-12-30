// PLAN B. The one-rule peacock with a much fuller level 1.
//
// Six shapes are used again and again, each time exactly the same, only moved, turned, mirrored or resized:
//   feather, circle, eye, leaf, petal, fish.   Once each: head, beak, body.
//
// Rules of this drawing:
//   1. Whole shapes only. Nothing overlaps, covers or cuts off anything.
//   2. Patterns only. Whatever is repeated is a pair, a ring or a field: one size, even steps. (See sheet.mjs.)
//   3. One layer. Each kind of shape is opened once, in its biggest, and there it holds one layer. All others are empty.
// After that there is only the one rule: every shape holds whatever the biggest one of that shape holds.
//
// Units: the picture is 100 tall, its tip is at 0,0, and y points up. Angles are in degrees, clockwise from up.

import { SHAPES } from '../one-rule/plan.mjs';
import { colours, INK as LINE } from './denser-colours.mjs';
import { HERE, move, then, undo } from '../../endless/place.mjs';
import { along, sheet } from './sheet.mjs';

const RAD = Math.PI / 180,
  H = [0, 57],
  RING = 18.9,
  INK = 0.25; // from the middle of the thickest line to its edge
const polar = (deg, r, c = H) => [c[0] + r * Math.sin(deg * RAD), c[1] + r * Math.cos(deg * RAD)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mirror = pts => pts.map(([x, y, k]) => [-x, y, k]);
const bez = (a, b, c, d, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(a0 + ((a1 - a0) * i) / n, r, c));
const join = (...curves) => curves.flatMap((c, i) => (i ? c.slice(1) : c));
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
const xAt = (pts, y) => {
  for (let i = 1; i < pts.length; i++)
    if ((pts[i - 1][1] - y) * (pts[i][1] - y) <= 0 && pts[i][1] !== pts[i - 1][1])
      return mix(pts[i - 1], pts[i], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]))[0];
  return null;
};
const near = (line, p) =>
  line.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a));

// ---- two more shapes ----
/** A petal, or a scale: a flat foot from -0.5 to 0.5, and a round top that comes to a slight point. */
const petal = join(
  bez([-0.5, 0], [-0.52, 0.4], [-0.27, 0.68], [0, 0.8], 40),
  bez([0, 0.8], [0.27, 0.68], [0.52, 0.4], [0.5, 0], 40),
  [
    [0.5, 0],
    [0.25, 0],
    [0, 0],
    [-0.25, 0],
    [-0.5, 0],
  ],
).slice(0, -1);
/** A fish, 1 long, swimming to the right. */
const back = through(
  [
    [0.5, -0.01, 1],
    [0.38, 0.115],
    [0.17, 0.195],
    [-0.06, 0.17],
    [-0.24, 0.075],
    [-0.31, 0.055],
    [-0.4, 0.13],
    [-0.5, 0.2, 1],
    [-0.42, 0, 1],
  ],
  14,
);
const fish = join(back, back.map(([x, y]) => [x, -y - 0.02 * Math.max(0, Math.min(1, (x + 0.42) / 0.92))]).reverse()).slice(
  0,
  -1,
);

const KINDS = {
  feather: { out: SHAPES.feather, pen: 0.5, root: HERE },
  circle: { out: SHAPES.circle, pen: 0.5 / RING, root: { ...HERE, y: 1 } },
  leaf: { out: SHAPES.leaf, pen: 0.42 / 9.4, root: HERE },
  eye: { out: SHAPES.eye, pen: 0.42 / 8.3, root: { x: 0, y: 0.5, s: 1, a: Math.PI / 2, m: 1 } },
  petal: { out: petal, pen: 0.42 / 7, root: HERE },
  fish: { out: fish, pen: 0.45 / 13, root: { x: 0, y: 0.42, s: 1, a: -Math.PI / 2, m: 1 } },
};
const at = (p, deg, s, m = 1) => ({ x: p[0], y: p[1], s, a: deg * RAD, m });

export function design() {
  const pens = { feather: 0.5, circle: 0.5, eye: 0.42, leaf: 0.42, petal: 0.42, fish: 0.45, head: 0.5, beak: 0.42, body: 0.5 },
    big = {},
    sheets = {};
  const c = (fill, more = {}) => ({ fill, ...more }),
    turns =
      (...fills) =>
      i =>
        typeof fills[i % fills.length] === 'string' ? c(fills[i % fills.length]) : fills[i % fills.length],
    next = c('ground', { turn: 1 }), // a feather in the next colour set
    after = c('ground', { turn: 2 }), // and in the one after
    night = c('disc', { pal: 3 });
  /** Open up the biggest of a shape, to draw in it. */
  const open = (name, T, axis) => {
    big[name] = T;
    return (sheets[name] = sheet(
      name,
      KINDS[name].out.map(p => move(T, ...p)),
      pens[name],
      KINDS,
      axis,
    ));
  };

  // ---- the bird's outlines ----
  const sh = 157,
    SL = polar(-sh, RING),
    SR = polar(sh, RING),
    chest = arc(H, RING, 360 - sh, sh, 40),
    BIG = 9.4,
    FOOT = [0, BIG],
    K = [5.5, 62.2],
    C = [4.7, 58.4],
    throat = through(
      [
        [...SR, 1],
        [5.5, 43.4],
        [2.7, 47.6],
        [1.6, 51.6],
        [2.5, 55.6],
        [...C, 1],
      ],
      14,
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
      14,
    ),
    bill = through(
      [
        [...C, 1],
        [7.4, 58.9],
        [10.6, 58.1, 1],
        [8.5, 61],
        [...K, 1],
      ],
      14,
    ),
    cheek = bez(C, [4.05, 59.6], [4.35, 61.2], K, 20),
    flankL = through(
      [
        [...FOOT, 1],
        [-7.4, 14.2],
        [-11.7, 20.8],
        [-11.5, 28],
        [-8.9, 34.6],
        [...SL, 1],
      ],
      18,
    ),
    flankR = mirror(flankL).reverse();
  const single = (name, out) => (KINDS[name] = { out: out.slice(0, -1), pen: pens[name], root: HERE });
  single('head', join(throat, cheek, nape, chest));
  single('beak', join(bill, cheek.slice().reverse()));
  single('body', join(flankL, chest, flankR));

  // ================ the feather: the whole picture ================
  const F = open('feather', HERE);
  F.one('leaf', at(FOOT, 180, BIG), c('b2'), true);
  F.one('body', HERE, c('body'), true);
  F.one('circle', at(H, 0, RING), c('disc'), true);
  // the fan: nine feathers, with a leaf between each two
  const FAN = [-4, -3, -2, -1, 0, 1, 2, 3, 4],
    GAPS = [-115.5, -82.5, -49.5, -16.5, 16.5, 49.5, 82.5, 115.5];
  F.ring(
    'fan',
    'feather',
    FAN.map(f => [polar(f * 33, RING + INK), f * 33, f < 0 ? -1 : 1]),
    0.184,
    i => (i % 2 ? after : next),
  );
  // the border: petals foot to foot all along the outline. One step is a fifth of a step of the fan, so the two go together
  const STEP = 6.6,
    foot = 2 * (43 - INK) * Math.sin((STEP / 2) * RAD),
    row = []; // the right half, from the top down: [where, direction, number]
  for (let k = 0; k <= 17; k++) row.push([polar(k * STEP, (43 - INK) * Math.cos((STEP / 2) * RAD)), k * STEP + 180, k]);
  const edge = SHAPES.feather.filter(p => p[0] > 0),
    inner = edge.map((p, i) => {
      const a = edge[Math.max(0, i - 1)],
        b = edge[Math.min(edge.length - 1, i + 1)],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [p[0] + ((b[1] - a[1]) / L) * INK, p[1] - ((b[0] - a[0]) / L) * INK];
    }),
    ends = row.slice(0, -1).map((_, k) => polar((k + 0.5) * STEP, 43 - INK)); // where two petals meet
  ends.push(polar(17.5 * STEP, 43 - INK));
  for (const p of inner) {
    const from = ends[ends.length - 1];
    if (p[1] > from[1] - 0.5 || Math.hypot(p[0] - from[0], p[1] - from[1]) < foot) continue;
    if (p[1] < 5.5) break;
    row.push([mix(from, p, 0.5), Math.atan2(p[1] - from[1], from[0] - p[0]) / RAD, row.length]);
    ends.push(p);
  }
  ends.pop();
  const both = list =>
    list.flatMap(f => (Math.abs(f[0][0]) < 1e-6 ? [f] : [f, [[-f[0][0], f[0][1]], -f[1], -(f[2] ?? 1), f[3]]]));
  const border = both(row.map(([p, deg, k]) => [p, deg, 1, k]));
  F.ring('border', 'petal', border, foot, i => c(['b1', 'b2', 'b3'][border[i][3] % 3]));
  // a bead in every notch of the border
  const DEEP = 2.95,
    notch = both(
      ends.map((p, k) => {
        const u = row[k][1] * RAD,
          v = row[k + 1][1] * RAD,
          deg = Math.atan2(Math.sin(u) + Math.sin(v), Math.cos(u) + Math.cos(v)) / RAD;
        return [[p[0] + Math.sin(deg * RAD) * DEEP, p[1] + Math.cos(deg * RAD) * DEEP], deg, 1, k];
      }),
    ),
    bead = F.ring('beads in the border', 'circle', notch, { max: 1, gap: 0.08 }, i => c(notch[i][3] % 2 ? 'g1' : 'p2'))[0].T.s;
  // from every bead above a gap of the fan hangs a small feather; below it, on the circle, stands a leaf
  F.ring(
    'leaves of the fan',
    'leaf',
    GAPS.map(g => [polar(g, RING + INK), g]),
    { max: 8 },
    () => c('p1'),
  );
  F.ring(
    'small feathers',
    'feather',
    GAPS.map(g => [polar(g, 43 - INK - DEEP - 2 * bead - 0.05), g + 180, g < 0 ? -1 : 1]),
    { max: 0.08 },
    i => (i % 2 ? after : next),
  );
  // two fish, swimming up beside her
  F.pair('fish', 'fish', at([15.05, 26], -90, 11.7), c('fish'), true);
  // the ground: dots on circles around the middle of the fan
  const dots = [];
  for (let r = 20.4, j = 0; r < 48; r += 1.5, j++)
    for (let g = j % 2 ? 1.65 : 0; g <= 180; g += 3.3) for (const m of g ? [1, -1] : [1]) dots.push([polar(g * m, r), 0, j]);
  F.field('dots on the ground', 'circle', dots, 0.42, 0.12, j => c(j % 2 ? 'g1' : 'p2'));

  // ================ the circle: her head, crest, pearls and rays ================
  const D = open('circle', at(H, 0, RING), 0);
  D.one('head', HERE, c('neck'), true);
  D.one('beak', HERE, c('beak'), true);
  const t = Math.sin((STEP / 2) * RAD),
    PEARL = ((RING - INK) * t) / (1 + t),
    ks = Array.from({ length: 43 }, (_, i) => i - 21);
  D.ring(
    'pearls',
    'circle',
    ks.map(k => [polar(k * STEP, RING - INK), k * STEP + 180]),
    PEARL,
    i => (i % 2 ? c('ground', { turn: 1 }) : night),
  );
  const crown = nape.slice(0, nape.length >> 1);
  D.ring(
    'crest',
    'feather',
    [-60, -30, 0, 30, 60].map(g => {
      const p = near(crown, [0.1 + 5.9 * Math.sin(g * RAD), 60.4 + 5.9 * Math.cos(g * RAD)]);
      return [[p[0] + INK * Math.sin(g * RAD), p[1] + INK * Math.cos(g * RAD)], g, g < 0 ? -1 : 1];
    }),
    { max: 0.06, gap: 0.1 },
    i => (i % 2 ? after : next),
  );
  D.ring(
    'rays',
    'leaf',
    ks.filter(k => Math.abs(k) > 6 && k % 2 === 0).map(k => [polar(k * STEP, RING - INK - 2 * PEARL - 0.05), k * STEP + 180]),
    { max: 4.4 },
    i => c(i % 2 ? 'r1' : 'r2'),
  );
  // a fringe of petals down her neck, outside
  const cut = (line, lo, hi) => line.filter(p => p[1] > lo && p[1] < hi);
  D.ring('fringe behind', 'petal', along(cut(nape.slice(nape.length >> 1), 42, 60.5), 10, 1, 0.42), { max: 1.85, gap: 0.03 }, i =>
    c(i % 2 ? 'd1' : 'd2'),
  );
  D.ring('fringe in front', 'petal', along(cut(throat, 42, 56.8), 8, 1, 0.42), { max: 1.85, gap: 0.03 }, i =>
    c(i % 2 ? 'd1' : 'd2'),
  );
  const small = [];
  for (let r = 1.2, j = 0; r < 17; r += 1.2, j++)
    for (let g = j % 2 ? 3.3 : 0; g < 360; g += 6.6) small.push([polar(g, r), 0, j]);
  D.field('dots in the circle', 'circle', small, 0.3, 0.12, j => c(j % 2 ? 'r1' : 'd1'));

  // ================ her head: the eye, and bands of eyes and scales down her neck ================
  const front = cheek.reduce((a, b) => (b[0] < a[0] ? b : a)),
    EYE = 8.3,
    eyeAt = [front[0] - INK - 0.1 - EYE / 2, front[1]],
    N = open('head', HERE);
  N.one('eye', at(eyeAt, 0, EYE), c('white'), true);
  const chain = (sp, group, left, right, n, bow, look) => {
    const q = i => [
      left[0] + ((right[0] - left[0]) * i) / n,
      left[1] + ((right[1] - left[1]) * i) / n - bow * Math.sin((Math.PI * i) / n),
    ];
    const all = Array.from({ length: n }, (_, i) => [q(i), q(i + 1)]);
    const w = Math.max(...all.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])));
    // each stands on its left corner and reaches the next one
    return sp.ring(
      group,
      'eye',
      all.map(([a, b]) => [a, Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD]),
      w,
      look,
    );
  };
  const lid = SHAPES.eye.map(([x, y]) => [eyeAt[0] + x * EYE, eyeAt[1] + y * EYE]),
    upper = lid.slice(0, 91).filter(p => Math.abs(p[0] - eyeAt[0]) < 3.3),
    lower = lid.slice(91).filter(p => Math.abs(p[0] - eyeAt[0]) < 3.3);
  N.ring('lashes above', 'leaf', along(upper, 5, -1, 0.24), { max: 2.6, gap: 0.1 }, i => c(i % 2 ? 'n1' : 'p2'));
  N.ring('lashes below', 'petal', along(lower, 5, -1, 0.36), { max: 1.3, gap: 0.03 }, i => c(i % 2 ? 'n1' : 'n2'));
  const nap = nape.slice(nape.length >> 1),
    level = (y, up) => [
      Math.max(xAt(nap, y), xAt(nap, y + up)) + INK + 0.06,
      Math.min(xAt(throat, y), xAt(throat, y + up)) - INK - 0.06,
    ];
  [
    [54.7, 3],
    [52, 3],
    [49.3, 3],
    [46.5, 3],
    [43.4, 4],
    [40, 5],
  ].forEach(([y, n], i) =>
    chain(
      N,
      'necklace ' + (i + 1),
      [xAt(nap, y) + INK, y],
      [xAt(throat, y) - INK, y],
      n,
      0,
      i % 2 ? turns('white', 'p1') : turns('p2', 'white'),
    ),
  );
  [
    [52.8, 5],
    [50.1, 5],
    [47.35, 5],
    [44.3, 5],
    [40.95, 6],
  ].forEach(([y, n], i) => {
    const [l, r] = level(y, 1),
      w = (r - l) / n;
    N.ring(
      'scales ' + (i + 1),
      'petal',
      Array.from({ length: n }, (_, j) => [[l + w * (j + 0.5), y], 0]),
      w,
      j => c(j % 2 ? 'n1' : 'n2'),
    );
  });

  const B = open('beak', HERE);
  B.ring('beads in the beak', 'circle', along(cheek, 3, 1, 0.21 + 0.04), { max: 0.7, gap: 0.05 }, turns('white', 'p1'));
  B.one('leaf', at([6.9, 60.25], 112, 2.3), c('p1'));

  // ================ her eye ================
  const E = open('eye', at(eyeAt, 0, EYE), eyeAt[0]),
    IRIS = 0.27 * EYE - 0.21 - 0.02;
  E.one('circle', at(eyeAt, 0, IRIS), night);
  E.ring(
    'leaves beside the iris',
    'leaf',
    [90, -90].map(g => [polar(g, IRIS + 0.04, eyeAt), g]),
    { max: 2, gap: 0.1 },
    () => c('p1'),
  );

  // ================ her body ================
  const Y = 0.178,
    young = [0, FOOT[1] + 0.32],
    O = open('body', HERE);
  O.one('feather', at(young, 0, Y), next);
  const collar = 2 * (RING + INK) * Math.sin(4.3 * RAD);
  O.ring(
    'collar',
    'petal',
    [-2, -1, 0, 1, 2].map(i => [polar(180 + i * 8.6, (RING + INK + 0.03) / Math.cos(4.3 * RAD)), 180 + i * 8.6]),
    collar,
    turns('l1', 'p2'),
  );
  const by = 34.35,
    bx = xAt(flankL, by);
  chain(O, 'necklace', [bx + INK, by], [-bx - INK, by], 7, 0, turns('p1', 'white'));
  const PEND = at([0, 33.4], 180, 6);
  O.one('petal', PEND, c('p2'), true);
  O.ring(
    'leaves around the young one',
    'leaf',
    [-100, -75, -50, 50, 75, 100].map(g => {
      const q = polar(g, 43 * Y + 0.06, [0, young[1] + 57 * Y]);
      return [q, g];
    }),
    { max: 3 },
    i => c(i % 2 ? 'p2' : 'p1'),
  );
  // the rest of her body is covered in scales
  const scales = [],
    SC = 1.7;
  for (let y = 10, j = 0; y < 36; y += SC * 0.8 + 0.1, j++)
    for (let i = -9; i <= 9; i++) scales.push([[(i + (j % 2) / 2) * SC, y], 180, j]);
  O.field('scales', 'petal', scales, SC, 0.05, j => c(j % 2 ? 't1' : 't2'));

  // ================ the big petal ================
  const P = open('petal', PEND, 0),
    PC = [0, 33.4 - 0.21 - 0.03 - 1.05];
  P.one('circle', at(PC, 0, 1.05), night);
  const rim = petal.slice(8, 35).map(([x, y]) => [PEND.x - x * PEND.s, PEND.y - y * PEND.s]);
  P.ring('beads along the rim', 'circle', both(along(rim, 6, 1, 0.21 + 0.03)), { max: 0.27, gap: 0.05 }, i =>
    c((i >> 1) % 2 ? 'white' : 'p1'),
  );
  P.ring(
    'leaves',
    'leaf',
    [-90, -45, 0, 45, 90].map(g => [polar(180 + g, 1.05 + 0.04, PC), 180 + g]),
    { max: 2.4, gap: 0.06 },
    turns('p1', 't2'),
  );

  // ================ the big leaf ================
  const G = open('leaf', at(FOOT, 180, BIG), 0),
    top = BIG - 0.21,
    L1 = 3.5;
  G.one('leaf', at([0, top], 180, L1), c('b3'));
  G.one('circle', at([0, top - L1 - 0.05 - 1.15], 0, 1.15), night);
  G.one('leaf', at([0, top - L1 - 0.1 - 2.3], 180, 1.9), c('b1'));
  const rib = SHAPES.leaf
    .slice(0, 91)
    .map(([x, y]) => [x * BIG, BIG - y * BIG])
    .filter(p => p[1] < BIG - 0.7 && p[1] > 2.6);
  G.ring(
    'beads along the edge',
    'circle',
    both(along(rib, 8, rib[0][0] > 0 ? 1 : -1, 0.21 + 0.03).map(([p, d]) => [p, d])),
    { max: 0.5, gap: 0.05 },
    i => c((i >> 1) % 2 ? 'g1' : 'b1'),
  );

  // ================ the big fish ================
  const W = open('fish', big.fish || (big.fish = F.items.find(i => i.shape === 'fish').T), 0),
    f = (x, y) => move(big.fish, x, y),
    turned = big.fish.a / RAD;
  W.ring('eye', 'circle', [[f(0.36, -0.045), turned]], 0.55, () => night);
  const col = [];
  for (let i = 0, w = 0.078; i < 12; i++)
    for (let j = -5; j <= 5; j++) col.push([f(0.27 - i * (w * 0.8 + 0.008), (j + (i % 2) / 2) * w - 0.01), turned - 90, i]);
  W.field('scales', 'petal', col, 0.078 * 11.7, 0.05, i => c(i % 2 ? 's1' : 's2'));

  // ---- write it down: what each shape holds, measured from the biggest of each kind ----
  const shapes = {};
  for (const n in sheets)
    shapes[n] = {
      out: sheets[n].out,
      pen: pens[n],
      fill: 'ground',
      holds: sheets[n].items.map(({ shape, T, big: isBig, look, group }) => ({
        shape,
        ...look,
        group,
        big: !!isBig,
        T: isBig ? HERE : then(T, undo(big[shape])),
      })),
    };
  return { shapes, first: 'feather', sets: 3, all: 4, ink: LINE, colour: (set, fill) => colours[set][fill] };
}
