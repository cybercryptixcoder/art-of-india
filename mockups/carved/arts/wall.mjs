// A HOYSALA TEMPLE WALL, Halebidu, Karnataka. Eight friezes, one above the other, always in the same order: elephants, lions,
// a scroll, horses, a scroll, stories, makaras, geese. Above them figures between turned pillars, then an eave and a tower.
// The builders made walls out of small shrines. Here each small shrine is the whole wall.
import { art, at, both, contour, grid } from '../../ten/kit.mjs';
import { across, mirrored, pick, scroll, through } from '../shapes.mjs';

const H = 183,
  shrine = mirrored(
    [
      [
        [0, 0],
        [50, 0],
        [50, 5],
        [47, 5],
        [47, 9.2],
        [46, 9.2],
        [46, 57.4],
        [44, 57.4],
        [44, 104],
        [46, 104.6],
        [52, 106],
        [50.5, 109.5],
        [40, 113],
      ],
      [
        [37, 113],
        [37, 126],
        [39, 126.6],
        [38, 129.6],
        [29.5, 130],
      ],
      [
        [29, 130],
        [29, 141],
        [31, 141.6],
        [30, 144.6],
        [21.5, 145],
      ],
      [
        [21, 145],
        [21, 154],
        [22.6, 154.6],
        [21.6, 157],
      ],
      through(
        [
          [13, 157, 1],
          [16.5, 161],
          [14.5, 166.5],
          [8, 170],
          [3.4, 171.6, 1],
        ],
        8,
      ),
      through(
        [
          [3.4, 171.6, 1],
          [4.4, 174.6],
          [1.7, 178],
          [0, 183, 1],
        ],
        6,
      ),
    ].map(part => part.map(([x, y]) => [x / H, y / H])),
    230,
  );
