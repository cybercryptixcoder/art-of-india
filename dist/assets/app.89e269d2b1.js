const { HERE, move, then, undo } = (() => {
// Placements: move, turn, mirror, resize, and nothing else. {x, y, s: scale, a: angle, m: 1, or -1 if mirrored}

const HERE = { x: 0, y: 0, s: 1, a: 0, m: 1 };
const move = (T, x, y) => {
  const c = Math.cos(T.a),
    n = Math.sin(T.a),
    X = T.m * x;
  return [T.x + T.s * (X * c + y * n), T.y + T.s * (-X * n + y * c)];
};
/** Do B, then A. */
const then = (A, B) => {
  const [x, y] = move(A, B.x, B.y);
  return { x, y, s: A.s * B.s, a: (A.a + A.m * B.a) % (2 * Math.PI), m: A.m * B.m };
};
/** The placement that takes A back. */
const undo = A => {
  const T = { x: 0, y: 0, s: 1 / A.s, a: -A.m * A.a, m: A.m },
    [x, y] = move(T, A.x, A.y);
  return { ...T, x: -x, y: -y };
};

return { HERE, move, then, undo };
})();
const { STYLES, dress } = (() => {
// The same drawing in three styles. A style decides colours, lines and depth. It never moves or changes a shape.
//   painted   flat colour with outlines
//   carved    raised from the stone or cut into it, in the same colours
//   drawn     only lines, dark on light and light on dark by turns

const STYLES = ['painted', 'carved', 'drawn'];
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  hex = v =>
    '#' +
    v
      .map(x =>
        Math.round(Math.max(0, Math.min(255, x)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
const blend = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)];
  return hex(p.map((v, i) => v + (q[i] - v) * t));
};
/** How light a colour looks, from 0 to 1. */
const lightness = c => {
  const [r, g, b] = rgb(c).map(v => (v / 255) ** 2.2);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) ** (1 / 2.2);
};
const INKS = ['#1c1a2e', '#7f2418', '#17386b', '#0d4f45'],
  PAPER = '#fbf4e4';

/** Reads the data of pack.mjs into a design that world.mjs understands. start = which colour set comes first. */
function dress(data, style = 'painted', start = 0) {
  const { fills, colours, sets, kinds } = data,
    SETS = colours.length,
    F = fills.length,
    looks = SETS * F * 2, // a look is a colour set, a colour in it, and whether it is cut in
    number = (set, fill, cut) => set + SETS * (fill + F * cut),
    steps = data.looks.map(([fill, turn, pal, cut]) =>
      Array.from({ length: looks }, (_, l) => {
        const set = l % SETS;
        return number(pal >= 0 ? pal : turn ? ((set >= sets ? 0 : set) + turn) % sets : set, fill, cut);
      }),
    ),
    ink = INKS[start % INKS.length],
    dark = colours.map(c => c.dark || blend(c.ground, '#000000', 0.62)),
    light = colours.map(c => c.light || blend(c.ground, '#ffffff', 0.62)),
    all = Array.from({ length: looks }, (_, l) => {
      const set = l % SETS,
        name = fills[Math.floor(l / SETS) % F],
        cut = l >= SETS * F;
      if (style === 'drawn') {
        const [back, front] = (set + start) % 2 ? [ink, PAPER] : [PAPER, ink];
        return { fill: cut ? blend(back, front, 0.16) : back, line: front, tone: blend(back, front, 0.74), cut };
      }
      const fill = colours[set][name],
        line = colours[set].line || '#1b1320';
      return {
        fill,
        line,
        tone: lightness(fill) < 0.42 ? blend(fill, '#ffffff', 0.36) : blend(fill, blend(line, '#000000', 0.2), 0.5),
        dark: dark[set],
        light: light[set],
        cut,
      };
    });
  // how the whole picture is coloured where it lies inside itself
  const whole = kinds[data.first].id,
    seen = {};
  for (const k of kinds)
    for (const h of k.holds) if (h[0] === data.first) seen[data.looks[h[6]][0]] = (seen[data.looks[h[6]][0]] || 0) + 1;
  const ground = data.ground ?? (seen[0] ? 0 : +Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0]);
  const shapes = {},
    own = new Set(data.also);
  for (const k of kinds) {
    const pairs = f => Array.from({ length: f.length / 2 }, (_, i) => [f[2 * i], f[2 * i + 1]]);
    shapes[k.id] = {
      out: pairs(k.out),
      lines: k.lines.map(([w, closed, pts]) => ({ w: style === 'drawn' ? w * 1.35 : w, closed: !!closed, pts: pairs(pts) })),
      kids: k.holds.map(([id, x, y, s, a, m, l]) => ({ id: kinds[id].id, T: { x, y, s, a, m }, look: steps[l] })),
      pen: k.pen,
    };
  }
  return {
    shapes,
    looks,
    all,
    relief: style === 'carved' ? 0.165 : 0,
    // where there is nothing but lines, every shape needs one that can be seen (in Warli they have none)
    pen: (id, thick) =>
      style === 'drawn' && !own.has(id) ? Math.max(shapes[id].pen, (id === whole ? 0.014 : 0.066) * thick) : shapes[id].pen,
    whole: { id: whole, looks: Array.from({ length: sets }, (_, i) => number((i + start) % sets, ground, 0)) },
    // drawings made of this art form's shapes, which are not found in it: see compose.mjs
    deep: data.deep,
    also: (data.also || []).map(id => ({
      id,
      looks: Array.from({ length: sets }, (_, i) => number((i + start) % sets, ground, 0)),
    })),
  };
}

return { STYLES, dress };
})();
const { world } = (() => {
// Gets a design ready to be painted and travelled through.
//
// A design is a set of shapes, each with a list of what it holds: {id, T: where, look: how it is coloured there}. That list
// never ends up at a "last" shape, because a leaf holds leaves. So there is no bottom, and no top either: the whole picture is
// itself a leaf that can lie in a bigger one.
//
// "look" is a number that stands for a colour set, a colour and so on. kid.look[l] = the look of a kid in a shape with look l.



const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const DEEPEST = 0.34; // no edge in the stone is wider than this, in units of the drawing

function world({ shapes, looks, all, relief, pen, whole, also = [], deep = 1 }) {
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

return { world };
})();
const { painter } = (() => {
// Paints one part of the picture at one size.
//
// It does only work that can be seen. A shape outside the part is skipped with everything in it, and a shape too small to
// make out becomes a dot of its average colour. So the cost depends on the size of the screen, never on how deep you are.
//
// Small copies of the same shape are everywhere, and at the size of a fingernail they are full of tiny things. Each is drawn
// once from its shapes at that size, and then used like a stamp.
//
// In the carved style, light falls from the upper left, whichever way a shape is turned. A raised shape throws a shadow to the
// lower right, and its own edge is lit on one side and dark on the other. In a shape that is cut in, the shadow lies inside.
// All of this is flat colour in proportion to the shape, so zooming changes its size and nothing else.



// ---- Outlines ----
// An outline is a list of points. Joined by straight lines it would show corners once it is enlarged enough, so each piece
// is a curve instead: it leaves a point in the same direction in which the piece before it arrived. Only a real corner,
// where the outline turns sharply, stays a corner.
const SHARP = Math.cos((28 * Math.PI) / 180);
/** For each point: the curve to the next one, as the two handles of a Bezier curve [x1, y1, x2, y2]. */
function curves(out) {
  const n = out.length,
    to = out.map((p, i) => {
      const q = out[(i + 1) % n],
        L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-12;
      return [(q[0] - p[0]) / L, (q[1] - p[1]) / L, L];
    }),
    ways = out.map((_, i) => {
      const a = to[(i + n - 1) % n],
        b = to[i];
      if (a[0] * b[0] + a[1] * b[1] < SHARP) return null; // a corner
      // the direction of the circle through this point and its neighbours
      const x = a[0] * b[2] + b[0] * a[2],
        y = a[1] * b[2] + b[1] * a[2],
        L = Math.hypot(x, y);
      return [x / L, y / L];
    });
  return out.map((p, i) => {
    const q = out[(i + 1) % n],
      [dx, dy, L] = to[i],
      a = ways[i] || [dx, dy],
      b = ways[(i + 1) % n] || [dx, dy],
      turn = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))),
      h = turn < 1e-4 ? L / 3 : ((4 / 3) * Math.tan(turn / 4) * L) / (2 * Math.sin(turn / 2)); // right for a piece of a circle
    return [p[0] + a[0] * h, p[1] + a[1] * h, q[0] - b[0] * h, q[1] - b[1] * h];
  });
}

/**
 * A shape far larger than the screen. Canvas works with short numbers and would draw it in the wrong place. So its points are
 * placed here in full precision, curves near the screen are cut into short lines, and only the part near the screen is kept.
 */
