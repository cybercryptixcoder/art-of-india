// THE PLAN. Level 1 of the drawing, and nothing else. Every decision about this picture is made in this file.
//
// It is a list of shapes placed on paper, drawn once. Nothing here repeats itself and nothing here knows about the rule.
//
// Four shapes are used again and again: feather, circle, eye, leaf. Each time they are used they are exactly the same
// shape, only moved, turned, mirrored or resized. The biggest one of each is the one that is drawn in full:
//
//   feather   the outline of the whole picture. It holds everything.
//   circle    the disc behind her head. It holds the bird's head, her crest, the rays and the pearls.
//   eye       her eye. It holds the iris, which is a circle.
//   leaf      the big leaf at the bottom. It holds a leaf, a circle and a smaller leaf.
//
// Every other feather, circle, eye and leaf is left EMPTY here. rule.mjs fills them.
// Three shapes are used only once: head, beak, body.
//
// Units: the picture is 100 tall, its tip is at 0,0, and y points up. Angles are in degrees, clockwise from up.

const RAD = Math.PI / 180;
const H = [0, 57]; // middle of the feather's eye, and of the fan
const RING = 18.9; // radius of the disc behind the head; the fan grows from it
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
/** Where a curve crosses height y. */
const xAt = (pts, y) => {
  for (let i = 1; i < pts.length; i++)
    if ((pts[i - 1][1] - y) * (pts[i][1] - y) <= 0 && pts[i][1] !== pts[i - 1][1])
      return mix(pts[i - 1], pts[i], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]))[0];
  return null;
};
/** The point of a line nearest to p. Whatever hangs from a line must start exactly on it. */
const on = (line, p) =>
  line.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a));

// ---- The four shapes, in a size and position of their own ----
const lens = 0.27; // half height of the eye, if it is 1 wide
export const SHAPES = {
  feather: drop(43, 0, 300), // 100 tall, tip at 0,0
  circle: arc([0, 0], 1, 0, 360, 240), // radius 1, middle at 0,0
  eye: join(
    bez([-0.5, 0], [-0.27, lens * 1.33], [0.27, lens * 1.33], [0.5, 0], 90),
    bez([0.5, 0], [0.27, -lens * 1.33], [-0.27, -lens * 1.33], [-0.5, 0], 90),
  ), // 1 wide
  leaf: join(bez([0, 0], [-0.66, 0.1], [-0.36, 0.6], [0, 1], 90), bez([0, 1], [0.36, 0.6], [0.66, 0.1], [0, 0], 90)), // 1 long, grows from 0,0
};
/** How thick the line of the biggest one is. On a smaller one it is thinner by just as much as the shape is smaller. */
export const PEN = { feather: 0.5, circle: 0.5, eye: 0.42, leaf: 0.42, head: 0.5, beak: 0.42, body: 0.5 };
for (const k in SHAPES) SHAPES[k].pop(); // the last point is the first one again

// feathers in the lower corners: which leaf of the border they hang from, their direction, their size
const LOWER = [
  [28, 0, 0.08],
  [26, 48, 0.045],
];

/**
 * Level 1.
 * @returns {{shape, x, y, s, a, m, fill, pal?, turn?, out?}[]} what is on the paper: which shape, where (x, y), how large (s),
 *   how it is turned (a) and mirrored (m); then only colours: a colour name, and a colour set: pal = use this set,
 *   turn = use the next one, or the one after. out = the outline, for the shapes that are used once.
 */
