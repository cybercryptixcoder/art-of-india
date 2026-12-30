// Paints a plan by following one rule, as many times as you like:
//
//     Every shape holds whatever the biggest one of that shape holds.
//
// A plan is {shapes: {name: {out: outline of the biggest one, pen: width of its line, holds: [...]}}, first, colour, sets}.
// Each thing held is {shape, T: from the biggest of its kind to this one, big: is it the biggest itself?, and its colours:
// fill = a colour name, turn = take the next colour set (or the one after), pal = take this set, flip = the other tone}.
// "holds" is written down once for each kind of shape. There is no other list, so there can be no exception.

import { then, HERE } from '../../endless/place.mjs';

export function painter({ shapes, first, colour, sets, ink }) {
  const P = {},
    FILL = {}; // the colour that the biggest of each has in the plan
  for (const id in shapes) for (const it of shapes[id].holds) if (it.big) FILL[it.shape] = it.fill;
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
  /**
   * view = [left, bottom, width]; level 1 = the plan as drawn, 2 = the rule used once, and so on.
   * only = the name of one shape: draw just that one and the single layer it holds, all of it empty.
   */
  return function paint(g, W, H, [left, bottom, width], level, only) {
    const k = W / width,
      top = bottom + H / k;
    let drawn = 0;
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = ink;
    const shape = (it, M, set, tone, depth) => {
      const T = then(M, it.T),
        { c, r, path } = P[it.shape],
        o = shapes[it.shape],
        z = T.s * k,
        cos = Math.cos(T.a),
        sin = Math.sin(T.a);
      if (r * z < 0.5) return;
      const mx = (T.x + T.s * (T.m * c[0] * cos + c[1] * sin) - left) * k,
        my = (top - T.y - T.s * (-T.m * c[0] * sin + c[1] * cos)) * k;
      if (mx + r * z < -2 || mx - r * z > W + 2 || my + r * z < -2 || my - r * z > H + 2) return;
      if (it.pal !== undefined) set = it.pal;
      else if (it.turn) set = ((set >= sets ? 0 : set) + it.turn) % sets;
      tone = it.flip ? 1 - tone : 0;
      const ready = () => g.setTransform(z * T.m * cos, z * T.m * sin, z * sin, -z * cos, (T.x - left) * k, (top - T.y) * k);
      ready();
      g.fillStyle = colour(set, it.fill, tone);
      g.fill(path);
      drawn++;
      const next = it.big && !only ? depth : depth + 1; // drawing what a smaller one holds is using the rule once more
      if (next <= level && r * z > 1.5) for (const kid of o.holds) shape(kid, T, set, tone, next);
      ready();
      g.lineWidth = o.pen;
      g.stroke(path);
    };
    shape(
      { shape: only || first, T: HERE, big: true, fill: only ? FILL[only] || shapes[only].fill : shapes[first].fill },
      HERE,
      0,
      0,
      only ? 0 : 1,
    );
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  };
}