function huge(o, place, W, H, lw) {
  const e = lw / 2 + 8,
    X0 = -e,
    Y0 = -e,
    X1 = W + e,
    Y1 = H + e,
    n = o.out.length,
    Q = o.out.map(p => place(p[0], p[1])),
    fine = Math.max(0.2, 2e-13 * Math.hypot(Q[0][0] - Q[n >> 1][0], Q[0][1] - Q[n >> 1][1])), // never millions of points
    points = [];
  const cut = (a, b, c, d, deep) => {
    // the curve lies within its four points: if these are off the screen, or in line, a straight line will do
    if (
      deep > 24 ||
      Math.max(a[0], b[0], c[0], d[0]) < X0 ||
      Math.min(a[0], b[0], c[0], d[0]) > X1 ||
      Math.max(a[1], b[1], c[1], d[1]) < Y0 ||
      Math.min(a[1], b[1], c[1], d[1]) > Y1 ||
      Math.abs(a[0] - 2 * b[0] + c[0]) +
        Math.abs(a[1] - 2 * b[1] + c[1]) +
        Math.abs(b[0] - 2 * c[0] + d[0]) +
        Math.abs(b[1] - 2 * c[1] + d[1]) <
        fine
    )
      return void points.push(a);
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      ab = mid(a, b),
      bc = mid(b, c),
      cd = mid(c, d),
      l = mid(ab, bc),
      r = mid(bc, cd),
      m = mid(l, r);
    cut(a, ab, l, m, deep + 1);
    cut(m, r, cd, d, deep + 1);
  };
  o.curves.forEach((h, i) => cut(Q[i], place(h[0], h[1]), place(h[2], h[3]), Q[(i + 1) % n], 0));

  let R = points;
  for (const [i, lim, sign] of [
    [0, X0, 1],
    [0, X1, -1],
    [1, Y0, 1],
    [1, Y1, -1],
  ]) {
    const next = [];
    for (let j = 0; j < R.length; j++) {
      const a = R[j],
        b = R[(j + 1) % R.length],
        A = (a[i] - lim) * sign,
        B = (b[i] - lim) * sign;
      if (A >= 0) next.push(a);
      if (A >= 0 !== B >= 0) next.push([a[0] + ((b[0] - a[0]) * A) / (A - B), a[1] + ((b[1] - a[1]) * A) / (A - B)]);
    }
    R = next;
  }
  const area = new Path2D(),
    rim = new Path2D();
  R.forEach((p, i) => (i ? area.lineTo(p[0], p[1]) : area.moveTo(p[0], p[1])));
  let last = null;
  for (let j = 0; j < points.length; j++) {
    const a = points[j],
      b = points[(j + 1) % points.length],
      d = [b[0] - a[0], b[1] - a[1]];
    let t0 = 0,
      t1 = 1;
    for (const [p, q] of [
      [-d[0], a[0] - X0],
      [d[0], X1 - a[0]],
      [-d[1], a[1] - Y0],
      [d[1], Y1 - a[1]],
    ]) {
      if (!p) {
        if (q < 0) t0 = 2;
        continue;
      }
      if (p < 0) t0 = Math.max(t0, q / p);
      else t1 = Math.min(t1, q / p);
    }
    if (t0 < t1) {
      if (t0 > 0 || last !== a) rim.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
      rim.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
      last = t1 === 1 ? b : null;
    }
  }
  return { area, rim, empty: R.length < 3 };
}

/** The same, moved by d along the light: for shadows and lit edges. Each is traced on its own, and only where it crosses the screen. */
const trace = (o, on, W, H, lw, [lx, ly]) => {
  const done = {};
  o.curves ||= curves(o.out);
  return d =>
    (done[d] ||= huge(
      o,
      (X, Y) => {
        const p = on(X, Y);
        return [p[0] + d * lx, p[1] + d * ly];
      },
      W,
      H,
      lw,
    ));
};

/** The line work of a shape far larger than the screen: curves near the screen are cut into short lines, the rest is skipped. */
function hugeLine({ pts, closed }, place, W, H, lw) {
  const e = lw + 4,
    path = new Path2D(),
    Q = pts.map(p => place(p[0], p[1])),
    fine = Math.max(0.4, 2e-13 * Math.hypot(Q[0][0] - Q[Q.length >> 1][0], Q[0][1] - Q[Q.length >> 1][1])),
    mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    off = (a, b, c) =>
      Math.max(a[0], b[0], c[0]) < -e ||
      Math.min(a[0], b[0], c[0]) > W + e ||
      Math.max(a[1], b[1], c[1]) < -e ||
      Math.min(a[1], b[1], c[1]) > H + e;
  let last = null;
  /** A straight piece: only the part near the screen, since canvas has trouble with far-off points. */
  const to = (a, b) => {
    const d = [b[0] - a[0], b[1] - a[1]];
    let t0 = 0,
      t1 = 1;
    for (const [p, q] of [
      [-d[0], a[0] + e],
      [d[0], W + e - a[0]],
      [-d[1], a[1] + e],
      [d[1], H + e - a[1]],
    ]) {
      if (!p) {
        if (q < 0) t0 = 2;
      } else if (p < 0) t0 = Math.max(t0, q / p);
      else t1 = Math.min(t1, q / p);
    }
    if (t0 >= t1) return void (last = null);
    if (t0 > 0 || last !== a) path.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
    path.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
    last = t1 === 1 ? b : null;
  };
  const bend = (a, b, c, deep) => {
    if (off(a, b, c)) return void (last = null);
    if (deep > 20 || Math.abs(a[0] - 2 * b[0] + c[0]) + Math.abs(a[1] - 2 * b[1] + c[1]) < fine) return to(a, c);
    const l = mid(a, b),
      r = mid(b, c),
      m = mid(l, r);
    bend(a, l, m, deep + 1);
    bend(m, r, c, deep + 1);
  };
  const n = Q.length;
  if (closed) for (let i = 0; i < n; i++) bend(mid(Q[(i + n - 1) % n], Q[i]), Q[i], mid(Q[i], Q[(i + 1) % n]), 0);
  else if (n === 2) bend(Q[0], mid(Q[0], Q[1]), Q[1], 0);
  else
    for (let i = 1; i < n - 1; i++)
      bend(i === 1 ? Q[0] : mid(Q[i - 1], Q[i]), Q[i], i === n - 2 ? Q[n - 1] : mid(Q[i], Q[i + 1]), 0);
  return path;
}

/**
 * @returns paint(g, job): how many shapes were drawn.   g = canvas context. job = {
 *   id, look, T   the shape that fills this whole part of the picture, and where it is (see travel.mjs)
 *   e             how far it stands out of the stone
 *   left, top     the corner of the part, in the units that T leads to; y points up
 *   k             pixels per unit
 *   W, H          size of the part in pixels
 *   small         do not look inside shapes that reach less than this many pixels from their middle }
 */
