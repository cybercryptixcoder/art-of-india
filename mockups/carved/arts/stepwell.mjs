// A STEPWELL, Abhaneri, Rajasthan, seen from above. Terrace below terrace, with pairs of stairs on three sides that meet at the
// top, and on the fourth side the arches of a pavilion. At the bottom is water. In the water is the whole well.
import { HERE, art, at, both, grid } from '../../ten/kit.mjs';
import { across, mirrored, move, pick } from '../shapes.mjs';

// two flights that meet at the top, just narrow enough that stairs from above fit between stairs from below
const FOOT = 0.4635,
  stairs = {
    out: mirrored(
      [
        [
          [0, 0],
          ...Array.from({ length: 8 }, (_, i) => [
            [FOOT - i / 16, i / 16],
            [FOOT - i / 16, (i + 1) / 16],
          ]).flat(),
          [0, 0.5],
        ],
      ],
      130,
    ),
    pen: 0.01,
    root: HERE,
  };
const c = (ground, a, b, deep, d, dark, light, line, tones) => ({
  ground,
  a,
  b,
  deep,
  d,
  dark,
  light,
  line,
  ...Object.fromEntries(tones.map((t, i) => ['t' + i, t])),
});
export function design() {
  const A = art({
    first: 'square',
    relief: 0.16,
    paper: '#efe3cb',
    colours: [
      c('#8d6a3f', '#e8c48a', '#cfa468', '#4a3319', '#f8e3b8', '#2f1f0d', '#fff0cd', '#5b4121', [
        '#f0d09a',
        '#e4bd82',
        '#d5a96b',
        '#c39557',
        '#ae8147',
        '#977039',
      ]),
      c('#2f6f73', '#8fc7bd', '#5fa39d', '#123c43', '#d9efe4', '#0b2a30', '#e6fff6', '#174a50', [
        '#a9d8cc',
        '#92c8bd',
        '#7ab6ad',
        '#63a29c',
        '#4f8f8b',
        '#3f7f7d',
      ]),
      c('#a8512f', '#f0b184', '#d98a5b', '#5a2412', '#fbdcc0', '#3c160a', '#ffe9d4', '#6d2e18', [
        '#f3bd94',
        '#e8a67a',
        '#db9264',
        '#cb7e50',
        '#b86c40',
        '#a45c35',
      ]),
    ],
    kinds: {
      ...pick('square niche scale circle'),
      stairs,
      bar: {
        out: mirrored(
          [
            [
              [0, 0],
              [0.5, 0],
              [0.5, 0.6],
              [0, 0.6],
            ],
          ],
          40,
        ),
        pen: 0.03,
        root: HERE,
      },
    },
  });
  A.K.square = { ...A.K.square, pen: 0.006 };
  const Q = A.open('square', at(0, 0, 0, 100), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    glass = { fill: 'deep', cut: 1 },
    three = f => [0, 90, 270].flatMap(g => f.map(([p, deg]) => [move(at(0, 0, g), ...p), deg + g, 1])),
    four = f => [0, 90, 180, 270].flatMap(g => f.map(([p, deg]) => [move(at(0, 0, g), ...p), deg + g, 1]));
  // the wall around the top: small wells and petals
  Q.ring(
    'small wells on the wall',
    'square',
    four(Array.from({ length: 17 }, (_, i) => [[-43.8 + i * 5.475, -49.4], 0])),
    { max: 4.9, gap: 0.06 },
    next,
  );
  Q.ring('petals of the wall', 'scale', four(across(44, -43.9, 34)), { max: 2.6, gap: 0.03 }, i => ['a', 'd', 'b'][i % 3]);
  // six terraces: stairs up and stairs down, tooth in tooth; a pavilion on the fourth side
  let h = 41.2;
  const deep = 3.9;
  for (let j = 0; j < 6; j++) {
    const w = 2 * deep,
      n = Math.floor((2 * h - deep * 1.1) / w),
      x = (n * w) / 2,
      tone = 't' + j,
      name = `terrace ${j + 1}: `;
    Q.ring(name + 'beads', 'circle', four(across(h, -h - 0.25 + 0.02, Math.round((2 * h) / 1.3))), 0.36, 'd');
    Q.ring(name + 'stairs down', 'stairs', three(across(x, -h + 0.62, n)), w, tone);
    Q.ring(name + 'stairs up', 'stairs', three(across(x - deep, -h + 0.65 + deep, n - 1, 180)), w, j < 5 ? 't' + (j + 1) : 't4');
    Q.ring(
      name + 'arches',
      'niche',
      across(h - 0.6 * deep, h - 0.6 - deep, Math.round(h / 1.95)),
      { max: deep, gap: 0.1 },
      glass,
    );
    h -= deep + 1.05;
  }
  // the water, with beads around it
  Q.ring('beads of the pool', 'circle', four(across(h - 0.35, -h - 0.1, Math.round((2 * h) / 1.1))), 0.34, 'd');
  Q.one('square', at(0, 0, 0, 2 * h - 1.4), next(0));
  Q.field('drill holes', 'circle', grid(-46, -46, 46, 46, 0.8, 0.8, { stagger: true }), 0.2, 0.1, glass);

  // the stairs, step by step, and a small well in the middle
  const s = A.big.stairs,
    S = A.open('stairs'),
    up = (x, y) => move(s, x, y);
  S.one('square', at(...up(0, 0.155), 0, 0.19 * s.s), next(1));
  for (let k = 0; k < 7; k++) {
    // the bricks of one step; the lower ones leave room for the small well
    const half = FOOT - k / 16 - 0.014,
      from = k < 5 ? 0.115 : 0,
      n = Math.max(1, Math.round((half - from) / 0.056)),
      wide = (half - from) / n;
    S.ring(
      'step ' + (k + 1),
      'bar',
      Array.from({ length: n }, (_, i) => half - (i + 0.5) * wide)
        .flatMap(x => [x, -x])
        .map(x => [up(x, k / 16 + 0.018), 0, 1]),
      0.046 * s.s,
      k % 2 ? 'd' : 'b',
    );
  }
  A.enrich('niche', { whole: ['square', next(1)], beads: ['circle', 'd', 0.05], heart: 0.8 });
  A.enrich('scale', { whole: ['square', next(0)], beads: ['circle', 'd', 0.06], heart: 0.6 });
  A.enrich('circle', { whole: ['square', next(0)], heart: 0.8 });
  A.enrich('bar', { whole: ['square', next(0)], heart: 1.1 });
  return { ...A.done(), title: 'Stepwell, Abhaneri' };
}
