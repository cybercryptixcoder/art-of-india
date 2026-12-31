// PICHWAI, Nathdwara. Painted cloths, many of them ponds full of lotuses, calm and even, often by night. A lotus leaf floats
// on the water as a round disc. So here every leaf is the whole pond again, at another hour: night, dawn or noon.
import { STOCK, around, art, at, contour, facing, halves, move, polar, through } from '../kit.mjs';

const lotus = {
  out: halves(
    through(
      [
        [0, 0, 1],
        [0.24, 0.02],
        [0.42, 0.12],
        [0.54, 0.32, 1],
        [0.42, 0.32],
        [0.36, 0.36, 1],
        [0.4, 0.5],
        [0.34, 0.7, 1],
        [0.24, 0.64],
        [0.17, 0.62, 1],
        [0.12, 0.8],
        [0, 0.94, 1],
      ],
      12,
    ),
  ),
  pen: 0.02,
  root: { x: 0, y: 0, s: 1, a: 0, m: 1 },
};
export function design() {
  const c = (ground, deep, leaf, pink, rose) => ({
    ground,
    deep,
    leaf,
    pink,
    rose,
    white: '#fff6ee',
    gold: '#e9b84d',
    line: '#e9c46a',
  });
  const A = art({
    first: 'circle',
    paper: '#f4e9d6',
    colours: [
      c('#0f3540', '#0a2630', '#2c7a5b', '#f2a0b5', '#d95f82'),
      c('#a8475f', '#7f2f49', '#3f8f6d', '#fbd0c6', '#f08a8f'),
      c('#1f7f86', '#145f68', '#57a86b', '#f9b9c6', '#d95f82'),
    ],
    kinds: {
      lotus,
      circle: { ...STOCK.circle, pen: 0.016 },
      fish: { ...STOCK.fish, pen: 0.03 },
      petal: { ...STOCK.petal, pen: 0.03 },
      scale: { ...STOCK.scale, pen: 0.035 },
      drop: { ...STOCK.drop, pen: 0.03 },
    },
  });
  const pond = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    O = A.open('circle', at(0, 0, 0, 50), 0),
    ring = (what, shape, n, r, max, look, o = {}) =>
      O.ring(what, shape, around(n, r, [0, 0], { face: o.in ? 180 : 0, half: !!o.half }), { max, gap: o.gap ?? 0.07 }, look);
  // the border: petals foot to foot, a row of beads, a row of buds
  O.ring('border', 'scale', around(72, 49.45, [0, 0], { face: 180 }), 3.95, i => ['pink', 'white', 'rose'][i % 3], 0);
  ring('beads', 'circle', 72, 45.6, 0.6, 'gold', { half: 1, in: 1 });
  // fish swim around the pond, in two lanes, one each way
  const lane = (n, r, s, way) => around(n, r).map(([, g]) => [polar(g - way * ((0.5 * s * 180) / Math.PI / r), r), g + way * 90]);
  O.ring('fish, outer lane', 'fish', lane(28, 41.9, 7.4, 1), 7.2, i => ['gold', 'white'][i % 2], 0);
  ring('leaves on the water', 'circle', 16, 38.6, 4.6, pond, { in: 1 });
  ring('lotuses between them', 'lotus', 16, 32.2, 7, i => (i % 2 ? 'white' : 'pink'), { half: 1 });
  ring('buds', 'drop', 32, 23.6, 5, ['rose', 'gold'], { half: 1 });
  O.ring('fish, inner lane', 'fish', lane(20, 21.3, 5, -1), { max: 5, gap: 0.05 }, i => ['white', 'gold'][i % 2]);
  O.one('lotus', at(0, -15.6, 0, 32), 'pink', true);
  O.pair('small lotuses', 'lotus', at(11.4, 7.4, 24, 6.4), 'white');
  O.field(
    'light on the water',
    'circle',
    Array.from({ length: 11 }, (_, j) =>
      around(Math.round((2 * Math.PI * (2 + j * 1.6)) / 1.7), 2 + j * 1.6, [0, 0], { half: j % 2 > 0 }).map(([p]) => [p, 0, j]),
    ).flat(),
    0.3,
    0.3,
    j => (j % 2 ? 'gold' : 'rose'),
  );
  O.field(
    'ripples',
    'circle',
    [18.9, 28.9, 30.4, 31.9, 33.4, 34.9, 36.4, 37.9].flatMap((r, j) =>
      around(96, r, [0, 0], { half: j % 2 > 0 }).map(([p]) => [p, 0, j]),
    ),
    0.26,
    0.2,
    j => (j % 2 ? 'gold' : 'white'),
  );

  // the lotus opens in three rows of petals, around a pond
  const L = A.open('lotus', undefined, 0),
    foot = [0, -12],
    fan = (n, span, r) =>
      Array.from({ length: n }, (_, i) => [polar(-span + (2 * span * i) / (n - 1), r, foot), -span + (2 * span * i) / (n - 1)]);
  L.one('circle', at(...foot, 0, 2.7), pond(0));
  L.ring('inner petals', 'petal', fan(9, 88, 2.95), { max: 4.2, gap: 0.04 }, i => ['gold', 'white'][i % 2]);
  L.ring('outer petals', 'petal', fan(5, 60, 7.6), { max: 14, gap: 0.08 }, i => ['rose', 'white'][i % 2], 2);
  L.ring('buds between them', 'drop', fan(4, 45, 11.6), { max: 5, gap: 0.05 }, 'gold');
  L.field(
    'beads along the rim',
    'circle',
    contour(
      A.K.lotus.out.map(p => move(A.big.lotus, ...p)),
      [0.85],
      1.02,
    ),
    0.27,
    0.05,
    'gold',
  );
  A.enrich('petal', {
    whole: ['circle', pond(1)],
    beads: ['circle', 'gold', 0.05],
    petals: ['drop', ['rose', 'gold'], 0.5],
    n: 10,
    heart: 0.36,
  });
  A.enrich('drop', { whole: ['circle', pond(0)], beads: ['circle', 'gold', 0.06], heart: 0.5 });
  A.enrich('scale', { whole: ['lotus', 'gold'], beads: ['circle', 'gold', 0.06], heart: 0.55 });
  const f = A.big.fish,
    F = A.open('fish');
  F.ring('eye', 'circle', [[move(f, 0.36, -0.045), 0]], { max: 0.05 * f.s, gap: 0.02 }, pond(0));
  F.field(
    'scales',
    'scale',
    [0.24, 0.17, 0.1, 0.03, -0.04, -0.11, -0.18].flatMap((x, j) =>
      [-3, -2, -1, 0, 1, 2, 3].map(i => [move(f, x, (i + (j % 2) / 2) * 0.075), facing(f, -90), j]),
    ),
    0.073 * f.s,
    0.02,
    j => (j % 2 ? 'pink' : 'rose'),
  );
  return { ...A.done(), title: 'Pichwai, Nathdwara' };
}