function painter({ S, all }) {
  const paths = {},
    TAU = 2 * Math.PI;
  /** The outline as a path. A small one is made of a few straight lines, a large one of curves. Made when first needed. */
  const outline = (o, r) => {
    const size = r < 4 ? 10 : r < 12 ? 24 : r < 60 ? 90 : 1e9,
      key = o.id + size;
    if (!paths[key]) {
      const p = new Path2D(),
        { out } = o,
        step = Math.max(1, Math.floor(out.length / size));
      p.moveTo(out[0][0], out[0][1]);
      if (size === 1e9) (o.curves ||= curves(out)).forEach((h, i) => p.bezierCurveTo(...h, ...out[(i + 1) % out.length]));
      else for (let i = step; i < out.length; i += step) p.lineTo(out[i][0], out[i][1]);
      p.closePath();
      // everything around the shape, for the shadow on its inner edge
      const around = new Path2D();
      around.rect(o.c[0] - 3 * o.r, o.c[1] - 3 * o.r, 6 * o.r, 6 * o.r);
      around.addPath(p);
      paths[key] = { p, around };
    }
    return paths[key];
  };
  /** The line work of a shape, one path for each width: [[width, path]]. */
  const work = o => {
    if (o.work) return o.work;
    const by = {},
      mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const { w, pts, closed } of o.lines) {
      const p = (by[w] ||= new Path2D()),
        n = pts.length;
      if (closed) {
        p.moveTo(...mid(pts[n - 1], pts[0]));
        pts.forEach((q, i) => p.quadraticCurveTo(...q, ...mid(q, pts[(i + 1) % n])));
        p.closePath();
      } else {
        p.moveTo(...pts[0]);
        if (n === 2) p.lineTo(...pts[1]);
        else
          for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...pts[i], ...(i === n - 2 ? pts[n - 1] : mid(pts[i], pts[i + 1])));
      }
    }
    return (o.work = Object.entries(by).map(([w, p]) => [+w, p]));
  };

  let stamps = new Map(),
    stored = 0;
  const BIGGEST = 32, // pixels from the middle to the edge
    ROOM = 9e6; // pixels of stamps kept at most
  /**
   * A stamp of a shape, at most 1.4 times larger than needed: {canvas, half: half its width, in units of the shape}.
   * With depth it also depends on where the light comes from, as seen by the shape: 16 directions are told apart.
   */
  const stamp = (o, look, r, e, light) => {
    const step = Math.floor(2 * Math.log2(BIGGEST / r)), // 0 for the biggest, then each 1.4 times smaller
      R = BIGGEST / 2 ** (step / 2),
      s = R / o.r,
      high = e * s > 0.7 ? Math.round(2 * Math.log2(e / o.r)) : null,
      way = high === null ? 0 : (Math.round((Math.atan2(light[1], light[0]) / TAU) * 16) + 16) % 16,
      key = `${o.id} ${look} ${step} ${high} ${way}`;
    let it = stamps.get(key);
    if (it) return it;
    const E = high === null ? 0 : o.r * 2 ** (high / 2),
      half = Math.ceil(R + (o.pen * s) / 2) + 1,
      canvas = new OffscreenCanvas(2 * half, 2 * half),
      // upside down, since y points up in a shape
      T = { x: -o.c[0] * s, y: o.c[1] * s, s, a: Math.PI, m: -1 },
      a = (way / 16) * TAU;
    draw(
      canvas.getContext('2d', { willReadFrequently: true }),
      [[o.id, look, T, E]],
      -half,
      half,
      1,
      2 * half,
      2 * half,
      1.4,
      false,
      [Math.SQRT2 * Math.cos(a), Math.SQRT2 * Math.sin(a)],
    );
    if ((stored += 4 * half * half) > ROOM) (stamps = new Map()), (stored = 0);
    stamps.set(key, (it = { canvas, half: half / s }));
    return it;
  };

  /** Draw a few shapes, each [id, look, T, e: how far it stands out], with all that is in them. */
  function draw(g, list, left, top, k, W, H, small, stamping, light, ground) {
    let drawn = 0;
    /** Where a shape lies, or null if nothing of it can be seen. more = how far around it to look, in its own units. */
    const find = ([id, , T], more) => {
      const o = S[id],
        z = T.s * k, // pixels per unit of this shape
        r = o.r * z;
      if (r < small * 0.28) return null;
      const c = Math.cos(T.a),
        n = Math.sin(T.a),
        m = r + more * z,
        mx = (T.x + T.s * (T.m * o.c[0] * c + o.c[1] * n) - left) * k,
        my = (top - T.y - T.s * (-T.m * o.c[0] * n + o.c[1] * c)) * k;
      if (mx + m < -2 || mx - m > W + 2 || my + m < -2 || my - m > H + 2) return null;
      const lw = o.pen * z,
        on = (X, Y) => [(T.x + T.s * (T.m * X * c + Y * n) - left) * k, (top - T.y - T.s * (-T.m * X * n + Y * c)) * k],
        far = r > 4000 && trace(o, on, W, H, lw, light);
      return {
        o,
        T,
        z,
        r,
        c,
        n,
        lw,
        on,
        far,
        /** Get ready to draw the shape, moved by d along the light, and give its path. */
        ready: (d = 0) => {
          if (far) return g.setTransform(1, 0, 0, 1, 0, 0), far(d).area;
          g.setTransform(
            z * T.m * c,
            z * T.m * n,
            z * n,
            -z * c,
            (T.x - left) * k + d * light[0],
            (top - T.y) * k + d * light[1],
          );
          return outline(o, r).p;
        },
      };
    };
    /**
     * Shapes that lie side by side. In stone they stand equally high, so they throw no shadow on each other, only on the ground
     * between them. That is why all shadows and lit edges come first, and then the shapes.
     */
    const group = items => {
      for (const it of items) {
        const e = it[3];
        if (!e) continue;
        const f = find(it, 3 * e);
        if (!f) continue;
        const E = e * f.z,
          { dark, light: lit, cut } = all[it[1]];
        if (E < 0.25 || f.r < small) continue;
        if (cut) {
          g.fillStyle = lit;
          g.fill(f.ready(E * 0.8));
        } else {
          g.fillStyle = dark;
          g.globalAlpha = 0.38;
          g.fill(f.ready(E * 2.1));
          g.globalAlpha = 1;
          g.fill(f.ready(E));
          g.fillStyle = lit;
          g.fill(f.ready(-E * 0.7));
        }
      }
      for (const it of items) shape(it);
    };
    const shape = it => {
      const f = find(it, 0);
      if (!f) return;
      const [, look, T, e] = it,
        { o, z, r, c, n, lw, on, far, ready } = f,
        { fill, line, tone } = all[look],
        E = e * z,
        open = r > small;
      if (far && far(0).empty) return;
      if (stamping && open && r < BIGGEST && (o.kids.length > 4 || E > 0.7)) {
        const { canvas, half } = stamp(o, look, r, e, [T.m * c * light[0] + T.m * n * light[1], n * light[0] - c * light[1]]);
        ready();
        g.drawImage(canvas, o.c[0] - half, o.c[1] - half, 2 * half, 2 * half);
        drawn++;
        return;
      }
      const path = ready();
      g.fillStyle = open ? fill : o.mean[look];
      g.fill(path);
      drawn++;
      if (open) {
        if (E > 0.7) edges(all[look], E, ready, far ? null : outline(o, r).around);
        inner(o, tone, z, on, far);
        if (o.kids.length) group(o.kids.map(kid => [kid.id, kid.look[look], then(T, kid.T), kid.e]));
      }
      if (lw < 0.07) return;
      ready();
      g.strokeStyle = line;
      g.lineWidth = far ? lw : o.pen;
      g.stroke(far ? far(0).rim : path);
    };
    /** The inner edges of a carved shape: light on one side, shadow on the other. around = everything around it, as a path. */
    const edges = ({ dark, light: lit, cut }, E, ready, around) => {
      g.save();
      g.clip(ready());
      const strip = (d, colour, alpha) => {
        g.fillStyle = colour;
        g.globalAlpha = alpha;
        const path = ready(d);
        let all = around;
        if (!all) {
          all = new Path2D();
          all.rect(-20, -20, W + 40, H + 40);
          all.addPath(path);
        }
        g.fill(all, 'evenodd');
      };
      if (cut) strip(E * 3.2, dark, 0.45), strip(E * 1.4, dark, 0.6);
      else strip(-E * 1.2, dark, 0.3), strip(E * 0.9, lit, 0.55);
      g.restore();
      ready();
    };
    /** The line work inside a shape. The transform must be ready. */
    const inner = (o, tone, z, on, far) => {
      if (!o.lines.length || o.r * z < 9) return;
      g.strokeStyle = tone;
      if (far) {
        for (const l of o.lines) {
          g.lineWidth = l.w * z;
          g.stroke(hugeLine(l, on, W, H, l.w * z));
        }
      } else
        for (const [w, path] of work(o)) {
          if (w * z < 0.1) continue;
          g.lineWidth = w;
          g.stroke(path);
        }
    };
    g.lineJoin = g.lineCap = 'round';
    if (ground) {
      // the shape that fills everything: its colour is there already, now its edges if they are near, and its line work
      const [id, look, T, e] = ground,
        o = S[id],
        z = T.s * k,
        E = e * z,
        c = Math.cos(T.a),
        n = Math.sin(T.a),
        on = (X, Y) => [(T.x + T.s * (T.m * X * c + Y * n) - left) * k, (top - T.y - T.s * (-T.m * X * n + Y * c)) * k];
      if (E > 0.7) {
        const far = trace(o, on, W, H, 0, light);
        edges(all[look], E, (d = 0) => (g.setTransform(1, 0, 0, 1, 0, 0), far(d).area), null);
      }
      inner(o, all[look].tone, z, on, true);
      group(list);
    } else for (const it of list) shape(it); // for a stamp: its shadow is drawn where it is used
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  }

  return function paint(g, { id, look, T, e = 0, left, top, k, W, H, small = 2.2 }) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = all[look].fill;
    g.fillRect(0, 0, W, H);
    const kids = S[id].kids.map(kid => [kid.id, kid.look[look], then(T, kid.T), kid.e]);
    return draw(g, kids, left, top, k, W, H, small, !globalThis.NO_STAMPS, [1, 1], [id, look, T, e]);
  };
}

