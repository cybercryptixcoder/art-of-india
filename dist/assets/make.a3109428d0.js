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
const ARTS = [{"id":"madhubani","name":"Madhubani","place":"Mithila, Bihar"},{"id":"gond","name":"Gond","place":"Madhya Pradesh"},{"id":"warli","name":"Warli","place":"Maharashtra"},{"id":"pattachitra","name":"Pattachitra","place":"Odisha"},{"id":"pichwai","name":"Pichwai","place":"Nathdwara, Rajasthan"},{"id":"rajasthani","name":"Painted arches","place":"Jaipur, Rajasthan"},{"id":"kalamkari","name":"Kalamkari","place":"Andhra Pradesh"},{"id":"ajrakh","name":"Ajrakh","place":"Kutch, Gujarat"},{"id":"kolam","name":"Kolam","place":"Tamil Nadu"},{"id":"lippan","name":"Lippan","place":"Kutch, Gujarat","style":"carved"},{"id":"tower","name":"Temple tower","place":"Khajuraho, Madhya Pradesh","style":"carved"},{"id":"wall","name":"Temple wall","place":"Halebidu, Karnataka","style":"carved"},{"id":"ceiling","name":"Marble ceiling","place":"Dilwara, Rajasthan","style":"carved"},{"id":"wheel","name":"Sun wheel","place":"Konark, Odisha","style":"carved"},{"id":"doorway","name":"Temple doorway","place":"Central India","style":"carved"},{"id":"gopuram","name":"Gopuram","place":"Tamil Nadu","style":"carved"},{"id":"palace","name":"Palace front","place":"Jaipur, Rajasthan","style":"carved"},{"id":"window","name":"Stone window","place":"Ahmedabad, Gujarat","style":"carved"},{"id":"stepwell","name":"Stepwell","place":"Abhaneri, Rajasthan","style":"carved"}],
  PRINTS = {"olive":{"src":"assets/print-olive.5788d91052.webp","size":[89,142]},"forest":{"src":"assets/print-forest.0e03379c14.webp","size":[88,142]},"bud":{"src":"assets/print-bud.b8ea22cea5.webp","size":[78,117]},"teal":{"src":"assets/print-teal.e7da718582.webp","size":[69,110]},"rose":{"src":"assets/print-rose.e03cc09f29.webp","size":[221,221]},"marigold":{"src":"assets/print-marigold.550dd80bcb.webp","size":[390,390]},"plum":{"src":"assets/print-plum.c8668725fe.webp","size":[122,195]},"lotus":{"src":"assets/print-lotus.1df1f15a53.webp","size":[273,238]},"aster":{"src":"assets/print-aster.2b0c95d8cf.webp","size":[130,130]},"bird":{"src":"assets/print-bird.4ef06fcd19.webp","size":[169,119]},"indigo":{"src":"assets/print-indigo.aad2f367af.webp","size":[69,110]},"ember":{"src":"assets/print-ember.94ac6dabf2.webp","size":[122,195]},"poppy":{"src":"assets/print-poppy.699e449063.webp","size":[390,390]},"saffron":{"src":"assets/print-saffron.01a7360b94.webp","size":[221,221]},"wren":{"src":"assets/print-wren.e960825660.webp","size":[182,128]}},
  SPRAYS = {"first":{"h":100,"lines":[{"d":"M14 16L15.8 15.8L17.6 15.6L19.5 15.5L21.3 15.3L23.1 15.1L24.9 14.8L26.7 14.6L28.5 14.3L30.3 13.9L32.1 13.5L33.9 13L35.6 12.4L37.4 11.8L39.1 11.3L40.8 10.7L42.6 10.1L44.3 9.6L46.1 9.2L47.9 8.8L49.7 8.4L51.5 8.2L53.3 8.1L55.2 8L57 8L58.8 8.1L60.6 8.2L62.5 8.4L64.3 8.6L66.1 8.9L67.9 9.1L69.7 9.4L71.5 9.6L73.4 9.9L75.2 10.2L77 10.5L78.8 10.8L80.6 11.1L82.4 11.4L84.2 11.7L86 12","at":0.05,"for":0.6,"w":0.34},{"d":"M15 16L14.8 17.9L14.6 19.7L14.4 21.6L14.2 23.5L14 25.3L13.7 27.2L13.5 29.1L13.2 30.9L12.9 32.8L12.5 34.6L12 36.4L11.6 38.2L11.1 40.1L10.6 41.9L10.1 43.7L9.7 45.5L9.3 47.3L8.9 49.2L8.6 51L8.3 52.9L8.1 54.8L8.1 56.6L8 58.5L8.1 60.4L8.2 62.3L8.4 64.1L8.6 66L8.9 67.9L9.2 69.7L9.5 71.6L9.8 73.4L10.1 75.3L10.5 77.1L10.8 78.9L11.2 80.8L11.6 82.6L11.9 84.5L12.3 86.3L12.7 88.2L13 90","at":0,"for":0.6,"w":0.34},{"d":"M20 18L21.1 18.8L22.2 19.6L23.3 20.5L24.4 21.3L25.5 22.1L26.6 23L27.7 23.8L28.8 24.6L29.9 25.4L31 26.2L32.2 26.9L33.3 27.6L34.5 28.3L35.7 29L37 29.6L38.3 30.1L39.6 30.4L40.9 30.6L42.3 30.8L43.7 30.8L45 30.7L46.4 30.6L47.8 30.5L49.2 30.4L50.5 30.3L51.9 30.3L53.3 30.4L54.6 30.6L55.9 31L57.1 31.6L58.3 32.4L59.3 33.3L60.3 34.3L61.2 35.3L62 36.4L62.8 37.5L63.6 38.6L64.4 39.8L65.2 40.9L66 42","at":0.15,"for":0.5,"w":0.34},{"d":"M18 22L18.7 23.2L19.3 24.4L20 25.6L20.7 26.8L21.4 28L22.1 29.2L22.8 30.3L23.5 31.6L24.2 32.8L24.8 34L25.4 35.2L26 36.5L26.6 37.7L27.1 39L27.5 40.3L27.9 41.6L28.1 43L28.2 44.3L28.2 45.7L28 47.1L27.8 48.4L27.5 49.8L27.1 51.1L26.8 52.5L26.4 53.8L26.1 55.1L25.9 56.5L25.8 57.9L25.9 59.2L26.2 60.6L26.8 61.8L27.6 62.9L28.5 64L29.5 64.9L30.5 65.8L31.6 66.7L32.7 67.5L33.8 68.3L34.9 69.1L36 70","at":0.2,"for":0.5,"w":0.34}],"items":[{"name":"olive","x":33.07057066433256,"y":17.87330539697386,"size":10.92,"a":2.242561636923634,"at":0.16999999999999998,"z":0.3,"foot":true},{"name":"forest","x":37.85273427346179,"y":7.341564664458081,"size":10.374397452892648,"a":0.40410903467075365,"at":0.23062250523415007,"z":0.3,"foot":true},{"name":"olive","x":47.14975248025929,"y":12.838716679045383,"size":9.828794905785298,"a":2.1258731313874604,"at":0.29124501046830015,"z":0.3,"foot":true},{"name":"forest","x":52.57113865939436,"y":4.269275928541417,"size":9.283192358677947,"a":0.5686236962492268,"at":0.35186751570245023,"z":0.3,"foot":true},{"name":"olive","x":60.20733714873562,"y":11.632964278964158,"size":8.737589811570597,"a":2.4621954769698893,"at":0.41249002093660025,"z":0.3,"foot":true},{"name":"forest","x":67.91243137421691,"y":5.7894322187855005,"size":8.191987264463247,"a":0.8440422096216246,"at":0.47311252617075034,"z":0.3,"foot":true},{"name":"olive","x":74.16269155289187,"y":13.12897129115429,"size":7.646384717355895,"a":2.5772646703940074,"at":0.5337350314049004,"z":0.3,"foot":true},{"name":"forest","x":82.22020486659028,"y":8.546825139483168,"size":7.100782170248545,"a":0.8901331539772213,"at":0.5943575366390506,"z":0.3,"foot":true},{"name":"bud","x":90.00758398777312,"y":12.58461147862875,"size":9,"a":1.7156508855799646,"at":0.626,"z":0.3,"foot":true},{"name":"forest","x":16.867954460953104,"y":35.36195511945053,"size":10.92,"a":2.4493657185275683,"at":0.12,"z":0.3,"foot":true},{"name":"olive","x":6.679966173886098,"y":40.60637090111592,"size":10.387908222988823,"a":4.246409495493623,"at":0.1791213085567974,"z":0.3,"foot":true},{"name":"forest","x":12.775387209069974,"y":49.559900818675544,"size":9.855816445977647,"a":2.5248076699216617,"at":0.23824261711359485,"z":0.3,"foot":true},{"name":"olive","x":4.290043444472769,"y":55.34507582513307,"size":9.32372466896647,"a":4.1149284702263635,"at":0.2973639256703922,"z":0.3,"foot":true},{"name":"forest","x":11.688374905146862,"y":62.888300716835325,"size":8.791632891955294,"a":2.253719768808326,"at":0.35648523422718964,"z":0.3,"foot":true},{"name":"olive","x":5.933911652634601,"y":70.60896471044903,"size":8.259541114944117,"a":3.8579932443081515,"at":0.41560654278398707,"z":0.3,"foot":true},{"name":"forest","x":13.51113165642743,"y":76.72659162213965,"size":7.727449337932939,"a":2.114093287526366,"at":0.47472785134078443,"z":0.3,"foot":true},{"name":"olive","x":9.101934487758813,"y":84.90656045672996,"size":7.195357560921762,"a":3.792975714676777,"at":0.5338491598975819,"z":0.3,"foot":true},{"name":"bud","x":13.628716183838266,"y":93.54467430946481,"size":8,"a":2.9660490787664164,"at":0.576,"z":0.3,"foot":true},{"name":"teal","x":43.716090727843245,"y":33.76604042543599,"size":7.137,"a":2.5102696138924996,"at":0.38,"z":0.3,"foot":true},{"name":"teal","x":50.56562950463505,"y":27.66805183519437,"size":6.620766251714491,"a":0.6400007173710649,"at":0.4437325615167296,"z":0.3,"foot":true},{"name":"teal","x":56.6391587300089,"y":33.810470975063545,"size":6.104532503428982,"a":2.7517661493313024,"at":0.507465123033459,"z":0.3,"foot":true},{"name":"teal","x":63.850837677347535,"y":35.0678414442884,"size":5.588298755143473,"a":1.5867195832820036,"at":0.5711976845501885,"z":0.3,"foot":true},{"name":"rose","x":68.22943076247127,"y":44.826594855182954,"size":8,"a":2.4737592280325713,"at":0.63,"z":0.3,"foot":true},{"name":"teal","x":30.25454109387432,"y":49.755888506682105,"size":6.5875,"a":2.440973384517021,"at":0.45,"z":0.3,"foot":true},{"name":"teal","x":23.54836737070119,"y":55.40104024673141,"size":6.101511771890285,"a":4.229332852078976,"at":0.5135278729555182,"z":0.3,"foot":true},{"name":"teal","x":29.13327193913124,"y":61.70418584614894,"size":5.615523543780572,"a":1.8933999355503297,"at":0.5770557459110364,"z":0.3,"foot":true},{"name":"teal","x":30.885835065190967,"y":68.76448168525701,"size":5.129535315670858,"a":3.104127140461405,"at":0.6405836188665546,"z":0.3,"foot":true},{"name":"marigold","x":38.40739076667723,"y":72.03149444904908,"size":7,"a":2.271713452599914,"at":0.6799999999999999,"z":0.3,"foot":true},{"name":"plum","x":40,"y":6,"size":15,"a":1.117010721276371,"at":0.34,"z":0.45},{"name":"plum","x":5,"y":44,"size":15,"a":3.2812189937493397,"at":0.3,"z":0.45},{"name":"marigold","x":14,"y":15,"size":30,"a":0.13962634015954636,"at":0.22,"z":0.7},{"name":"lotus","x":35,"y":20,"size":21,"a":0.41887902047863906,"at":0.32,"z":0.9},{"name":"rose","x":14,"y":37,"size":17,"a":0,"at":0.38,"z":0.85},{"name":"aster","x":31,"y":36,"size":10,"a":0.17453292519943295,"at":0.46,"z":1},{"name":"bird","x":63,"y":3.4,"size":13,"a":0.41887902047863906,"at":0.72,"z":1.1}]},"second":{"h":100,"lines":[{"d":"M86 84L84.1 84.2L82.2 84.3L80.3 84.5L78.4 84.7L76.6 84.9L74.7 85.1L72.8 85.4L70.9 85.8L69.1 86.2L67.3 86.8L65.5 87.4L63.7 88.1L62 88.8L60.2 89.6L58.5 90.2L56.7 90.9L54.9 91.5L53 92L51.2 92.4L49.3 92.7L47.4 92.9L45.6 93L43.7 92.9L41.8 92.8L39.9 92.6L38 92.3L36.1 92.1L34.3 91.7L32.4 91.4L30.5 91.1L28.7 90.7L26.8 90.3L25 89.9L23.1 89.5L21.3 89.1L19.4 88.6L17.6 88.2L15.7 87.8L13.9 87.4L12 87","at":0.05,"for":0.6,"w":0.34},{"d":"M86 84L86.1 82.1L86.1 80.1L86.1 78.2L86.2 76.3L86.3 74.3L86.4 72.4L86.6 70.5L86.9 68.6L87.3 66.7L87.7 64.8L88.3 62.9L88.8 61.1L89.4 59.2L90 57.4L90.6 55.5L91.2 53.7L91.6 51.8L92.1 49.9L92.5 48L92.7 46.1L92.9 44.2L93 42.3L92.9 40.3L92.8 38.4L92.6 36.5L92.4 34.5L92.1 32.6L91.8 30.7L91.4 28.8L91.1 26.9L90.7 25L90.3 23.1L89.9 21.2L89.5 19.3L89.1 17.5L88.6 15.6L88.2 13.7L87.8 11.8L87.4 9.9L87 8","at":0,"for":0.6,"w":0.34},{"d":"M82 80L80.8 79.2L79.7 78.3L78.6 77.4L77.5 76.5L76.3 75.7L75.2 74.8L74.1 74L72.9 73.1L71.7 72.3L70.6 71.5L69.4 70.7L68.1 70L66.9 69.3L65.6 68.7L64.3 68.1L62.9 67.7L61.5 67.5L60.1 67.4L58.7 67.5L57.3 67.6L55.8 67.8L54.4 68L53 68.2L51.6 68.4L50.2 68.5L48.8 68.5L47.4 68.4L46 68L44.7 67.3L43.5 66.5L42.4 65.7L41.4 64.7L40.4 63.7L39.4 62.6L38.5 61.5L37.6 60.4L36.7 59.3L35.8 58.2L34.9 57.1L34 56","at":0.15,"for":0.5,"w":0.34},{"d":"M84 78L83.3 76.8L82.5 75.6L81.8 74.4L81 73.2L80.3 72L79.5 70.8L78.8 69.6L78 68.3L77.3 67.1L76.6 65.9L75.9 64.7L75.2 63.4L74.5 62.2L73.9 60.9L73.3 59.6L72.8 58.3L72.3 57L71.9 55.6L71.8 54.2L71.8 52.8L72 51.4L72.4 50L72.8 48.7L73.4 47.3L73.9 46L74.4 44.7L74.8 43.3L75.1 42L75.1 40.5L74.7 39.2L74 37.9L73.2 36.8L72.3 35.7L71.4 34.6L70.3 33.7L69.3 32.7L68.2 31.8L67.1 30.9L66 30L65 29","at":0.2,"for":0.5,"w":0.34}],"items":[{"name":"forest","x":66.32476410295449,"y":82.32221421830002,"size":10.92,"a":5.358031811153925,"at":0.16999999999999998,"z":0.3,"foot":true},{"name":"olive","x":62.07466922574957,"y":93.25225401625855,"size":10.39322128732358,"a":3.481765282263621,"at":0.22853096807515777,"z":0.3,"foot":true},{"name":"forest","x":52.46742524235373,"y":88.22015057108794,"size":9.86644257464716,"a":5.222934380065617,"at":0.2870619361503156,"z":0.3,"foot":true},{"name":"olive","x":47.264683462833155,"y":96.83486672307984,"size":9.33966386197074,"a":3.6981324164481544,"at":0.3455929042254734,"z":0.3,"foot":true},{"name":"forest","x":39.70826091938432,"y":89.12210168225229,"size":8.812885149294319,"a":-0.6416613666256534,"at":0.40412387230063124,"z":0.3,"foot":true},{"name":"olive","x":31.75857029698373,"y":94.6816291379126,"size":8.2861064366179,"a":-2.2529305479509087,"at":0.462654840375789,"z":0.3,"foot":true},{"name":"forest","x":25.871516790192818,"y":86.94176749487372,"size":7.759327723941478,"a":-0.5159458621727575,"at":0.5211858084509469,"z":0.3,"foot":true},{"name":"olive","x":17.568534271712068,"y":91.1636598476747,"size":7.232549011265058,"a":-2.1964756651475845,"at":0.5797167765261046,"z":0.3,"foot":true},{"name":"bud","x":8.029351366725747,"y":86.20222219191226,"size":9,"a":-1.3725174981495654,"at":0.626,"z":0.3,"foot":true},{"name":"olive","x":83.23132545990633,"y":64.09862714830702,"size":10.92,"a":-0.6903930666346758,"at":0.12,"z":0.3,"foot":true},{"name":"forest","x":93.79075570740297,"y":59.175541253432684,"size":10.40376877942304,"a":1.1557903803749148,"at":0.17735902450855115,"z":0.3,"foot":true},{"name":"olive","x":88.1582327341756,"y":49.91343045278823,"size":9.887537558846079,"a":-0.5649040140986425,"at":0.2347180490171023,"z":0.3,"foot":true},{"name":"forest","x":96.72873982145306,"y":44.38929155694757,"size":9.371306338269118,"a":0.9870602520847619,"at":0.2920770735256535,"z":0.3,"foot":true},{"name":"olive","x":89.24220769530066,"y":36.811639784202015,"size":8.85507511769216,"a":-0.8942752836843284,"at":0.3494360980342046,"z":0.3,"foot":true},{"name":"forest","x":94.90600582907032,"y":29.024607519345768,"size":8.338843897115197,"a":0.700767225734556,"at":0.4067951225427558,"z":0.3,"foot":true},{"name":"olive","x":87.1333965106025,"y":23.05783526875109,"size":7.822612676538238,"a":-1.0491392372457455,"at":0.4641541470513069,"z":0.3,"foot":true},{"name":"forest","x":91.44969967151468,"y":14.756786761018443,"size":7.306381455961277,"a":0.6284664094118902,"at":0.5215131715598581,"z":0.3,"foot":true},{"name":"bud","x":86.29530088308152,"y":4.469646029841442,"size":8,"a":-0.1970219375993758,"at":0.576,"z":0.3,"foot":true},{"name":"indigo","x":56.96657310642942,"y":64.67458189097215,"size":7.137,"a":5.537480082475145,"at":0.38,"z":0.3,"foot":true},{"name":"indigo","x":50.64062702235554,"y":71.23805525572304,"size":6.639891780342634,"a":3.72915208626069,"at":0.44137138514288476,"z":0.3,"foot":true},{"name":"indigo","x":44.69805716582957,"y":64.75342951332979,"size":6.142783560685265,"a":-0.31475912311890175,"at":0.5027427702857696,"z":0.3,"foot":true},{"name":"indigo","x":37.25480793069062,"y":63.63624931359173,"size":5.6456753410279,"a":-1.602102302087825,"at":0.5641141554286544,"z":0.3,"foot":true},{"name":"marigold","x":31.59984489003228,"y":53.316857169643065,"size":8,"a":-0.7297854637934278,"at":0.63,"z":0.3,"foot":true},{"name":"indigo","x":69.4336305744425,"y":50.23219420360967,"size":6.5875,"a":-0.7542131777741186,"at":0.45,"z":0.3,"foot":true},{"name":"indigo","x":76.92273523364454,"y":45.032546344475826,"size":6.115706578235654,"a":1.2305599095825892,"at":0.5116723427142937,"z":0.3,"foot":true},{"name":"indigo","x":71.97323782944926,"y":38.27256629414344,"size":5.6439131564713065,"a":-1.1962842876522415,"at":0.5733446854285873,"z":0.3,"foot":true},{"name":"indigo","x":70.64139316683395,"y":31.11007743931652,"size":5.172119734706961,"a":0.031992539812181864,"at":0.635017028142881,"z":0.3,"foot":true},{"name":"rose","x":62.72378287984434,"y":26.82253918016643,"size":7,"a":-0.8075686302731411,"at":0.6799999999999999,"z":0.3,"foot":true},{"name":"ember","x":60,"y":95,"size":15,"a":4.258603374866164,"at":0.34,"z":0.45},{"name":"ember","x":96,"y":55,"size":15,"a":0.13962634015954636,"at":0.3,"z":0.45},{"name":"poppy","x":86,"y":84,"size":30,"a":0.13962634015954636,"at":0.22,"z":0.7},{"name":"lotus","x":65,"y":80,"size":21,"a":-0.24434609527920614,"at":0.32,"z":0.9},{"name":"saffron","x":87,"y":62,"size":17,"a":0,"at":0.38,"z":0.85},{"name":"aster","x":70,"y":63,"size":10,"a":0.17453292519943295,"at":0.46,"z":1},{"name":"wren","x":27,"y":85,"size":14,"a":0.03490658503988659,"at":0.72,"z":1.1}]}},
  HOST = {
    worker: new URL("assets/make-worker.d2f06db703.js", document.baseURI).href,
    shapes: async id => {
      const answer = await fetch({"madhubani":"assets/madhubani.07f3c8a226.json","gond":"assets/gond.96e9335b61.json","warli":"assets/warli.c1a185330b.json","pattachitra":"assets/pattachitra.5b85bc19aa.json","pichwai":"assets/pichwai.b91ef18509.json","rajasthani":"assets/rajasthani.247c6e49d7.json","kalamkari":"assets/kalamkari.d4d5d5b868.json","ajrakh":"assets/ajrakh.0efc2c98ca.json","kolam":"assets/kolam.d7b74c4a1d.json","lippan":"assets/lippan.071f3afbf4.json","tower":"assets/tower.58d6abed57.json","wall":"assets/wall.8d3b75e763.json","ceiling":"assets/ceiling.2e5d0870cb.json","wheel":"assets/wheel.b5882ddd44.json","doorway":"assets/doorway.b37b67ae34.json","gopuram":"assets/gopuram.a13c243e69.json","palace":"assets/palace.8066730e6f.json","window":"assets/window.bdbb92ddd9.json","stepwell":"assets/stepwell.0e45ff4512.json"}[id]);
      if (!answer.ok) throw Error('HTTP ' + answer.status);
      return answer.text();
    },
  };
