// Sprays of flowers for the corners of the page, as on an invitation: fine stems that grow, with leaves, buds and flowers on them.
// Everything is placed by hand or follows from a stem. Units: 100 = the width of the spray; y points down, as on the page.
import { along } from '../compose.mjs';

const soft = Q => {
  const out = [];
  for (let i = 0; i < Q.length - 1; i++) {
    const [a, b, c, d] = [Q[Math.max(0, i - 1)], Q[i], Q[i + 1], Q[Math.min(Q.length - 1, i + 2)]];
    for (let t = 0; t < 1; t += 0.1)
      out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); // prettier-ignore
  }
  return [...out, Q[Q.length - 1]];
};
const r1 = v => Math.round(v * 10) / 10;
/**
 * stems: [{p: points, at: when it starts to grow (0..1), for: how long, leaves: [names], from, to, size, every, tip: [name, size]}]
 * things: [name, x, y, size, angle in degrees, when, depth]. Later ones lie on top.
 */
export function spray({ h, stems, things }) {
  const items = [],
    lines = [];
  for (const s of stems) {
    const way = along(soft(s.p), false),
      pts = Array.from({ length: 41 }, (_, i) => way.at((way.length * i) / 40, 1)),
      at = t => (s.at || 0) + (s.for ?? 0.5) * t;
    lines.push({ d: 'M' + pts.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L'), at: s.at || 0, for: s.for ?? 0.5, w: s.w || 0.34 });
    const from = (s.from ?? 0.15) * way.length,
      to = (s.to ?? 0.92) * way.length;
    let side = s.side || 1,
      i = 0;
    for (let t = from; s.leaves && t <= to; t += s.every || 6) {
      const u = t / way.length,
        [x, y, dir] = way.at(t, 1),
        size = s.size * (1 - 0.45 * u),
        a = dir + side * (s.lean ?? 0.85);
      // a leaf stands on the stem with its foot; its own picture points up
      items.push({
        name: s.leaves[i % s.leaves.length],
        x: x + Math.cos(a) * size * 0.53,
        y: y + Math.sin(a) * size * 0.53,
        size,
        a: a + Math.PI / 2,
        at: at(u),
        z: s.z ?? 0.3,
        foot: true,
      });
      side = -side;
      i++;
    }
    if (s.tip) {
      const [x, y, dir] = way.at(way.length, 1),
        [name, size, turn = 0] = s.tip;
      items.push({
        name,
        x: x + Math.cos(dir) * size * 0.45,
        y: y + Math.sin(dir) * size * 0.45,
        size,
        a: dir + Math.PI / 2 + turn,
        at: at(0.96),
        z: s.z ?? 0.3,
        foot: true,
      });
    }
  }
  for (const [name, x, y, size, a = 0, at = 0.3, z = 0.6] of things)
    items.push({ name, x, y, size, a: (a * Math.PI) / 180, at, z });
  return { h, lines, items };
}
const deg = a => r1((a * 180) / Math.PI);
/** As markup. sizes = {name: [w, h]} of the pictures, src(name) = where they are. */
export function markup({ h, lines, items }, { sizes, src, cls = '', eager = false }) {
  const pic = i => {
    const [w, hh] = sizes[i.name],
      W = (i.size * w) / Math.max(w, hh);
    return `<img alt="" src="${src(i.name)}" width="${w}" height="${hh}"${eager ? '' : ' loading="lazy"'} style="left:${r1(i.x)}%;top:${r1((i.y / h) * 100)}%;width:${r1(W)}%;--a:${deg(i.a)}deg;--t:${r1(i.at * 100) / 100};--z:${i.z}${i.foot ? ';--o:100%' : ''}">`;
  };
  return `<div class="spray ${cls}" aria-hidden="true" style="aspect-ratio:100/${h}"><svg viewBox="0 0 100 ${h}">${lines
    .map(l => `<path pathLength="1" d="${l.d}" style="--t:${l.at};--f:${l.for}" stroke-width="${l.w}"/>`)
    .join('')}</svg>${items.map(pic).join('')}</div>`;
}

export const SPRAYS = {
  /** The upper left corner. */
  first: spray({
    h: 100,
    stems: [
      {
        p: [
          [14, 16],
          [30, 14],
          [54, 8],
          [86, 12],
        ],
        at: 0.05,
        for: 0.6,
        leaves: ['olive', 'forest'],
        size: 12,
        every: 7.4,
        from: 0.2,
        tip: ['bud', 9],
      },
      {
        p: [
          [15, 16],
          [13, 32],
          [8, 58],
          [13, 90],
        ],
        at: 0,
        for: 0.6,
        leaves: ['forest', 'olive'],
        size: 12,
        every: 7.4,
        from: 0.2,
        side: -1,
        tip: ['bud', 8],
      },
      {
        p: [
          [20, 18],
          [38, 30],
          [56, 31],
          [66, 42],
        ],
        at: 0.15,
        for: 0.5,
        leaves: ['teal'],
        size: 9,
        every: 7,
        from: 0.46,
        tip: ['rose', 8],
      },
      {
        p: [
          [18, 22],
          [28, 42],
          [26, 60],
          [36, 70],
        ],
        at: 0.2,
        for: 0.5,
        leaves: ['teal'],
        size: 8.5,
        every: 7,
        from: 0.5,
        side: -1,
        tip: ['marigold', 7],
      },
    ],
    things: [
      ['plum', 40, 6, 15, 64, 0.34, 0.45],
      ['plum', 5, 44, 15, 188, 0.3, 0.45],
      ['marigold', 14, 15, 30, 8, 0.22, 0.7],
      ['lotus', 35, 20, 21, 24, 0.32, 0.9],
      ['rose', 14, 37, 17, 0, 0.38, 0.85],
      ['aster', 31, 36, 10, 10, 0.46, 1],
      ['bird', 63, 3.4, 13, 24, 0.72, 1.1],
    ],
  }),
  /** The lower right one. */
  second: spray({
    h: 100,
    stems: [
      {
        p: [
          [86, 84],
          [70, 86],
          [46, 93],
          [12, 87],
        ],
        at: 0.05,
        for: 0.6,
        leaves: ['forest', 'olive'],
        size: 12,
        every: 7.4,
        from: 0.2,
        tip: ['bud', 9],
      },
      {
        p: [
          [86, 84],
          [87, 68],
          [93, 42],
          [87, 8],
        ],
        at: 0,
        for: 0.6,
        leaves: ['olive', 'forest'],
        size: 12,
        every: 7.4,
        from: 0.2,
        side: -1,
        tip: ['bud', 8],
      },
      {
        p: [
          [82, 80],
          [64, 68],
          [46, 68],
          [34, 56],
        ],
        at: 0.15,
        for: 0.5,
        leaves: ['indigo'],
        size: 9,
        every: 7,
        from: 0.46,
        tip: ['marigold', 8],
      },
      {
        p: [
          [84, 78],
          [72, 56],
          [75, 40],
          [65, 29],
        ],
        at: 0.2,
        for: 0.5,
        leaves: ['indigo'],
        size: 8.5,
        every: 7,
        from: 0.5,
        side: -1,
        tip: ['rose', 7],
      },
    ],
    things: [
      ['ember', 60, 95, 15, 244, 0.34, 0.45],
      ['ember', 96, 55, 15, 8, 0.3, 0.45],
      ['poppy', 86, 84, 30, 8, 0.22, 0.7],
      ['lotus', 65, 80, 21, -14, 0.32, 0.9],
      ['saffron', 87, 62, 17, 0, 0.38, 0.85],
      ['aster', 70, 63, 10, 10, 0.46, 1],
      ['wren', 27, 85, 14, 2, 0.72, 1.1],
    ],
  }),
};