return { painter };
})();
const { traveller, pick } = (() => {
// Knows where you are, however deep that is.
//
// Numbers in a computer have about 16 digits, so a position measured from where you began is useless after a zoom of
// a million billion times. So nothing is measured from there. You are always "in some shape": the smallest one that fills
// the whole screen. Its place is kept in ordinary numbers, everything outside it is only remembered as a way back, and when
// a shape inside it grows to fill the screen, that one takes over. Zooming out does the same the other way.
//
// Since the picture holds itself, there is always a next shape, in both directions.
//
// A place is {id, look, up: the place around it, kid: which of its kids this is}. T (always kept apart from it) says where
// that shape lies on the screen: units there are pixels, 0,0 is the middle, y points up.



/** A fixed number from 0 to 1 for each pair. The same every time: nothing here is left to chance. */
const pick = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function traveller({ S, whole, exits }) {
  // ---- small geometry ----
  const inside = (o, x, y) => {
    let c = false;
    for (let Q = o.out, i = 0, j = Q.length - 1; i < Q.length; j = i++)
      if (Q[i][1] > y !== Q[j][1] > y && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c;
    return c;
  };
  /** The point of an outline nearest to x, y: [distance, x, y]. */
  const nearest = (o, x, y) => {
    let best = Infinity,
      bx = 0,
      by = 0;
    for (let Q = o.out, i = 0; i < Q.length; i++) {
      const a = Q[i],
        b = Q[(i + 1) % Q.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
        px = a[0] + dx * t,
        py = a[1] + dy * t,
        d = (px - x) ** 2 + (py - y) ** 2;
      if (d < best) (best = d), (bx = px), (by = py);
    }
    return [Math.sqrt(best), bx, by];
  };
  /** The roomiest spot in a shape: {x, y, r: how far its edge is}. Worked out when first needed. */
  const roomiest = o => {
    if (o.room) return o.room;
    let best = { x: o.c[0], y: o.c[1], r: 0 };
    for (let step = o.r / 8, x0 = o.c[0], y0 = o.c[1], n = 8; step > o.r / 200; step /= 4, x0 = best.x, y0 = best.y, n = 4)
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = x0 + i * step,
            y = y0 + j * step;
          if (!inside(o, x, y)) continue;
          const r = nearest(o, x, y)[0];
          if (r > best.r) best = { x, y, r };
        }
    return (o.room = best);
  };

  // ---- places ----
  const first = () => ({ id: whole.id, look: whole.looks[0], up: null, kid: -1, out: 0 });
  /** The place around a place. If there is none yet, the whole picture turns out to lie in a bigger one. */
  const around = p => {
    if (p.up) return p.up;
    const n = p.out || 0,
      way = exits[n ? Math.floor(pick(7, n) * exits.length) : 0];
    for (const look of whole.looks) {
      let q = { id: whole.id, look, up: null, kid: -1, out: n + 1 };
      for (const i of way) {
        const kid = S[q.id].kids[i];
        q = { id: kid.id, look: kid.look[q.look], up: q, kid: i };
      }
      if (q.look !== p.look) continue;
      p.up = q.up;
      p.kid = q.kid;
      return p.up;
    }
    throw new Error('no way out');
  };
  const outward = (p, T) => {
    const up = around(p);
    return [up, then(T, S[up.id].kids[p.kid].back)];
  };
  const inward = (p, T, i) => {
    const kid = S[p.id].kids[i];
    return [{ id: kid.id, look: kid.look[p.look], up: p, kid: i }, then(T, kid.T)];
  };
  /** Does the shape fill the disc of radius r round x, y (in its own units), clear of its line? */
  const fills = (o, x, y, r) =>
    Math.hypot(x - o.c[0], y - o.c[1]) + r < o.r && inside(o, x, y) && nearest(o, x, y)[0] > r + o.pen / 2;
  const touches = (o, x, y, r) =>
    Math.hypot(x - o.c[0], y - o.c[1]) < o.r + r + o.pen && (inside(o, x, y) || nearest(o, x, y)[0] < r + o.pen / 2);

  /** How far the shape of a place stands out of the stone, in its own units. */
  const height = p => S[around(p).id].kids[p.kid].e;

  /** The smallest shape that fills a box on the screen, given any place nearby. box = {x, y: middle, w, h} */
  const enclosing = (p, T, box) => {
    const R = Math.hypot(box.w, box.h) / 2;
    const at = T => move(undo(T), box.x, box.y);
    for (let i = 0; i < 400; i++) {
      const [x, y] = at(T);
      if (fills(S[p.id], x, y, R / T.s)) break;
      [p, T] = outward(p, T);
    }
    deeper: for (let i = 0; i < 4000; i++) {
      const { kids } = S[p.id],
        [x, y] = at(T),
        r = R / T.s;
      for (let j = kids.length - 1; j >= 0; j--) {
        const k = kids[j],
          o = S[k.id],
          [X, Y] = move(k.back, x, y),
          rr = r / k.T.s;
        if (Math.hypot(X - o.c[0], Y - o.c[1]) > o.r + rr + o.pen) continue;
        if (fills(o, X, Y, rr)) {
          [p, T] = inward(p, T, j);
          continue deeper;
        }
        if (touches(o, X, Y, rr)) break; // drawn on top of whatever comes before it, and it does not fill the box
      }
      break;
    }
    return [p, T];
  };

  /**
   * Zooming needs a point that stays where it is. Under the pointer there may be plain colour or a black line, and zooming
   * into that for ever would show nothing else. So this returns the nearest point to x, y that lies in a shape, in a shape,
   * in a shape, all the way down to where nothing can be told apart any more. Usually that is a few pixels away.
   */
  const footing = (p, T, x, y) => {
    let [X, Y] = move(undo(T), x, y),
      id = p.id,
      M = T;
    for (let i = 0; i < 60 && S[id].r * M.s > 0.4; i++) {
      let best = null,
        close = Infinity;
      const { kids } = S[id];
      for (let j = kids.length - 1; j >= 0; j--) {
        const k = kids[j],
          o = S[k.id];
        if (!o.leads) continue;
        const [u, v] = move(k.back, X, Y),
          // on plain colour, rather go to a shape from which there is a way back to the whole picture
          pull = k.T.s * (S[id].returns && !o.returns ? 2.5 : 1),
          far = Math.max(0, Math.hypot(u - o.c[0], v - o.c[1]) - o.r) * pull;
        if (far >= close) continue;
        if (!far && inside(o, u, v)) {
          best = { k, o, u, v, in: true };
          break;
        }
        const [d, nx, ny] = nearest(o, u, v);
        if (d < o.pen / 2) {
          // on the line around it, which lies on top of what comes before
          best = { k, o, u, v, nx, ny };
          break;
        }
        if (d * pull < close) (close = d * pull), (best = { k, o, u, v, nx, ny });
      }
      const { k, o } = best,
        room = roomiest(o),
        edge = best.in ? nearest(o, best.u, best.v) : [0, best.nx, best.ny],
        want = 0.12 * room.r;
      let [u, v] = [best.u, best.v];
      if (edge[0] < want) {
        // too near the edge, or outside: step in a little, towards the roomiest spot
        const dx = room.x - edge[1],
          dy = room.y - edge[2],
          len = Math.hypot(dx, dy) || 1;
        for (let t = want; ; t *= 1.5) {
          if (t >= len) {
            [u, v] = [room.x, room.y];
            break;
          }
          u = edge[1] + (dx / len) * t;
          v = edge[2] + (dy / len) * t;
          if (inside(o, u, v) && nearest(o, u, v)[0] >= want * 0.6) break;
        }
      }
      [X, Y, id, M] = [u, v, k.id, then(M, k.T)];
    }
    return move(M, X, Y);
  };

  // ---- the dive ----
  /** How good each kid of a shape is to dive into: large, well away from the line around it, and with a lot to find in it. */
  const worth = id => {
    if (S[id].worth) return S[id].worth;
    const back = S[id].kids.some(k => S[k.id].returns);
    return (S[id].worth = S[id].kids.map(k => {
      const o = S[k.id];
      if (!o.leads || (back && !o.returns)) return 0;
      const heart = roomiest(o),
        [x, y] = move(k.T, heart.x, heart.y),
        clear = Math.min(1, nearest(S[id], x, y)[0] / roomiest(S[id]).r),
        size = (o.r * k.T.s) / S[id].r; // on the way to a tiny one there would be nothing to see
      return size ** 1.7 * Math.min(1, size / 0.07) ** 3 * clear ** 1.5 * (o.reach / S[id].reach);
    }));
  };
  /** Is a spot on the screen covered by the line of something that lies on top? above = the way here: [{id, T, kid}]. */
  const covered = (x, y, r, above) =>
    above.slice(-4).some(({ id, T, kid }) => {
      const [X, Y] = move(undo(T), x, y),
        { kids } = S[id];
      if (nearest(S[id], X, Y)[0] < S[id].pen / 2 + r / T.s) return true; // or by the line around it all
      for (let j = kid + 1; j < kids.length; j++) {
        const k = kids[j],
          o = S[k.id];
        if (Math.hypot(X - k.T.x, Y - k.T.y) > (Math.hypot(...o.c) + 2 * o.r) * k.T.s + (2 * r) / T.s) continue;
        const [u, v] = move(k.back, X, Y);
        if (touches(o, u, v, r / T.s / k.T.s)) return true;
      }
      return false;
    });
  /** Which kid to dive into next. Also prefers what keeps things upright and what has not been seen lately. */
  const choose = (id, T, recent, dive, n, above) => {
    const list = [];
    worth(id).forEach((w, i) => {
      if (!w) return;
      const k = S[id].kids[i],
        a = T.a + T.m * k.T.a,
        tilt = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
        likes = w * Math.exp(-1.1 * tilt) * 0.2 ** recent.filter(r => r === k.id).length,
        score = pick(dive * 977 + n, i) ** (1 / Math.max(likes, 1e-9)); // a fair draw in which each kid has "likes" tickets
      list.push([score, i]);
    });
    list.sort((a, b) => b[0] - a[0]);
    for (const [, i] of list.slice(0, 300)) {
      const k = S[id].kids[i],
        o = S[k.id],
        M = then(T, k.T);
      if (!covered(...move(M, ...o.c), 0.3 * o.r * M.s, [...above, { id, T, kid: i }])) return i;
    }
    return list[0][1];
  };
  /**
   * A dive follows a path: kid, kid of that kid, and so on. All of them close in on a single point, and zooming in on
   * exactly that point needs no sideways steering at all.
   */
  const diver = (p, T, dive) => {
    let path = [],
      n = 0,
      at = p,
      recent = [];
    // start with what is in the middle of the screen, as long as it is large
    {
      let [q, M] = [p, T];
      for (let i = 0; i < 40; i++) {
        const [x, y] = footing(q, M, 0, 0),
          j = S[q.id].kids.findLastIndex(k => S[k.id].leads && inside(S[k.id], ...move(k.back, ...move(undo(M), x, y))));
        if (j < 0) break;
        const [a, b] = inward(q, M, j);
        if (S[a.id].r * b.s < 150 || (S[q.id].returns && !S[a.id].returns)) break;
        path.push(j);
        [q, M] = [a, b];
      }
    }
    return {
      /** Where the path leads, on the screen. */
      goal(p, T) {
        if (p !== at) {
          // the camera has gone over to another shape: usually the next one on the path
          const line = [];
          let q = p;
          while (q && q !== at) line.unshift(q.kid), (q = q.up);
          if (q === at && line.every((k, i) => k === path[i])) path.splice(0, line.length);
          else {
            let back = [];
            for (q = at; q && q !== p; q = q.up) back.unshift(q.kid);
            if (q === p) path = [...back, ...path];
            else path = [];
          }
          at = p;
        }
        let M = T,
          { id, look } = p;
        const above = [];
        for (let i = 0; i < 60; i++) {
          if (i === path.length) {
            const j = choose(id, M, recent, dive, n++, above);
            path.push(j);
            recent = [S[id].kids[j].id, ...recent].slice(0, 6);
          }
          const k = S[id].kids[path[i]];
          above.push({ id, T: M, kid: path[i] });
          [id, look, M] = [k.id, k.look[look], then(M, k.T)];
          if (S[id].r * M.s < 0.02) break;
        }
        return move(M, S[id].c[0], S[id].c[1]);
      },
    };
  };

  return { first, around, height, outward, inward, enclosing, footing, diver, roomiest: id => roomiest(S[id]), HERE };
}

return { traveller, pick };
})();

(() => {
  const words = document.getElementById('note');
  try {
    if (![].findLast || !window.HTMLDialogElement || !new OffscreenCanvas(1, 1).getContext('2d')) throw 0;
  } catch {
    words.style.animation = 'none';
    words.textContent = 'Please open this page in a recent version of Chrome, Safari, Firefox or Edge.';
    return;
  }
  words.textContent = '';
  document.body.classList.add('on');
const NAME = "Endless", GROUPS = ["Painted","Cloth, floor and clay","Carved in stone"], ARTS = [{"id":"madhubani","name":"Madhubani","place":"Mithila, Bihar","group":0,"holds":"Every feather holds the whole peacock.","sets":3,"thumb":"assets/madhubani.5d447df5ab.webp"},{"id":"gond","name":"Gond","place":"Madhya Pradesh","group":0,"holds":"Every leaf holds the whole forest.","sets":4,"thumb":"assets/gond.ed46d7aab7.webp"},{"id":"warli","name":"Warli","place":"Maharashtra","group":0,"holds":"Every square holds the whole village.","sets":2,"thumb":"assets/warli.7634fea5ad.webp"},{"id":"pattachitra","name":"Pattachitra","place":"Odisha","group":0,"holds":"Every panel holds the whole painting.","sets":3,"thumb":"assets/pattachitra.574316380e.webp"},{"id":"pichwai","name":"Pichwai","place":"Nathdwara, Rajasthan","group":0,"holds":"Every round leaf on the water holds the whole pond.","sets":3,"thumb":"assets/pichwai.c69e0e6910.webp"},{"id":"rajasthani","name":"Painted arches","place":"Jaipur, Rajasthan","group":0,"holds":"Every arch holds the whole gateway.","sets":4,"thumb":"assets/rajasthani.71831ece6c.webp"},{"id":"kalamkari","name":"Kalamkari","place":"Andhra Pradesh","group":1,"holds":"Every mango holds the whole cloth.","sets":3,"thumb":"assets/kalamkari.9ac1481bd3.webp"},{"id":"ajrakh","name":"Ajrakh","place":"Kutch, Gujarat","group":1,"holds":"Every square block holds the whole cloth.","sets":3,"thumb":"assets/ajrakh.68a28587a5.webp"},{"id":"kolam","name":"Kolam","place":"Tamil Nadu","group":1,"holds":"Every square holds the whole kolam.","sets":3,"thumb":"assets/kolam.ba553d93f1.webp"},{"id":"lippan","name":"Lippan","place":"Kutch, Gujarat","group":1,"style":"carved","holds":"Every mirror holds the whole disc.","sets":2,"thumb":"assets/lippan.80b49695f1.webp"},{"id":"tower","name":"Temple tower","place":"Khajuraho, Madhya Pradesh","group":2,"style":"carved","holds":"Every small tower holds the whole tower.","sets":3,"thumb":"assets/tower.af64fe3fc2.webp"},{"id":"wall","name":"Temple wall","place":"Halebidu, Karnataka","group":2,"style":"carved","holds":"Every small shrine holds the whole wall.","sets":3,"thumb":"assets/wall.c0e4cff1c3.webp"},{"id":"ceiling","name":"Marble ceiling","place":"Dilwara, Rajasthan","group":2,"style":"carved","holds":"Every round boss holds the whole ceiling.","sets":3,"thumb":"assets/ceiling.2807df3d26.webp"},{"id":"wheel","name":"Sun wheel","place":"Konark, Odisha","group":2,"style":"carved","holds":"Every medallion holds the whole wheel.","sets":3,"thumb":"assets/wheel.fc906dec41.webp"},{"id":"doorway","name":"Temple doorway","place":"Central India","group":2,"style":"carved","holds":"The door opens on the whole doorway.","sets":3,"thumb":"assets/doorway.4b0ab090b3.webp"},{"id":"gopuram","name":"Gopuram","place":"Tamil Nadu","group":2,"style":"carved","holds":"Every small shrine holds the whole tower.","sets":4,"thumb":"assets/gopuram.deb197f081.webp"},{"id":"palace","name":"Palace front","place":"Jaipur, Rajasthan","group":2,"style":"carved","holds":"Every domed window holds the whole palace.","sets":3,"thumb":"assets/palace.7931ba383a.webp"},{"id":"window","name":"Stone window","place":"Ahmedabad, Gujarat","group":2,"style":"carved","holds":"Every flower holds the whole window.","sets":3,"thumb":"assets/window.4e8af5c7a3.webp"},{"id":"stepwell","name":"Stepwell","place":"Abhaneri, Rajasthan","group":2,"style":"carved","holds":"The water holds the whole well.","sets":3,"thumb":"assets/stepwell.0c233471ba.webp"}];
const HOST = {
      worker: new URL("assets/worker.5584b913c0.js", document.baseURI).href,
      shapes: async id => {
        const answer = await fetch({"madhubani":"assets/madhubani.07f3c8a226.json","gond":"assets/gond.96e9335b61.json","warli":"assets/warli.c1a185330b.json","pattachitra":"assets/pattachitra.5b85bc19aa.json","pichwai":"assets/pichwai.b91ef18509.json","rajasthani":"assets/rajasthani.247c6e49d7.json","kalamkari":"assets/kalamkari.d4d5d5b868.json","ajrakh":"assets/ajrakh.0efc2c98ca.json","kolam":"assets/kolam.d7b74c4a1d.json","lippan":"assets/lippan.071f3afbf4.json","tower":"assets/tower.58d6abed57.json","wall":"assets/wall.8d3b75e763.json","ceiling":"assets/ceiling.2e5d0870cb.json","wheel":"assets/wheel.b5882ddd44.json","doorway":"assets/doorway.b37b67ae34.json","gopuram":"assets/gopuram.a13c243e69.json","palace":"assets/palace.8066730e6f.json","window":"assets/window.bdbb92ddd9.json","stepwell":"assets/stepwell.0e45ff4512.json"}[id]);
        if (!answer.ok) throw Error('HTTP ' + answer.status);
        return answer.text();
      },
    };
// The page: one canvas, a label, a dock, a gallery. It never paints shapes: workers do that in the background, for the part you are looking at and what lies around
// it. The page only moves and scales the latest pictures, so moving stays smooth however long a picture takes.
//
// Zooming changes scale and nothing else. Each picture is painted anew from the shapes, for exactly the size it is shown at.

const $ = id => document.getElementById(id);
let WORLD, way; // of the art form that is shown. The page needs to know the shapes too, to find its way

const view = $('view'),
  g = view.getContext('2d', { alpha: false });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let W, H, dpr;

// ---- where we are ----
let place = null, // the shape that fills the screen
  T = null, // where it is: units are pixels, 0,0 is the middle of the screen, y points up
  depth = 0, // how far in, in doublings since the start
  home = null, // where the first picture is on the screen, as long as that can still be said: {x, y, s}
  speed = { zoom: 0, x: 0, y: 0 }, // how fast things move: doublings and pixels per millisecond
  spot = [0, 0], // the point the zoom is aimed at
  moved = -1e9, // when anything last moved
  settled = null; // place and T for the current view, worked out once for each position

/** The whole picture, as large as fits between the buttons: {s: size, x, y: where its 0,0 comes to lie}. */
function framed() {
  const { out } = WORLD.S[WORLD.whole.id],
    xs = out.map(p => p[0]),
    ys = out.map(p => p[1]),
    [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    [above, below] = W <= 700 ? [72, 138] : W <= 1160 ? [22, 84] : [22, 82],
    s = Math.min((W * 0.95) / (r - l), Math.max(120, H - above - below) / (t - b));
  return { s, x: (-s * (l + r)) / 2, y: (-s * (b + t)) / 2 + (below - above) / 2 };
}
const startSize = () => framed().s;
function start() {
  const { s, x, y } = framed();
  place = way.first();
  home = { x: 0, y: 0, s };
  T = { x, y, s, a: 0, m: 1 };
  depth = 0;
  arrive();
}
/** Go over to the smallest shape that fills the screen. */
function arrive() {
  [place, T] = way.enclosing(place, T, { x: 0, y: 0, w: W, h: H });
  touch();
}
function touch() {
  moved = performance.now();
  settled = null;
  dirty = true;
}
/** Zoom by a factor around a point of the screen, then slide. Every picture we have moves along. */
function shift(f, cx, cy, dx, dy) {
  T = { ...T, x: cx + (T.x - cx) * f + dx, y: cy + (T.y - cy) * f + dy, s: T.s * f };
  home = { ...home, x: cx + (home.x - cx) * f + dx, y: cy + (home.y - cy) * f + dy, s: home.s * f };
  for (const p of pictures.concat(making || [])) {
    p.x = cx + (p.x - cx) * f + dx;
    p.y = cy + (p.y - cy) * f + dy;
    p.w *= f;
    p.h *= f;
  }
  depth += Math.log2(f);
  arrive();
}
const slide = (dx, dy) => {
  shift(1, 0, 0, dx, dy);
  art.trace.x += dx;
  art.trace.y += dy;
};
/** Zoom in or out at a point. Going in, the fixed point is the nearest one that has something in it all the way down. */
function zoom(f, x, y) {
  let c = [x, y];
  if (f > 1) {
    c = way.footing(place, T, x, y);
    // a point far off would be zoomed out of sight, so bring it nearer meanwhile
    const reach = 0.42 * Math.min(W, H),
      d = Math.hypot(c[0] - x, c[1] - y);
    spot = c;
    if (d > reach) {
      const k = 1 / f;
      return shift(f, c[0], c[1], (x - c[0]) * (1 - k), (y - c[1]) * (1 - k));
    }
  } else spot = c;
  shift(f, c[0], c[1], 0, 0);
}

// ---- pictures ----
// {x, y: middle, w, h: size on the screen now, W: pixels across, strips: [{bitmap, top, h}]}
let pictures = [],
  making = null,
  dirty = true,
  quality = 0.6, // of pictures made while moving, 1 = as sharp as the screen
  delay = 60, // how long such a picture takes, in ms
  count = 0,
  turn = 0;
const STRIP_EDGE = 2; // strips overlap by this many pixels, so that no line shows between them
const crew = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
const idle = [],
  queue = [],
  team = [];
for (let i = 0; i < crew; i++) {
  const w = new Worker(HOST.worker);
  team.push(w);
  w.onmessage = ({ data }) => {
    idle.push(w);
    if (data.bitmap) finished(data);
    hand();
  };
  w.onerror = e => {
    console.error('a background worker stopped: ' + e.message);
    note('Something went wrong while painting. Please reload the page.');
  };
}
function hand() {
  while (idle.length && queue.length) idle.pop().postMessage(queue.shift());
}
/** Start a picture of a box on the screen. k = pixels per screen pixel. */
function make(kind, box, k, small) {
  const PW = Math.round(box.w * k),
    PH = Math.round(box.h * k),
    n = crew === 1 ? 1 : clamp(Math.round(PH / 90), 1, crew * 2),
    [p, M] = way.enclosing(place, T, box),
    pic = { ...box, W: PW, H: PH, kind, id: ++count, strips: [], left: n, began: performance.now(), shapes: 0 };
  k = PW / box.w;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.round((PH * i) / n) - STRIP_EDGE),
      b = Math.min(PH, Math.round((PH * (i + 1)) / n) + STRIP_EDGE);
    pic.strips.push({ top: a / PH, h: (b - a) / PH });
    queue.push({
      picture: pic.id,
      strip: i,
      id: p.id,
      look: p.look,
      T: M,
      e: way.height(p),
      left: box.x - box.w / 2,
      top: box.y + box.h / 2 - a / k,
      k,
      W: PW,
      H: b - a,
      small,
    });
  }
  making = pic;
  hand();
}
function drop(p) {
  for (const s of p.strips) s.bitmap?.close();
}
function finished({ picture, strip, bitmap, shapes }) {
  if (!making || making.id !== picture) return bitmap.close();
  making.strips[strip].bitmap = bitmap;
  making.shapes += shapes;
  if (--making.left) return;
  const pic = making;
  making = null;
  pic.ms = performance.now() - pic.began;
  if (pic.kind === 'moving') {
    delay += (pic.ms - delay) * 0.3;
    quality = clamp(quality * clamp((55 / pic.ms) ** 0.35, 0.85, 1.12), 0.34, 1);
  }
  if (fresh) pictures.splice(0).forEach(drop), (fresh = false);
  if (ghost && !ghost.t) ghost.t = performance.now();
  pictures.push(pic);
  tidy();
  dirty = true;
  window.last = pic;
}
let fresh = false; // true after a jump: the old pictures show another place
/** How far a picture is from exactly the right sharpness, in doublings. */
const off = p => Math.abs(Math.log2(p.W / p.w / dpr));
const covers = (p, w, h) => Math.abs(p.x) + w / 2 <= p.w / 2 + 0.5 && Math.abs(p.y) + h / 2 <= p.h / 2 + 0.5;
/** Would some picture still cover the screen after zooming by f around a point? */
const ready = (f = 1, x = 0, y = 0) =>
  pictures.some(p => covers({ x: x + (p.x - x) * f, y: y + (p.y - y) * f, w: p.w * f, h: p.h * f }, W, H));
/** Throw away pictures that are of no more use. */
function tidy() {
  pictures.sort((a, b) => off(b) - off(a)); // best last
  const best = pictures.findLast(p => covers(p, W, H));
  pictures = pictures.filter((p, i) => {
    const gone = Math.abs(p.x) - p.w / 2 > W * 1.5 || Math.abs(p.y) - p.h / 2 > H * 1.5;
    // worse than one that already covers the screen, unless it shows more of what lies around
    const spare = best && p !== best && off(p) > off(best) && (p.w <= best.w || p.w < W * 1.8 || off(p) > 5);
    if (gone || spare || pictures.length - i > 6) return drop(p), false;
    return true;
  });
}
/** Decide what to paint next. */
function plan(now) {
  if (!idle.length && !making) return;
  const still = now - moved > 130 && !gliding && !diving;
  if (making) {
    // moving again: do not wait for a slow picture of where we were
    if (!still && making.kind !== 'moving' && making.kind !== 'around' && !fresh) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].picture === making.id) queue.splice(i, 1);
      drop(making);
      making = null;
    } else return;
  }
  if (idle.length < crew && crew > 1 && queue.length) return;
  const around = pictures.some(p => covers(p, W * 1.7, H * 1.7) && off(p) < 4);
  if (still || fresh) {
    if (settled !== 'sharp' && settled !== 'done') {
      make('sharp', { x: 0, y: 0, w: W * 1.06, h: H * 1.06 }, dpr, 2.2);
      settled = 'sharp';
    } else if (settled === 'sharp') {
      // a whole screen on every side, a little coarser: ready for the next move
      settled = 'done';
      make('around', { x: 0, y: 0, w: W * 3, h: H * 3 }, dpr * 0.35, 2.6);
    }
    return;
  }
  // Moving: paint where the screen will be when the picture is ready.
  const ahead = delay + 30,
    F = 2 ** clamp(speed.zoom * ahead, -1.2, 1.2),
    out = F < 0.995;
  if (!around && (out || turn++ % 3 === 2))
    return make(
      'around',
      { x: 0, y: 0, w: W * 3 * Math.max(1, 1 / F), h: H * 3 * Math.max(1, 1 / F) },
      dpr * 0.3 * Math.min(1, F),
      3,
    );
  const x = spot[0] - (spot[0] + speed.x * ahead) / F,
    y = spot[1] - (spot[1] + speed.y * ahead) / F,
    m = out ? 1.5 : 1.22;
  make('moving', { x, y, w: (W * m) / F, h: (H * m) / F }, dpr * F * quality, 2.8);
}
/** After a switch the old picture fades away over the new one. */
let ghost = null;
function haunt(now) {
  if (!ghost) return;
  const a = ghost.t ? 1 - (now - ghost.t) / FADE : 1;
  if (a <= 0) return void (ghost = null);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = a * a * (3 - 2 * a);
  g.drawImage(ghost.canvas, 0, 0, view.width, view.height);
  g.globalAlpha = 1;
}
const FADE = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420;
function show() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (!pictures.length) {
    g.fillStyle = WORLD.S[place.id].mean[place.look];
    g.fillRect(0, 0, view.width, view.height);
    return;
  }
  pictures.sort((a, b) => off(b) - off(a));
  const first = Math.max(
    0,
    pictures.findLastIndex(p => covers(p, W, H)),
  );
  if (!covers(pictures[first], W, H)) {
    g.fillStyle = WORLD.S[place.id].mean[place.look];
    g.fillRect(0, 0, view.width, view.height);
  }
  for (const p of pictures.slice(first)) {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = off(p) > 0.7 && p.W / p.w > dpr ? 'high' : 'low';
    const x = (p.x - p.w / 2 + W / 2) * dpr,
      y = (H / 2 - p.y - p.h / 2) * dpr,
      w = p.w * dpr,
      h = p.h * dpr;
    if (settled && Math.abs(p.W - w) < 0.01) {
      // exactly the right size: put it on whole pixels, so that it stays perfectly sharp
      for (const s of p.strips) g.drawImage(s.bitmap, Math.round(x), Math.round(y) + Math.round(s.top * p.H));
      continue;
    }
    for (const s of p.strips) g.drawImage(s.bitmap, x, y + s.top * h, w, s.h * h);
  }
}

