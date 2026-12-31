// TEMPLE TOWERS, Khajuraho. The builders thought of this first: the tower (shikhara) is clustered with smaller towers of
// its own form (urushringa), up to 84 of them on the Kandariya Mahadeva. Here the smaller ones really are the whole.
import { ANIMALS, STOCK, art, at, both, contour, grid, halves, join, move, row, through } from '../kit.mjs';

const SLIM = 0.8;
const tower = {
  out: halves(
    join(
      [
        [0, 0],
        [0.2, 0],
        [0.4, 0],
      ],
      [
        [0.4, 0],
        [0.4, 0.045],
      ],
      [
        [0.4, 0.045],
        [0.37, 0.045],
      ],
      [
        [0.37, 0.045],
        [0.37, 0.1],
      ],
      [
        [0.37, 0.1],
        [0.345, 0.1],
      ],
      through(
        [
          [0.345, 0.1, 1],
          [0.342, 0.24],
          [0.318, 0.4],
          [0.27, 0.55],
          [0.2, 0.69],
          [0.13, 0.785],
          [0.09, 0.82, 1],
        ],
        12,
      ),
      through(
        [
          [0.09, 0.82, 1],
          [0.145, 0.832],
          [0.158, 0.849],
          [0.145, 0.866],
          [0.085, 0.878, 1],
        ],
        8,
      ),
      through(
        [
          [0.085, 0.878, 1],
          [0.076, 0.905],
          [0.045, 0.935],
          [0.018, 0.955],
          [0, 1, 1],
        ],
        8,
      ),
    ).map(([x, y]) => [x * SLIM, y]),
  ),
  pen: 0.006,
};
/** A window like a horseshoe (gavaksha), which looks out of every tower. */
const window_ = {
  out: halves(
    join(
      [
        [0, 0],
        [0.3, 0],
      ],
      [
        [0.3, 0],
        [0.3, 0.1],
      ],
      through(
        [
          [0.3, 0.1, 1],
          [0.47, 0.26],
          [0.47, 0.52],
          [0.28, 0.74],
          [0.1, 0.84],
          [0, 1, 1],
        ],
        12,
      ),
    ),
  ),
  pen: 0.03,
};
export function design() {
  const c = (ground, a, b, d, dark, light, line) => ({ ground, a, b, d, dark, light, line });
  const A = art({
    first: 'tower',
    relief: 0.03,
    paper: '#dfe6ea',
    colours: [
      c('#cfa670', '#e3c190', '#b98852', '#f1dcb4', '#6b4527', '#fbeccb', '#7a5231'),
      c('#dcb584', '#c99a62', '#eed3a2', '#b27e4a', '#6f4a2a', '#fdf0d3', '#7f5735'),
      c('#c08f5e', '#dcb584', '#a97643', '#ecd0a0', '#5d3a20', '#f5e0ba', '#6b4527'),
    ],
    kinds: {
      tower,
      window: window_,
      elephant: ANIMALS.elephant,
      petal: { ...STOCK.petal, pen: 0.03 },
      scale: { ...STOCK.scale, pen: 0.03 },
      circle: { ...STOCK.circle, pen: 0.03 },
      diamond: { ...STOCK.diamond, pen: 0.03 },
    },
  });
  const T = A.open('tower', at(0, 0, 0, 150), 0),
    next = turn => ({ fill: 'ground', turn });
  // the plinth: a course of lotus petals, then elephants that carry it all
  T.ring('lotus course', 'scale', row([-46.8, 0.75], [46.8, 0.75], 24), 3.84, i => (i % 2 ? 'a' : 'b'));
  T.ring('beads of the plinth', 'circle', row([-42.6, 5.3], [42.6, 5.3], 60), { max: 0.6, gap: 0.04 }, 'd');
  T.ring('elephants', 'elephant', both(row([0.4, 7.5], [43.8, 7.5], 5).map(([p]) => [p, 0, 1])), { max: 11, gap: 0.08 }, 'a');
  // the cluster: tier upon tier of towers, large in the middle and small at the sides
  const tiers = [
    [
      18,
      40,
      [
        [21.5, 26.7],
        [35.6, 15.6],
      ],
    ],
    [
      45.8,
      0,
      [
        [14.6, 20],
        [28.6, 17],
      ],
    ],
    [60, 36, []],
    [
      66.6,
      0,
      [
        [19.6, 22],
        [31.2, 13.5],
      ],
    ],
    [
      90,
      0,
      [
        [10.8, 17],
        [21.8, 15],
      ],
    ],
    [98.4, 13, []],
    [109, 0, [[8.2, 12.4]]],
    [112.6, 9.6, []],
  ];
  tiers.forEach(([y, mid, sides], j) => {
    if (mid) T.one('tower', at(0, y, 0, mid), next(1 + (j % 2)));
    sides.forEach(([x, s], i) => T.pair(`towers, tier ${j + 1}`, 'tower', at(x, y, 0, s), next(1 + ((i + j) % 2))));
  });
  T.ring('crown stone', 'petal', row([-15.6, 124.6], [15.6, 124.6], 13), { max: 5.6, gap: 0.03 }, i => (i % 2 ? 'a' : 'd'));
  T.ring('neck of the vase', 'petal', row([-9, 132.4], [9, 132.4], 9), { max: 3.4, gap: 0.03 }, i => (i % 2 ? 'd' : 'b'));
  T.field('courses', 'diamond', grid(-42, 16.5, 42, 122, 1.7, 2.3, { stagger: true }), 1.7, 0.09, j => (j % 2 ? 'b' : 'd'));

  // the elephants carry towers too
  const e = A.big.elephant,
    E = A.open('elephant'),
    f = (x, y) => move(e, x, y);
  E.one('tower', at(...f(-0.09, -0.06), 0, 0.42 * e.s), next(1));
  E.ring('eye', 'circle', [[f(0.4, 0.16), 0]], 0.028 * e.s, 'b');
  E.field(
    'harness',
    'circle',
    contour(
      A.K.elephant.out.map(p => move(e, ...p)),
      [0.32],
      0.42,
    ),
    0.12,
    0.02,
    'd',
  );
  A.enrich('scale', { whole: ['window', 'd'], beads: ['circle', 'd', 0.06], heart: 0.55 });
  // the horseshoe window looks out on the tower
  A.enrich('window', { whole: ['tower', next(1)], beads: ['circle', 'd', 0.07], heart: 0.6 });
  A.enrich('petal', { whole: ['window', 'b'], beads: ['circle', 'd', 0.06], heart: 0.55 });
  A.enrich('diamond', { whole: ['window', 'a'], heart: 0.6 });
  A.enrich('circle', { whole: ['window', 'b'], heart: 0.7 });
  return { ...A.done(), title: 'Temple tower, Khajuraho' };
}
