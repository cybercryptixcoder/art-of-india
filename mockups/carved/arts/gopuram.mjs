// A GOPURAM, Tamil Nadu. A gate that is a tower: storey upon storey of painted plaster, every storey a row of small shrines
// with figures between them, a doorway in the middle of each, and a barrel roof with a row of pots. The small shrines are
// the whole tower.
import { STOCK, art, at, both, contour, grid } from '../../ten/kit.mjs';
import { across, mirrored, pick, through } from '../shapes.mjs';

const TIERS = Array.from({ length: 7 }, (_, i) => ({ h: 13 - i * 0.62, x: 38.6 - i * 2.75 }));
let y = 30;
for (const t of TIERS) (t.y = y), (y += t.h);
const TOP = y,
  H = TOP + 27,
  tower = mirrored(
    [
      [
        [0, 0],
        [45, 0],
        [45, 4.4],
        [42, 4.4],
        [42, 25],
        [44.4, 25.6],
        [43.6, 29.4],
        [38.6, 30],
      ],
      ...TIERS.map(({ y, h, x }, i) => [
        [x, y],
        [x, y + h - 3.4],
        [x + 1.7, y + h - 3],
        [x + 1, y + h - 0.3],
        [TIERS[i + 1]?.x ?? 18, y + h],
      ]),
      [
        [18, TOP],
        [18, TOP + 2.4],
      ],
      through(
        [
          [18, TOP + 2.4, 1],
          [24, TOP + 5],
          [24.4, TOP + 11],
          [19, TOP + 17.4],
          [12.4, TOP + 19.4, 1],
        ],
        8,
      ),
      through(
        [
          [12.4, TOP + 19.4, 1],
          [12.6, TOP + 21],
          [11, TOP + 22.6],
          [10.4, TOP + 25.4, 1],
          [9.8, TOP + 22.6],
          [8.2, TOP + 21],
          [8.4, TOP + 19.8, 1],
        ],
        4,
      ),
      through(
        [
          [1.9, TOP + 20, 1],
          [2.3, TOP + 21.8],
          [0.6, TOP + 23.6],
          [0, TOP + 27, 1],
        ],
        4,
      ),
    ].map(part => part.map(([x, y]) => [x / H, y / H])),
    260,
  );