// The page where you make your own: words cut from cloth, patterns, and pictures at any place in an art form.
// A worker draws; this page lays out the sheet, adds the flowers and saves it.
const $ = id => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  view = $('view'),
  g = view.getContext('2d');
const FORMATS = { card: [1500, 2100], phone: [1290, 2796], desktop: [2880, 1800], square: [2048, 2048] },
  state = {
    kind: 'words',
    text: '',
    art: 'rajasthani',
    start: 0,
    way: 0,
    layout: 'strewn',
    scale: 45,
    letters: 'plain',
    flowers: 'corners',
    format: 'card',
    seed: 1,
    zoom: 0,
    x: 0,
    y: 0,
  };

// ---- the worker ----
const worker = new Worker(HOST.worker),
  asked = new Map(),
  sent = {};
let number = 0;
worker.onmessage = ({ data }) => {
  const done = asked.get(data.number);
  asked.delete(data.number);
  if (!done) return data.bitmap?.close();
  if (data.error) {
    console.error(data.error);
    done[1](Error(data.error));
  } else done[0](data);
};
worker.onerror = e => say('Something went wrong while drawing. Please reload the page.');
async function ask(job, more = []) {
  await (sent[job.id] ||= HOST.shapes(job.id)
    .then(text => worker.postMessage({ id: job.id, text }))
    .catch(e => {
      delete sent[job.id];
      throw e;
    }));
  job.number = ++number;
  return new Promise((...done) => {
    asked.set(job.number, done);
    worker.postMessage(job, more);
  });
}
const say = text => ($('say').textContent = text || '');

