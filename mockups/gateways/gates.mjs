// The gateways you go through on the landing page. Each is a wall of 2000 by 2000 units with an opening, in one tradition.
// From the opening outwards: bands that follow it, then rows that stand straight, until the wall ends.
import { sheet, region, row, frieze, floor } from '../../atlas/compose.mjs';

const arc = (x, y, r, a, b, n = 24) =>
    Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(a + ((b - a) * i) / n), y + r * Math.sin(a + ((b - a) * i) / n)]),
  P = Math.PI;
/** Openings, as loops that run to the left. w, h = size; the middle is at 0, 0. */
export const OPEN = {
  round: (w, h) => {
    const r = w / 2,
      y = h / 2 - r;
    return [[-r, -h / 2], [r, -h / 2], ...arc(0, y, r, 0, P, 60)];
  },
  square: (w, h) => [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ],
  circle: w => arc(0, 0, w / 2, 0, 2 * P, 120).slice(0, -1),
};
/** n round lobes on each side of a pointed arch, standing on straight sides. */
function foil(w, h, n = 4) {
  const r = w / 2,
    spring = h / 2 - 1.1 * r,
    R = 1.25 * r,
    top = Math.acos((R - r) / R),
    line = t => [-(R - r) + R * Math.cos(top * t), spring + R * Math.sin(top * t) * 1.15],
    right = [];
  for (let i = 0; i < n; i++) {
    const a = line(i / n),
      b = line((i + 1) / n),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
      d = Math.atan2(a[1] - m[1], a[0] - m[0]);
    right.push(...arc(m[0], m[1], L, d, d + P, 18).slice(0, -1));
  }
  const tip = line(1);
  return [
    [-r, -h / 2],
    [r, -h / 2],
    [r, spring],
    ...right,
    [0, tip[1]],
    ...right.map(([x, y]) => [-x, y]).reverse(),
    [-r, spring],
  ];
}
OPEN.foil = foil;
const WALL = 1000; // from the middle to the edge

/**
 * bands: [{d: thickness, on: [ground], items, gap, face}] from the opening outwards.
 * rows: [{h: height, on: [ground], items}] from the top down. Colours are [name, sets further, cut].
 */
