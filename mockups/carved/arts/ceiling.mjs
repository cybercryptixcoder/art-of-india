// A MARBLE CEILING, Dilwara, Mount Abu. Ring upon ring of white marble, each reaching further in than the last: processions,
// dancers, petals, and a lotus that hangs from the middle. Every round boss is the whole ceiling.
import { STOCK, around, art, at, contour } from '../../ten/kit.mjs';
import { pick } from '../shapes.mjs';

const c = (ground, a, b, deep, d, dark, light, line) => ({ ground, a, b, deep, d, dark, light, line });
export function design() {
  const A = art({
    first: 'circle',
    relief: 0.17,
    paper: '#3c4654',
    colours: [
      c('#cfd4d8', '#eceef0', '#dde1e4', '#95a0ac', '#fbfaf6', '#5f6c7b', '#ffffff', '#8995a2'),
      c('#e4ddcf', '#f6f1e6', '#ece5d7', '#b3a893', '#fffdf7', '#7a6f5c', '#ffffff', '#a0947f'),
      c('#b7c1ca', '#e2e7eb', '#cbd3da', '#7f8d9c', '#f4f6f7', '#4f5d6d', '#ffffff', '#75838f'),
    ],
    kinds: { circle: { ...STOCK.circle, pen: 0.008 }, ...pick('elephant goose dancer niche petal scale leaf') },
  });
  const O = A.open('circle', at(0, 0, 0, 50), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    ring = (what, shape, n, r, size, look, o = {}) =>
      O.ring(
        what,
        shape,
        around(n, r, [0, 0], { face: o.out ? 0 : 180, half: !!o.half }).map(([p, g]) => [p, g, o.m ?? 1]),
        size,
        look,
      );
  ring('1 petals of the rim', 'scale', 100, 49.5, 3.05, i => (i % 2 ? 'a' : 'b'));
  ring('1 beads', 'circle', 160, 46.8, 0.52, 'd');
  ring('2 bosses', 'circle', 44, 45.5, 2.92, next);
  ring('2 buds between them, outside', 'leaf', 44, 45.6, { max: 2, gap: 0.05 }, 'd', { half: 1 });
  ring('2 buds between them, inside', 'leaf', 44, 39.7, { max: 2, gap: 0.05 }, 'd', { half: 1, out: 1 });
  ring('3 beads', 'circle', 130, 39.4, 0.5, 'd');
  ring('3 elephants', 'elephant', 32, 38.1, { max: 6.6, gap: 0.08 }, 'a');
  ring('4 beads', 'circle', 112, 32.6, 0.5, 'd');
  ring('4 dancers', 'dancer', 20, 31.3, 9.6, 'a');
  ring('4 niches between them', 'niche', 20, 31.3, { max: 8, gap: 0.1 }, { fill: 'deep', cut: 1 }, { half: 1 });
  ring('5 beads', 'circle', 76, 21, 0.5, 'd');
  ring('5 geese', 'goose', 24, 19.8, { max: 4.6, gap: 0.06 }, 'a');
  ring('6 beads', 'circle', 60, 15.9, 0.44, 'd');
  ring('6 lotus, outer petals', 'petal', 20, 9.7, { max: 6, gap: 0.06 }, i => (i % 2 ? 'a' : 'd'), { out: 1 });
  ring('6 lotus, inner petals', 'petal', 14, 5.3, { max: 4.6, gap: 0.05 }, i => (i % 2 ? 'd' : 'b'), { out: 1 });
  O.one('circle', at(0, 0, 0, 5), next(0));
  O.field(
    'drill holes',
    'circle',
    [
      48.9, 44.8, 43.7, 40.9, 40.2, 37.2, 36.1, 35, 33.9, 33.1, 30, 28.8, 27.6, 26.4, 25.2, 24, 22.9, 21.9, 19.2, 18, 16.8, 15,
      14.2,
    ].flatMap((r, j) => around(Math.round(r * 5), r, [0, 0], { half: j % 2 > 0 }).map(([p]) => [p, 0, j])),
    0.36,
    0.2,
    { fill: 'deep', cut: 1 },
  );

  A.enrich('elephant', {
    whole: ['circle', next(0)],
    beads: ['circle', 'd', 0.06],
    petals: ['petal', ['d', 'b'], 0.34],
    n: 14,
    heart: 0.46,
  });
  A.enrich('goose', { whole: ['circle', next(1)], beads: ['circle', 'd', 0.06], petals: ['leaf', 'b', 0.4], n: 10, heart: 0.4 });
  const s = A.big.dancer.s,
    D = A.open('dancer');
  D.field('jewels', 'circle', contour(D.out, [0.026 * s], 0.036 * s), 0.0095 * s, 0.004 * s, 'd');
  A.enrich('niche', { whole: ['dancer', 'a'], beads: ['circle', 'd', 0.05], heart: 0.9 });
  A.enrich('petal', {
    whole: ['circle', next(0)],
    beads: ['circle', 'd', 0.055],
    petals: ['leaf', 'b', 0.4],
    n: 10,
    heart: 0.42,
  });
  A.enrich('scale', { whole: ['circle', next(1)], beads: ['circle', 'd', 0.06], heart: 0.52 });
  A.enrich('leaf', { whole: ['circle', next(0)], heart: 0.6 });
  return { ...A.done(), title: 'Marble ceiling, Dilwara' };
}
