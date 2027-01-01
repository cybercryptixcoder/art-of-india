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
const { sheet, region, field, along, floor, row, frieze, weave } = (() => {
// Makes new drawings out of the shapes of an art form: gateways, letters, the states on the map, patterns.
//
// It never cuts a shape. Shapes lie in rows, side by side, and a row follows an outline or runs straight across. Where there is
// no room for a whole shape, there is none. Everything else follows from the one rule, since these are the shapes of the art form:
// a feather in a letter holds the whole peacock too.



/** Shapes of an art form, and what is made of them. data = what pack.mjs made. */
function sheet(data) {
  const d = { ...data, looks: data.looks.map(l => [...l]), kinds: data.kinds.map(k => ({ ...k })), also: [] },
    find = Object.fromEntries(d.kinds.map((k, i) => [k.id, i])),
    sizes = [];
  /** The size of a kind: {out, w, h, c: middle, r}. */
  const size = id => {
    const i = find[id];
    if (sizes[i]) return sizes[i];
    const o = d.kinds[i].out,
      out = Array.from({ length: o.length / 2 }, (_, j) => [o[2 * j], o[2 * j + 1]]),
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
      c = [(l + r) / 2, (b + t) / 2],
      few = out.filter((_, j) => j % Math.max(1, Math.round(out.length / 28)) === 0);
    return (sizes[i] = { out, few, w: r - l, h: t - b, c, r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) });
  };
  const it = {
    data: d,
    size,
    has: id => id in find,
    /** fill = a colour name of the art form; turn = how many colour sets further; cut = cut into the stone. */
    look(fill, turn = 0, cut = 0) {
      let f = d.fills.indexOf(fill);
      if (f < 0) f = 0;
      const i = d.looks.findIndex(l => l[0] === f && l[1] === turn && l[2] === -1 && l[3] === +!!cut);
      return i >= 0 ? i : d.looks.push([f, turn, -1, +!!cut]) - 1;
    },
    /** A new kind of shape. */
    kind(id, out, { pen = 0, lines = [], root = false } = {}) {
      find[id] = d.kinds.length;
      d.kinds.push({ id, out: out.flat(), pen, lines: lines.map(l => [l.w, l.closed ? 1 : 0, l.pts.flat()]), holds: [] });
      if (root) d.also.push(id);
      return id;
    },
    line(id, w, pts, closed = false) {
      d.kinds[find[id]].lines.push([w, closed ? 1 : 0, pts.flat()]);
    },
    /** Lay a kind into another. x, y = where its middle comes to lie, s = scale, a = turn, m = -1 mirrored. */
    put(host, id, x, y, s, a = 0, look = 0, m = 1) {
      const { c } = size(id),
        T = { x: 0, y: 0, s, a, m },
        [u, v] = move(T, ...c);
      d.kinds[find[host]].holds.push([find[id], x - u, y - v, s, a, m, look]);
    },
  };
  return it;
}

// ---- regions ----
/** Inside how far from the edge? A region is some loops of points (holes too). gives dist(x, y): > 0 inside. */
function region(loops, step, pad = 3 * step) {
  const edges = loops.flatMap(Q => Q.map((p, i) => [p, Q[(i + 1) % Q.length]])),
    all = loops.flat(),
    x0 = Math.min(...all.map(p => p[0])) - pad,
    y0 = Math.min(...all.map(p => p[1])) - pad,
    nx = Math.ceil((Math.max(...all.map(p => p[0])) + pad - x0) / step) + 1,
    ny = Math.ceil((Math.max(...all.map(p => p[1])) + pad - y0) / step) + 1,
    grid = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * step,
        y = y0 + j * step;
      let best = Infinity,
        inn = false;
      for (const [a, b] of edges) {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
          d = (a[0] + dx * t - x) ** 2 + (a[1] + dy * t - y) ** 2;
        if (d < best) best = d;
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inn = !inn;
      }
      grid[j * nx + i] = Math.sqrt(best) * (inn ? 1 : -1);
    }
  return field(grid, nx, ny, x0, y0, step);
}
function field(grid, nx, ny, x0, y0, step) {
  const dist = (x, y) => {
    const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / step)),
      v = Math.max(0, Math.min(ny - 1.001, (y - y0) / step)),
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      k = j * nx + i;
    return (grid[k] * (1 - f) + grid[k + 1] * f) * (1 - g) + (grid[k + nx] * (1 - f) + grid[k + nx + 1] * f) * g;
  };
  /** The loops on which everything is a certain distance from the edge. The region lies to the left of each. */
  const loops = at => {
    const next = new Map(),
      spot = (i, j, q) => {
        // a point on the edge of a cell: q = 0 to the right of i, j; 1 above it
        const a = grid[j * nx + i] - at,
          b = grid[q ? (j + 1) * nx + i : j * nx + i + 1] - at,
          t = a / (a - b);
        return q ? [x0 + i * step, y0 + (j + t) * step] : [x0 + (i + t) * step, y0 + j * step];
      },
      key = (i, j, q) => (j * nx + i) * 2 + q,
      pts = new Map();
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const c = [grid[j * nx + i], grid[j * nx + i + 1], grid[(j + 1) * nx + i + 1], grid[(j + 1) * nx + i]].map(v => v >= at),
          n = c[0] + 2 * c[1] + 4 * c[2] + 8 * c[3];
        if (!n || n === 15) continue;
        const B = [i, j, 0],
          R = [i + 1, j, 1],
          U = [i, j + 1, 0],
          L = [i, j, 1];
        const go = {
          1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[U, R]], 5: [[B, R], [U, L]], 6: [[U, B]], 7: [[U, L]],
          8: [[L, U]], 9: [[B, U]], 10: [[R, U], [L, B]], 11: [[R, U]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
        }[n]; // prettier-ignore
        for (const [a, b] of go) {
          next.set(key(...a), key(...b));
          pts.set(key(...a), spot(...a));
        }
      }
    const out = [];
    while (next.size) {
      const loop = [];
      let k = next.keys().next().value;
      while (next.has(k)) {
        const n = next.get(k);
        loop.push(pts.get(k));
        next.delete(k);
        k = n;
      }
      if (loop.length > 7) out.push(loop);
    }
    return out;
  };
  return { dist, loops, x0, y0, nx, ny, step, grid };
}
/** Points evenly spaced along a loop or a line: {at(t): [x, y, direction], length}. */
function along(pts, closed) {
  const Q = closed ? [...pts, pts[0]] : pts,
    L = [0];
  for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const length = L[L.length - 1],
    spot = t => {
      t = closed ? ((t % length) + length) % length : Math.max(0, Math.min(length, t));
      let a = 0,
        b = L.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (L[m] <= t) a = m;
        else b = m;
      }
      const f = (t - L[a]) / (L[b] - L[a] || 1);
      return [Q[a][0] + (Q[b][0] - Q[a][0]) * f, Q[a][1] + (Q[b][1] - Q[a][1]) * f];
    };
  return {
    length,
    at(t, reach) {
      const p = spot(t),
        a = spot(t - reach),
        b = spot(t + reach);
      return [...p, Math.atan2(b[1] - a[1], b[0] - a[0])];
    },
  };
}

