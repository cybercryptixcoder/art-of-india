// Paints a plan by following the one rule:  every shape holds whatever the biggest one of that shape holds.
//
// The same as ../ten/paint.mjs, with real depth. Light falls from the upper left, everywhere and at every size.
//   A raised shape throws a shadow to the lower right, and its own edge is lit on one side and dark on the other.
//   A shape with cut: 1 is cut into the stone: the shadow lies inside it, and its lower right edge catches the light.
// Flat colours only, no gradients, so it looks the same however far you go in.

import { then, HERE } from '../../endless/place.mjs';

export function painter({ shapes, first, colours, sets, relief }) {
  const P = {};
  for (const id in shapes) {
    const out = shapes[id].out,
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
      r = Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))),
      path = new Path2D(),
      around = new Path2D();
    out.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    around.rect(c[0] - 3 * r, c[1] - 3 * r, 6 * r, 6 * r);
    around.addPath(path);
    // how wide the shape is on average: thin ones get a thin edge
    const area =
      Math.abs(out.reduce((t, p, i) => t + p[0] * out[(i + 1) % out.length][1] - out[(i + 1) % out.length][0] * p[1], 0)) / 2;
    P[id] = { c, r, path, around, thick: Math.min(r, area / r) };
  }
  /** view = [left, bottom, width]; level 1 = the plan as drawn, 2 = the rule used once, and so on */
  return function paint(g, W, H, [left, bottom, width], level) {
    const k = W / width,
      top = bottom + H / k;
    let drawn = 0;
    g.lineJoin = g.lineCap = 'round';
    const shape = (it, M, set, depth) => {
      const T = then(M, it.T),
        { c, r, path, around, thick } = P[it.shape],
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
        ready = (d = 0) =>
          g.setTransform(z * T.m * cos, z * T.m * sin, z * sin, -z * cos, (T.x - left) * k + d, (top - T.y) * k + d),
        body = C[it.fill],
        e = depth ? Math.min(relief * thick * z, k * 0.34) : 0;
      if (!body) throw new Error('no colour ' + it.fill + ' in set ' + set);
      if (e > 0.25) {
        if (it.cut) {
          ready(e * 0.8);
          g.fillStyle = C.light;
          g.fill(path);
        } else {
          g.fillStyle = C.dark;
          g.globalAlpha = 0.38;
          ready(e * 2.1);
          g.fill(path);
          g.globalAlpha = 1;
          ready(e);
          g.fill(path);
          ready(-e * 0.7);
          g.fillStyle = C.light;
          g.fill(path);
        }
      }
      ready();
      g.fillStyle = body;
      g.fill(path);
      if (e > 0.7) {
        g.save();
        g.clip(path);
        g.fillStyle = C.dark;
        if (it.cut) {
          g.globalAlpha = 0.45;
          ready(e * 3.2);
          g.fill(around, 'evenodd');
          g.globalAlpha = 0.6;
          ready(e * 1.4);
          g.fill(around, 'evenodd');
        } else {
          g.globalAlpha = 0.3;
          ready(-e * 1.2);
          g.fill(around, 'evenodd');
          g.globalAlpha = 0.55;
          g.fillStyle = C.light;
          ready(e * 0.9);
          g.fill(around, 'evenodd');
        }
        g.restore();
        g.globalAlpha = 1;
      }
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