// ---- moving ----
let gliding = null, // {left: doublings still to go, x, y}
  fling = null,
  diving = null,
  dives = 0,
  pace = 0;
const RATE = 0.62 / 1000; // of a dive, in doublings per millisecond
function glide(by, x = 0, y = 0) {
  const left = gliding && Math.sign(gliding.left) === Math.sign(by) ? gliding.left : 0;
  back = null;
  stop();
  gliding = { left: by + left, x, y };
}
function stop() {
  gliding = null;
  fling = null;
  if (diving) dive(false);
}
function dive(on) {
  diving = on ? way.diver(place, T, ++dives) : null;
  pace = 0;
  $('dive').setAttribute('aria-pressed', !!on);
  $('dive').textContent = on ? 'Pause' : 'Dive';
  if (!on) stir();
}
function jumpHome() {
  stop();
  const s = startSize();
  // near enough to fly back: do that. Otherwise jump.
  if (Math.abs(depth) < 14) {
    back = {
      t: performance.now(),
      last: performance.now(),
      ms: 500 + 320 * Math.abs(depth),
      from: { ...home },
      to: { x: 0, y: 0, s },
    };
    return;
  }
  fresh = true;
  if (making) drop(making), (making = null), (queue.length = 0);
  start();
}
let back = null;
let before = performance.now(),
  was = { depth: 0, x: 0, y: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp(now - before, 1, 50);
  before = now;
  const d0 = depth;
  let mx = 0,
    my = 0;
  if (back) {
    if (now - back.last > 50) back.t += now - back.last - 50; // the page was held up: go on from where it was
    back.last = now;
    const t = clamp((now - back.t) / back.ms, 0, 1),
      e = t * t * (3 - 2 * t),
      s = back.from.s * (back.to.s / back.from.s) ** e,
      q = Math.abs(back.to.s / back.from.s - 1) < 1e-6 ? e : (s - back.from.s) / (back.to.s - back.from.s),
      // the first picture moves in a straight line while it grows or shrinks
      x = back.from.x + (back.to.x - back.from.x) * q,
      y = back.from.y + (back.to.y - back.from.y) * q,
      f = s / home.s;
    spot = f === 1 ? [0, 0] : [(x - home.x * f) / (1 - f), (y - home.y * f) / (1 - f)];
    if (!spot.every(Number.isFinite) || Math.hypot(...spot) > 1e5) spot = [0, 0];
    shift(f, home.x, home.y, x - home.x, y - home.y);
    if (t === 1) {
      back = null;
      if (Math.abs(depth) < 1e-3) start(); // no rounding left over
    }
  } else if (gliding) {
    // not faster than new pictures can be painted: seven doublings a second going in, five going out
    let part = clamp(gliding.left * (1 - Math.exp(-dt / 95)), -0.005 * dt, 0.007 * dt);
    if (Math.abs(gliding.left) < 0.004) part = gliding.left;
    // going out, wait a moment rather than show the edge of what has been painted
    for (let i = 0; i < 8 && part < 0 && ready() && !ready(2 ** part, gliding.x, gliding.y); i++) part = i < 7 ? part / 2 : 0;
    gliding.left -= part;
    zoom(2 ** part, gliding.x, gliding.y);
    if (!gliding.left) gliding = null;
  } else if (fling) {
    slide((mx = fling.x * dt), (my = fling.y * dt));
    fling.x *= Math.exp(-dt / 260);
    fling.y *= Math.exp(-dt / 260);
    if (Math.hypot(fling.x, fling.y) < 0.02) fling = null;
  } else if (diving) {
    pace += (RATE - pace) * (1 - Math.exp(-dt / 500));
    const [x, y] = diving.goal(place, T),
      f = 2 ** (pace * dt),
      near = 1 - f ** -0.55; // the goal drifts to the middle of the screen and stays there
    spot = [x, y];
    shift(f, x, y, -x * near, -y * near);
  }
  // how fast is everything moving?
  const ease = 1 - Math.exp(-dt / 60);
  speed.zoom += ((depth - was.depth) / dt - speed.zoom) * ease;
  speed.x += (slid.x / dt - speed.x) * ease;
  speed.y += (slid.y / dt - speed.y) * ease;
  if (fling) (speed.x = fling.x), (speed.y = fling.y);
  slid.x = slid.y = 0;
  was.depth = depth;
  if (now - moved > 130) speed = { zoom: 0, x: 0, y: 0 };
  plan(now);
  if (depth !== d0 || dirty || ghost) {
    show();
    haunt(now);
    tell();
  }
  dirty = false;
  if (diving && now - stirred > 2600 && !gallery.open) document.body.classList.add('quiet');
}
const slid = { x: 0, y: 0 };
/** How far in, in words. */
function tell() {
  const far = Math.abs(depth),
    ten = far * Math.log10(2),
    n = 2 ** far;
  let text = '';
  if (far > 0.4) {
    if (n < 10) text = n.toFixed(1);
    else if (n < 1e6) text = Number(n.toPrecision(2)).toLocaleString('en');
    else if (ten < 15) {
      const [name, size] = ten < 9 ? ['million', 6] : ten < 12 ? ['billion', 9] : ['trillion', 12];
      text = Number((n / 10 ** size).toPrecision(2)).toLocaleString('en') + ' ' + name;
    } else text = `10<sup>${Math.floor(ten)}</sup>`;
    text += depth > 0 ? '× closer' : '× further out';
  }
  if ($('depth').innerHTML !== text) $('depth').innerHTML = text;
}

