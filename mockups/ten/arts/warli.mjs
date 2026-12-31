// WARLI, Maharashtra. White rice paste on red earth, and only three shapes: circle (sun and moon), triangle (mountains and
// pointed trees) and square (the sacred enclosure, the chauk). A person is two triangles that meet at the waist.
// So here a dancer's body is a mountain with a village in it, her head is the sun with the dance in it, and the wall of a
// hut holds the whole painting. White and earth change places from one level to the next.
import { STOCK, art, around, at, both, move, polar, row } from '../kit.mjs';

const EARTH = '#93432a',
  RICE = '#f8f0e1',
  plain = k => ({ ...STOCK[k], pen: 0 });
export function design() {
  const A = art({
    first: 'square',
    paper: '#e9dcc4',
    colours: [
      { ground: EARTH, fig: EARTH, line: EARTH },
      { ground: RICE, fig: RICE, line: RICE },
    ],
    kinds: { square: plain('square'), circle: plain('circle'), triangle: plain('triangle'), stick: plain('stick') },
  });
  const w = { fill: 'fig', turn: 1 };
  /** People, all alike. feet: where each stands and which way is up. */
  const people = (S, name, feet, h, arms = 137, reach = 0.222) => {
    const part = (what, shape, x, y, deg, size) =>
      S.ring(
        name + ', ' + what,
        shape,
        feet.flatMap(([p, g]) => (x ? [1, -1] : [1]).map(m => [move(at(...p, g, h), x * m, y), g + deg * m])),
        size * h,
        w,
      );
    part('legs', 'stick', 0.07, 0, 0, 0.292);
    part('hips', 'triangle', 0, 0.3, 0, 0.27);
    part('chest', 'triangle', 0, 0.795, 180, 0.3);
    part('arms', 'stick', 0.165, 0.785, arms, reach);
    part('heads', 'circle', 0, 0.797, 0, 0.085);
  };
  /** Pointed trees: a trunk and n triangles. */
  const trees = (S, name, spots, s, n = 4) => {
    S.ring(
      name + ', trunks',
      'stick',
      spots.map(p => [p, 0]),
      s * 0.22,
      w,
    );
    S.ring(
      name,
      'triangle',
      spots.flatMap(p => Array.from({ length: n }, (_, i) => [[p[0], p[1] + s * (0.22 + (i * 0.78) / n)], 0])),
      (s * 0.76) / n / 0.86,
      w,
    );
  };
  /** Huts: a wall and a roof. */
  const huts = (S, name, spots, s) => {
    S.ring(
      name + ', walls',
      'square',
      spots.map(p => [p, 0]),
      s,
      w,
    );
    S.ring(
      name + ', roofs',
      'triangle',
      spots.map(p => [[p[0], p[1] + s * 1.03], 0]),
      s * 1.5,
      w,
    );
  };

  const Q = A.open('square', at(0, 0, 0, 100), 0),
    side = (d, f) => [0, 90, 180, 270].flatMap(g => f.map(([p, deg]) => [move(at(0, 0, g), p[0], p[1] - d), deg + g, 1]));
  // the border of the chauk: small chauks, two rows of triangles tooth in tooth, a row of strokes, a row of dots
  Q.ring('border of squares', 'square', side(0, row([-45.4, -49.5], [49.5, -49.5], 24)), 3.4, w);
  Q.ring('teeth pointing in', 'triangle', side(0, row([-43, -45.4], [43, -45.4], 24)), 3.4, w);
  Q.ring('strokes', 'stick', side(0, row([-38.9, -41.6], [38.9, -41.6], 66)), 2.1, w);
  Q.ring('dots of the border', 'circle', side(0, row([-37.9, -38.6], [37.9, -38.6], 46)), 0.4, w);
  // the sun, with the dance in it, and its rays
  const O = [0, 10.4];
  Q.one('circle', at(...O, 0, 19), w, true);
  Q.ring('rays', 'triangle', around(40, 19.8, O), 2.7, w);
  Q.ring('dots around the sun', 'circle', around(40, 22.5, O, { half: true }), 0.42, w);
  // the mountain, with a village in it, and huts and people at its foot
  Q.one('triangle', at(0, -37.4, 0, 27.4), w, true);
  huts(
    Q,
    'huts',
    [
      [22.2, -37.4],
      [-22.2, -37.4],
      [33, -37.4],
      [-33, -37.4],
    ],
    6.4,
  );
  people(
    Q,
    'villagers',
    both([
      [[16.4, -37.4], 0],
      [[27.6, -37.4], 0],
    ]),
    6.4,
  );
  Q.ring('hills behind', 'triangle', both(row([16, -19.6], [38, -19.6], 5)), 4.2, w);
  people(Q, 'on the hills', both(row([19, -14.6], [38, -14.6], 4)), 5.6);
  trees(
    Q,
    'trees',
    both([
      [[35.4, -4.6], 0],
      [[29.4, -4.6], 0],
    ]).map(f => f[0]),
    14.6,
  );
  people(Q, 'on the way', both(row([24.6, 12.6], [37.4, 12.6], 3)), 5.8);
  // moons in the upper corners
  const moon = [29.4, 28.8];
  Q.pair('moons', 'circle', at(...moon, 0, 4.7), w);
  Q.ring('light of the moons', 'triangle', both(around(16, 5.3, moon)), 1.5, w);
  Q.ring('stars', 'circle', both(around(16, 7.6, moon, { half: true })), 0.32, w);
  Q.ring('birds', 'triangle', row([-17, 36], [17, 36], 9, 180), 2, w);

  // the dance: two rings, hand in hand, around the one who plays
  const C = A.open('circle');
  C.ring('dots at the edge', 'circle', around(60, 18.1, O), 0.26, w);
  people(C, 'outer ring', around(24, 10.7, O), 6.5, 137, 0.188);
  C.ring('dots of the dance', 'circle', around(40, 10, O), 0.24, w);
  people(C, 'inner ring', around(12, 4.6, O), 4.7, 137);
  people(C, 'player', [[[0, 8.4], 0]], 4.2, 60);

  // the mountain: slopes with trees, huts, people, a sun
  const T = A.open('triangle', undefined, 0);
  huts(
    T,
    'huts',
    [
      [4.4, -37],
      [-4.4, -37],
      [9.2, -37],
      [-9.2, -37],
    ],
    1.7,
  );
  people(T, 'villagers', row([-3.3, -37], [3.3, -37], 3), 3.3);
  people(T, 'neighbours', both([[[6.8, -37], 0]]), 2.6);
  T.ring('terraces', 'triangle', row([-9.2, -32], [9.2, -32], 11), 1.36, w);
  T.ring('strokes', 'stick', row([-7.6, -30.2], [7.6, -30.2], 26), 1, w);
  trees(
    T,
    'trees',
    row([-6.6, -28.6], [6.6, -28.6], 7).map(f => f[0]),
    3.6,
    3,
  );
  T.ring('dots', 'circle', row([-4.2, -24.4], [4.2, -24.4], 13), 0.16, w);
  T.one('circle', at(0, -20.6, 0, 1.6), w);
  T.ring('rays', 'triangle', around(14, 1.85, [0, -20.6]), 0.55, w);
  return { ...A.done(), title: 'Warli, Maharashtra' };
}