// ---- flowers ----
const kept = {};
const print = name =>
  (kept[name] ||= new Promise((done, lost) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = lost;
    i.src = PRINTS[name].src;
  }));
/** A fixed number from 0 to 1 for each pair. */
const pick = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
async function put(c, name, x, y, size, a) {
  const i = await print(name),
    [w, h] = PRINTS[name].size,
    k = size / Math.max(w, h);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.imageSmoothingQuality = 'high';
  c.drawImage(i, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
  c.restore();
}
async function spray(c, { lines, items }, x, y, size) {
  const k = size / 100;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.strokeStyle = '#2f5d45';
  c.lineCap = 'round';
  for (const l of lines) (c.lineWidth = l.w), c.stroke(new Path2D(l.d));
  c.restore();
  for (const i of items) await put(c, i.name, x + i.x * k, y + i.y * k, i.size * k, i.a);
}
/** Flowers all over the sheet, but not near the words: box = [x0, y0, x1, y1] to keep free. */
async function strew(c, W, H, box) {
  const names = ['marigold', 'rose', 'lotus', 'olive', 'aster', 'bud', 'teal', 'saffron', 'forest', 'poppy', 'indigo', 'plum'],
    step = Math.sqrt(W * H) / 7.2,
    dy = step * 0.86;
  let n = 0;
  for (let j = -1; j * dy < H + step; j++)
    for (let i = -1; i * step < W + step; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * step + (pick(n, 1) - 0.5) * step * 0.2,
        y = j * dy + (pick(n, 2) - 0.5) * step * 0.2,
        name = names[(i * 5 + j * 7 + 600) % names.length],
        leaf = /olive|teal|forest|indigo|plum|bud/.test(name),
        size = step * (leaf ? 0.34 : 0.44);
      n++;
      if (box && x > box[0] - size && x < box[2] + size && y > box[1] - size && y < box[3] + size) continue;
      await put(c, name, x, y, size, (pick(n, 3) - 0.5) * (leaf ? 6.2 : 1));
    }
}

// ---- what is on the sheet ----
/** Lines of the text, broken where they become too long for the shape of the sheet. */
function broken(text, ratio, c) {
  const wide = t => c.measureText(t).width / 100;
  let best = null;
  const words = text.trim().split(/\s+/),
    given = text
      .trim()
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);
  const size = lines => Math.min(ratio / Math.max(...lines.map(wide)), 1 / (lines.length * 1.02));
  if (given.length > 1) return given;
  // every way to break it into 1 to 4 lines: the one with the largest letters
  const go = (left, lines) => {
    if (!left.length) {
      const s = size(lines);
      if (!best || s > best[0]) best = [s, lines];
      return;
    }
    if (lines.length === 4) return;
    for (let i = 1; i <= left.length; i++)
      if (i === left.length || lines.length < 3) go(left.slice(i), [...lines, left.slice(0, i).join(' ')]);
  };
  go(words, []);
  return best[1];
}
const FACES = {
  cloth: '800 100px "Baloo 2", "Noto Sans", system-ui, sans-serif',
  plain: '400 100px Gotu, "Noto Sans", system-ui, sans-serif',
};
/** The words as a sheet of grey: how much of each pixel is letter. */
async function letters(W, H, flowers) {
  const text = state.text.trim() || $('text').placeholder,
    FACE = FACES[state.letters],
    c = new OffscreenCanvas(8, 8).getContext('2d');
  await document.fonts.load(FACE, text);
  c.font = FACE;
  const plain = state.letters === 'plain',
    // how much of the sheet the words may take: less where flowers stand in the corners
    room =
      flowers === 'corners'
        ? W > H
          ? [W * 0.6, H * (plain ? 0.3 : 0.36)]
          : [W * (plain ? 0.68 : 0.8), H * (W / H > 0.9 ? 0.27 : 0.3)]
        : [W * (plain ? 0.68 : 0.84), H * (plain ? 0.4 : 0.6)],
    lines = broken(text, room[0] / room[1], c),
    lead = plain ? 1.16 : 0.98,
    seen = lines.map(l => c.measureText(l)),
    wide = Math.max(...seen.map(m => m.actualBoundingBoxRight + m.actualBoundingBoxLeft)) / 100,
    top = seen[0].actualBoundingBoxAscent / 100,
    foot = seen.at(-1).actualBoundingBoxDescent / 100,
    high = top + foot + (lines.length - 1) * lead,
    em = Math.min(room[0] / wide, room[1] / high, H * (plain ? 0.17 : 0.34)),
    // the letters are worked out on a sheet of about this many pixels, and painted as sharply as needed
    k = Math.min(1, 1500 / (wide * em)),
    pad = 6;
  if (plain) {
    const baseline = (H - high * em) / 2 + top * em;
    return { w: wide * em, h: high * em, k: 1, write: o => ((o.font = FACE.replace('100px', em + 'px')), (o.textAlign = 'center'), (o.fillStyle = '#1d1a24'), lines.forEach((l, i) => o.fillText(l, W / 2, baseline + i * lead * em))) }; // prettier-ignore
  }
  const w = Math.ceil(wide * em * k) + 2 * pad,
    h = Math.ceil(high * em * k) + 2 * pad,
    m = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  m.font = FACE.replace('100px', em * k + 'px');
  m.textAlign = 'center';
  lines.forEach((l, i) => m.fillText(l, w / 2, pad + (top + i * lead) * em * k));
  const grey = m.getImageData(0, 0, w, h).data,
    mask = new Uint8Array(w * h).map((_, i) => grey[4 * i + 3]);
  return { mask, w, h, k: 1 / k, em: em * k };
}
/** Draws the sheet W pixels wide. */
async function compose(W, H, q = 1) {
  const c = new OffscreenCanvas(W, H),
    o = c.getContext('2d'),
    { art: id, start, way } = state,
    t = (state.scale / 100) ** 1.2;
  let more = null;
  o.fillStyle = '#fff';
  o.fillRect(0, 0, W, H);
  if (state.kind === 'words') {
    const { mask, w, h, k, em, write } = await letters(W, H, state.flowers),
      size = em * (0.05 + 0.15 * t);
    if (!write) more = await ask({ kind: 'words', id, way, start, mask, w, h, k, size }, [mask.buffer]);
    const [x, y] = [(W - w * k) / 2, (H - h * k) / 2];
    if (state.flowers === 'corners') {
      const s = W > H ? Math.min(W * 0.4, H * 0.72) : Math.min(W * 0.66, H * 0.36);
      await spray(o, SPRAYS.first, 0, 0, s);
      await spray(o, SPRAYS.second, W - s, H - s, s);
    } else if (state.flowers === 'strewn') await strew(o, W, H, [x, y, x + w * k, y + h * k]);
    if (write) write(o);
    else o.drawImage(more.bitmap, Math.round(x), Math.round(y));
  } else if (state.kind === 'pattern') {
    more = await ask({
      kind: 'pattern',
      id,
      way,
      start,
      W,
      H,
      size: Math.sqrt(W * H) * (0.045 + 0.2 * t),
      rows: state.layout === 'rows',
    });
    o.drawImage(more.bitmap, 0, 0);
  } else {
    more = await picture(W, H);
    o.drawImage(more.bitmap, 0, 0);
  }
  more?.bitmap.close();
  return { canvas: c, ...(more || { ways: drawn?.ways, sets: drawn?.sets }) };
}