// ---- mouse, trackpad, touch, keys ----
const at = e => [e.clientX - W / 2, H / 2 - e.clientY];
let wheelT = 0,
  mouse = false;
const mac = /^Mac/.test(navigator.platform);
/** Is this the wheel of a mouse, or two fingers on a trackpad? Browsers do not say, but the first number of a movement does. */
function isWheel(e) {
  if (e.deltaMode === 1) return true; // counted in lines: Firefox with a mouse
  if (e.deltaX) return false;
  if (Math.abs(e.deltaY) >= 100) return true; // fingers start slowly, a wheel has notches
  if (e.wheelDeltaY && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1) return true;
  const y = e.deltaY * devicePixelRatio;
  return mac && Math.abs(y - Math.round(y)) > 1e-4; // a Mac makes fractions of notches, and whole pixels of fingers
}
view.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const n = performance.now();
    // a mouse wheel zooms; two fingers on a trackpad slide, and pinching them zooms
    if (n - wheelT > 220 && !e.ctrlKey) mouse = isWheel(e);
    wheelT = n;
    if (mouse && !e.ctrlKey && e.deltaY) {
      const y = e.deltaY * (e.deltaMode === 1 ? 33 : 1), // a slow notch on a Mac is only 4 pixels
        by = -Math.sign(y) * clamp(Math.abs(y), 14, 160) * 0.0042;
      return glide(by, ...at(e));
    }
    back = null;
    stop();
    if (e.ctrlKey || e.metaKey)
      zoom(Math.exp(-(Math.abs(e.deltaY) < 50 ? e.deltaY * 0.011 : clamp(e.deltaY, -160, 160) * 0.0025)), ...at(e));
    else {
      slide(-e.deltaX, e.deltaY);
      slid.x -= e.deltaX;
      slid.y += e.deltaY;
    }
  },
  { passive: false },
);
let gs = 1;
view.addEventListener('gesturestart', e => (e.preventDefault(), (gs = 1)));
view.addEventListener('gesturechange', e => {
  e.preventDefault();
  stop();
  zoom(e.scale / gs, ...at(e));
  gs = e.scale;
});
const down = new Map();
let tap = null,
  trail = [];
