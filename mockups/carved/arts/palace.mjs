// A PALACE FRONT, Jaipur. Five storeys of small windows with domes, each storey narrower than the one below, like a honeycomb
// or a crown. Pink stone with white lines. Every window is the whole palace.
import { art, at, both, grid } from '../../ten/kit.mjs';
import { across, mirrored, pick, through } from '../shapes.mjs';

const H = 128,
  // a small dome with a point, standing at the end of a storey, from right to left
  dome = (cx, y, r) => [
    [cx + r, y],
    ...through(
      [
        [cx + r, y, 1],
        [cx + r * 1.06, y + r * 0.45],
        [cx + r * 0.62, y + r * 1.02],
        [cx + r * 0.12, y + r * 1.22, 1],
      ],
      6,
    ),
    [cx, y + r * 1.75],
    ...through(
      [
        [cx - r * 0.12, y + r * 1.22, 1],
        [cx - r * 0.62, y + r * 1.02],
        [cx - r * 1.06, y + r * 0.45],
        [cx - r, y, 1],
      ],
      6,
    ),
    [cx - r, y],
  ],
  palace = mirrored(
    [
      [
        [0, 0],
        [52, 0],
        [52, 41],
        [53, 41.6],
        [53, 43.4],
        [50.6, 43.4],
      ],
      dome(45.8, 43.4, 4.6),
      [
        [40.6, 43.4],
        [40.6, 63],
        [41.6, 63.6],
        [41.6, 65.4],
        [39.4, 65.4],
      ],
      dome(34.8, 65.4, 4.4),
      [
        [29.8, 65.4],
        [29.8, 84],
        [30.8, 84.6],
        [30.8, 86.4],
        [28.6, 86.4],
      ],
      dome(24, 86.4, 4.2),
      [
        [19.2, 86.4],
        [19.2, 103.6],
        [20.4, 104.2],
        [20.4, 106],
        [16, 106],
      ],
      through(
        [
          [16, 106, 1],
          [16.6, 111],
          [10.4, 118],
          [1.8, 120.4, 1],
        ],
        9,
      ),
      through(
        [
          [1.8, 120.4, 1],
          [2.2, 122.4],
          [0.7, 124.6],
          [0, 128, 1],
        ],
        5,
      ),
    ].map(part => part.map(([x, y]) => [x / H, y / H])),
    260,
  );