// ---- a picture at any place. It knows the shapes itself, to find its way ----
let made = {},
  spot = null; // {place, T} for a sheet 1000 pixels high
async function ground() {
  const key = state.art + state.start;
  if (made.key !== key) {
    const data = JSON.parse(await HOST.shapes(state.art)),
      art = ARTS.find(a => a.id === state.art),
      w = world(dress(data, art.style || 'painted', state.start));
    made = { key, w, way: traveller(w), sets: data.sets, art: state.art };
  }
  return made;
}
/** To the start of an art form, or for a seed above 1 to some place a way inside. */
async function begin() {
  const { w, way } = await ground(),
    [W, H] = FORMATS[state.format],
    R = (1000 * W) / H,
    { out } = w.S[w.whole.id],
    xs = out.map(p => p[0]),
    ys = out.map(p => p[1]),
    [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    s = Math.min((R * 0.92) / (r - l), 860 / (t - b)),
    box = { x: 0, y: 0, w: R, h: 1000 };
  let [p, T] = way.enclosing(way.first(), { x: (-s * (l + r)) / 2, y: (-s * (b + t)) / 2, s, a: 0, m: 1 }, box);
  spot = { place: p, T };
  // every seed makes a dozen dives of its own. The best place is one where things stand upright and where there is a lot to see
  const look = new OffscreenCanvas(150, 150).getContext('2d', { willReadFrequently: true }),
    brush = painter(w);
  let most = -1;
  for (let n = 0; state.seed > 1 && n < 12; n++) {
    let [q, U] = [p, T];
    const d = way.diver(q, U, state.seed * 16 + n);
    for (let i = 0; i < 8 + pick(state.seed, n) * 40; i++) {
      const [x, y] = d.goal(q, U),
        f = 1.12;
      U = { ...U, x: x * 0.97 + (U.x - x) * f, y: y * 0.97 + (U.y - y) * f, s: U.s * f };
      [q, U] = way.enclosing(q, U, box);
    }
    brush(look, { id: q.id, look: q.look, T: U, e: way.height(q), left: -500, top: 500, k: 0.15, W: 150, H: 150, small: 2 });
    const d4 = look.getImageData(0, 0, 150, 150).data;
    let busy = 0; // how much changes from one pixel to the next
    for (let i = 4; i < d4.length; i += 4)
      busy += Math.abs(d4[i] - d4[i - 4]) + Math.abs(d4[i + 1] - d4[i - 3]) + Math.abs(d4[i + 2] - d4[i - 2]) > 40;
    const good = busy * (Math.cos(U.a) > 0.93 ? 1 : 0.3);
    if (good > most) (most = good), (spot = { place: q, T: U });
  }
}
async function picture(W, H) {
  const { way, w, sets } = await ground();
  if (!spot) await begin();
  const k = H / 1000,
    art = ARTS.find(a => a.id === state.art),
    [p, T] = way.enclosing(spot.place, spot.T, { x: 0, y: 0, w: W / k, h: 1000 }),
    c = new OffscreenCanvas(W, H);
  painter(w)(c.getContext('2d', { willReadFrequently: true, alpha: false }), {
    id: p.id,
    look: p.look,
    T,
    e: way.height(p),
    left: -W / k / 2,
    top: 500,
    k,
    W,
    H,
    small: live ? 2.6 : 1.8,
  });
  return { bitmap: c.transferToImageBitmap(), ways: 1, sets };
}
let live = false;
function moved(f, x, y, dx = 0, dy = 0) {
  if (!spot) return;
  const { way } = made,
    [W, H] = FORMATS[state.format];
  if (f > 1) [x, y] = ((a, b) => (Math.hypot(a - x, b - y) < 300 ? [a, b] : [x, y]))(...way.footing(spot.place, spot.T, x, y));
  const T = { ...spot.T, x: x + (spot.T.x - x) * f + dx, y: y + (spot.T.y - y) * f + dy, s: spot.T.s * f },
    [place, U] = way.enclosing(spot.place, T, { x: 0, y: 0, w: (1000 * W) / H, h: 1000 });
  spot = { place, T: U };
  live = true;
  clearTimeout(rest);
  rest = setTimeout(() => ((live = false), again()), 160);
  again();
}
let rest = 0;
const at = e => {
  const r = view.getBoundingClientRect();
  return [((e.clientX - r.left - r.width / 2) * 1000) / r.height, ((r.top + r.height / 2 - e.clientY) * 1000) / r.height];
};
const down = new Map();
view.addEventListener(
  'pointerdown',
  e => state.kind === 'picture' && (view.setPointerCapture(e.pointerId), down.set(e.pointerId, at(e))),
);
view.addEventListener('pointermove', e => {
  const p = down.get(e.pointerId);
  if (!p) return;
  const [x, y] = at(e),
    other = [...down].find(([id]) => id !== e.pointerId)?.[1],
    f = other ? clamp(Math.hypot(x - other[0], y - other[1]) / (Math.hypot(p[0] - other[0], p[1] - other[1]) || 1), 0.5, 2) : 1;
  moved(f, ...(other ? [(x + other[0]) / 2, (y + other[1]) / 2] : [0, 0]), (x - p[0]) / down.size, (y - p[1]) / down.size);
  down.set(e.pointerId, [x, y]);
});
for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, e => down.delete(e.pointerId));
view.addEventListener(
  'wheel',
  e => {
    if (state.kind !== 'picture') return;
    e.preventDefault();
    moved(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1), -160, 160) * (e.ctrlKey ? 0.01 : 0.0025)), ...at(e));
  },
  { passive: false },
);

