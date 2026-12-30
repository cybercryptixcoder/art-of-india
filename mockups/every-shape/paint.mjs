// Paints the drawing, or any part of it, at any size.
//
// It only ever does the work you can see: a shape outside the view is skipped together with everything in it, and so is
// one too small to make out. So the cost depends on the size of the screen, not on how deep the drawing goes. That is
// what will make endless zooming possible.

/** Copies have slightly finer lines than the shape they fill, or small shapes would turn black. */
export const SLIM = 0.6;

/** Mix two #rrggbb colours. */
const blend = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const light = c =>
  (0.3 * parseInt(c.slice(1, 3), 16) + 0.59 * parseInt(c.slice(3, 5), 16) + 0.11 * parseInt(c.slice(5, 7), 16)) / 255;
/** The second tone of a colour: a little darker if it is light, a little lighter if it is dark. */
const tone = c =>
  light(c) > 0.62 ? blend(c, '#c8702a', 0.27) : light(c) > 0.3 ? blend(c, '#1b1320', 0.24) : blend(c, '#7fb2e0', 0.25);

/**
 * @param S shapes   @param copies {id: [[x, y, scale, angle, mirrored, ...]]}   @param palettes colour sets   @param ink line colour
 * @returns paint(g, W, H, view, options) - g a canvas context, view = [left, bottom, width] in drawing units
 */
export function painter(S, copies, palettes, ink) {
  const P = {};
  for (const id in S) {
    const { out } = S[id],
      xs = out.map(p => p[0]),
      ys = out.map(p => p[1]),
      c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
      path = step => {
        const p = new Path2D();
        for (let i = 0; i < out.length; i += step) i ? p.lineTo(out[i][0], out[i][1]) : p.moveTo(out[i][0], out[i][1]);
        p.closePath();
        return p;
      };
    P[id] = {
      ...S[id],
      c,
      r: Math.max(...out.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))),
      fine: path(1),
      middle: path(Math.max(1, Math.floor(out.length / 90))),
      rough: path(Math.max(1, Math.floor(out.length / 24))),
      copies: copies[id] || [],
    };
  }
  const cols = palettes.map(p => Object.fromEntries(Object.entries(p).map(([k, c]) => [k, [c, tone(c)]])));
  const shifts = { feather: 1, ground: 1 }; // these copies take the next colour set; the others keep theirs, in a second tone

  /**
   * A shape far larger than the screen. Canvas works with short numbers and would draw it in the wrong place, so its points
   * are placed here with full precision and only the part near the screen is handed over.
   */
  function huge(g, o, place, W, H, lw) {
    const e = lw / 2 + 8,
      X0 = -e,
      Y0 = -e,
      X1 = W + e,
      Y1 = H + e,
      Q = o.out.map(place);
    let R = Q;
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
        if (A >= 0 !== B >= 0) {
          const t = A / (A - B);
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      R = next;
    }
    const area = new Path2D(),
      edge = new Path2D();
    R.forEach((p, i) => (i ? area.lineTo(p[0], p[1]) : area.moveTo(p[0], p[1])));
    for (let j = 0; j < Q.length; j++) {
      const a = Q[j],
        b = Q[(j + 1) % Q.length],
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
        const r = q / p;
        if (p < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
      if (t0 < t1) {
        edge.moveTo(a[0] + d[0] * t0, a[1] + d[1] * t0);
        edge.lineTo(a[0] + d[0] * t1, a[1] + d[1] * t1);
      }
    }
    return { area, edge, empty: R.length < 3 };
  }

  return function paint(
    g,
    W,
    H,
    [left, bottom, width],
    { small = 1.1, copiesOn = true, start = { x: 0, y: 0, s: 1, a: 0, m: 1 }, pal = 0 } = {},
  ) {
    const k = W / width,
      topY = bottom + H / k;
    let drawn = 0;
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = ink;
    const node = (id, x, y, s, a, m, pal, alt, slim = 1) => {
      const o = P[id],
        c = Math.cos(a),
        n = Math.sin(a),
        z = s * k, // pixels per unit of this shape
        r = o.r * z;
      if (r < small * 0.5) return;
      const mx = (x + s * (m * o.c[0] * c + o.c[1] * n) - left) * k,
        my = (topY - y - s * (-m * o.c[0] * n + o.c[1] * c)) * k;
      if (mx + r < -2 || mx - r > W + 2 || my + r < -2 || my - r > H + 2) return;
      const lw = Math.max(o.w * z * slim, 0.1),
        big =
          r > 4000 &&
          huge(g, o, ([X, Y]) => [(x + s * (m * X * c + Y * n) - left) * k, (topY - y - s * (-m * X * n + Y * c)) * k], W, H, lw);
      if (big && big.empty) return;
      const set = () =>
          big
            ? g.setTransform(1, 0, 0, 1, 0, 0)
            : g.setTransform(z * m * c, z * m * n, z * n, -z * c, (x - left) * k, (topY - y) * k),
        path = big ? big.area : r < 14 ? o.rough : r < 90 ? o.middle : o.fine;
      set();
      g.fillStyle = cols[pal % cols.length][o.fill][alt];
      g.fill(path);
      drawn++;
      if (r > small * 1.6) {
        const inner = (id2, X, Y, S2, A, M, p2, alt2, slim2) =>
          node(id2, x + s * (m * X * c + Y * n), y + s * (-m * X * n + Y * c), s * S2, a + m * A, m * M, p2, alt2, slim2);
        if (copiesOn)
          for (const t of o.copies)
            inner(id, t[0], t[1], t[2], t[3], t[4], pal + (shifts[id] || 0), shifts[id] ? 0 : 1 - alt, shifts[id] ? 1 : SLIM);
        for (const kid of o.kids)
          kid.T
            ? inner(kid.id, kid.T.x, kid.T.y, kid.T.s, kid.T.a, kid.T.m, pal + kid.shift, 0, 1)
            : node(kid.id, x, y, s, a, m, pal, 0, slim);
        set();
      }
      g.lineWidth = big ? lw : lw / z;
      g.stroke(big ? big.edge : path);
    };
    node('feather', start.x, start.y, start.s, start.a, start.m, pal, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    return drawn;
  };
}
