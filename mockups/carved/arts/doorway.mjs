// A CARVED DOORWAY, as on the temples of central and western India. The frame is a set of branches (shakhas), one inside the
// other: creeper, dancers, scroll. Rows of small shrines stand on the lintel. The door opens on the same doorway again.
import { art, at, both, contour, grid } from '../../ten/kit.mjs';
import { across, mirrored, pick, through } from '../shapes.mjs';

const H = 166,
  doorway = mirrored(
    [
      [
        [0, 0],
        [52, 0],
        [52, 6.4],
        [49, 6.4],
        [49, 10],
        [46, 10],
        [46, 121],
        [48, 121.6],
        [54, 123.4],
        [53, 127.4],
        [47.4, 128.6],
        [47.4, 134.6],
        [50, 135.4],
        [49, 138],
        [43, 138.6],
      ],
      through(
        [
          [43, 138.6, 1],
          [37, 147],
          [19, 154],
          [5, 157.4],
          [0, 166, 1],
        ],
        9,
      ),
    ].map(part => part.map(([x, y]) => [x / H, y / H])),
    210,
  );
const c = (ground, a, b, deep, d, dark, light, line) => ({ ground, a, b, deep, d, dark, light, line });
export function design() {
  const A = art({
    first: 'doorway',
    relief: 0.17,
    paper: '#e8dcc6',
    colours: [
      c('#9c4a34', '#cf7a58', '#b45f43', '#5f2519', '#eaa77e', '#38120b', '#ffd2ae', '#54210f'),
      c('#d9a066', '#a86a3a', '#efc089', '#8a4f28', '#fbdcae', '#4d2a11', '#fff0d2', '#6d3f1c'),
      c('#74382f', '#b7644c', '#924b3c', '#431a14', '#dd9574', '#270d09', '#f7c4a4', '#3c1710'),
    ],
    kinds: {
      doorway: { out: doorway, pen: 0.004 },
      ...pick('elephant lion makara goose dancer pot petal scale leaf flower circle'),
    },
  });
  const Q = A.open('doorway', at(0, 0, 0, H), 0),
    next = turn => ({ fill: 'ground', turn }),
    /** A branch of the frame, d outside the opening: up the left, across the top, down the right. out: which way it grows. */
    X = 25.6,
    Y = 88.4,
    branch = (d, step, from = 10.6) => {
      const n = Math.floor((Y + d - from) / step),
        m = Math.floor((2 * (X + d)) / step);
      return [
        ...both(Array.from({ length: n }, (_, i) => [[X + d, from + ((i + 0.5) * (Y + d - from)) / n], 90, 1])),
        ...across(X + d, Y + d, m),
      ];
    };
  // the opening, and in it the next doorway
  Q.one('doorway', at(0, 10.8, 0, 76.5), next(1));
  // the branches
  Q.ring('1 beads', 'circle', branch(0.3, 1.5), 0.6, 'd');
  Q.ring('2 leaves', 'leaf', branch(1.9, 2.5), { max: 3.5, gap: 0.05 }, ['a', 'b']);
  Q.ring('2 beads', 'circle', branch(5.4, 1.5), 0.5, 'd');
  Q.pair('3 pots', 'pot', at(X + 10.6, 10.6, 0, 7.4), 'd', true);
  Q.ring(
    '3 dancers',
    'dancer',
    [...both(Array.from({ length: 8 }, (_, i) => [[X + 11.2, 19.2 + i * 9.05], 0, 1])), ...across(33.6, Y + 6.7, 9)],
    { max: 8.1, gap: 0.08 },
    i => (i % 2 ? 'a' : 'b'),
  );
  Q.ring('3 flowers at the corners', 'flower', both([[[X + 11, Y + 6.9], 0, 1]]), { max: 3.4, gap: 0.1 }, 'd');
  const side = branch(15.4, 1.5);
  Q.ring('4 beads', 'circle', side, 0.5, 'd');
  Q.ring('4 scroll', 'petal', branch(16.7, 2.3), { max: 2.9, gap: 0.04 }, ['b', 'a', 'd']);
  // on the lintel: small shrines, then the eave, geese, and a gable with two makaras
  Q.ring('shrines on the lintel', 'doorway', across(45, Y + 20.4, 13), { max: 11.4, gap: 0.06 }, i => next(1 + (i % 2)));
  Q.ring('drops of the eave', 'petal', across(50.4, 127.2, 38, 180), { max: 4.4, gap: 0.05 }, i => (i % 2 ? 'a' : 'd'));
  Q.ring('geese', 'goose', across(46.4, 129, 18), { max: 5, gap: 0.05 }, 'a');
  Q.ring('beads under the gable', 'circle', across(46, 135.6, 60), 0.6, 'd');
  Q.one('flower', at(0, 145.6, 0, 4.6), 'd');
  Q.ring(
    'petals around it',
    'leaf',
    Array.from({ length: 16 }, (_, i) => [
      [4.9 * Math.sin((i * Math.PI) / 8), 145.6 + 4.9 * Math.cos((i * Math.PI) / 8)],
      i * 22.5,
      1,
    ]),
    { max: 3, gap: 0.05 },
    ['a', 'b'],
  );
  Q.pair('makaras', 'makara', at(19, 141.4, 0, 14.5, -1), 'a', true);
  Q.pair('lions of the gable', 'lion', at(33.4, 141, 0, 8.6, -1), 'b');
  // the threshold: elephants and lotus petals
  Q.ring('elephants of the threshold', 'elephant', across(51, 0.5, 14), { max: 7.2, gap: 0.06 }, 'a');
  Q.ring('lotus petals of the threshold', 'scale', across(48, 6.8, 34), { max: 2.7, gap: 0.03 }, i => (i % 2 ? 'd' : 'b'));
  Q.field('drill holes', 'circle', grid(-46, 1, 46, 162, 1.3, 1.3, { stagger: true }), 0.35, 0.18, { fill: 'deep', cut: 1 });

  A.enrich('elephant', {
    whole: ['doorway', next(1)],
    beads: ['circle', 'd', 0.06],
    petals: ['leaf', ['d', 'b'], 0.36],
    n: 12,
    heart: 0.5,
  });
  A.enrich('lion', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], petals: ['leaf', 'a', 0.4], n: 12, heart: 0.36 });
  A.enrich('makara', {
    whole: ['flower', 'd'],
    beads: ['circle', 'd', 0.05],
    petals: ['scale', ['b', 'd'], 0.36],
    n: 14,
    heart: 0.36,
  });
  A.enrich('goose', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], petals: ['leaf', 'b', 0.4], n: 9, heart: 0.34 });
  A.enrich('pot', {
    whole: ['doorway', next(1)],
    beads: ['circle', 'b', 0.055],
    petals: ['leaf', ['a', 'b'], 0.34],
    n: 12,
    heart: 0.5,
  });
  const s = A.big.dancer.s,
    D = A.open('dancer');
  D.field('jewels', 'circle', contour(D.out, [0.026 * s], 0.036 * s), 0.0095 * s, 0.004 * s, 'd');
  A.enrich('flower', {
    whole: ['doorway', next(1)],
    beads: ['circle', 'a', 0.05],
    petals: ['leaf', ['a', 'b'], 0.36],
    n: 12,
    heart: 0.46,
  });
  A.enrich('petal', { whole: ['doorway', next(2)], beads: ['circle', 'd', 0.06], heart: 0.62 });
  A.enrich('scale', { whole: ['flower', 'a'], beads: ['circle', 'a', 0.06], heart: 0.52 });
  A.enrich('leaf', { whole: ['flower', 'd'], beads: ['circle', 'd', 0.06], heart: 0.52 });
  A.enrich('circle', { whole: ['flower', 'a'], heart: 0.7 });
  return { ...A.done(), title: 'Carved doorway, central India' };
}
