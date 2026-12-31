// KALAMKARI, Andhra Pradesh and Telangana. Cloth drawn with a pen: a tree of life that winds upward and carries flowers of
// every kind, in madder red, indigo and ochre. The shape is the mango (buta), and every mango on the tree is the whole cloth.
import { HERE, STOCK, along, around, art, at, contour, grid, limb, move, polar } from '../kit.mjs';

export function design() {
  const c = (ground, a, b, d, e, white, line) => ({ ground, a, b, d, e, white, line });
  const M = at(0, 0, 0, 112),
    m = (x, y) => move(M, x, y),
    B = [4.6, 40.5], // the middle of the great flower
    trunk = limb(
      [
        [4.4, 72.4, 1],
        [0.6, 78.6],
        [2.8, 85.5],
        [0.4, 93],
        [2.4, 101],
      ],
      2.2,
      0.8,
      18,
    );
  const A = art({
    first: 'paisley',
    paper: '#fffaf0',
    colours: [
      c('#f4e6c8', '#a3331f', '#27477a', '#cf9130', '#6c7a37', '#fffaf0', '#33190f'),
      c('#a3331f', '#f1dcb0', '#cf9130', '#27477a', '#e8b987', '#fffaf0', '#33190f'),
      c('#27477a', '#cf9130', '#f1dcb0', '#c4553a', '#8fa9c9', '#fffaf0', '#1a1420'),
    ],
    kinds: {
      paisley: { ...STOCK.paisley, pen: 0.009 },
      trunk: { out: trunk.out, pen: 0.35, root: HERE },
      flower: { ...STOCK.flower, pen: 0.035 },
      leaf: { ...STOCK.leaf, pen: 0.035 },
      circle: { ...STOCK.circle, pen: 0.05 },
      petal: { ...STOCK.petal, pen: 0.04 },
      scale: { ...STOCK.scale, pen: 0.04 },
    },
  });
  const mango = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    P = A.open('paisley', M),
    out = A.K.paisley.out.map(p => m(...p));
  // the borders follow the cloth: petals, beads, leaves, beads
  P.field('border', 'scale', contour(out, [1], 3.5), 3.3, 0.01, (j, i) => ['a', 'd', 'b'][i % 3]);
  P.field('beads', 'circle', contour(out, [5], 1.75), 0.46, 0.1, 'a');
  P.field('border of leaves', 'leaf', contour(out, [6.3], 2.9), 3.7, 0.08, (j, i) => ['e', 'b'][i % 2]);
  // a great flower, and ring after ring around it: leaves, mangoes, flowers, small leaves, buds
  P.one('flower', at(...B, 0, 10.4), 'a', true);
  P.ring('leaves', 'leaf', around(18, 10.75, B), { max: 5.4, gap: 0.08 }, i => (i % 2 ? 'e' : 'b'));
  P.ring('mangoes', 'paisley', around(18, 14.5, B, { half: true }), { max: 8, gap: 0.08 }, mango);
  P.ring('flowers', 'flower', around(18, 18.8, B), { max: 2.5, gap: 0.08 }, i => ['d', 'a'][i % 2]);
  P.ring('small leaves', 'leaf', around(54, 24.5, B), { max: 3.2, gap: 0.05 }, i => ['e', 'b', 'd'][i % 3]);
  P.field(
    'buds',
    'flower',
    around(27, 29.4, B).map(([p]) => [p, 0, 0]),
    1.15,
    0.12,
    'a',
  );
  // from it the vine climbs into the tip
  P.one('trunk', HERE, 'e', true);
  const stalks = [...along(trunk.right.slice(6), 5, 1, 0.25, 0.6), ...along(trunk.left.slice(6), 5, -1, 0.25, 0.6)],
    s = P.ring('leaves of the vine', 'leaf', stalks, { max: 6, gap: 0.08 }, i => (i % 2 ? 'b' : 'e'))[0].T.s;
  P.field(
    'flowers of the vine',
    'flower',
    stalks.map(([p, g]) => [polar(g, s + 0.4, p), 0, 0]),
    1.3,
    0.08,
    (_, i) => (i % 2 ? 'a' : 'd'),
  );
  P.field('inner beads', 'circle', contour(out, [11.4], 1.75), 0.46, 0.1, 'd');
  P.field('ground', 'flower', grid(-44, 0, 54, 124, 4, 4, { stagger: true }), 0.95, 0.3, j => (j % 2 ? 'd' : 'b'));
  P.field('flecks', 'circle', grid(-44, 0, 54, 124, 2, 2, { stagger: true }), 0.26, 0.32, j => (j % 2 ? 'a' : 'd'));

  A.enrich('flower', {
    whole: ['paisley', mango(1)],
    beads: ['circle', 'white', 0.035],
    petals: ['petal', ['white', 'd'], 0.42],
    n: 14,
    heart: 0.4,
  });
  A.open('trunk').ring('dots', 'circle', along(trunk.mid.slice(3, -14), 30, 1, -0.22), 0.22, 'white');
  A.enrich('leaf', { whole: ['paisley', mango(1)], beads: ['circle', 'white', 0.06], heart: 0.56 });
  A.enrich('scale', { whole: ['flower', 'white'], beads: ['circle', 'white', 0.06], heart: 0.52 });
  A.enrich('petal', { whole: ['paisley', mango(0)], beads: ['circle', 'a', 0.06], heart: 0.56 });
  A.enrich('circle', { whole: ['flower', 'd'], heart: 0.7 });
  return { ...A.done(), title: 'Kalamkari, Andhra Pradesh' };
}