// ---- drawing it on the screen ----
let want = 0,
  busy = false,
  drawn = null;
/** Draws anew. Only the last of many changes counts. */
async function again() {
  const mine = ++want;
  if (busy) return;
  busy = true;
  $('sheet').classList.toggle('late', state.kind !== 'picture' && !!drawn);
  const slow = setTimeout(() => say('Drawing'), 900);
  let n = mine;
  try {
    do {
      n = want;
      const [W, H] = FORMATS[state.format],
        r = $('sheet').getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio || 1) * (live ? 0.6 : 1),
        w = Math.max(40, Math.round(Math.min(W, r.width * d))),
        made = await compose(w, Math.round((w * H) / W));
      if (n !== want && !live) continue;
      view.width = made.canvas.width;
      view.height = made.canvas.height;
      g.drawImage(made.canvas, 0, 0);
      drawn = { ...made, canvas: null, at: n };
      say();
    } while (n !== want);
  } catch (e) {
    console.error(e);
    say('This did not load. Please try again.');
  }
  clearTimeout(slow);
  busy = false;
  $('sheet').classList.remove('late');
  if (n !== want) again();
}
/** As large as the desk allows. */
function fit() {
  const [W, H] = FORMATS[state.format],
    desk = document.querySelector('.desk'),
    css = getComputedStyle(desk),
    w = desk.clientWidth - 2 * parseFloat(css.paddingLeft),
    h = desk.clientHeight - 2 * parseFloat(css.paddingTop),
    k = Math.min(w / W, h / H);
  $('sheet').style.width = Math.round(W * k) + 'px';
  $('sheet').style.height = Math.round(H * k) + 'px';
}
addEventListener('resize', () => (fit(), again()));

