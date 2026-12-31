// PATTACHITRA, Odisha. Painted cloth with crisp figures in red, yellow, white and black, inside borders of flowers. A frame
// of small pictures often runs along the edge. Here every small picture is the whole one.
import { ANIMALS, HERE, facing, STOCK, art, at, along, around, both, contour, grid, limb, move, poly, row } from '../kit.mjs';

const W = 0.76;
export function design() {
  const c = (ground, a, b, d, e, leaf) => ({ ground, a, b, d, e, leaf, white: '#fff6e0', line: '#17110f' });
  const trunk = limb(
    [
      [0, 34.6, 1],
      [1, 42],
      [-1, 51],
      [0, 61.4, 1],
    ],
    4.4,
    2.8,
  );
  const A = art({
    first: 'panel',
    paper: '#f3e7cc',
    colours: [
      c('#b5281e', '#f3b62f', '#1d5c8a', '#fff6e0', '#e2702a', '#2f7a4a'),
      c('#f3b62f', '#b5281e', '#1d5c8a', '#17110f', '#e2702a', '#2f7a4a'),
      c('#1d5c8a', '#f3b62f', '#b5281e', '#fff6e0', '#e2702a', '#7fb069'),
    ],
    kinds: {
      panel: {
        out: poly([
          [-W / 2, 0],
          [-W / 2, 1],
          [W / 2, 1],
          [W / 2, 0],
        ]),
        pen: 0.008,
        root: HERE,
      },
      cow: { ...ANIMALS.cow, pen: 0.018 },
      bird: { ...ANIMALS.bird, pen: 0.022 },
      trunk: { out: trunk.out, pen: 0.45, root: HERE },
      flower: { ...STOCK.flower, pen: 0.045 },
      circle: { ...STOCK.circle, pen: 0.025 },
      leaf: { ...STOCK.leaf, pen: 0.04 },
      fish: { ...STOCK.fish, pen: 0.03 },
      scale: { ...STOCK.scale, pen: 0.045 },
    },
  });
  const H = 118,
    X = (H * W) / 2,
    picture = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    P = A.open('panel', at(0, 0, 0, H), 0),
    /** The same shape all around, on a line that lies d inside the edge. */
    frame = (d, n, k, cut = 0) => [
      ...row([-X + d + cut, d], [X - d - cut, d], n, 0),
      ...row([X - d - cut, H - d], [-X + d + cut, H - d], n, 180),
      ...both(row([X - d, d + cut], [X - d, H - d - cut], k, -90)),
    ];
  // four borders: flowers, beads, petals, leaves
  P.ring(
    'border of flowers',
    'flower',
    [
      ...row([-X + 0.7, 0.8], [X - 0.7, 0.8], 22, 0),
      ...row([-X + 0.7, H - 0.8], [X - 0.7, H - 0.8], 22, 180),
      ...both(row([X - 0.8, 4.9], [X - 0.8, H - 4.9], 27, -90)),
    ],
    { max: 2, gap: 0.03 },
    i => (i % 2 ? 'a' : 'white'),
  );
  P.ring('border of beads', 'circle', frame(5.2, 50, 68, 0.6), { max: 0.55, gap: 0.04 }, i => (i % 2 ? 'white' : 'a'));
  P.ring('border of petals', 'scale', frame(6.9, 21, 27, 2.8), { max: 3.4, gap: 0.02 }, i => (i % 2 ? 'b' : 'e'));
  P.ring('border of leaves', 'leaf', frame(10.3, 28, 38, 1.4), { max: 2.8, gap: 0.05 }, i => ['a', 'leaf', 'white'][i % 3]);
  // the friezes of small pictures, above and below
  P.ring('small pictures below', 'panel', row([-31, 14], [31, 14], 7), { max: 11.4, gap: 0.2 }, picture);
  P.ring('small pictures above', 'panel', row([-31, H - 25.4], [31, H - 25.4], 7), { max: 11.4, gap: 0.2 }, i => picture(i + 1));
  // water with fish, two cows below a tree full of flowers, birds
  P.ring('waves', 'scale', row([-31, 26.4], [31, 26.4], 26), { max: 2.4, gap: 0.01 }, i => (i % 2 ? 'b' : 'white'));
  P.ring(
    'fish',
    'fish',
    row([-31, 31.2], [31, 31.2], 7).map(([p]) => [[p[0] - 3.7, p[1]], 90]),
    { max: 7.6, gap: 0.15 },
    i => (i % 2 ? 'a' : 'white'),
    3,
  );
  P.one('trunk', HERE, 'e', true);
  P.pair('cows', 'cow', at(-17.4, 44.6, 0, 25), 'white', true);
  P.one('circle', at(0, 76.2, 0, 14.6), 'leaf', true);
  P.ring(
    'leaves around the tree',
    'leaf',
    around(30, 14.95, [0, 76.2]).filter(([, g]) => Math.abs(g - 180) > 14),
    { max: 3, gap: 0.05 },
    i => (i % 2 ? 'a' : 'e'),
  );
  P.pair('birds', 'bird', at(25.4, 86.2, 0, 11, -1), 'a', true);
  P.pair('flowers beside the tree', 'flower', at(25.6, 70.6, 0, 5.4), 'a', true);
  P.ring('leaves around these', 'leaf', both(around(12, 5.6, [25.6, 70.6])), { max: 3, gap: 0.06 }, i =>
    (i >> 1) % 2 ? 'leaf' : 'white',
  );
  P.field('ground', 'flower', grid(-31, 14, 31, 105, 3.6, 3.6, { stagger: true }), 0.8, 0.28, j => (j % 2 ? 'a' : 'white'));
  P.field('dots', 'circle', grid(-31, 14, 31, 105, 1.8, 1.8, { stagger: true }), 0.22, 0.2, 'white');

  // the tree: rings of leaves and flowers around a small picture
  const C = A.open('circle', undefined, 0),
    o = [0, 76.2];
  C.ring('outer leaves', 'leaf', around(24, 9.7, o), { max: 4.4, gap: 0.05 }, i => (i % 2 ? 'a' : 'ground'));
  C.ring('beads', 'circle', around(24, 13.6, o, { half: true }), { max: 0.4, gap: 0.04 }, 'white');
  C.ring('flowers', 'flower', around(12, 6.7, o), { max: 1.6, gap: 0.05 }, i => (i % 2 ? 'white' : 'e'));
  C.ring('beads between', 'circle', around(12, 8, o, { half: true }), { max: 0.5, gap: 0.05 }, 'a');
  C.one('panel', at(0, 76.2 - 4.9, 0, 9.8), picture(0));
  // the cow: a garland, spots in rows, a flower on her side
  const w = A.big.cow,
    B = A.open('cow'),
    skin = A.K.cow.out.map(p => move(w, ...p)),
    m = (x, y) => move(w, x / 100, y / 100);
  B.ring('eye', 'circle', [[m(45, 38), 0]], 0.42, 'line');
  B.one('flower', at(...m(-2, 9), 0, 2.7), 'a');
  B.ring('leaves around the flower', 'leaf', around(14, 2.85, m(-2, 9)), { max: 1.5, gap: 0.04 }, i => (i % 2 ? 'e' : 'b'));
  B.field('spots', 'circle', contour(skin, [0.75, 1.75, 2.75, 3.75], 1), 0.24, 0.06, j => ['b', 'e', 'a', 'b'][j]);
  A.enrich('flower', {
    whole: ['panel', picture(1)],
    beads: ['circle', 'd', 0.04],
    petals: ['leaf', ['e', 'b'], 0.4],
    n: 12,
    heart: 0.42,
  });
  const b = A.big.bird,
    V = A.open('bird'),
    down = A.K.bird.out.map(p => move(b, ...p));
  V.ring('eye', 'circle', [[move(b, 0.345, 0.25), 0]], 0.26, 'white');
  V.field(
    'feathers',
    'leaf',
    contour(down, [0.5, 1.6], 0.86).map(([p, g, j]) => [p, g + 40, j]),
    0.95,
    0.03,
    j => (j % 2 ? 'b' : 'leaf'),
  );
  V.field('down', 'circle', contour(down, [0.42, 1.2, 2, 2.8], 0.6), 0.15, 0.04, 'white');
  A.open('trunk').ring('dots', 'circle', along(trunk.mid.slice(2, -2), 16, 1, -0.5), 0.5, 'a');
  A.enrich('leaf', { whole: ['flower', 'white'], beads: ['circle', 'white', 0.06], heart: 0.52 });
  const x = A.big.fish,
    I = A.open('fish');
  I.ring('eye', 'circle', [[move(x, 0.36, 0.01), 90]], 0.042 * x.s, 'line');
  I.field(
    'scales',
    'scale',
    [0.24, 0.17, 0.1, 0.03, -0.04, -0.11, -0.18].flatMap((u, j) =>
      [-3, -2, -1, 0, 1, 2, 3].map(i => [move(x, u, (i + (j % 2) / 2) * 0.075), facing(x, -90), j]),
    ),
    0.073 * x.s,
    0.02,
    j => (j % 2 ? 'b' : 'e'),
  );
  A.enrich('scale', { whole: ['flower', 'white'], beads: ['circle', 'white', 0.06], heart: 0.5 });
  return { ...A.done(), title: 'Pattachitra, Odisha' };
}
