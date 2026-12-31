// LIPPAN, Kutch. Lines of white clay raised on the wall of a round house, set with small mirrors that catch the light.
// A mirror shows the room it hangs in. So here each round mirror holds the whole disc.
import { STOCK, art, around, at, polar } from '../kit.mjs';

export function design() {
  const base = { light: '#ffffff', dark: '#ab9a80', line: '#c7b89f' };
  const A = art({
    first: 'circle',
    relief: 0.05,
    paper: '#d9cbb3',
    colours: [
      { ...base, ground: '#efe6d5', clay: '#fdf9f0', mirror: '#a9c6d6', deep: '#e0d2ba', gold: '#dba94f', red: '#c04f33' },
      {
        ...base,
        ground: '#cfe0e8',
        clay: '#f6fafb',
        mirror: '#739cb3',
        deep: '#a9c4d1',
        gold: '#dba94f',
        red: '#c04f33',
        dark: '#6f8996',
        line: '#9db4c0',
      },
    ],
    kinds: {
      circle: { ...STOCK.circle, pen: 0.016 },
      diamond: { ...STOCK.diamond, pen: 0.03 },
      triangle: { ...STOCK.triangle, pen: 0.03 },
      petal: { ...STOCK.petal, pen: 0.03 },
      drop: { ...STOCK.drop, pen: 0.03 },
      leaf: { ...STOCK.leaf, pen: 0.03 },
      flower: { ...STOCK.flower, pen: 0.025 },
    },
  });
  const mirror = { fill: 'mirror', turn: 1 },
    O = A.open('circle', at(0, 0, 0, 50), 0),
    ring = (what, shape, n, r, max, look, o = {}) =>
      O.ring(what, shape, around(n, r, [0, 0], { face: o.in ? 180 : 0, half: !!o.half }), { max, gap: o.gap ?? 0.07 }, look);
  // from the rim inwards, ring after ring
  ring('rim of mirrors', 'circle', 72, 49.2, 2, mirror, { in: 1 });
  ring('teeth pointing in', 'triangle', 72, 44.9, 3.6, ['clay', 'gold'], { in: 1 });
  ring('teeth pointing out', 'triangle', 72, 40.9, 3.2, 'red', { half: 1 });
  ring('beads', 'circle', 108, 40.5, 0.8, 'clay', { in: 1 });
  ring('large mirrors', 'circle', 20, 38.6, 4.4, mirror, { in: 1 });
  ring('diamonds between the mirrors', 'diamond', 20, 38.5, 5.4, 'gold', { in: 1, half: 1 });
  ring('leaves under the mirrors', 'leaf', 40, 29.3, 4.2, ['red', 'clay'], { in: 1, half: 1 });
  ring('small mirrors', 'circle', 40, 24.8, 1.3, mirror, { in: 1 });
  ring('drops', 'drop', 20, 14.9, 7.4, ['clay', 'gold'], { half: 1 });
  O.one('flower', at(0, 0, 0, 10.4), 'deep', true);
  ring('petals', 'petal', 20, 10.7, 6, ['red', 'clay']);

  const F = A.open('flower');
  F.ring('rim', 'circle', around(48, 6.9), 0.26, 'clay');
  F.ring('outer leaves', 'leaf', around(16, 4.9), { max: 2, gap: 0.04 }, ['red', 'gold']);
  F.ring('mirrors in the lobes', 'circle', around(8, 7.5), { max: 1.1, gap: 0.04 }, mirror);
  F.ring('petals', 'petal', around(8, 2.7), { max: 2.6, gap: 0.04 }, ['clay', 'gold']);
  F.one('circle', at(0, 0, 0, 2.4), mirror);
  A.enrich('petal', { whole: ['circle', mirror], beads: ['circle', 'clay', 0.06], heart: 0.46 });
  A.enrich('leaf', { whole: ['circle', mirror], beads: ['circle', 'gold', 0.06], heart: 0.46 });
  A.enrich('drop', {
    whole: ['circle', mirror],
    beads: ['circle', 'red', 0.055],
    petals: ['triangle', 'red', 0.3],
    n: 10,
    heart: 0.42,
  });
  A.enrich('diamond', { whole: ['circle', mirror], beads: ['circle', 'clay', 0.06], heart: 0.52 });
  A.enrich('triangle', { whole: ['circle', mirror], beads: ['circle', 'red', 0.06], heart: 0.52 });
  return { ...A.done(), title: 'Lippan, Kutch' };
}
