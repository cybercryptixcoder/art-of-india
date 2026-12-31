// Paints a plan by following the one rule:  every shape holds whatever the biggest one of that shape holds.
//
// The same painter for all ten. Only the colours differ, and two habits of the hand: colours[set].line is the colour of
// the lines (a pen of 0 means no line), and relief gives every shape a lit and a dark edge, as in stone or clay.

import { then, HERE } from '../../endless/place.mjs';

export function painter({ shapes, first, colours, sets, relief }) {
  const P = {};
  for (const id in shapes) {
    const out = shapes[id].out,
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
      path = new Path2D();
    out.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    P[id] = { c, r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), path };
  }
  /** view = [left, bottom, width]; level 1 = the plan as drawn, 2 = the rule used once, and so on */
  return function paint(g, W, H, [left, bottom, width], level) {
    const k = W / width,
      top = bottom + H / k;
    let drawn = 0;
    g.lineJoin = g.lineCap = 'round';
    const shape = (it, M, set, depth) => {
      const T = then(M, it.T),
        { c, r, path } = P[it.shape],
        o = shapes[it.shape],
        z = T.s * k,
        cos = Math.cos(T.a),
        sin = Math.sin(T.a),
        mx = (T.x + T.s * (T.m * c[0] * cos + c[1] * sin) - left) * k,
        my = (top - T.y - T.s * (-T.m * c[0] * sin + c[1] * cos)) * k;
      if (r * z < 0.5 || mx + r * z < -2 || mx - r * z > W + 2 || my + r * z < -2 || my - r * z > H + 2) return;
      if (it.pal !== undefined) set = it.pal;
      else if (it.turn) set = ((set >= sets ? 0 : set) + it.turn) % sets;
      const C = colours[set],
        ready = (dx = 0, dy = 0) =>
          g.setTransform(z * T.m * cos, z * T.m * sin, z * sin, -z * cos, (T.x - left) * k + dx, (top - T.y) * k + dy);
      if (relief && depth) {
        const e = Math.min(relief * r * z, k * 0.45);
        ready(e, e);
        g.fillStyle = C.dark;
        g.fill(path);
        ready(-e * 0.7, -e * 0.7);
        g.fillStyle = C.light;
        g.fill(path);
      }
      ready();
      g.fillStyle = C[it.fill];
      if (!C[it.fill]) throw new Error('no colour ' + it.fill + ' in set ' + set);
      g.fill(path);
      drawn++;
      const next = it.big ? depth : depth + 1; // drawing what a smaller one holds is using the rule once more
      if (next <= level && r * z > 1.5) for (const kid of o.holds) shape(kid, T, set, next);
      if (!o.pen) return;
      ready();
      g.strokeStyle = C.line;
      g.lineWidth = o.pen;
      g.stroke(path);
    };
    shape({ shape: first, T: HERE, big: true, fill: 'ground' }, HERE, 0, 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  };
}