export function gate(data, { open, rim = 12, bands, rows, line = 5, deep = 13, edge = null }) {
  const s = sheet(data),
    root = s.kind(
      'my wall',
      [
        [-9e3, -9e3],
        [9e3, -9e3],
        [9e3, 9e3],
        [-9e3, 9e3],
      ],
      { root: true },
    ),
    outside = region(
      [
        open,
        [
          [-1500, -1500],
          [-1500, 1500],
          [1500, 1500],
          [1500, -1500],
        ],
      ],
      10,
    ),
    loopAt = d =>
      outside.loops(d).sort((a, b) => Math.max(...a.map(p => Math.abs(p[0]))) - Math.max(...b.map(p => Math.abs(p[0]))))[0]; // not the one along the wall's own edge
  s.data.deep = deep;
  let n = 0;
  const lay = (out, look, pen) => {
    const id = s.kind('my ' + n++, out, { pen });
    s.put(root, id, ...s.size(id).c, 1, 0, s.look(...look));
  };
  const reach = bands.reduce((t, b) => t + b.d, rim / 2);
  // the rows, each on a strip of its own colour
  const rest = floor(s, (x, y) => outside.dist(x, y) > reach + 6, 40);
  let y = WALL;
  for (const r of rows) {
    lay(
      [
        [-1500, y - r.h],
        [1500, y - r.h],
        [1500, y],
        [-1500, y],
      ],
      r.on,
      line,
    );
    const mid = y - r.h / 2,
      items = r.items.map(i => ({ ...i, h: i.h * r.h, look: s.look(...i.look) }));
    // is there room right across, or only beside the bands?
    let x = 0;
    while (x < 1400 && ![-0.46, -0.2, 0, 0.2, 0.46].every(q => outside.dist(x, mid + q * r.h) > reach + 10)) x += 3;
    const opts = { gap: r.gap ?? 0.12, mirror: r.mirror ?? true, air: 1.01 };
    if (x < 3) frieze(s, rest, root, mid, -1400, 1400, items, opts);
    else sides(s, rest, root, mid, x + 4, 1400, items, opts);
    y -= r.h;
    if (y < -WALL) break;
  }
  // the bands, from the outermost in, each on a ground of its own colour
  let d = reach;
  const land = floor(s, (x, y) => outside.dist(x, y) > 0, 40);
  for (const b of [...bands].reverse()) {
    lay(loopAt(d), b.on, line);
    const loop = loopAt(d - b.d / 2),
      from = loop.reduce(
        (m, p, i) =>
          p[1] < loop[m][1] - 1 || (Math.abs(p[1] - loop[m][1]) <= 1 && Math.abs(p[0]) < Math.abs(loop[m][0])) ? i : m,
        0,
      ),
      path = [...loop.slice(from), ...loop.slice(0, from)];
    row(
      s,
      land,
      root,
      path,
      true,
      b.items.map(i => ({ ...i, h: i.h * b.d, look: s.look(...i.look) })),
      { gap: b.gap ?? 0.1, face: b.face || 'in', air: 0.99 },
    );
    d -= b.d;
  }
  lay(open, edge || bands[0].on, rim);
  return { data: s.data, root, open };
}
/** A row on both sides of the middle, starting at x. */
function sides(s, ground, root, y, x, end, items, { gap, mirror, air }) {
  for (let i = 0; x < end; i++) {
    const it = items[i % items.length],
      z = s.size(it.id),
      k = it.h / z.h,
      step = z.w * k * (1 + gap);
    for (const side of [1, -1])
      ground.put(
        root,
        it.id,
        side * (x + step / 2),
        y,
        k,
        side * (it.turn || 0),
        it.look,
        (it.m || 1) * (mirror ? side : 1),
        air,
      );
    x += step;
  }
}

