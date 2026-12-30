// Gets a design ready to be painted and travelled through.
//
// A design is a set of shapes, each with a list of what it holds: {id, T: where, look: how it is coloured there}. That list
// never ends up at a "last" shape, because a feather holds feathers. So there is no bottom, and no top either: the whole
// picture is itself a feather that can lie in a bigger one.
//
// "look" is a number that stands for a colour set, a tone and so on. kid.look[l] = the look of a kid in a shape with look l.

import { then, undo, HERE } from './place.mjs';

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

export function world({ shapes, looks, ink, colour, pen, whole }) {
  const S = {};
  for (const id in shapes) {
    const { out, kids } = shapes[id],
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    let area = 0,
      round = 0;
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length];
      area += (p[0] * q[1] - q[0] * p[1]) / 2;
      round += Math.hypot(q[0] - p[0], q[1] - p[1]);
    });
    S[id] = {
      id,
      out,
      c, // middle
      r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), // everything lies within r of the middle
      area: Math.abs(area),
      round,
      pen: Array.from({ length: looks }, (_, l) => pen(id, l)),
      kids: kids.map((k, i) => ({ ...k, i, back: undo(k.T) })),
      leads: true,
    };
  }
  // Does a shape lead on for ever? A beak holds nothing, so it does not: nobody should be steered into it.
  for (let again = true; again; ) {
    again = false;
    for (const id in S) if (S[id].leads && !S[id].kids.some(k => S[k.id].leads)) (S[id].leads = false), (again = true);
  }

  // What can be found inside a shape, however deep? From some shapes there is a way back to a whole peacock, from others not:
  // where a petal holds only petals, it is petals for ever.
  for (const id in S) {
    const found = new Set(),
      todo = [id];
    while (todo.length) for (const k of S[todo.pop()].kids) if (!found.has(k.id)) found.add(k.id), todo.push(k.id);
    S[id].reach = found.size;
    S[id].returns = found.has(whole.id);
  }

  // The average colour of each shape, with all that is in it. A shape too small to make out is painted in this colour, so that
  // nothing jumps when it grows and its contents appear.
  const seen = {}, // `${id} ${look}` that can really occur
    list = [],
    visit = (id, l) => {
      const key = id + ' ' + l;
      if (seen[key]) return;
      seen[key] = { id, l, fill: hex(colour(id, l)), mean: hex(colour(id, l)) };
      list.push(seen[key]);
    };
  for (const l of whole.looks) visit(whole.id, l);
  for (let i = 0; i < list.length; i++) for (const k of S[list[i].id].kids) visit(k.id, k.look[list[i].l]);
  const black = hex(ink);
  for (let round = 0; round < 12; round++)
    for (const it of list) {
      const o = S[it.id],
        sum = it.fill.map(v => v * o.area);
      for (const k of o.kids) {
        const kid = S[k.id],
          m = seen[k.id + ' ' + k.look[it.l]].mean,
          s2 = k.T.s * k.T.s,
          line = kid.round * kid.pen[k.look[it.l]];
        for (let j = 0; j < 3; j++)
          sum[j] += s2 * (kid.area * (m[j] - it.fill[j]) + line * (black[j] - m[j] / 2 - it.fill[j] / 2));
      }
      it.mean = sum.map(v => Math.max(0, Math.min(255, v / o.area)));
    }
  for (const id in S) (S[id].fill = []), (S[id].mean = []);
  for (const { id, l, mean } of list) {
    S[id].fill[l] = colour(id, l);
    S[id].mean[l] = '#' + mean.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  }

  // Ways out: all the places in the picture where the whole picture lies the right way up and is not too small. Zooming out
  // uses one of them to find out what is around.
  const exits = [],
    look = (id, T, path) => {
      for (const k of S[id].kids) {
        const U = then(T, k.T),
          way = [...path, k.i];
        if (k.id === whole.id) {
          if (Math.abs(Math.sin(U.a / 2)) < 0.01 && U.s > 0.1) exits.push(way);
        } else if (way.length < 4 && k.id !== id) look(k.id, U, way);
      }
    };
  look(whole.id, HERE, []);
  return { S, ink, whole, exits, looks: list };
}
