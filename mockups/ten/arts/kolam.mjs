// KOLAM, Tamil Nadu. Drawn on the ground each morning with rice flour: white lines that loop around dots (pulli), and a band
// of red earth (kavi) at the edge. Every line closes on itself. The small squares are the whole kolam again.
import { STOCK, art, around, at, grid, move, polar, row } from '../kit.mjs';

export function design() {
  const line = '#fdfaf0',
    set = (ground, a, b, red) => ({ ground, a, b, red, dot: line, line });
  // one line that loops around four dots, and one that fits between four of those
  const knot = Array.from({ length: 160 }, (_, i) =>
      polar(i * 2.25, 0.36 + 0.64 * Math.abs(Math.cos((i / 40) * Math.PI)) ** 0.75),
    ),
    gap = Array.from({ length: 96 }, (_, i) => polar(i * 3.75, 1 - 0.52 * Math.abs(Math.sin((i / 24) * Math.PI)) ** 0.7));
  const A = art({
    first: 'square',
    paper: '#1f2726',
    colours: [
      set('#2e3a37', '#3f514a', '#354540', '#a5402b'),
      set('#8f3626', '#ab4f39', '#9c4230', '#2e3a37'),
      set('#3b4a63', '#506487', '#455673', '#a5402b'),
    ],
    kinds: {
      square: { ...STOCK.square, pen: 0.007 },
      knot: { out: knot, pen: 0.07, root: { x: 0, y: 1, s: 1, a: 0, m: 1 } },
      gap: { out: gap, pen: 0.09, root: { x: 0, y: 1, s: 1, a: 0, m: 1 } },
      circle: { ...STOCK.circle, pen: 0.05 },
      drop: { ...STOCK.drop, pen: 0.06 },
      petal: { ...STOCK.petal, pen: 0.045 },
      flower: { ...STOCK.flower, pen: 0.04 },
    },
  });
  const Q = A.open('square', at(0, 0, 45, 100), 0),
    lay = (x, y) => move(at(0, 0, 45), x, y),
    side = f => [45, 135, 225, 315].flatMap(g => f.map(([p, deg]) => [move(at(0, 0, g), ...p), deg + g, 1]));
  Q.ring('border', 'square', side(row([-43.6, -49.2], [49.2, -49.2], 17)), 4.9, i => ({ fill: 'ground', turn: i % 2 ? 2 : 1 }));
  Q.ring('petals of the border', 'petal', side(row([-41.6, -43.4], [41.6, -43.4], 22)), { max: 5, gap: 0.08 }, i =>
    i % 2 ? 'a' : 'red',
  );
  // eleven by eleven places on a grid of dots: loops, and in the middle a flower in the place of twenty-five
  const d = 7,
    N = 11,
    far = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)),
    places = n => Array.from({ length: n * n }, (_, i) => [(i % n) - (n - 1) / 2, Math.floor(i / n) - (n - 1) / 2]),
    cell = places(N).filter(p => far(p) > 2),
    hole = places(N - 1).filter(p => far(p) > 2.6),
    rim = places(N + 1)
      .filter(([x, y]) => far([x, y]) > 5 && Math.abs(x) !== Math.abs(y))
      .map(([x, y]) => [x, y].map(v => (Math.abs(v) > 5 ? Math.sign(v) * 5.42 : v))),
    inner = places(6)
      .filter(([x, y]) => far([x, y]) > 2 && Math.abs(x) !== Math.abs(y))
      .map(([x, y]) => [x, y].map(v => (Math.abs(v) > 2 ? Math.sign(v) * 2.58 : v)));
  Q.ring(
    'loops',
    'knot',
    cell.map(([x, y]) => [lay(x * d, y * d - d / 2), 45]),
    d / 2 - 0.16,
    i => ((cell[i][0] + cell[i][1]) % 2 ? 'b' : 'a'),
    0,
  );
  Q.ring(
    'loops between',
    'gap',
    hole.map(([x, y]) => [lay(x * d, y * d - 1.75), 45]),
    1.75,
    'red',
    0,
  );
  Q.ring(
    'dots at the edge',
    'circle',
    rim.map(([x, y]) => [lay(x * d, y * d - 0.55), 45]),
    0.55,
    'dot',
  );
  Q.ring(
    'dots at the inner edge',
    'circle',
    inner.map(([x, y]) => [lay(x * d, y * d - 0.5), 45]),
    0.5,
    'dot',
  );
  Q.one('flower', at(0, 0, 45, 8.8), 'a', true);
  Q.ring('petals around the flower', 'petal', around(16, 9.1), { max: 7.2, gap: 0.08 }, i => (i % 2 ? 'b' : 'red'), 0);
  Q.ring('dots around the flower', 'circle', around(16, 13, [0, 0], { half: true }), { max: 0.6, gap: 0.08 }, 'dot');
  Q.ring('small flowers', 'flower', around(4, 16.4), { max: 4, gap: 0.12 }, 'red');
  Q.ring(
    'drops beside them',
    'drop',
    [0, 90, 180, 270].flatMap(g => [-17, 17].map(t => [polar(g + t, 15.4), g + t * 1.6])),
    { max: 4, gap: 0.1 },
    'b',
  );

  A.enrich('flower', {
    whole: ['square', { fill: 'ground', turn: 1 }],
    beads: ['circle', 'dot', 0.035],
    petals: ['petal', ['red', 'b']],
    n: 8,
    heart: 0.4,
  });
  const k = A.big.knot,
    K = A.open('knot'),
    at4 = (r, from) => around(4, r * k.s, [k.x, k.y], { from: 45 + from });
  K.one('square', at(k.x, k.y, 45, 0.36 * k.s), { fill: 'ground', turn: 1 });
  K.ring('drops', 'drop', at4(0.31, 0), { max: 0.56 * k.s, gap: 0.02 }, i => (i % 2 ? 'red' : 'b'));
  K.ring('dots', 'circle', at4(0.27, 45), { max: 0.06 * k.s, gap: 0.02 }, 'dot');
  const h = A.big.gap,
    G = A.open('gap');
  G.one('square', at(h.x, h.y, 45, 0.52 * h.s), { fill: 'ground', turn: 2 });
  A.enrich('petal', { whole: ['square', { fill: 'ground', turn: 2 }], beads: ['circle', 'dot', 0.05], heart: 0.5 });
  A.enrich('drop', { whole: ['square', { fill: 'ground', turn: 1 }], heart: 0.5 });
  A.enrich('circle', { whole: ['square', { fill: 'ground', turn: 1 }], heart: 0.72 });
  return { ...A.done(), title: 'Kolam, Tamil Nadu' };
}