const H = Math.PI / 2;
/** The same few rows, again and again, until the wall is full. */
const repeat = (rows, times) => Array.from({ length: times }, () => rows).flat();
/** All gateways, from the outermost to the innermost. */
export const GATES = {
  rajasthani: {
    style: 'painted',
    open: foil(780, 1120, 4),
    bands: [
      { d: 40, on: ['d'], items: [{ id: 'circle', h: 0.66, look: ['white', 1] }], gap: 0.3 },
      { d: 66, on: ['white'], items: [{ id: 'petal', h: 0.92, look: ['a'] }], gap: 0.06 },
      {
        d: 104,
        on: ['a'],
        items: [
          { id: 'flower', h: 0.86, look: ['white'] },
          { id: 'drop', h: 0.66, look: ['d'] },
        ],
        gap: 0.1,
      },
      { d: 40, on: ['b'], items: [{ id: 'circle', h: 0.66, look: ['white'] }], gap: 0.3 },
      { d: 92, on: ['ground'], items: [{ id: 'paisley', h: 0.88, look: ['d'] }], gap: 0.16 },
    ],
    rows: repeat(
      [
        { h: 58, on: ['d'], items: [{ id: 'petal', h: 0.9, look: ['b'] }], gap: 0.06 },
        {
          h: 138,
          on: ['ground'],
          items: [
            { id: 'elephant', h: 0.9, look: ['d'], m: -1 },
            { id: 'flower', h: 0.5, look: ['b'] },
          ],
          gap: 0.1,
        },
        { h: 36, on: ['a'], items: [{ id: 'circle', h: 0.64, look: ['b'] }], gap: 0.35 },
        {
          h: 176,
          on: ['b'],
          items: [
            { id: 'arch', h: 0.94, look: ['ground'] },
            { id: 'paisley', h: 0.6, look: ['a'] },
          ],
          gap: 0.1,
        },
        { h: 58, on: ['white'], items: [{ id: 'leaf', h: 0.86, look: ['a'] }], gap: 0.12 },
        {
          h: 138,
          on: ['a'],
          items: [
            { id: 'elephant', h: 0.9, look: ['b'] },
            { id: 'flower', h: 0.5, look: ['white'] },
          ],
          gap: 0.1,
        },
        { h: 36, on: ['d'], items: [{ id: 'circle', h: 0.64, look: ['white'] }], gap: 0.35 },
        {
          h: 120,
          on: ['ground'],
          items: [
            { id: 'flower', h: 0.88, look: ['white'] },
            { id: 'drop', h: 0.66, look: ['a'] },
          ],
          gap: 0.1,
        },
      ],
      3,
    ),
  },
  doorway: {
    style: 'carved',
    open: [
      [-370, -560],
      [370, -560],
      [370, 330],
      [290, 330],
      [290, 400],
      [205, 400],
      [205, 470],
      [110, 470],
      [110, 560],
      [-110, 560],
      [-110, 470],
      [-205, 470],
      [-205, 400],
      [-290, 400],
      [-290, 330],
      [-370, 330],
    ],
    bands: [
      { d: 44, on: ['ground'], items: [{ id: 'leaf', h: 0.72, look: ['b'] }], gap: 0.08 },
      {
        d: 112,
        on: ['ground', 1],
        items: [
          { id: 'flower', h: 0.86, look: ['a'] },
          { id: 'circle', h: 0.3, look: ['d'] },
        ],
        gap: 0.1,
      },
      { d: 60, on: ['d'], items: [{ id: 'petal', h: 0.88, look: ['a'] }], gap: 0.06 },
      { d: 40, on: ['a'], items: [{ id: 'circle', h: 0.62, look: ['d'] }], gap: 0.3 },
    ],
    rows: repeat(
      [
        { h: 54, on: ['a'], items: [{ id: 'scale', h: 0.92, look: ['d'] }], gap: 0.03 },
        { h: 132, on: ['ground'], items: [{ id: 'elephant', h: 0.92, look: ['a'], m: -1 }], gap: 0.07 },
        { h: 36, on: ['d'], items: [{ id: 'circle', h: 0.66, look: ['a'] }], gap: 0.3 },
        {
          h: 186,
          on: ['ground', 1],
          items: [
            { id: 'dancer', h: 0.94, look: ['b'] },
            { id: 'pot', h: 0.56, look: ['a'] },
          ],
          gap: 0.06,
        },
        { h: 54, on: ['b'], items: [{ id: 'petal', h: 0.9, look: ['a'] }], gap: 0.06 },
        { h: 112, on: ['ground'], items: [{ id: 'goose', h: 0.9, look: ['d'], m: -1 }], gap: 0.06 },
        { h: 36, on: ['a'], items: [{ id: 'circle', h: 0.66, look: ['d'] }], gap: 0.3 },
        {
          h: 132,
          on: ['ground', 1],
          items: [
            { id: 'lion', h: 0.92, look: ['a'], m: -1 },
            { id: 'flower', h: 0.5, look: ['d'] },
          ],
          gap: 0.07,
        },
        { h: 54, on: ['d'], items: [{ id: 'scale', h: 0.92, look: ['b'] }], gap: 0.03 },
        { h: 112, on: ['ground'], items: [{ id: 'makara', h: 0.92, look: ['b'], m: -1 }], gap: 0.07 },
      ],
      3,
    ),
  },
  pattachitra: {
    style: 'painted',
    open: OPEN.square(800, 1060),
    bands: [
      { d: 40, on: ['a'], items: [{ id: 'flower', h: 0.72, look: ['white'] }], gap: 0.25 },
      { d: 74, on: ['b'], items: [{ id: 'leaf', h: 0.9, look: ['a'] }], gap: 0.1 },
      {
        d: 116,
        on: ['ground'],
        items: [
          { id: 'circle', h: 0.9, look: ['b'] },
          { id: 'leaf', h: 0.56, look: ['e'] },
        ],
        gap: 0.08,
      },
      { d: 50, on: ['white'], items: [{ id: 'scale', h: 0.9, look: ['a'] }], gap: 0.04 },
    ],
    rows: repeat(
      [
        { h: 54, on: ['b'], items: [{ id: 'scale', h: 0.92, look: ['ground'] }], gap: 0.03 },
        {
          h: 160,
          on: ['ground'],
          items: [
            { id: 'cow', h: 0.9, look: ['white'], m: -1 },
            { id: 'flower', h: 0.4, look: ['b'] },
          ],
          gap: 0.08,
        },
        { h: 40, on: ['a'], items: [{ id: 'flower', h: 0.74, look: ['white'] }], gap: 0.25 },
        { h: 78, on: ['e'], items: [{ id: 'fish', h: 0.72, look: ['white'] }], gap: 0.1 },
        {
          h: 168,
          on: ['white'],
          items: [
            { id: 'panel', h: 0.92, look: ['ground'] },
            { id: 'leaf', h: 0.6, look: ['a'] },
          ],
          gap: 0.12,
        },
        { h: 54, on: ['a'], items: [{ id: 'scale', h: 0.92, look: ['b'] }], gap: 0.03 },
        {
          h: 100,
          on: ['ground'],
          items: [
            { id: 'bird', h: 0.84, look: ['b'] },
            { id: 'flower', h: 0.5, look: ['white'] },
          ],
          gap: 0.06,
        },
        { h: 40, on: ['b'], items: [{ id: 'flower', h: 0.74, look: ['a'] }], gap: 0.25 },
        {
          h: 118,
          on: ['e'],
          items: [
            { id: 'circle', h: 0.9, look: ['b'] },
            { id: 'leaf', h: 0.56, look: ['white'] },
          ],
          gap: 0.08,
        },
      ],
      3,
    ),
  },
  madhubani: {
    style: 'painted',
    open: OPEN.round(800, 1120),
    bands: [
      { d: 48, on: ['d1'], items: [{ id: 'petal', h: 0.84, look: ['p1'] }], gap: 0.08 },
      { d: 128, on: ['b1'], items: [{ id: 'circle', h: 0.9, look: ['n1'] }], gap: 0.1 },
      { d: 70, on: ['white'], items: [{ id: 'leaf', h: 0.9, look: ['l1'] }], gap: 0.1 },
      { d: 84, on: ['ground'], items: [{ id: 'fish', h: 0.9, look: ['fish'], turn: H }], gap: 0.12 },
    ],
    rows: repeat(
      [
        { h: 50, on: ['p1'], items: [{ id: 'petal', h: 0.84, look: ['d1'] }], gap: 0.08 },
        {
          h: 176,
          on: ['ground'],
          items: [
            { id: 'feather', h: 0.94, look: ['b1'] },
            { id: 'leaf', h: 0.56, look: ['white'] },
          ],
          gap: 0.08,
        },
        { h: 62, on: ['white'], items: [{ id: 'eye', h: 0.8, look: ['d1'] }], gap: 0.12 },
        {
          h: 150,
          on: ['b1'],
          items: [
            { id: 'head', h: 0.92, look: ['neck'] },
            { id: 'circle', h: 0.5, look: ['p1'] },
          ],
          gap: 0.1,
        },
        { h: 50, on: ['d1'], items: [{ id: 'petal', h: 0.84, look: ['white'] }], gap: 0.08 },
        { h: 76, on: ['b2'], items: [{ id: 'fish', h: 1.9, look: ['fish'], turn: H }], gap: -0.5 },
        {
          h: 150,
          on: ['p2'],
          items: [
            { id: 'body', h: 0.92, look: ['body'] },
            { id: 'leaf', h: 0.56, look: ['white'] },
          ],
          gap: 0.1,
        },
      ],
      3,
    ),
  },
  ajrakh: {
    style: 'painted',
    open: OPEN.circle(960),
    bands: [
      { d: 44, on: ['d'], items: [{ id: 'diamond', h: 0.86, look: ['a'] }], gap: 0.1 },
      { d: 84, on: ['a'], items: [{ id: 'petal', h: 0.9, look: ['d'] }], gap: 0.08 },
      {
        d: 124,
        on: ['b'],
        items: [
          { id: 'circle', h: 0.9, look: ['ground'] },
          { id: 'leaf', h: 0.6, look: ['c'] },
        ],
        gap: 0.08,
      },
      { d: 46, on: ['c'], items: [{ id: 'scale', h: 0.9, look: ['b'] }], gap: 0.04 },
    ],
    rows: repeat(
      [
        { h: 46, on: ['d'], items: [{ id: 'diamond', h: 0.86, look: ['a'] }], gap: 0.1 },
        {
          h: 170,
          on: ['ground'],
          items: [
            { id: 'star', h: 0.94, look: ['a'] },
            { id: 'diamond', h: 0.5, look: ['d'] },
          ],
          gap: 0.06,
        },
        { h: 52, on: ['a'], items: [{ id: 'scale', h: 0.9, look: ['d'] }], gap: 0.04 },
        {
          h: 124,
          on: ['b'],
          items: [
            { id: 'circle', h: 0.9, look: ['a'] },
            { id: 'petal', h: 0.66, look: ['c'] },
          ],
          gap: 0.08,
        },
        { h: 46, on: ['d'], items: [{ id: 'leaf', h: 0.86, look: ['ground'] }], gap: 0.14 },
        {
          h: 170,
          on: ['a'],
          items: [
            { id: 'square', h: 0.9, look: ['ground'] },
            { id: 'star', h: 0.62, look: ['b'] },
          ],
          gap: 0.08,
        },
        { h: 52, on: ['c'], items: [{ id: 'scale', h: 0.9, look: ['b'] }], gap: 0.04 },
      ],
      3,
    ),
  },
  gopuram: {
    style: 'carved',
    open: foil(780, 1120, 3),
    bands: [
      { d: 42, on: ['b'], items: [{ id: 'circle', h: 0.66, look: ['d'] }], gap: 0.3 },
      { d: 70, on: ['a'], items: [{ id: 'petal', h: 0.9, look: ['ground'] }], gap: 0.06 },
      {
        d: 116,
        on: ['deep'],
        items: [
          { id: 'flower', h: 0.88, look: ['a'] },
          { id: 'leaf', h: 0.66, look: ['b'] },
        ],
        gap: 0.1,
      },
      { d: 60, on: ['e'], items: [{ id: 'diamond', h: 0.84, look: ['ground'] }], gap: 0.14 },
    ],
    rows: repeat(
      [
        { h: 52, on: ['a'], items: [{ id: 'scale', h: 0.92, look: ['b'] }], gap: 0.03 },
        {
          h: 178,
          on: ['ground'],
          items: [
            { id: 'dancer', h: 0.94, look: ['e'] },
            { id: 'pillar', h: 0.94, look: ['a'] },
          ],
          gap: 0.1,
        },
        { h: 40, on: ['b'], items: [{ id: 'circle', h: 0.66, look: ['d'] }], gap: 0.3 },
        { h: 130, on: ['deep'], items: [{ id: 'elephant', h: 0.9, look: ['d'], m: -1 }], gap: 0.08 },
        { h: 56, on: ['e'], items: [{ id: 'petal', h: 0.9, look: ['ground'] }], gap: 0.06 },
        {
          h: 190,
          on: ['a'],
          items: [
            { id: 'tower', h: 0.94, look: ['ground'] },
            { id: 'flower', h: 0.5, look: ['b'] },
          ],
          gap: 0.1,
        },
        { h: 52, on: ['d'], items: [{ id: 'scale', h: 0.92, look: ['ground'] }], gap: 0.03 },
        {
          h: 130,
          on: ['b'],
          items: [
            { id: 'lion', h: 0.9, look: ['a'], m: -1 },
            { id: 'flower', h: 0.5, look: ['d'] },
          ],
          gap: 0.08,
        },
      ],
      3,
    ),
  },
};