const c = (ground, a, b, deep, d, dark, light, line) => ({ ground, a, b, deep, d, dark, light, line });
export function design() {
  const A = art({
    first: 'palace',
    relief: 0.13,
    paper: '#bfd9e6',
    colours: [
      c('#d9826b', '#eba58c', '#c66a54', '#7a3226', '#fdeee2', '#5b2318', '#ffe3d3', '#fff4ea'),
      c('#eeb49b', '#d9826b', '#f7d0bd', '#8f4636', '#fff6ee', '#74372a', '#fff3ea', '#fffaf5'),
      c('#c4604c', '#e29a82', '#ad4f3d', '#67281d', '#fbe3d4', '#481a12', '#ffd2be', '#ffeee2'),
    ],
    kinds: { palace: { out: palace, pen: 0.006 }, ...pick('niche pillar petal scale leaf flower diamond circle elephant') },
  });
  for (const k in A.K) if (k !== 'palace') A.K[k] = { ...A.K[k], pen: A.K[k].pen * 1.3 };
  const Q = A.open('palace', at(0, 0, 0, H), 0),
    next = i => ({ fill: 'ground', turn: 1 + (i % 2) }),
    glass = { fill: 'deep', cut: 1 },
    W = 53 / H;
  /** One storey: a row of small windows, the domed windows with pillars between them, a row of petals under the ledge. */
  const storey = (j, y, x, h, n) => {
    const name = `storey ${j}: `,
      sill = 4.6,
      s = Math.min(h - sill - 3.4, ((2 * x) / n) * 0.78 * (0.5 / W));
    Q.ring(name + 'small windows', 'niche', across(x, y + 0.5, n * 3), { max: 3.8, gap: 0.05 }, glass);
    Q.ring(name + 'domed windows', 'palace', across(x, y + sill, n), s, i => next(i + j));
    Q.ring(name + 'pillars', 'pillar', across(x - x / n, y + sill, n - 1), { max: s * 0.92, gap: 0.05 }, 'd');
    Q.ring(name + 'petals under the ledge', 'petal', across(x, y + h - 0.35, n * 6, 180), { max: 2.4, gap: 0.03 }, i =>
      i % 2 ? 'a' : 'd',
    );
  };
  // the ground floor: the gate, arches, elephants
  Q.one('niche', at(0, 0.6, 0, 18.6), glass, true);
  Q.pair('pillars of the gate', 'pillar', at(9.4, 0.6, 0, 18), 'd', true);
  Q.ring('arches', 'niche', both([18, 27, 36, 45].map(x => [[x, 0.6], 0, 1])), { max: 12.4, gap: 0.2 }, glass);
  Q.ring(
    'elephants over the arches',
    'elephant',
    both([18, 27, 36, 45].map(x => [[x, 13.9], 0, -1])),
    { max: 6.4, gap: 0.1 },
    'a',
  );
  Q.ring(
    'ledge',
    'scale',
    both(Array.from({ length: 16 }, (_, i) => [[13.6 + i * 2.42, 19.4], 0, 1])),
    { max: 2.4, gap: 0.03 },
    i => ((i >> 1) % 2 ? 'a' : 'd'),
  );
  storey(2, 21.8, 51, 21, 9);
  storey(3, 43.8, 40, 21, 7);
  storey(4, 65.8, 29.2, 20, 5);
  storey(5, 86.8, 18.6, 18.6, 3);
  // the great dome
  Q.ring('dome, petals', 'petal', across(15.4, 106.4, 9), { max: 6, gap: 0.05 }, i => (i % 2 ? 'a' : 'd'));
  Q.ring('dome, flowers', 'flower', across(9, 113.2, 5), { max: 1.8, gap: 0.05 }, 'd');
  Q.ring(
    'flowers in the small domes',
    'flower',
    both([
      [[45.8, 44.2], 0, 1],
      [[34.8, 66.2], 0, 1],
      [[24, 87.2], 0, 1],
    ]),
    { max: 2.2, gap: 0.05 },
    'd',
  );
  // the lattice
  Q.field('lattice', 'diamond', grid(-52, 0.6, 52, 122, 1.36, 1.7, { stagger: true }), 1.36, 0.08, { fill: 'deep', cut: 1 });

  A.enrich('niche', { whole: ['palace', next(0)], beads: ['circle', 'd', 0.045], petals: null, heart: 0.98 });
  const p = A.big.pillar,
    I = A.open('pillar');
  I.one('palace', at(p.x, p.y + 0.085 * p.s, 0, 0.1 * p.s), next(0));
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
    ['b', 'a'],
  );
  A.enrich('elephant', {
    whole: ['palace', next(1)],
    beads: ['circle', 'd', 0.06],
    petals: ['leaf', ['d', 'b'], 0.34],
    n: 12,
    heart: 0.5,
  });
  A.enrich('flower', {
    whole: ['palace', next(0)],
    beads: ['circle', 'a', 0.05],
    petals: ['leaf', ['b', 'a'], 0.4],
    n: 12,
    heart: 0.44,
  });
  A.enrich('petal', { whole: ['palace', next(1)], beads: ['circle', 'd', 0.06], heart: 0.62 });
  A.enrich('scale', { whole: ['flower', 'b'], beads: ['circle', 'b', 0.06], heart: 0.52 });
  A.enrich('leaf', { whole: ['flower', 'd'], heart: 0.52 });
  A.enrich('circle', { whole: ['flower', 'b'], heart: 0.7 });
  A.enrich('diamond', { whole: ['flower', 'a'], heart: 0.55 });
  return { ...A.done(), title: 'Palace front, Jaipur' };
}
