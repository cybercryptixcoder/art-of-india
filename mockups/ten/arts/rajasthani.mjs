// RAJASTHANI painted gateways, Jaipur. A cusped arch with every surface painted, and through it the next arch, and the next.
// So the door is the whole gateway again, the niches are, and the cloth on each elephant is.
import { ANIMALS, STOCK, along, around, art, at, bez, both, contour, facing, grid, halves, join, move, row } from '../kit.mjs';

const curve = bez([0.5, 0.72], [0.5, 1.0], [0.2, 1.08], [0, 1.27], 40),
  cusps = [0, 1, 2, 3].map(i => {
    const a = curve[i * 10],
      b = curve[i * 10 + 10],
      n = [(b[1] - a[1]) * 0.42, -(b[0] - a[0]) * 0.42];
    return bez(a, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], b, 14);
  });
const arch = {
  out: halves(
    join(
      [
        [0, 0],
        [0.25, 0],
      ],
      [
        [0.25, 0],
        [0.5, 0],
      ],
      ...[0.18, 0.36, 0.54].map((y, i) => [
        [0.5, i * 0.18],
        [0.5, y],
      ]),
      [
        [0.5, 0.54],
        [0.5, 0.72],
      ],
      ...cusps,
    ),
  ),
  pen: 0.011,
};
export function design() {
  const c = (ground, a, b, d, e) => ({ ground, a, b, d, e, white: '#fff4df', line: '#5a1730' });
  const A = art({
    first: 'arch',
    paper: '#fbeede',
    colours: [
      c('#ee9a8b', '#1f8f8f', '#f5b83d', '#a32448', '#2f5fa8'),
      c('#1f8f8f', '#f5b83d', '#ee9a8b', '#fff4df', '#a32448'),
      c('#f7c456', '#a32448', '#1f8f8f', '#2f5fa8', '#ee8573'),
      c('#2c5aa0', '#ee9a8b', '#f5b83d', '#fff4df', '#1f8f8f'),
    ],
    kinds: {
      arch,
      elephant: ANIMALS.elephant,
      flower: { ...STOCK.flower, pen: 0.04 },
      paisley: { ...STOCK.paisley, pen: 0.035 },
      circle: { ...STOCK.circle, pen: 0.04 },
      leaf: { ...STOCK.leaf, pen: 0.04 },
      scale: { ...STOCK.scale, pen: 0.045 },
    },
  });
  const G = A.open('arch', at(0, 0, 0, 100), 0),
    gate = turn => ({ fill: 'ground', turn }),
    cols =
      (...f) =>
      i =>
        f[(i >> 1) % f.length];
  // the door: the next gateway
  G.one('arch', at(0, 0.9, 0, 44), gate(1));
  // borders on the outer line: petals, then beads. One flower in every cusp of the arch, with leaves around it
  const x0 = 50 - G.edge;
  G.ring('border', 'scale', both(row([x0 - 0.3, 0.9], [x0 - 0.3, 72], 18, -90)), 3.75, cols('b', 'white', 'a'), 0);
  G.ring(
    'beads of the border',
    'circle',
    both(row([x0 - 4.4, 0.9], [x0 - 4.4, 72], 36, -90)),
    { max: 0.62, gap: 0.04 },
    cols('d', 'white'),
  );
  const cusp = cusps.map(
    q =>
      along(
        q.map(([x, y]) => [x * 100, y * 100]),
        1,
        -1,
        G.edge + 2.1,
      )[0],
  );
  G.ring('flowers in the cusps', 'flower', both(cusp), { max: 3.5, gap: 0.2 }, cols('b', 'white'));
  G.ring(
    'beads in the cusps',
    'circle',
    both(
      cusps.flatMap(q =>
        along(
          q.map(([x, y]) => [x * 100, y * 100]),
          13,
          -1,
          G.edge + 0.5,
        ),
      ),
    ),
    { max: 0.5, gap: 0.04 },
    cols('d', 'white', 'a'),
  );
  // around the door: beads, then leaves
  const door = [
    ...along(
      [
        [22, 1.4],
        [22, 32.6],
      ],
      13,
      1,
      0.45,
    ),
    ...cusps.flatMap(q =>
      along(
        q.map(([x, y]) => [x * 44, y * 44 + 0.9]),
        3,
        1,
        0.45,
        0.8,
      ),
    ),
  ];
  G.ring('leaves around the door', 'leaf', both(door), { max: 3.6, gap: 0.05 }, cols('d', 'white', 'b'));
  // the walls: elephants, then niches in two rows of two, with bands between
  G.pair('elephants', 'elephant', at(35, 8.2, 0, 15.6, -1), 'e', true);
  G.ring(
    'niches',
    'arch',
    both(
      [20.6, 40.4, 60.2].flatMap(y => [
        [[30.4, y], 0],
        [[39, y], 0],
      ]),
    ),
    7.9,
    i => gate(1 + ((i >> 1) % 3)),
  );
  for (const [j, y] of [17, 36.4, 56.2].entries())
    G.ring('band ' + (j + 1), 'scale', both(row([26.2, y], [43.2, y], 7)), 2.35, cols('a', 'd', 'b'));
  for (const [j, y] of [32.6, 52.4].entries())
    G.ring(
      'flowers over the niches ' + (j + 1),
      'flower',
      both(row([26.2, y], [43.2, y], 6)),
      { max: 1.4, gap: 0.05 },
      cols('b', 'white'),
    );
  // the great flower, with leaves, flowers and mangoes in rings around it
  const O = [0, 86];
  G.one('flower', at(...O, 0, 11.4), 'b', true);
  G.ring('leaves around the flower', 'leaf', around(24, 11.8, O), { max: 6, gap: 0.08 }, ['d', 'a']);
  G.ring('small flowers', 'flower', around(24, 18.4, O), { max: 2.2, gap: 0.08 }, ['white', 'b']);
  G.pair('mangoes', 'paisley', at(29.6, 76.5, 14, 14.4), 'a', true);
  G.field('ground', 'flower', grid(-46, 2, 46, 124, 4.1, 4.1, { stagger: true }), 0.95, 0.3, j => (j % 2 ? 'white' : 'd'));
  G.field('dots', 'circle', grid(-46, 2, 46, 124, 2.05, 2.05, { stagger: true }), 0.26, 0.24, 'white');

  // inside the flower, the mango and the elephant
  A.enrich('flower', {
    whole: ['arch', gate(1)],
    beads: ['circle', 'white', 0.035],
    petals: ['petal', ['d', 'ground'], 0.4],
    n: 16,
    heart: 0.42,
  });
  A.enrich('paisley', { whole: ['flower', 'b'], beads: ['circle', 'white', 0.06], row: ['leaf', j => 'b', 0.2], heart: 0.5 });
  const e = A.big.elephant,
    E = A.open('elephant'),
    f = (x, y) => move(e, x, y);
  E.one('arch', at(...f(-0.06, 0.37), 180, 0.24 * e.s), gate(1));
  E.one('drop', at(...f(0.27, 0.36), facing(e, 188), 0.3 * e.s), 'b', true);
  E.ring('eye', 'circle', [[f(0.41, 0.17), 0]], 0.022 * e.s, 'white');
  E.field(
    'beads',
    'circle',
    contour(
      A.K.elephant.out.map(p => move(e, ...p)),
      [0.5],
      0.62,
    ),
    0.17,
    0.03,
    'white',
  );
  E.field(
    'painted flowers',
    'flower',
    contour(
      A.K.elephant.out.map(p => move(e, ...p)),
      [1.25],
      1.1,
    ),
    0.36,
    0.05,
    j => 'b',
  );
  A.enrich('scale', { whole: ['flower', 'd'], beads: ['circle', 'white', 0.06], heart: 0.5 });
  A.enrich('leaf', { whole: ['flower', 'b'], beads: ['circle', 'white', 0.06], heart: 0.52 });
  A.enrich('petal', { whole: ['flower', 'b'], beads: ['circle', 'white', 0.06], heart: 0.52 });
  A.enrich('drop', { whole: ['flower', 'd'], beads: ['circle', 'white', 0.06], heart: 0.52 });
  A.enrich('circle', { whole: ['flower', 'b'], heart: 0.7 });
  return { ...A.done(), title: 'Rajasthani arches, Jaipur' };
}