view.addEventListener('pointerdown', e => {
  view.setPointerCapture(e.pointerId);
  down.set(e.pointerId, [...at(e), ...at(e)]);
  back = null;
  stop();
  trail = [];
});
view.addEventListener('pointermove', e => {
  const p = down.get(e.pointerId);
  if (!p) return;
  const other = [...down].find(([id]) => id !== e.pointerId)?.[1],
    [x, y] = at(e),
    dx = (x - p[0]) / down.size,
    dy = (y - p[1]) / down.size;
  if (other) {
    const f = Math.hypot(x - other[0], y - other[1]) / (Math.hypot(p[0] - other[0], p[1] - other[1]) || 1);
    if (f > 0 && Number.isFinite(f) && f !== 1) zoom(clamp(f, 0.5, 2), (x + other[0]) / 2, (y + other[1]) / 2);
    trail = [];
  } else trail = [...trail.filter(t => e.timeStamp - t[0] < 90), [e.timeStamp, x, y]];
  slide(dx, dy);
  slid.x += dx;
  slid.y += dy;
  p[0] = x;
  p[1] = y;
});
view.addEventListener('pointerup', e => {
  const p = down.get(e.pointerId);
  down.delete(e.pointerId);
  if (!p) return;
  const [x, y] = at(e);
  if (Math.hypot(x - p[2], y - p[3]) > 8) {
    tap = null;
    const [a, b] = [trail[0], trail[trail.length - 1]];
    if (!down.size && trail.length > 2 && e.timeStamp - b[0] < 40 && b[0] > a[0])
      fling = { x: clamp((b[1] - a[1]) / (b[0] - a[0]), -4, 4), y: clamp((b[2] - a[2]) / (b[0] - a[0]), -4, 4) };
    return;
  }
  if (tap && e.timeStamp - tap.t < 450 && Math.hypot(x - tap.x, y - tap.y) < 30) glide(1.7, x, y), (tap = null);
  else tap = { t: e.timeStamp, x, y };
});
view.addEventListener('pointercancel', e => down.delete(e.pointerId));
addEventListener('keydown', e => {
  if (!WORLD || e.metaKey || e.ctrlKey || e.altKey || gallery.open) return;
  stir();
  const go = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (go && e.target.getAttribute?.('role') === 'radio') return; // arrows choose a style there
  if (go) {
    stop();
    fling = { x: go[0] * 0.55, y: go[1] * 0.55 };
  } else if (e.key === '+' || e.key === '=') glide(1);
  else if (e.key === ']') step(1);
  else if (e.key === '[') step(-1);
  else if (e.key === 'g') openGallery();
  else if (e.key === 'c') recolour();
  else if (e.key === 'h') jumpHome();
  else if (/^[123]$/.test(e.key)) restyle(STYLES[e.key - 1]);
  else if (e.key === '-') glide(-1);
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') $('dive').click();
  else return;
  e.preventDefault();
});
$('in').onclick = () => glide(1);
$('out').onclick = () => glide(-1);
$('home').onclick = jumpHome;
$('dive').onclick = () => {
  const on = !diving;
  back = null;
  stop();
  dive(on);
};
function fit() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(W * dpr);
  view.height = Math.round(H * dpr);
}
addEventListener('resize', () => {
  if (!WORLD) return fit();
  const atHome = Math.abs(depth) < 1e-6;
  fit();
  if (atHome) {
    fresh = true;
    start();
  } else arrive();
});
// ---- art forms, styles and colours ----
const gallery = $('gallery'),
  chosen = { art: ARTS[0], style: null, start: 0 }; // style is null until somebody picks one: then it stays