const c = (ground, a, b, deep, d, dark, light, line) => ({ ground, a, b, deep, d, dark, light, line });
export function design() {
  const A = art({
    first: 'shrine',
    relief: 0.17,
    paper: '#d9cfb9',
    colours: [
      c('#6f6a58', '#a59c80', '#8b846b', '#4a4739', '#c9bd98', '#26241b', '#e6dcba', '#38352a'),
      c('#9a9074', '#776f58', '#b9ae8d', '#5a5442', '#d8cca6', '#312d21', '#f1e8c9', '#453f30'),
      c('#857d66', '#b3a888', '#6a6350', '#4c4738', '#cfc39d', '#2a271d', '#ece2c1', '#3d392c'),
    ],
    kinds: {
      shrine: { out: shrine, pen: 0.0035 },
      ...pick('elephant lion horse makara goose dancer pillar paisley petal scale flower leaf circle'),
    },
  });
  const Q = A.open('shrine', at(0, 0, 0, H), 0),
    next = turn => ({ fill: 'ground', turn }),
    beads = (y, x, n, r = 0.34) => Q.ring('beads at ' + y, 'circle', across(x, y, n), r, 'd');
  // the plinth
  Q.ring('lotus course', 'scale', across(49, 0.6, 34), 2.8, i => (i % 2 ? 'a' : 'b'));
  beads(3.4, 48.6, 92, 0.42);
  Q.ring('flowers of the plinth', 'flower', across(46, 5.6, 28), 1.5, ['a', 'd']);
  // the eight friezes
  Q.ring('1 elephants', 'elephant', across(45.2, 9.8, 9), 8.4, 'a');
  beads(16.9, 45.2, 100);
  Q.ring('2 lions', 'lion', across(45.2, 18, 13), 6.3, 'a');
  beads(23.9, 45.2, 100);
  Q.ring('3 scroll', 'paisley', scroll(45.2, 24.9, 28.2, 34), 2.85, i => (i % 2 ? 'b' : 'a'));
  beads(28.7, 45.2, 100);
  Q.ring('4 horses', 'horse', across(45.2, 29.8, 13), 6.1, 'a');
  beads(35.3, 45.2, 100);
  Q.ring('5 scroll', 'paisley', scroll(45.2, 36.3, 39.6, 34), 2.85, i => (i % 2 ? 'a' : 'b'));
  beads(40.1, 45.2, 100);
  Q.ring('6 pillars of the stories', 'pillar', across(45.2 - 45.2 / 14, 41.1, 13), { max: 6.4, gap: 0.05 }, 'b');
  Q.ring('6 dancers of the stories', 'dancer', across(45.2, 41.1, 14), { max: 6.2, gap: 0.05 }, 'a');
  beads(48, 45.2, 100);
  Q.ring('7 makaras', 'makara', across(45.2, 49, 14), { max: 5.4, gap: 0.05 }, 'a');
  beads(53.2, 44.6, 98);
  Q.ring('8 geese', 'goose', across(45.2, 54.2, 22), { max: 4.1, gap: 0.04 }, 'd');
  // the wall: a shrine in the middle, pillars, dancers, and small shrines, on two floors
  Q.one('shrine', at(0, 58, 0, 41.5), next(1));
  Q.ring('row over the shrine', 'scale', across(11, 100.2, 7), { max: 3, gap: 0.03 }, ['a', 'd']);
  for (const [j, y] of [58, 81.2].entries()) {
    Q.pair('pillars, floor ' + (j + 1), 'pillar', at(15.6, y, 0, 22.4), 'b', !j);
    Q.pair('dancers, floor ' + (j + 1), 'dancer', at(j ? 25.2 : 26.6, y, 0, 17.4, j ? -1 : 1), 'a', !j);
    Q.ring(
      'leaves over them, floor ' + (j + 1),
      'leaf',
      both([-3, -1, 1, 3].map(i => [[25.8 + i * 1.35, y + 18.6], i * 9, 1])),
      { max: 4, gap: 0.04 },
      'd',
    );
    Q.pair('shrines, floor ' + (j + 1), 'shrine', at(37.8, y, 0, 21), next(2 - j));
  }
  // the eave and the tower
  Q.ring('drops of the eave', 'petal', across(48.6, 109.3, 38, 180), { max: 4, gap: 0.05 }, i => (i % 2 ? 'a' : 'd'));
  beads(110, 45, 60, 0.4);
  const tier = (j, y, x, n, s) => {
    Q.ring('shrines of tier ' + j, 'shrine', across(x, y + 0.3, n), s, i => next(1 + (i % 2)));
    Q.ring('cornice of tier ' + j, 'scale', across(x + 0.7, y + s + 1.45, Math.round((2 * x) / 2.7)), 2.55, i =>
      i % 2 ? 'a' : 'd',
    );
  };
  tier(1, 113, 36.4, 11, 11.5);
  tier(2, 130, 28.4, 10, 9.8);
  tier(3, 145, 20.4, 8, 8.1);
  Q.ring('dome, lower petals', 'petal', across(12.4, 157.7, 7), { max: 6, gap: 0.05 }, i => (i % 2 ? 'a' : 'd'));
  Q.ring('dome, upper petals', 'petal', across(9.6, 163.4, 6), { max: 5, gap: 0.05 }, i => (i % 2 ? 'd' : 'b'));
  // what is left is drilled
  Q.field('drill holes', 'circle', grid(-46, 9, 46, 170, 1.24, 1.24, { stagger: true }), 0.33, 0.17, { fill: 'deep', cut: 1 });

  A.enrich('elephant', {
    whole: ['shrine', next(1)],
    beads: ['circle', 'd', 0.055],
    petals: ['leaf', ['d', 'b'], 0.36],
    n: 12,
    heart: 0.5,
  });
  A.enrich('lion', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], petals: ['leaf', 'b', 0.4], n: 12, heart: 0.36 });
  A.enrich('horse', { whole: ['shrine', next(2)], beads: ['circle', 'd', 0.06], heart: 0.62 });
  A.enrich('makara', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], petals: ['scale', 'b', 0.36], n: 10, heart: 0.36 });
  A.enrich('goose', { whole: ['flower', 'a'], beads: ['circle', 'a', 0.06], petals: ['leaf', 'b', 0.4], n: 9, heart: 0.34 });
  const s = A.big.dancer.s,
    D = A.open('dancer');
  D.field('jewels', 'circle', contour(D.out, [0.026 * s], 0.036 * s), 0.0095 * s, 0.004 * s, 'd');
  const p = A.big.pillar,
    I = A.open('pillar');
  I.one('shrine', at(p.x, p.y + 0.085 * p.s, 0, 0.1 * p.s), next(1));
  I.ring(
    'leaves of the foot',
    'petal',
    [-1, 0, 1].map(i => [[p.x + i * 0.031 * p.s, p.y + 0.262 * p.s], 0, 1]),
    { max: 0.06 * p.s, gap: 0.005 },
    'd',
  );
  for (const h of [0.45, 0.71])
    I.ring(
      'ring at ' + h,
      'circle',
      [-2, -1, 0, 1, 2].map(i => [[p.x + i * 0.034 * p.s, p.y + (h - 0.012) * p.s], 0, 1]),
      0.0135 * p.s,
      'd',
    );
  I.ring(
    'petals of the head',
    'petal',
    [-3, -2, -1, 0, 1, 2, 3].map(i => [[p.x + i * 0.032 * p.s, p.y + 0.905 * p.s], 0, 1]),
    { max: 0.08 * p.s, gap: 0.01 },
    ['d', 'a'],
  );
  A.enrich('flower', { whole: ['shrine', next(1)], beads: ['circle', 'd', 0.05], heart: 0.6 });
  A.enrich('paisley', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], heart: 0.5 });
  A.enrich('petal', { whole: ['shrine', next(2)], beads: ['circle', 'd', 0.06], heart: 0.62 });
  A.enrich('scale', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], heart: 0.52 });
  A.enrich('leaf', { whole: ['flower', 'a'], heart: 0.56 });
  A.enrich('circle', { whole: ['flower', 'a'], heart: 0.7 });
  return { ...A.done(), title: 'Temple wall, Halebidu' };
}