// ---- laying out ----
/** Remembers where shapes lie, so that none ever touches another. clear(x, y) = is the ground free there? */
function floor(s, clear = () => true, cell = 4) {
  const taken = new Map(),
    within = (Q, x, y) => {
      let c = false;
      for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
        if (Q[i][1] > y !== Q[j][1] > y && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c;
      return c;
    },
    cells = P => {
      const xs = P.map(p => p[0]),
        ys = P.map(p => p[1]),
        out = [];
      for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.floor(Math.max(...xs) / cell); i++)
        for (let j = Math.floor(Math.min(...ys) / cell); j <= Math.floor(Math.max(...ys) / cell); j++) out.push(i + ',' + j);
      return out;
    },
    poly = (id, x, y, k, a, m, grow) => {
      const { few, c } = s.size(id);
      return few.map(p => move({ x, y, s: k * grow, a, m }, p[0] - c[0], p[1] - c[1]));
    };
  const it = {
    free(id, x, y, k, a = 0, m = 1, air = 1.05) {
      const P = poly(id, x, y, k, a, m, air);
      if (!P.every(p => clear(p[0], p[1]))) return false;
      for (const q of cells(P))
        for (const O of taken.get(q) || []) {
          if (P.some(p => within(O, p[0], p[1])) || O.some(p => within(P, p[0], p[1]))) return false;
        }
      return true;
    },
    take(P) {
      for (const q of cells(P)) (taken.get(q) || taken.set(q, []).get(q)).push(P);
    },
    /** Put a shape down if there is room for all of it. */
    put(host, id, x, y, k, a = 0, look = 0, m = 1, air) {
      if (!it.free(id, x, y, k, a, m, air)) return false;
      it.take(poly(id, x, y, k, a, m, 1));
      s.put(host, id, x, y, k, a, look, m);
      return true;
    },
  };
  return it;
}
/**
 * A row of shapes along a path. items = [{id, look, h: height, turn: extra angle, m}] take turns.
 * face: 'in' (their tops point away from the edge), 'out', 'up' (all upright).
 */
