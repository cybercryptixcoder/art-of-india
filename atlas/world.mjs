// Gets a design ready to be painted and travelled through.
//
// A design is a set of shapes, each with a list of what it holds: {id, T: where, look: how it is coloured there}. That list
// never ends up at a "last" shape, because a leaf holds leaves. So there is no bottom, and no top either: the whole picture is
// itself a leaf that can lie in a bigger one.
//
// "look" is a number that stands for a colour set, a colour and so on. kid.look[l] = the look of a kid in a shape with look l.

import { then, undo, HERE } from './place.mjs';

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const DEEPEST = 0.34; // no edge in the stone is wider than this, in units of the drawing

export function world({ shapes, looks, all, relief, pen, whole, also = [], deep = 1 }) {
  const S = {};
  for (const id in shapes) {
    const { out, kids, lines } = shapes[id],
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
      r = Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))); // everything lies within r of the middle
    let area = 0,
      round = 0;
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length];
      area += (p[0] * q[1] - q[0] * p[1]) / 2;
      round += Math.hypot(q[0] - p[0], q[1] - p[1]);
    });
    area = Math.abs(area);
    S[id] = {
      id,
      out,
      c,
      r,
      area,
      round,
      pen: pen(id, Math.min(r, area / r)),
      thick: Math.min(r, area / r), // how wide it is on average: thin shapes get thin edges in the stone
      lines,
      // e = how high a kid stands out of the stone, or how deep it is cut in, in units of its own
      kids: kids.map((k, i) => ({ ...k, i, back: undo(k.T) })),
      leads: true,
    };
  }
  // drawings made of an art form's shapes can be much larger than the art form itself: deep = how many times
  const made = new Set(also.map(a => a.id));
  for (const id of made) for (const k of S[id].kids) if (!made.has(k.id) && k.id.startsWith('my ')) made.add(k.id);
  for (const id in S)
    for (const k of S[id].kids)
      k.e =
        relief &&
        Math.min(relief * (k.id === whole.id ? 0.11 : 1) * S[k.id].thick, (DEEPEST * (made.has(id) ? deep : 1)) / k.T.s);

  // Does a shape lead on for ever? A stroke holds nothing, so it does not: nobody should be steered into it.
  for (let again = true; again; ) {
    again = false;
    for (const id in S) if (S[id].leads && !S[id].kids.some(k => S[k.id].leads)) (S[id].leads = false), (again = true);
  }
  // What can be found inside a shape, however deep? From some shapes there is a way back to the whole, from others not.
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
      seen[key] = { id, l, fill: hex(all[l].fill), mean: hex(all[l].fill) };
      list.push(seen[key]);
    };
  for (const { id, looks } of [whole, ...also]) for (const l of looks) visit(id, l);
  for (let i = 0; i < list.length; i++) for (const k of S[list[i].id].kids) visit(k.id, k.look[list[i].l]);
  const shade = all.map(a => ({
      line: hex(a.line),
      tone: hex(a.tone),
      dark: a.dark && hex(a.dark),
      light: a.light && hex(a.light),
      cut: a.cut,
    })),
    length = m => m.pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - m.pts[i - 1][0], p[1] - m.pts[i - 1][1]) : 0), 0);
  for (const id in S) S[id].drawn = S[id].lines.reduce((t, m) => t + m.w * length(m), 0) * 0.6; // some of it is covered
  for (let round = 0; round < 10; round++)
    for (const it of list) {
      const o = S[it.id],
        sum = it.fill.map((v, j) => v * o.area + o.drawn * (shade[it.l].tone[j] - v));
      for (const k of o.kids) {
        const kid = S[k.id],
          l = k.look[it.l],
          m = seen[k.id + ' ' + l].mean,
          s2 = k.T.s * k.T.s,
          line = kid.round * kid.pen,
          q = shade[l],
          edge = Math.min(2.5 * kid.r * k.e, 0.3 * kid.area); // the strip on one side that light or shadow falls on
        for (let j = 0; j < 3; j++) {
          let v = kid.area * (m[j] - it.fill[j]) + line * (q.line[j] - m[j] / 2 - it.fill[j] / 2);
          if (edge && q.cut) v += edge * (0.8 * (q.light[j] - it.fill[j]) + 2 * (q.dark[j] - m[j]));
          else if (edge)
            v +=
              edge *
              (1.4 * (q.dark[j] - it.fill[j]) +
                0.7 * (q.light[j] - it.fill[j]) +
                0.36 * (q.dark[j] - m[j]) +
                0.5 * (q.light[j] - m[j]));
          sum[j] += s2 * v;
        }
      }
      it.mean = sum.map(v => Math.max(0, Math.min(255, v / o.area)));
    }
  for (const id in S) S[id].mean = [];
  for (const { id, l, mean } of list) S[id].mean[l] = '#' + mean.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

  // Ways out: places in the picture where the whole picture lies the right way up and is not too small. Zooming out uses one
  // of them to find out what is around. Each must fit every colouring that the whole picture can have.
  const exits = [],
    starts = new Set(whole.looks),
    fits = way => {
      const ends = whole.looks.map(l => {
        let id = whole.id;
        for (const i of way) (l = S[id].kids[i].look[l]), (id = S[id].kids[i].id);
        return l;
      });
      return new Set(ends).size === starts.size && ends.every(l => starts.has(l));
    },
    look = (id, T, path) => {
      for (const k of S[id].kids) {
        const U = then(T, k.T),
          way = [...path, k.i];
        if (k.id === whole.id) exits.push({ way, s: U.s, tilt: Math.abs(Math.sin(U.a / 2)) });
        else if (way.length < 4 && k.id !== id && U.s > 0.02 && exits.length < 60000) look(k.id, U, way);
      }
    };
  look(whole.id, HERE, []);
  const good = exits.filter(e => fits(e.way)),
    upright = good.filter(e => e.tilt < 0.02),
    use = upright.length ? upright : good,
    big = Math.max(...use.map(e => e.s));
  // the largest one comes first: that is where the picture lies at the start
  const ways = use.filter(e => e.s > 0.4 * big).sort((a, b) => b.s - a.s);
  return { S, all, relief, whole, also, exits: ways.map(e => e.way), looks: list };
}
