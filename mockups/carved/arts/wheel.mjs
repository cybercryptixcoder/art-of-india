// A WHEEL OF THE SUN CHARIOT, Konark, Odisha. Eight broad spokes and eight thin ones, beads around the rim, a round medallion
// on the broadest part of every broad spoke. Every medallion is the whole wheel.
import { STOCK, around, art, at, contour } from '../../ten/kit.mjs';
import { mirrored, pick, polar, through } from '../shapes.mjs';

const c = (ground, a, b, deep, d, dark, light, line) => ({ ground, a, b, deep, d, dark, light, line });
const spoke = {
    out: mirrored(
      [
        [
          [0, 0],
          [0.062, 0],
        ],
        through(
          [
            [0.062, 0, 1],
            [0.05, 0.09],
            [0.07, 0.24],
            [0.15, 0.4],
            [0.178, 0.54],
            [0.15, 0.68],
            [0.07, 0.84],
            [0.05, 0.93],
            [0.08, 1, 1],
          ],
          7,
        ),
        [[0, 1]],
      ],
      120,
    ),
    pen: 0.008,
    root: { x: 0, y: 0, s: 1, a: 0, m: 1 },
  },
  rod = {
    out: mirrored(
      [
        [
          [0, 0],
          [0.034, 0],
        ],
        through(
          [
            [0.034, 0, 1],
            [0.022, 0.16],
            [0.022, 0.4],
            [0.05, 0.47],
            [0.022, 0.54],
            [0.024, 0.74],
            [0.03, 0.9],
            [0.05, 1, 1],
          ],
          6,
        ),
        [[0, 1]],
      ],
      110,
    ),
    pen: 0.006,
    root: { x: 0, y: 0, s: 1, a: 0, m: 1 },
  };
export function design() {
  const A = art({
    first: 'circle',
    relief: 0.17,
    paper: '#d8c7ae',
    colours: [
      c('#7b5138', '#c08f66', '#a4744f', '#4d2f20', '#deb184', '#2c1810', '#f3d2a8', '#43291b'),
      c('#a97a55', '#7f553b', '#c99a70', '#5f3c29', '#e7be92', '#351e13', '#f8dcb6', '#533322'),
      c('#8f6348', '#cda07a', '#74503a', '#533424', '#e3b98e', '#301b11', '#f5d7b0', '#4a2d1e'),
    ],
    kinds: { circle: { ...STOCK.circle, pen: 0.008 }, spoke, rod, ...pick('elephant horse petal paisley leaf') },
  });
  const O = A.open('circle', at(0, 0, 0, 50), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    ring = (what, shape, n, r, size, look, o = {}, big = -1) =>
      O.ring(
        what,
        shape,
        around(n, r, [0, 0], { face: o.out ? 0 : 180, half: !!o.half, from: o.from ?? 0 }).map(([p, g]) => [p, g, o.m ?? 1]),
        size,
        look,
        big,
      );
  // the rim: beads, a scroll, a procession, beads
  ring('beads of the rim', 'circle', 100, 49.5, 1.46, i => (i % 2 ? 'a' : 'd'));
  O.ring(
    'scroll',
    'paisley',
    around(72, 0).map((_, i) => (i % 2 ? [polar(i * 5, 42.4), i * 5, 1] : [polar(i * 5, 46), i * 5 + 180, 1])),
    { max: 3.6, gap: 0.05 },
    i => (i % 2 ? 'b' : 'a'),
  );
  ring('fine beads', 'circle', 150, 42, 0.44, 'd');
  ring('fine beads inside', 'circle', 124, 34.6, 0.44, 'd');
  ring('elephants', 'elephant', 16, 40.6, { max: 7.6, gap: 0.1 }, 'a');
  ring('horses', 'horse', 16, 40.6, { max: 7.6, gap: 0.1 }, 'd', { half: 1 });
  // the spokes
  ring('broad spokes', 'spoke', 8, 11.8, 21.6, 'a', { out: 1 }, 0);
  ring('thin spokes', 'rod', 8, 11.8, 21.6, 'd', { out: 1, half: 1 }, 0);
  const between = Array.from({ length: 16 }, (_, i) => 11.25 + i * 22.5 + (i % 2 ? 2.4 : -2.4) * -1);
  O.ring(
    'small wheels',
    'circle',
    between.map(g => [polar(g, 33.2), g + 180, 1]),
    { max: 3.2, gap: 0.12 },
    next,
  );
  O.ring(
    'leaves between the spokes',
    'leaf',
    between.map(g => [polar(g, 17.4), g, 1]),
    { max: 5.6, gap: 0.08 },
    'b',
  );
  O.ring(
    'buds at the hub',
    'leaf',
    between.map(g => [polar(g, 12.4), g, 1]),
    { max: 4, gap: 0.08 },
    'd',
  );
  // the hub
  ring('beads of the hub', 'circle', 40, 11.7, { max: 0.5, gap: 0.03 }, 'd');
  ring('hub, outer petals', 'petal', 24, 7.6, { max: 4, gap: 0.06 }, i => (i % 2 ? 'a' : 'd'), { out: 1 });
  O.one('circle', at(0, 0, 0, 7.3), next(0));
  O.field(
    'drill holes',
    'circle',
    Array.from({ length: 36 }, (_, j) =>
      around(Math.round((12.2 + j) * 5.4), 12.2 + j, [0, 0], { half: j % 2 > 0 }).map(([p]) => [p, 0, j]),
    ).flat(),
    0.3,
    0.24,
    { fill: 'deep', cut: 1 },
  );

  const k = A.big.spoke,
    S = A.open('spoke'),
    up = f => [k.x, k.y + f * k.s];
  S.one('circle', at(...up(0.54), 0, 0.142 * k.s), next(1));
  S.ring(
    'leaves above and below',
    'leaf',
    [
      [up(0.722), 0, 1],
      [up(0.358), 180, 1],
    ],
    { max: 0.17 * k.s, gap: 0.01 * k.s },
    'd',
  );
  S.field('beads', 'circle', contour(S.out, [0.02 * k.s], 0.026 * k.s), 0.0085 * k.s, 0.002 * k.s, 'd');
  const q = A.big.rod,
    R = A.open('rod');
  R.field(
    'beads',
    'circle',
    Array.from({ length: 34 }, (_, i) => [[q.x, q.y + (0.02 + i * 0.029) * q.s], 0, 0]),
    0.0115 * q.s,
    0.001 * q.s,
    'a',
  );
  A.enrich('elephant', {
    whole: ['circle', next(0)],
    beads: ['circle', 'd', 0.06],
    petals: ['petal', ['d', 'b'], 0.34],
    n: 14,
    heart: 0.46,
  });
  A.enrich('horse', { whole: ['circle', next(1)], beads: ['circle', 'b', 0.07], heart: 0.6 });
  A.enrich('petal', { whole: ['circle', next(0)], beads: ['circle', 'd', 0.06], petals: ['leaf', 'b', 0.4], n: 9, heart: 0.42 });
  A.enrich('paisley', {
    whole: ['circle', next(0)],
    beads: ['circle', 'd', 0.06],
    petals: ['leaf', 'd', 0.36],
    n: 11,
    heart: 0.42,
  });
  A.enrich('leaf', { whole: ['circle', next(1)], beads: ['circle', 'a', 0.06], heart: 0.56 });
  return { ...A.done(), title: 'Wheel of the sun, Konark' };
}