export function plan() {
  const paper = [];
  const put = (shape, p, deg, s, fill, more = {}) =>
    paper.push({ shape, x: p[0], y: p[1], s, a: deg * RAD, m: 1, fill, ...more });
  const once = (shape, out, fill) => paper.push({ shape, x: 0, y: 0, s: 1, a: 0, m: 1, fill, out });

  // Shapes hang from the edge of a line, not from its middle, so that the line hides nothing of them.
  // INK = from the middle to the edge of the thickest line.
  const INK = 0.25,
    clear = (p, deg, d = INK) => [p[0] + d * Math.sin(deg * RAD), p[1] + d * Math.cos(deg * RAD)];

  // ---- the feather: the whole picture ----
  put('feather', [0, 0], 0, 1, 'ground');

  // ---- the border: leaves that grow inward from the outline ----
  const edge = SHAPES.feather,
    LEAF = 4.75,
    tips = {}; // where the point of each leaf is, for things that hang from it
  const border = [];
  for (let k = -21; k <= 21; k++) border.push([polar(k * 5.5, 43), k * 5.5 + 180, k]);
  // down the two sides, evenly spaced, as far as the big leaf allows
  const side = edge.filter(p => p[0] > 0 && p[1] < polar(115.5, 43)[1]);
  let from = polar(115.5, 43),
    n = 22;
  for (let i = 1; i < side.length - 1; i++) {
    if (Math.hypot(side[i][0] - from[0], side[i][1] - from[1]) < 4.12) continue;
    from = side[i];
    if (from[1] < 9) break;
    const d = [side[i + 1][0] - side[i - 1][0], side[i + 1][1] - side[i - 1][1]],
      deg = Math.atan2(d[1], -d[0]) / RAD; // at right angles to the outline, inward
    border.push([from, deg, n], [[-from[0], from[1]], -deg, -n]);
    n++;
  }
  for (const [q, deg, k] of border) {
    const p = clear(q, deg);
    put('leaf', p, deg, LEAF, ['b1', 'b2', 'b3'][Math.abs(k) % 3]);
    tips[k] = [p[0] + LEAF * Math.sin(deg * RAD), p[1] + LEAF * Math.cos(deg * RAD)];
  }

  // ---- the big leaf at the bottom, and what it holds ----
  const BIG = 8.6,
    FOOT = [0, BIG];
  put('leaf', FOOT, 180, BIG, 'b2');
  // from its foot down: a leaf, a circle resting on its point, and a smaller leaf below that
  const leafIn = 0.39 * BIG,
    bead = 0.155 * BIG,
    top = BIG - PEN.leaf / 2,
    point = top - leafIn - 0.1;
  put('leaf', [0, top], 180, leafIn, 'b3');
  put('circle', [0, point - bead], 0, bead, 'disc', { pal: 3 });
  put('leaf', [0, point - 2 * bead - 0.02], 180, 0.165 * BIG, 'b1');

  // ---- the circle behind her head ----
  const sh = 157,
    SL = polar(-sh, RING),
    SR = polar(sh, RING),
    chest = arc(H, RING, 360 - sh, sh, 40); // the bottom of the circle, from her left shoulder to her right
  put('circle', H, 0, RING, 'disc');

  // the fan: nine feathers growing from the circle, a leaf between each two
  for (let f = -4; f <= 4; f++)
    put('feather', polar(f * 33, RING + INK), f * 33, 0.188, 'ground', { turn: 1 + ((f + 4) % 2), m: f < 0 ? -1 : 1 });
  for (const g of [-115.5, -82.5, -49.5, -16.5, 16.5, 49.5, 82.5, 115.5]) put('leaf', polar(g, RING + INK), g, 5.4, 'p1');
  // small feathers hang from the tips of the border, in the gaps
  [-21, -15, -9, -3, 3, 9, 15, 21].forEach((k, i) =>
    put('feather', tips[k], k * 5.5 + 180, 0.056, 'ground', { turn: 1 + (i % 2) }),
  );

  // pearls round the inside of the circle, each touching the next
  const STEP = 6.6,
    t = Math.sin((STEP / 2) * RAD),
    PEARL = ((RING - INK) * t) / (1 + t);
  for (let k = -21; k <= 21; k++)
    put('circle', polar(k * STEP, RING - INK - PEARL), 0, PEARL, k % 2 ? 'disc' : 'ground', k % 2 ? { pal: 3 } : { turn: 1 });
  // rays grow from every other pearl; the crest needs the room at the top
  for (let k = -20; k <= 20; k += 2)
    if (Math.abs(k) > 7)
      put('leaf', polar(k * STEP, RING - INK - 2 * PEARL - 0.09), k * STEP + 180, 3.7, (k / 2) % 2 ? 'r1' : 'r2');

  // ---- the bird: her head and neck ----
  const K = [5.5, 62.2], // where the beak meets the face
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
    cheek = bez(C, [4.05, 59.6], [4.35, 61.2], K, 20); // the edge they share
  once('head', join(throat, cheek, nape, chest).slice(0, -1), 'neck');
  once('beak', join(bill, cheek.slice().reverse()).slice(0, -1), 'beak');

  // her crest: five feathers
  const back = nape.slice(0, nape.length >> 1);
  for (const g of [-54, -27, 0, 27, 54]) {
    const p = on(back, [0.1 + 5.9 * Math.sin(g * RAD), 60.4 + 5.9 * Math.cos(g * RAD)]);
    put('feather', clear(p, g), g, 0.043, 'ground', { turn: g % 54 ? 2 : 1, m: g < 0 ? -1 : 1 });
  }

  // her eye, and the iris in it
  const front = cheek.reduce((a, b) => (b[0] < a[0] ? b : a)),
    WIDE = 8.3,
    corner = front[0] - INK - 0.1;
  put('eye', [corner - WIDE / 2, front[1]], 0, WIDE, 'white');
  put('circle', [corner - WIDE / 2, front[1] + WIDE * lens - 0.22 - 1.82], 0, 1.82, 'disc', { pal: 3 });

  // necklaces: eyes in a row, corner to corner
  /** n eyes across, from the left edge to the right edge. bow = how far the middle hangs down. */
  const row = (left, right, n, bow, fills) => {
    const at = i => [
      left[0] + ((right[0] - left[0]) * i) / n,
      left[1] + ((right[1] - left[1]) * i) / n - bow * Math.sin((Math.PI * i) / n),
    ];
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1);
      put(
        'eye',
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        Math.atan2(a[1] - b[1], b[0] - a[0]) / RAD,
        Math.hypot(b[0] - a[0], b[1] - a[1]),
        fills[i % fills.length],
      );
    }
  };
  const half = nape.slice(nape.length >> 1);
  [
    [55.2, 3],
    [52, 3],
    [48.8, 3],
    [45.4, 4],
    [41.8, 4],
  ].forEach(([y, n], i) =>
    row([xAt(half, y) + INK, y], [xAt(throat, y) - INK, y], n, 0.35, i % 2 ? ['white', 'p1'] : ['p2', 'white']),
  );

  // ---- her body ----
  const flankL = through(
      [
        [...FOOT, 1],
        [-7.2, 13.4],
        [-11.6, 20.4],
        [-11.4, 28],
        [-8.9, 34.6],
        [...SL, 1],
      ],
      18,
    ),
    flankR = mirror(flankL).reverse();
  once('body', join(flankL, chest, flankR).slice(0, -1), 'body');
  const young = [0, FOOT[1] + 0.32];
  put('feather', young, 0, 0.196, 'ground', { turn: 1 }); // the young one inside her stands on the same spot
  for (const g of [-64, -32, 0, 32, 64])
    put(
      'leaf',
      on(
        SHAPES.feather.map(p => [p[0] * 0.196, young[1] + p[1] * 0.196]),
        polar(g, 8.43, [0, young[1] + 11.17]),
      ),
      g,
      3,
      g % 64 ? 'p1' : 'p2',
    );
  const by = 34.6,
    bx = xAt(flankL, by);
  row([bx + INK, by], [-bx - INK, by], 5, -0.9, ['p1', 'p2']);
  // leaves on her sides, outside and inside, at right angles to them
  for (const [y, len, out, fill] of [
    [31, 4, 1, 'l1'],
    [31.2, 2.6, -1, 'l2'],
  ]) {
    const i = flankL.findIndex(p => p[1] >= y),
      p = flankL[i],
      d = [flankL[i + 1][0] - flankL[i - 1][0], flankL[i + 1][1] - flankL[i - 1][1]],
      deg = Math.atan2(-d[1] * out, d[0] * out) / RAD;
    const q = clear(p, deg);
    put('leaf', q, deg, len, fill);
    put('leaf', [-q[0], q[1]], -deg, len, fill);
  }
  for (const [k, deg, s] of LOWER) {
    put('feather', tips[-k], deg, s, 'ground', { turn: 2 });
    put('feather', tips[k], -deg, s, 'ground', { turn: 2, m: -1 });
  }
  return paper;
}