function row(s, ground, host, path, closed, items, { gap = 0.12, face = 'in', from = 0, air } = {}) {
  const way = along(path, closed),
    wide = items.map(i => {
      const z = s.size(i.id),
        k = i.h / z.h;
      return { ...i, k, w: (Math.abs(Math.sin(i.turn || 0)) > 0.7 ? z.h : z.w) * k }; // one that lies down is as wide as it was high
    }),
    cycle = wide.reduce((t, i) => t + i.w * (1 + gap), 0);
  let n = way.length / cycle;
  n = closed ? Math.max(1, Math.floor(n + 0.08)) : Math.floor(n * wide.length + 0.08) / wide.length;
  if (n <= 0) return 0;
  const stretch = closed ? way.length / (n * cycle) : (way.length / (n * cycle)) * 1;
  let t = from * way.length,
    done = 0;
  for (let i = 0; i < Math.round(n * wide.length); i++) {
    const it = wide[i % wide.length],
      step = it.w * (1 + gap) * stretch,
      [x, y, dir] = way.at(t + step / 2, it.w / 3);
    t += step;
    // the region lies to the left of the path
    const a = face === 'up' ? 0 : face === 'in' ? -dir : Math.PI - dir;
    if (ground.put(host, it.id, x, y, it.k, a + (it.turn || 0), it.look, it.m || 1, air)) done++;
  }
  return done;
}
/** Shapes that stand side by side, upright, from the middle to both sides. mirror = those on the left look the other way. */
function frieze(s, ground, host, y, x0, x1, items, { gap = 0.12, mirror = true, middle = null, air } = {}) {
  const wide = items.map(i => {
    const z = s.size(i.id),
      k = i.h / z.h;
    return { ...i, k, w: z.w * k };
  });
  const mid = (x0 + x1) / 2;
  let x = 0;
  if (middle) {
    const z = s.size(middle.id),
      k = middle.h / z.h;
    ground.put(host, middle.id, mid, y, k, middle.turn || 0, middle.look, 1, air);
    x = (z.w * k) / 2;
  }
  for (let i = 0; ; i++) {
    const it = wide[i % wide.length],
      step = it.w * (1 + gap);
    if (mid + x + step > x1 + it.w * gap) break;
    for (const side of [1, -1])
      ground.put(
        host,
        it.id,
        mid + side * (x + step / 2),
        y,
        it.k,
        side * (it.turn || 0),
        it.look,
        (it.m || 1) * (mirror ? side : 1),
        air,
      );
    x += step;
  }
}

/**
 * Cloth: rows of large shapes, every other row moved by half, and a small one in each space between. Only whole ones are laid.
 * Where a large one has no room, a small one may have. land = a region; big, small = [kind, look].
 */
