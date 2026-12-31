// AJRAKH, Kutch and Sindh. Block-printed cloth in indigo and madder, with white lines that are kept free of dye. Every print is a
// grid of stars and circles, inside borders of smaller blocks. Here the small blocks are the whole cloth again.
import { STOCK, art, around, at, grid, move, polar, row } from '../kit.mjs';

export function design() {
  const W = '#f6eddc';
  const A = art({
    first: 'square',
    paper: '#efe4cd',
    colours: [
      { ground: '#17305f', a: '#9e2b25', b: '#0e1730', c: '#2f5ea0', d: W, line: W },
      { ground: '#9e2b25', a: '#17305f', b: '#3d0f12', c: '#c9563c', d: W, line: W },
      { ground: '#14181f', a: '#9e2b25', b: '#17305f', c: '#3d6fb0', d: W, line: W },
    ],
    kinds: {
      square: { ...STOCK.square, pen: 0.01 },
      star: { ...STOCK.star, pen: 0.028 },
      circle: { ...STOCK.circle, pen: 0.045 },
      petal: { ...STOCK.petal, pen: 0.045 },
      leaf: { ...STOCK.leaf, pen: 0.045 },
      diamond: { ...STOCK.diamond, pen: 0.045 },
      scale: { ...STOCK.scale, pen: 0.055 },
    },
  });
  const Q = A.open('square', at(0, 0, 0, 100), 0),
    side = f => [0, 90, 180, 270].flatMap(g => f.map(([p, deg]) => [move(at(0, 0, g), ...p), deg + g, 1])),
    block = i => ({ fill: 'ground', turn: 1 + (i % 2) });
  // three borders: blocks, scales, diamonds
  Q.ring('border of blocks', 'square', side(row([-42, -49.1], [49.1, -49.1], 13)), 6.55, block);
  Q.ring('border of scales', 'scale', side(row([-37.6, -41.6], [37.6, -41.6], 22)), 3.4, i => (i % 2 ? 'a' : 'c'), 8);
  Q.ring('border of diamonds', 'diamond', side(row([-36, -38.2], [36, -38.2], 30)), 3, i => (i % 2 ? 'd' : 'a'));
  // the star in the middle, a circle in each corner, half as many stars between them
  Q.one('star', at(0, 0, 0, 17.4), 'a', true);
  Q.ring(
    'corners',
    'circle',
    around(4, 33.6, [0, 0], { from: 45 }).map(([p]) => [[p[0], p[1] - 9.4], 0]),
    9.4,
    'b',
    0,
  );
  Q.ring(
    'leaves around the corners',
    'leaf',
    [45, 135, 225, 315].flatMap(g => around(16, 9.75, polar(g, 33.6), { from: g })),
    { max: 2.6, gap: 0.05 },
    ['c', 'a'],
  );
  Q.ring(
    'stars at the sides',
    'star',
    around(4, 21.6).map(([p, g]) => [p, g]),
    { max: 5.4, gap: 0.2 },
    'c',
  );
  Q.ring('petals of the star', 'petal', around(16, 18.4, [0, 0], { half: true }), { max: 3.3, gap: 0.12 }, i =>
    i % 2 ? 'c' : 'ground',
  );
  Q.field('white dots', 'circle', grid(-34, -34, 34, 34, 1.7, 1.7, { stagger: true }), 0.34, 0.28, 'd');

  // inside the star: circles within circles of petals
  const S = A.open('star');
  S.ring('rim', 'circle', around(48, 12.1), 0.3, 'd');
  S.ring('outer petals', 'petal', around(16, 8.5), { max: 3.7, gap: 0.05 }, ['ground', 'c'], 0);
  S.ring('leaves in the points', 'leaf', around(8, 12.9), { max: 3.4, gap: 0.05 }, 'c');
  S.one('circle', at(0, 0, 0, 5.2), 'b');
  S.ring('leaves around the heart', 'leaf', around(24, 5.45), { max: 2.8, gap: 0.05 }, ['d', 'c']);
  const c = A.big.circle,
    C = A.open('circle'),
    m = [c.x, c.y];
  C.one('square', at(...m, 45, 5.2), block(0));
  C.ring('petals', 'petal', around(8, 3.9, m, { from: 0 }), { max: 3.3, gap: 0.06 }, ['c', 'a']);
  C.ring('leaves between', 'leaf', around(8, 5.4, m, { half: true }), { max: 2.4, gap: 0.05 }, 'd');
  C.ring('rim', 'circle', around(40, 8.7, m), { max: 0.36, gap: 0.03 }, 'd');
  A.enrich('petal', { whole: ['star', 'a'], beads: ['circle', 'd', 0.06], heart: 0.5 });
  A.enrich('leaf', { whole: ['star', 'a'], beads: ['circle', 'd', 0.06], heart: 0.5 });
  A.enrich('diamond', { whole: ['square', block(0)], heart: 0.62 });
  A.enrich('scale', { whole: ['star', 'b'], beads: ['circle', 'd', 0.06], heart: 0.52 });
  return { ...A.done(), title: 'Ajrakh, Kutch' };
}
