// GOND, Madhya Pradesh. Animals and trees filled with fine rows of dashes and dots that follow the body, and antlers that
// grow into a tree. Every leaf on that tree is the whole forest again.
import { ANIMALS, HERE, STOCK, along, art, at, both, contour, grid, limb, move, row } from '../kit.mjs';

export function design() {
  const c = (ground, deer, horn, dash, dash2, sun, bird) => ({
    ground,
    deer,
    horn,
    dash,
    dash2,
    sun,
    bird,
    line: '#1a1512',
    white: '#fff8e8',
  });
  // the antlers, drawn where they are
  const D = at(-3, 31.6, 0, 50),
    d = (x, y) => move(D, x / 100, y / 100),
    root = d(33.5, 69.5),
    // four branches: two from her head, and one from each of these
    a1 = limb(
      [
        [...d(33.7, 70.2), 1],
        [16.5, 75.4],
        [18, 84],
        [12, 95],
        [3, 103],
        [0, 116],
      ],
      2.5,
      0.8,
    ),
    a2 = limb(
      [
        [...d(25.2, 71), 1],
        [2.4, 71.8],
        [-9, 73],
        [-19, 80],
        [-22.5, 92],
      ],
      2.4,
      0.8,
    ),
    p1 = a1.right[24],
    p2 = a2.right[34],
    a3 = limb(
      [
        [p1[0] + 1, p1[1] + 0.3, 1],
        [23.6, 84],
        [26.6, 88.5],
        [23, 96],
      ],
      1.6,
      0.7,
    ),
    a4 = limb(
      [
        [p2[0] + 0.25, p2[1] + 0.95, 1],
        [-5.4, 82],
        [-9.2, 90],
        [-11.6, 101],
      ],
      1.6,
      0.7,
    ),
    LIMBS = { antler1: a1, antler2: a2, antler3: a3, antler4: a4 };
  const A = art({
    first: 'leaf',
    paper: '#f6ecd6',
    colours: [
      c('#12453d', '#f08a2c', '#fbe6b0', '#fff8e8', '#b3271f', '#f6c13d', '#e4574a'),
      c('#f2b335', '#b3271f', '#12453d', '#fff8e8', '#1b2f4f', '#e4574a', '#1f7f86'),
      c('#1f4a80', '#f6c13d', '#fbe6b0', '#1a1512', '#c9402f', '#f08a2c', '#fbe6b0'),
      c('#b23a27', '#1f7f86', '#f6c13d', '#fff8e8', '#12453d', '#f6c13d', '#fbe6b0'),
    ],
    kinds: {
      leaf: { ...STOCK.leaf, pen: 0.007 },
      deer: { ...ANIMALS.deer, pen: 0.012 },
      bird: { ...ANIMALS.bird, pen: 0.02 },
      dash: { ...STOCK.dash, pen: 0 },
      circle: { ...STOCK.circle, pen: 0.04 },
      ...Object.fromEntries(Object.entries(LIMBS).map(([n, l]) => [n, { out: l.out, pen: 0.4, root: HERE }])),
    },
  });
  const leaf = i => ({ fill: 'ground', turn: 1 + (i % 3) }),
    G = A.open('leaf', at(0, 0, 0, 132), 0);
  G.one('deer', D, 'deer', true);
  for (const n in LIMBS) G.one(n, HERE, 'horn', true);
  // the border: dashes, dots, leaves
  const right = A.K.leaf.out.map(([x, y]) => [x * 132, y * 132]).filter(p => p[0] > 0 && p[1] > 5 && p[1] < 125);
  G.ring('border', 'dash', both(along(right, 58, -1, 0.9)), 2, i => ((i >> 1) % 2 ? 'sun' : 'white'));
  G.ring('dots of the border', 'circle', both(along(right, 58, -1, 3.2)), 0.36, 'white');
  G.ring('sun', 'circle', [[[29, 64.4], 0]], { max: 4.8, gap: 0.4 }, 'sun', 0);
  G.ring(
    'birds on her back',
    'bird',
    [
      [[-19.4, 53.6], 0],
      [[-10, 53.4], 0],
      [[-0.6, 53.8], 0],
    ],
    { max: 8.8, gap: 0.1 },
    'bird',
  );
  // leaves on both sides of every branch, wherever a whole one has room: large ones first, then small ones between them
  const sides = (n, shift, lift) =>
    Object.values(LIMBS).flatMap(l =>
      [l.right, l.left].flatMap((e, j) =>
        along(e.slice(3), Math.round(e.length / n), j ? -1 : 1, lift, shift).map(([p, g]) => [p, g, 0]),
      ),
    );
  G.field('large leaves', 'leaf', sides(6, 0.6, 0.45), 6.4, 0.1, (_, i) => leaf(i));
  G.field('small leaves', 'leaf', sides(3.5, 0.3, 0.4), 3.2, 0.06, (_, i) => leaf(i + 1));
  G.field(
    'leaves of the border',
    'leaf',
    both(along(right, 44, -1, 4.2)).map(([p, g]) => [p, g, 0]),
    3.4,
    0.08,
    (_, i) => leaf(i >> 1),
  );
  // her fawn, and grass in rows
  G.one('deer', at(-4.2, 23.2, 0, 14.6), 'deer');
  for (const [y, n] of [
    [7.6, 5],
    [12, 9],
    [16.4, 13],
  ])
    G.field(
      'grass at ' + y,
      'leaf',
      row([-n * 1.7, y], [n * 1.7, y], n).map(([p]) => [p, 0, 0]),
      3.8,
      0.06,
      (_, i) => leaf(i),
    );

  G.field('night', 'circle', grid(-40, 8, 40, 124, 2, 2, { stagger: true }), 0.26, 0.42, 'sun');

  // rows of dashes and dots that follow the body
  const rows = (S, out, T, first, step, size, gap, look) =>
    S.field(
      'dashes',
      'dash',
      contour(
        out.map(p => move(T, ...p)),
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => first + i * step),
        size * 1.2,
        90,
      ),
      size,
      gap,
      look,
    );
  const B = A.open('deer');
  B.ring('eye', 'circle', [[d(41, 58.8), 0]], 0.75, 'white');
  B.one('leaf', at(...d(-20, 23.5), 90, 15.4), leaf(1));
  rows(B, A.K.deer.out, D, 0.85, 1.05, 1.5, 0.07, j => (j % 2 ? 'dash2' : 'dash'));
  const b = A.big.bird,
    V = A.open('bird');
  V.ring('eye', 'circle', [[move(b, 0.345, 0.25), 0]], 0.32, 'white');
  rows(V, A.K.bird.out, b, 0.36, 0.42, 0.62, 0.03, j => (j % 2 ? 'sun' : 'dash'));
  for (const n in LIMBS)
    A.open(n).ring('dots', 'circle', along(LIMBS[n].mid.slice(3, -10), n < 'antler3' ? 22 : 10, 1, -0.22), 0.22, 'dash2');
  A.enrich('circle', { whole: ['leaf', leaf(0)], petals: ['dash', ['dash2', 'white'], 0.4], n: 24, heart: 0.5 });
  A.enrich('dash', { whole: ['leaf', leaf(0)], heart: 0.8 });
  return { ...A.done(), title: 'Gond, Madhya Pradesh' };
}