function weave(s, host, land, { big, small, size, wide = 1.62, high = 0.84, margin, less = 0.46, tries = 8 }) {
  const fit = (kind, h) => ((z = s.size(kind)) => h / Math.max(z.w, z.h))(),
    dx = size * wide,
    dy = size * high,
    room = floor(s, (x, y) => land.dist(x, y) > margin, size * 0.9),
    kb = fit(big[0], size),
    ks = fit(small[0], size * less),
    [right, top] = [land.x0 + land.nx * land.step, land.y0 + land.ny * land.step],
    lattice = ([cx, cy], lay) => {
      let n = 0;
      for (let j = Math.floor((land.y0 - cy) / dy) - 1; cy + j * dy < top + dy; j++)
        for (let i = Math.floor((land.x0 - cx) / dx) - 1; cx + i * dx < right + dx; i++)
          for (const q of [0, 1]) {
            const x = cx + (i + (j & 1 ? 0.5 : 0) + q / 2) * dx,
              y = cy + j * dy;
            if (land.dist(x, y) > 0) n += lay(x, y, q);
          }
      return n;
    };
  // move the cloth until as many as possible lie on it whole
  let best = [-1];
  for (let u = 0; u < tries; u++)
    for (let v = 0; v < tries; v++) {
      const at = [land.x0 + (u / tries) * dx, land.y0 + (v / tries) * 2 * dy],
        n = lattice(at, (x, y, q) => (!q && room.free(big[0], x, y, kb) ? 1 : 0.2 * room.free(small[0], x, y, ks)));
      if (n > best[0]) best = [n, at];
    }
  lattice(best[1], (x, y, q) => {
    if (q || !room.put(host, big[0], x, y, kb, 0, big[1])) room.put(host, small[0], x, y, ks, 0, small[1]);
    return 0;
  });
}