// ---- controls ----
function mark() {
  for (const b of document.querySelectorAll('[role=radio]')) {
    const on = b.dataset.v === state[b.parentElement.dataset.sets || b.parentElement.id];
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1;
  }
  const plain = state.kind === 'words' && state.letters === 'plain';
  for (const b of document.querySelectorAll('[data-for]'))
    b.hidden = !b.dataset.for
      .split(' ')
      .some(w => w === state.kind || (w === 'cloth' && !plain) || (w === 'scale' && !plain && state.kind !== 'picture'));
  const art = ARTS.find(a => a.id === state.art);
  $('named').textContent = `${art.name}, ${art.place}`;
  view.classList.toggle('live', state.kind === 'picture');
  try {
    history.replaceState(null, '', '#' + new URLSearchParams(Object.entries({ make: state.kind, art: state.art, colours: state.start, shapes: state.way, size: state.format, ...(state.kind === 'words' ? { text: state.text, letters: state.letters, flowers: state.flowers, scale: state.scale } : state.kind === 'pattern' ? { layout: state.layout, scale: state.scale } : { place: state.seed }) }))); // prettier-ignore
  } catch {}
}
function set(change) {
  const was = { ...state };
  Object.assign(state, change);
  if (state.art !== was.art) Object.assign(state, { start: 0, way: 0 }, state.kind === 'picture' ? { seed: 1 } : {});
  if (state.art !== was.art || state.start !== was.start || state.format !== was.format || state.seed !== was.seed) spot = null;
  mark();
  fit();
  again();
}
$('arts').dataset.sets = 'art';
for (const group of document.querySelectorAll('[role=radiogroup]')) {
  const key = group.dataset.sets || group.id;
  group.addEventListener('click', e => {
    const b = e.target.closest('[role=radio]');
    if (b && state[key] !== b.dataset.v) set({ [key]: b.dataset.v });
  });
  group.addEventListener('keydown', e => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      all = [...group.children];
    if (!by) return;
    e.preventDefault();
    const next = all[(all.indexOf(document.activeElement) + by + all.length) % all.length];
    set({ [key]: next.dataset.v });
    next.focus();
  });
}
let typing = 0;
$('text').addEventListener('input', () => {
  state.text = $('text').value;
  clearTimeout(typing);
  typing = setTimeout(() => set({}), 260);
});
$('scale').addEventListener('input', () => {
  state.scale = +$('scale').value;
  clearTimeout(typing);
  typing = setTimeout(() => set({}), 120);
});
$('colours').onclick = () => set({ start: (state.start + 1) % (drawn?.sets || 3) });
$('shapes').onclick = () => set({ way: (state.way + 1) % (drawn?.ways || 12) });
$('place').onclick = () => set({ seed: state.seed + 1 });
function keep(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
async function save(draw, name) {
  const b = $('save');
  b.disabled = true;
  b.textContent = 'Drawing';
  try {
    keep(await (await draw()).convertToBlob({ type: 'image/png' }), name);
    say();
  } catch (e) {
    console.error(e);
    say('This could not be saved. Please try again.');
  }
  b.disabled = false;
  b.textContent = 'Download';
}
const called = end => `endless ${state.art} ${end}.png`;
$('save').onclick = () => save(async () => (await compose(...FORMATS[state.format])).canvas, called(state.kind));
$('tile').onclick = () =>
  save(async () => {
    const [W, H] = FORMATS[state.format],
      t = (state.scale / 100) ** 1.2,
      { bitmap } = await ask({
        kind: 'pattern',
        id: state.art,
        way: state.way,
        start: state.start,
        W,
        H,
        size: Math.sqrt(W * H) * (0.045 + 0.2 * t),
        rows: state.layout === 'rows',
        tile: true,
      }),
      c = new OffscreenCanvas(bitmap.width, bitmap.height);
    c.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();
    return c;
  }, called('repeat'));

// ---- from the address, so that what you made can be passed on ----
(() => {
  const q = new URLSearchParams(location.hash.slice(1)),
    take = (key, name, good) =>
      q.has(name) && good(q.get(name)) && (state[key] = typeof state[key] === 'number' ? +q.get(name) : q.get(name)),
    whole = v => /^\d{1,4}$/.test(v);
  take('kind', 'make', v => ['words', 'pattern', 'picture'].includes(v));
  take('art', 'art', v => ARTS.some(a => a.id === v));
  take('format', 'size', v => v in FORMATS);
  take('flowers', 'flowers', v => ['corners', 'strewn', 'none'].includes(v));
  take('letters', 'letters', v => v in FACES);
  take('layout', 'layout', v => ['strewn', 'rows'].includes(v));
  take('start', 'colours', whole);
  take('way', 'shapes', whole);
  take('scale', 'scale', v => whole(v) && +v <= 100);
  take('seed', 'place', whole);
  state.text = (q.get('text') || '').slice(0, 60);
  $('text').value = state.text;
  $('scale').value = state.scale;
})();
set({});
window.studio = {
  state,
  get done() {
    return !busy && drawn?.at === want;
  },
  get drawn() {
    return drawn;
  },
};

})();