const c = (ground, a, b, deep, d, e, dark, light, line) => ({ ground, a, b, deep, d, e, dark, light, line });
export function design() {
  const A = art({
    first: 'tower',
    relief: 0.15,
    paper: '#d6e6ee',
    colours: [
      c('#2f8f9d', '#f4c95d', '#e8785a', '#164b5c', '#fdf3dc', '#f2a7a0', '#0d3440', '#fffbe9', '#123c49'),
      c('#e8785a', '#fdf3dc', '#2f8f9d', '#8b2f24', '#f4c95d', '#bfe0da', '#5a1d15', '#fff0df', '#6b241b'),
      c('#f4c95d', '#2b6ca3', '#d2553f', '#a8701a', '#fffaf0', '#8ed0c3', '#6d4710', '#fffbe0', '#7a4f12'),
      c('#3b5fa0', '#f7d889', '#ef9a86', '#1b2f58', '#fdf3dc', '#7fc6bd', '#111f3e', '#f3f0ff', '#182a4f'),
    ],
    kinds: {
      tower: { out: tower, pen: 0.0035 },
      ...pick('elephant lion dancer niche pillar petal scale leaf flower circle'),
      diamond: { ...STOCK.diamond, pen: 0.03 },
    },
  });
  const Q = A.open('tower', at(0, 0, 0, H), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 3) }),
    door = { fill: 'deep', cut: 1 },
    W = 45 / H, // half the width of a tower of size 1
    beads = (y, x, n, r = 0.36) => Q.ring('beads at ' + y.toFixed(1), 'circle', across(x, y, n), r, 'd');
  // the stone gate
  Q.ring('elephants of the plinth', 'elephant', across(44.4, 0.4, 18), { max: 5, gap: 0.05 }, 'd');
  Q.one('niche', at(0, 4.9, 0, 19.6), door, true);
  Q.pair('pillars of the gate', 'pillar', at(10.6, 4.9, 0, 19.6), 'a', true);
  Q.pair('towers of the gate', 'tower', at(19.6, 4.9, 0, 19.6), next(0));
  Q.pair('second pillars', 'pillar', at(28.6, 4.9, 0, 19.6), 'a');
  Q.pair('dancers of the gate', 'dancer', at(37.4, 5, 0, 13.4), 'e', true);
  Q.ring('flowers over them', 'flower', both([[[37, 19.4], 0, 1]]), { max: 2.4, gap: 0.1 }, 'a');
  Q.ring('eave of the gate', 'petal', across(41.8, 29, 34, 180), { max: 3.4, gap: 0.05 }, ['a', 'b', 'd']);
  // seven storeys
  TIERS.forEach(({ y, h, x }, t) => {
    const wall = h - 3.9,
      k = [4, 4, 4, 3, 3, 3, 3][t],
      side = 0.34 * wall + 0.5,
      w = (x - 0.6 - side) / k,
      s = Math.min(wall, (w * 0.55) / (2 * W)),
      name = `storey ${t + 1}: `;
    Q.one('niche', at(0, y + 0.35, 0, wall), door);
    Q.ring(name + 'towers', 'tower', both(Array.from({ length: k }, (_, i) => [[side + (i + 0.71) * w, y + 0.35], 0, 1])), s, i =>
      next((i >> 1) + t),
    );
    Q.ring(
      name + 'dancers',
      'dancer',
      both(Array.from({ length: k }, (_, i) => [[side + (i + 0.225) * w, y + 0.35], 0, i % 2 ? -1 : 1])),
      { max: Math.min(wall * 0.95, w * 0.74), gap: 0.05 },
      i => ['e', 'a', 'd'][((i >> 1) + t) % 3],
    );
    Q.ring(
      name + 'cornice',
      'scale',
      across(x + 0.7, y + h - 2.9, Math.round((2 * x) / 2.5)),
      { max: 2.6, gap: 0.03 },
      i => ['a', 'b', 'd'][(i + t) % 3],
    );
  });
  // the barrel roof
  Q.ring('neck', 'petal', across(17.4, TOP + 0.3, 16), { max: 2.4, gap: 0.04 }, ['a', 'd']);
  Q.one('flower', at(0, TOP + 11.4, 0, 4.4), 'a', true);
  Q.ring(
    'leaves around it',
    'leaf',
    Array.from({ length: 18 }, (_, i) => [
      [4.7 * Math.sin((i * Math.PI) / 9), TOP + 11.4 + 4.7 * Math.cos((i * Math.PI) / 9)],
      i * 20,
      1,
    ]),
    { max: 2.6, gap: 0.05 },
    ['b', 'd', 'e'],
  );
  Q.pair('lions of the roof', 'lion', at(14.8, TOP + 7.4, 0, 9.4, -1), 'd', true);
  beads(TOP + 3.3, 19.4, 34, 0.4);
  Q.field('ground', 'diamond', grid(-46, 5, 46, H - 8, 1.7, 2.1, { stagger: true }), 1.35, 0.1, j => (j % 2 ? 'deep' : 'e'));

  A.enrich('niche', { whole: ['tower', next(0)], beads: ['circle', 'd', 0.05], heart: 0.98 });
  const p = A.big.pillar,
    I = A.open('pillar');
  I.one('tower', at(p.x, p.y + 0.085 * p.s, 0, 0.1 * p.s), next(0));
  for (const h of [0.45, 0.71])
    I.ring(
      'ring at ' + h,
      'circle',
      [-2, -1, 0, 1, 2].map(i => [[p.x + i * 0.034 * p.s, p.y + (h - 0.012) * p.s], 0, 1]),
      0.0135 * p.s,
      'b',
    );
  I.ring(
    'petals of the head',
    'petal',
    [-3, -2, -1, 0, 1, 2, 3].map(i => [[p.x + i * 0.032 * p.s, p.y + 0.905 * p.s], 0, 1]),
    { max: 0.08 * p.s, gap: 0.01 },
    ['b', 'd'],
  );
  const s = A.big.dancer.s,
    D = A.open('dancer');
  D.field('jewels', 'circle', contour(D.out, [0.026 * s], 0.036 * s), 0.0095 * s, 0.004 * s, j => 'b');
  A.enrich('elephant', { whole: ['tower', next(1)], beads: ['circle', 'b', 0.06], heart: 0.7 });
  A.enrich('lion', {
    whole: ['flower', 'a'],
    beads: ['circle', 'b', 0.06],
    petals: ['leaf', ['b', 'ground'], 0.4],
    n: 12,
    heart: 0.36,
  });
  A.enrich('flower', {
    whole: ['tower', next(0)],
    beads: ['circle', 'd', 0.045],
    petals: ['petal', ['b', 'd'], 0.38],
    n: 14,
    heart: 0.46,
  });
  A.enrich('petal', { whole: ['tower', next(1)], beads: ['circle', 'd', 0.06], heart: 0.62 });
  A.enrich('scale', { whole: ['flower', 'e'], beads: ['circle', 'd', 0.06], heart: 0.52 });
  A.enrich('leaf', { whole: ['flower', 'a'], beads: ['circle', 'a', 0.06], heart: 0.52 });
  A.enrich('circle', { whole: ['flower', 'b'], heart: 0.7 });
  A.enrich('diamond', { whole: ['flower', 'a'], heart: 0.55 });
  return { ...A.done(), title: 'Gopuram, Tamil Nadu' };
}