return { sheet, region, field, along, floor, row, frieze, weave };
})();
const { PRINTED } = (() => {
// Cloth printed with the shapes of an art form.
/** Which art form belongs to which state, and how it is printed there: ground, large shape, small shape between: [shape, colour, size]. */
const PRINTED = {
  madhubani: { state: 'Bihar', on: ['b1'], big: ['feather', ['body']], small: ['fish', ['fish']] },
  gond: { state: 'Madhya Pradesh', on: ['ground'], big: ['leaf', ['sun']], small: ['bird', ['bird']] },
  warli: { state: 'Maharashtra', on: ['ground'], big: ['circle', ['ground', 1]], small: ['triangle', ['ground', 1]] },
  pattachitra: { state: 'Odisha', on: ['ground'], big: ['flower', ['white']], small: ['leaf', ['a']] },
  pichwai: { state: 'Rajasthan', on: ['ground'], big: ['lotus', ['pink']], small: ['drop', ['rose']] },
  rajasthani: { state: 'Rajasthan', on: ['ground'], big: ['flower', ['b']], small: ['elephant', ['a']] },
  kalamkari: { state: 'Andhra Pradesh', on: ['ground'], big: ['paisley', ['ground', 1]], small: ['flower', ['d']] },
  ajrakh: { state: 'Gujarat', on: ['ground'], big: ['star', ['a']], small: ['diamond', ['d']] },
  kolam: { state: 'Tamil Nadu', on: ['ground', 1], big: ['flower', ['ground']], small: ['gap', ['dot']] },
  lippan: { state: 'Gujarat', on: ['red'], big: ['flower', ['ground', 1]], small: ['diamond', ['gold']] },
  tower: { state: 'Madhya Pradesh', on: ['a'], big: ['tower', ['d']], small: ['diamond', ['d']] },
  wall: { state: 'Karnataka', on: ['ground'], big: ['flower', ['d']], small: ['elephant', ['d']] },
  ceiling: { state: 'Rajasthan', on: ['ground'], big: ['circle', ['d']], small: ['leaf', ['d']] },
  wheel: { state: 'Odisha', on: ['ground'], big: ['circle', ['a']], small: ['leaf', ['d']] },
  doorway: { state: 'Madhya Pradesh', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  gopuram: { state: 'Tamil Nadu', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  palace: { state: 'Rajasthan', on: ['ground'], big: ['palace', ['d']], small: ['flower', ['d']] },
  window: { state: 'Gujarat', on: ['ground'], big: ['flower', ['stone']], small: ['leaf', ['b']] },
  stepwell: { state: 'Rajasthan', on: ['a'], big: ['square', ['ground']], small: ['scale', ['b']] },
};

return { PRINTED };
})();
const { lightness } = (() => {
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

return { lightness };
})();
// Draws what you make on /make, in the background: words cut out of cloth, patterns, and pictures at any place.
// The engine and compose.mjs stand before this. Every answer is a bitmap.
const texts = {};
/** How unlike two colours are, 0 to about 1.7. */
const unlike = (a, b) => {
  const [p, q] = [a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
  return Math.hypot(...p.map((v, i) => v - q[i])) + 1.2 * Math.abs(lightness(a) - lightness(b));
};
/** All good ways to print an art form, the one from the map first: {on, big, small, line} with [shape, colour name]. */
function ways(id, data) {
  const first = PRINTED[id],
    back = [first.on, ...data.fills.map(f => [f])].map(f => f[0]),
    colour = data.colours[0],
    s = sheet(data),
    flat = k => ((z = s.size(k.id)) => Math.max(z.w, z.h) / Math.min(z.w, z.h))(),
    shapes = data.kinds.filter(k => k.holds.length > 1 && flat(k) < 2.3).map(k => k.id),
    all = [{ on: first.on, big: first.big, small: first.small }];
  let n = 1;
  // go through them in an order that looks free, but is always the same
  const pick = m => ((n = Math.imul(n ^ (n >>> 15), 2246822519) + 2654435761), ((n ^ (n >>> 13)) >>> 0) % m);
  for (let i = 0; i < 400 && all.length < 24; i++) {
    const on = back[pick(back.length)],
      big = shapes[pick(shapes.length)],
      small = shapes[pick(shapes.length)],
      [b, c] = [data.fills[pick(data.fills.length)], data.fills[pick(data.fills.length)]];
    if (big === small || on === b || on === c || unlike(colour[on], colour[b]) < 0.62 || unlike(colour[on], colour[c]) < 0.62)
      continue;
    if (all.some(w => w.on[0] === on && w.big[0] === big)) continue;
    all.push({ on: [on], big: [big, [b]], small: [small, [c]] });
  }
  return all;
}
const load = async (id, text) => JSON.parse((texts[id] ||= text));
const canvas = (W, H) => {
  const c = new OffscreenCanvas(W, H);
  return [c, c.getContext('2d', { willReadFrequently: true })];
};
/** Paints a sheet: k pixels per unit, x, y = the middle. */
function draw(s, root, style, start, { x, y, W, H, k, small = 2 }) {
  const w = world(dress(s.data, style, start)),
    [c, g] = canvas(W, H);
  painter(w)(g, {
    id: root,
    look: w.also.find(a => a.id === root).looks[0],
    e: 0,
    T: HERE,
    left: x - W / k / 2,
    top: y + H / k / 2,
    k,
    W,
    H,
    small,
  });
  return [c, g, w];
}
const PAPER_SIZE = 9e4,
  paper = s => s.kind('my paper', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => p.map(v => v * PAPER_SIZE)), { root: true }); // prettier-ignore
const jobs = {
  /** Words. mask = how much of each pixel is letter, w by h pixels, one pixel = one unit. size = of the large shapes. */
  words({ data, id, way, start, mask, w, h, k, size }) {
    const s = sheet(data),
      root = paper(s),
      // distance from the edge of the letters: twice a pass for each direction (Felzenszwalb and Huttenlocher)
      far = inside => {
        const f = new Float64Array(w * h).map((_, i) => (mask[i] > 127 === inside ? 1e9 : 0)),
          line = (get, set, n) => {
            const v = new Int32Array(n),
              z = new Float64Array(n + 1),
              d = new Float64Array(n);
            let m = 0;
            z[0] = -1e18;
            z[1] = 1e18;
            for (let q = 1; q < n; q++) {
              let t;
              while (((t = (get(q) + q * q - get(v[m]) - v[m] * v[m]) / (2 * q - 2 * v[m])), t <= z[m])) m--;
              v[++m] = q;
              z[m] = t;
              z[m + 1] = 1e18;
            }
            for (let q = 0, j = 0; q < n; q++) {
              while (z[j + 1] < q) j++;
              d[q] = (q - v[j]) ** 2 + get(v[j]);
            }
            for (let q = 0; q < n; q++) set(q, d[q]);
          };
        for (let i = 0; i < w; i++) line(q => f[q * w + i], (q, x) => (f[q * w + i] = x), h); // prettier-ignore
        for (let j = 0; j < h; j++) line(q => f[j * w + q], (q, x) => (f[j * w + q] = x), w); // prettier-ignore
        return f;
      },
      [a, b] = [far(true), far(false)],
      // rows from the top down in the mask, from the bottom up here
      grid = new Float64Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const q = j * w + i,
          m = mask[q];
        grid[(h - 1 - j) * w + i] =
          m > 2 && m < 253 && Math.sqrt(a[q]) < 1.5 && Math.sqrt(b[q]) < 1.5
            ? m / 255 - 0.5
            : Math.sqrt(a[q]) - Math.sqrt(b[q]) + (m > 127 ? -0.5 : 0.5);
      }
    const all = field(grid, w, h, 0, 0, 1),
      turned = L => L.reduce((t, p, i) => ((q = L[(i + 1) % L.length]), t + p[0] * q[1] - q[0] * p[1]), 0),
      loops = all.loops(0),
      parts = loops.filter(L => turned(L) > 0).sort((p, q) => Math.min(...p.map(v => v[0])) - Math.min(...q.map(v => v[0])));
    let order = 0;
    parts.forEach((L, n) => {
      const xs = L.map(p => p[0]),
        ys = L.map(p => p[1]),
        [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
        L2 = (name, by = 0) => s.look(name, by + (way.many ? order : 0)),
        me = s.kind('my ' + n, L);
      s.put(root, me, ...s.size(me).c, 1, 0, L2(...way.on));
      // only this letter, with the distances of all
      const land = {
        x0: x0 - 2,
        y0: y0 - 2,
        nx: x1 - x0 + 4,
        ny: y1 - y0 + 4,
        step: 1,
        dist: (x, y) => (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1 ? -9 : all.dist(x, y)),
      };
      weave(s, me, land, {
        big: [way.big[0], L2(...way.big[1])],
        small: [way.small[0], L2(...way.small[1])],
        size,
        margin: size * 0.1,
        wide: 1.5,
        high: 0.8,
      });
      if (y1 - y0 > h * 0.1) order++;
    });
    s.data.deep = 40;
    for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.35);
    const [c, g, made] = draw(s, root, 'painted', start, {
        x: w / 2,
        y: h / 2,
        W: Math.round(w * k),
        H: Math.round(h * k),
        k,
        small: 1.6,
      }),
      path = new Path2D();
    for (const L of loops) {
      L.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo'](x * k, (h - y) * k));
      path.closePath();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.fill(path, 'evenodd');
    g.globalCompositeOperation = 'source-over';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(1, size * 0.04 * k);
    g.strokeStyle = made.all[s.look(...way.on)].line;
    g.stroke(path);
    return c;
  },
  /** A pattern that fills W by H pixels. size = of the large shapes, in pixels. tile: exactly one repeat, so that copies join up. */
  pattern({ data, id, way, start, W, H, size, rows, tile }) {
    const s = sheet(data),
      root = paper(s),
      L = (name, by = 0) => s.look(name, by),
      fit = (kind, h) => ((z = s.size(kind)) => h / Math.max(z.w, z.h))();
    for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.4);
    s.data.deep = 40;
    if (!rows) {
      const dx = size * 1.62,
        dy = size * 0.84;
      if (tile) (W = Math.round(dx)), (H = Math.round(2 * dy));
      const [ex, ey] = tile ? [W, H / 2] : [dx, dy],
        [nx, ny] = [Math.ceil(W / ex / 2) + 1, Math.ceil(H / ey / 2) + 1];
      const ground = s.kind('my ground', [[-W, -H], [W, -H], [W, H], [-W, H]]); // prettier-ignore
      s.put(root, ground, 0, 0, 1, 0, L(...way.on));
      for (let j = -ny; j <= ny; j++)
        for (let i = -nx; i <= nx; i++)
          for (const q of [0, 1]) {
            const [kind, look] = q ? way.small : way.big;
            s.put(ground, kind, (i + (j & 1 ? 0.5 : 0) + q / 2) * ex, j * ey, fit(kind, size * (q ? 0.46 : 1)), 0, L(...look));
          }
    } else {
      // rows on strips of cloth, each with its own shapes. Every row repeats a whole number of times across the width
      const plan = [
          { h: 1.3, on: way.on, items: [way.big, way.small], of: [0.8, 0.42] },
          { h: 0.44, on: way.big[1], items: [way.small], of: [0.72], swap: true },
          { h: 0.8, on: way.small[1], items: [way.big], of: [0.8], swap: true },
          { h: 0.44, on: way.big[1], items: [way.small], of: [0.72], swap: true }, // shapes this high, in parts of the strip
        ],
        period = plan.reduce((t, r) => t + r.h, 0) * size;
      if (tile) (W = Math.round(size * 6)), (H = Math.round(period));
      const scale = tile ? H / period : 1;
      let y = H / 2 + (tile ? 0 : period * 0.4);
      for (let n = 0; y > -H / 2; n++) {
        const r = plan[n % 4],
          h = r.h * size * scale,
          strip = s.kind('my strip ' + n, [[-W, y - h], [W, y - h], [W, y], [-W, y]], { pen: size * 0.022 }); // prettier-ignore
        s.put(root, strip, ...s.size(strip).c, 1, 0, L(...r.on));
        const wide = r.items.map(([kind], i) =>
            ((z = s.size(kind), k = Math.min((r.of[i] * h) / z.h, (1.5 * r.of[i] * h) / z.w)) => ({ kind, k, w: z.w * k }))(),
          ),
          need = wide.reduce((t, i) => t + i.w, 0) + size * 0.16 * wide.length,
          times = Math.max(1, Math.round(W / need)),
          step = W / times;
        for (let i = -times; i < 2 * times; i++) {
          let x = -W / 2 + i * step + (step - (need - size * 0.16 * wide.length)) / 2 / wide.length;
          const gap = (step - wide.reduce((t, i) => t + i.w, 0)) / wide.length;
          wide.forEach((it, j) => {
            s.put(strip, it.kind, x + it.w / 2, y - h / 2, it.k, 0, L(...(r.swap ? way.on : r.items[j][1])));
            x += it.w + gap;
          });
        }
        y -= h;
      }
    }
    return draw(s, root, 'painted', start, { x: 0, y: 0, W: Math.round(W), H: Math.round(H), k: 1, small: 1.8 })[0];
  },
};
onmessage = async ({ data: job }) => {
  try {
    if (job.text) return void (texts[job.id] = job.text);
    const data = JSON.parse(texts[job.id]),
      list = ways(job.id, data),
      way = { ...list[job.way % list.length], many: job.many },
      c = jobs[job.kind]({ ...job, data, way }),
      bitmap = c.transferToImageBitmap();
    postMessage({ number: job.number, bitmap, ways: list.length, sets: data.sets }, [bitmap]);
  } catch (e) {
    postMessage({ number: job.number, error: String(e?.stack || e) });
  }
};