const styleNow = () => chosen.style || chosen.art.style || 'painted';
/** A few words over the picture, for good or for some seconds. */
function note(words = '', seconds = 0) {
  if ($('note').textContent !== words) $('note').textContent = words;
  if (seconds) setTimeout(() => $('note').textContent === words && note(), seconds * 1000);
}
const texts = new Map();
/** The shapes of an art form, as text. They are fetched once; if that fails, twice more. */
function shapes(id) {
  if (!texts.has(id)) {
    const rest = ms => new Promise(done => setTimeout(done, ms)),
      text = HOST.shapes(id)
        .catch(() => rest(700).then(() => HOST.shapes(id)))
        .catch(() => rest(2000).then(() => HOST.shapes(id)));
    texts.set(id, text);
    text.catch(() => texts.delete(id)); // so that the next click tries again
  }
  return texts.get(id);
}
let shown = null, // what is on the screen: {art, style, start, kept: was the style picked}
  asked = 0, // how many changes have been asked for, and which of them is on the screen
  worn = 0,
  anew = false; // go to the start of the art form
/** Show what is chosen. Words and buttons change at once, the picture as soon as its shapes are here. */
async function wear(restart = false) {
  const mine = ++asked,
    { art, start: colouring } = chosen;
  anew ||= restart || art !== shown?.art;
  mark();
  note();
  const slow = setTimeout(() => note(`Loading ${art.name}`), 600);
  let text;
  try {
    text = await shapes(art.id);
  } catch {
    if (mine !== asked) return;
    if (shown) note(`${art.name} did not load. Please try again.`, 6);
    else note('The picture did not load. Please reload the page.');
    worn = asked;
    anew = false;
    if (shown) Object.assign(chosen, { art: shown.art, style: shown.kept, start: shown.start }), mark();
    return;
  } finally {
    clearTimeout(slow);
  }
  if (mine !== asked) return; // something else has been chosen meanwhile
  note();
  worn = mine;
  const data = JSON.parse(text),
    style = styleNow(),
    turns = colouring - (shown?.start ?? 0), // how many colourings further
    first = !shown;
  shown = { art, style, start: colouring, kept: chosen.style };
  // keep what is on the screen until the new picture is ready
  if (view.width && pictures.length) {
    const canvas = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
    canvas.getContext('2d').drawImage(view, 0, 0);
    ghost = { canvas, t: 0 };
  }
  pictures.splice(0).forEach(drop);
  if (making) drop(making), (making = null);
  queue.length = 0;
  fresh = true;
  WORLD = world(dress(data, style, colouring));
  way = traveller(WORLD);
  for (const w of team) w.postMessage({ dress: text, style, start: colouring });
  if (anew) {
    anew = false;
    back = null;
    stop();
    start();
  } else {
    // the same place, with new colours: they follow from the outermost shape we know
    const line = [];
    for (let p = place; p; p = p.up) line.unshift(p);
    const sets = data.colours.length,
      set = line[0].look % sets;
    if (set < data.sets) line[0].look += ((((set + turns) % data.sets) + data.sets) % data.sets) - set;
    line.slice(1).forEach((p, i) => (p.look = WORLD.S[line[i].id].kids[p.kid].look[line[i].look]));
    if (diving) dive(true);
    touch();
  }
  // the two dots: the largest areas of colour
  const S = WORLD.S[WORLD.whole.id],
    l = WORLD.whole.looks[0],
    seen = [WORLD.all[l].fill];
  for (const k of [...S.kids].sort((a, b) => b.T.s * WORLD.S[b.id].r - a.T.s * WORLD.S[a.id].r)) {
    const { fill } = WORLD.all[k.look[l]];
    if (!seen.includes(fill)) seen.push(fill);
    if (seen.length === 2) break;
  }
  if (seen.length < 2) seen.push(WORLD.all[l].line);
  $('colours').firstElementChild.innerHTML = seen.map(c => `<i style="background:${c}"></i>`).join('');
  if (first) {
    for (const x of document.querySelectorAll('[inert]')) x.inert = false;
    before = performance.now();
    requestAnimationFrame(frame);
  }
  // have the neighbours ready, unless every byte counts
  if (!navigator.connection?.saveData)
    setTimeout(() => {
      if (mine === asked) for (const by of [1, -1]) shapes(beside(by).id).catch(() => {});
    }, 1500);
}
/** The words and buttons for what is chosen. */
function mark() {
  const { name, place: from, holds, thumb } = chosen.art,
    style = styleNow();
  $('name').textContent = name;
  $('place').textContent = from;
  $('holds').textContent = holds;
  if ($('thumb').getAttribute('src') !== thumb) $('thumb').src = thumb;
  document.title = `${name} · ${NAME}`;
  view.setAttribute('aria-label', `${name}, ${from}, endless. ${holds} Drag to move, pinch or scroll to zoom.`);
  for (const b of document.querySelectorAll('[data-style]')) {
    const on = b.dataset.style === style;
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1;
  }
  for (const b of $('rooms').querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.art === chosen.art.id);
  try {
    history.replaceState(null, '', '#' + [chosen.art.id, style, chosen.start].join('/'));
  } catch {} // some hosts forbid it; nothing depends on it
}
function visit(id) {
  if (id === chosen.art.id) return;
  chosen.art = ARTS.find(a => a.id === id);
  chosen.start = 0;
  wear();
}
const beside = by => ARTS[(ARTS.indexOf(chosen.art) + by + ARTS.length) % ARTS.length],
  step = by => visit(beside(by).id);
function restyle(style) {
  if (style === styleNow()) return;
  chosen.style = style;
  wear();
}
function recolour() {
  chosen.start = (chosen.start + 1) % chosen.art.sets;
  wear();
}
$('rooms').innerHTML = GROUPS.map(
  (g, i) =>
    `<h3>${g}</h3><div class="wall">${ARTS.filter(a => a.group === i)
      .map(
        a =>
          `<button data-art="${a.id}"><img alt="" src="${a.thumb}" width="260" height="260" loading="lazy"><b>${a.name}</b><small>${a.place}</small></button>`,
      )
      .join('')}</div>`,
).join('');
function openGallery() {
  stop();
  gallery.showModal();
  gallery.querySelector('[aria-current=true]')?.focus({ preventScroll: false });
}
$('open').onclick = openGallery;
$('close').onclick = () => gallery.close();
$('rooms').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  gallery.close();
  visit(b.dataset.art);
};
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('colours').onclick = recolour;
for (const b of document.querySelectorAll('[data-style]')) {
  b.onclick = () => restyle(b.dataset.style);
  b.onkeydown = e => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    restyle(STYLES[(STYLES.indexOf(b.dataset.style) + by + 3) % 3]);
    document.querySelector('[data-style][aria-checked=true]').focus();
  };
}
// while diving, everything but the picture goes away until you stir
let stirred = performance.now();
function stir() {
  stirred = performance.now();
  document.body.classList.remove('quiet');
}
for (const type of ['pointermove', 'pointerdown', 'wheel', 'focusin'])
  addEventListener(type, stir, { passive: true, capture: true });

// after a click with the mouse the keys belong to the picture again, so that the space bar dives
addEventListener('click', e => {
  if (e.detail && !gallery.open && e.target.closest('.dock, .styles')) view.focus({ preventScroll: true });
});

function open(words) {
  const [id, style, colour] = words.slice(1).split('/'),
    art = ARTS.find(a => a.id === id);
  if (!art) return false;
  chosen.art = art;
  chosen.style = STYLES.includes(style) && style !== (art.style || 'painted') ? style : null;
  chosen.start = Math.max(0, parseInt(colour) || 0) % art.sets;
  return true;
}
addEventListener('hashchange', () => {
  if (location.hash.slice(1) !== [chosen.art.id, styleNow(), chosen.start].join('/') && open(location.hash)) wear(true);
});
fit();
open(location.hash);
wear();
// for the tests
window.art = {
  get spot() {
    return spot;
  },
  trace: { x: 0, y: 0 }, // how far the picture has been slid, in all
  zoom,
  slide,
  crew,
  get place() {
    return place;
  },
  get T() {
    return T;
  },
  get depth() {
    return depth;
  },
  get pictures() {
    return pictures;
  },
  get quality() {
    return quality;
  },
  get chosen() {
    return { art: chosen.art.id, style: styleNow(), start: chosen.start };
  },
  get done() {
    return worn === asked && settled === 'done' && !making && !gliding && !back && !ghost;
  },
  /** How sharp is the coarsest thing on the screen? 1 = as sharp as the screen, 0 = there is an edge with nothing beyond it. */
  get sharpness() {
    const p = pictures.filter(p => covers(p, W, H)).sort((a, b) => off(a) - off(b))[0];
    return p ? Math.min(1, p.W / p.w / dpr) : 0;
  },
};

})();
