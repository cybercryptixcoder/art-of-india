// A STONE WINDOW (jali), Ahmedabad, Gujarat. A tree cut out of one slab, with branches that curl over the whole arch, so that
// the evening light comes in between the leaves. Every flower on the tree has the whole window in it.
import { HERE, along, around, art, at, both, contour, grid, limb } from '../../ten/kit.mjs';
import { across, mirrored, pick, polar, through } from '../shapes.mjs';

const H = 92,
  arch = mirrored(
    [
      [
        [0, 0],
        [62, 0],
        [62, 34],
      ],
      through(
        [
          [62, 34, 1],
          [57, 55],
          [41, 72],
          [18, 83],
          [5, 87],
          [0, 92, 1],
        ],
        12,
      ),
    ].map(part => part.map(([x, y]) => [x / H, y / H])),
    190,
  );
/** A branch that leaves the trunk at height y, runs under the circle (c, r) and curls up inside it. */
const curl = (y, c, r, turns, way = []) =>
  limb(
    [
      [1.5, y, 1],
      ...way,
      ...Array.from({ length: Math.round(turns * 9) }, (_, i) => polar(180 - i * 40, r * (1 - (0.66 * i) / (turns * 9 - 1)), c)),
    ],
    1.5,
    0.62,
    6,
  );
const trunk = limb(
    [
      [0, 9.4, 1],
      [0, 30],
      [0, 52],
      [0, 70],
    ],
    2.5,
    1,
    14,
  ),
  BRANCHES = {
    b1: { ...curl(13, [17, 24.4], 9.6, 1.5), eye: [17, 24.4] },
    b2: {
      ...curl(9.9, [41, 21.6], 10.4, 1.55, [
        [14, 11],
        [28, 11],
      ]),
      eye: [41, 21.6],
    },
    b3: { ...curl(37, [14.6, 48.4], 8.8, 1.5), eye: [14.6, 48.4] },
    b4: {
      ...curl(33.2, [37.4, 45.4], 9.2, 1.5, [
        [12, 36.8],
        [24, 36.2],
      ]),
      eye: [37.4, 45.4],
    },
    b5: { ...curl(59.6, [12.6, 68.4], 6.6, 1.4), eye: [12.6, 68.4] },
  };
const c = (ground, stone, b, d, dark, light, line) => ({ ground, stone, b, d, dark, light, line });
export function design() {
  const A = art({
    first: 'window',
    relief: 0.15,
    paper: '#d9b98a',
    colours: [
      c('#1c2c4c', '#e2bd85', '#c99c60', '#f7e2b8', '#0a1226', '#fff2d3', '#7a5226'),
      c('#f0a94a', '#7a3d1c', '#96532a', '#5a2a12', '#a3611c', '#ffd98f', '#4a200c'),
      c('#3d5f86', '#f1d6a6', '#d9b073', '#fdf0d2', '#182c48', '#fff6e0', '#80592c'),
    ],
    kinds: {
      window: { out: arch, pen: 0.012, root: HERE },
      trunk: { out: trunk.out, pen: 0.12, root: HERE },
      ...Object.fromEntries(Object.entries(BRANCHES).map(([k, l]) => [k, { out: l.out, pen: 0.12, root: HERE }])),
      ...pick('leaf petal scale flower circle'),
    },
  });
  const Q = A.open('window', at(0, 0, 0, H), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    out = A.K.window.out.map(([x, y]) => [x * H, y * H]),
    // rows along the arch, the same on the left as on the right
    over = ([lift, step, low, off = 0.5]) => {
      const half = contour(out, [lift], step)
        .filter(([p]) => p[1] > low && p[0] > step * off)
        .sort((p, q) => q[0][1] - p[0][1]);
      return both(half.map(([p, g], i) => [p, g, i])).map(([p, g], i) => [p, g, i >> 1]);
    };
  // the frame: petals, beads, small windows along the sill, a lattice of diamonds
  Q.field('petals of the frame', 'scale', over([0.9, 3.05, 1.2, 0.8]), 2.9, 0.02, j => ['stone', 'b', 'd'][j % 3]);
  Q.field('beads of the frame', 'circle', over([4.05, 1.32, 8.4]), 0.54, 0.05, 'd');
  Q.field('leaves of the frame', 'leaf', over([5.42, 2.15, 9.4]), 2.6, 0.04, j => (j % 2 ? 'b' : 'stone'));
  Q.ring('small windows on the sill', 'window', across(57.6, 0.9, 13), { max: 6.4, gap: 0.05 }, next);
  Q.ring('beads over the sill', 'circle', across(55, 7.8, 84), 0.5, 'd');
  // the tree
  Q.one('trunk', HERE, 'stone', true);
  for (const k in BRANCHES) Q.pair(k, k, HERE, 'stone', true);
  const eyes = Object.values(BRANCHES).map(b => b.eye);
  Q.ring('flowers in the curls', 'flower', both(eyes.map(([x, y]) => [[x, y - 2], 0, 1])), { max: 2.2, gap: 0.12 }, 'd');
  Q.one('flower', at(0, 75, 0, 3.2), 'd', true);
  Q.ring(
    'leaves of the crown',
    'leaf',
    around(13, 3.5, [0, 75], { from: 0 }).filter(([, g]) => Math.abs(g - 180) > 24),
    { max: 3.6, gap: 0.06 },
    'stone',
  );
  // leaves on both sides of every branch: large ones first, then small ones, then buds
  const sides = (step, lift, shift) =>
    Object.values(BRANCHES)
      .flatMap(b =>
        [b.right, b.left].flatMap((e, j) => {
          const long = e.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - e[i - 1][0], p[1] - e[i - 1][1]) : 0), 0);
          return both(along(e, Math.round(long / step), j ? -1 : 1, lift, shift).map(([p, g]) => [p, g, 0]));
        }),
      )
      .map(([p, g], i) => [p, g, i >> 1]);
  Q.field('large leaves', 'leaf', sides(3.3, 0.19, 0.7), 3.9, 0.05, j => (j % 2 ? 'stone' : 'b'));
  Q.field('leaves', 'leaf', sides(1.9, 0.17, 0.4), 2.5, 0.04, 'stone');
  Q.field('small leaves', 'leaf', sides(1.2, 0.15, 0.3), 1.6, 0.03, 'b');
  Q.field('flowers between', 'flower', grid(-56, 9.4, 56, 84, 3.2, 3.2, { stagger: true }), 0.95, 0.16, 'd');
  Q.field('buds', 'circle', grid(-56, 9.4, 56, 84, 1.28, 1.28, { stagger: true }), 0.34, 0.12, 'b');

  for (const k in BRANCHES) A.open(k).ring('beads', 'circle', along(BRANCHES[k].mid.slice(2, -3), 44, 1, -0.2), 0.2, 'd');
  A.open('trunk').ring('beads', 'circle', along(trunk.mid.slice(1, -1), 56, 1, -0.32), 0.32, 'b');
  A.enrich('flower', {
    whole: ['window', next(0)],
    beads: ['circle', 'b', 0.045],
    petals: ['petal', ['stone', 'b'], 0.36],
    n: 14,
    heart: 0.5,
  });
  A.enrich('leaf', { whole: ['window', next(1)], beads: ['circle', 'd', 0.06], heart: 0.6 });
  A.enrich('petal', { whole: ['window', next(0)], heart: 0.6 });
  A.enrich('scale', { whole: ['window', next(0)], beads: ['circle', 'd', 0.06], heart: 0.6 });
  A.enrich('circle', { whole: ['window', next(0)], heart: 0.72 });
  return { ...A.done(), title: 'Stone window, Ahmedabad' };
}
