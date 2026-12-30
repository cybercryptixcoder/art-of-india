/*
 * Madhubani (Mithila) figures. All original, all drawn from curves in this file: nothing is traced, scanned or made by an image generator.
 *
 * MB is a table: name -> { sizes, draw }.
 *   sizes  the boxes the figure may fill, in units, e.g. [2, 1]. The packer picks from these.
 *   draw(g, w, h, r, c) paints the figure into a w x h box with its top left corner at 0,0 and returns:
 *     sil    outlines of everything solid. The flower filler keeps clear of these.
 *     belly  the "window": closed shapes in which a whole child world will appear. [] = no window (the snake).
 *     pad    extra clearance around sil, in units
 *     rim    'dbl' if the window needs its own ticked border redrawn after the child world is painted
 *     top    optional function(ctx) that repaints whatever lies OVER the window, like the peacock's neck
 *   g is the canvas context, r a seeded random source (vary details with it, never the silhouette), c the colours.
 *
 * Colours c:
 *   out    outline            body   main fill, and the ground colour of the child world inside the window
 *   ink    lines on the body  acc, acc2  second and third colours
 *   paper  light gap in the double line, eyes, skin     gl  lines drawn on the ground (legs, stems)
 *   vein   leaf veins
 *
 * See docs/09-adding-figures-and-art-forms.md before adding one.
 */
/** The figure table. Everything the packer can place. */
const MB = {};
/** Rows of overlapping U-shaped scales or feathers over a rectangle. Clip to a body before calling. */
function scales(b, x0, y0, x1, y1, s, c, w) {
  const p = new Path2D(),
    q = new Path2D();
  let row = 0;
  for (let x = x0 - s; x < x1 + s; x += s * 0.72, row++)
    for (let y = y0 - s + ((row % 2) * s) / 2; y < y1 + s; y += s) {
      p.moveTo(x, y - s / 2);
      p.arc(x - s * 0.06, y, s / 2, -Math.PI / 2, Math.PI / 2);
      q.moveTo(x, y - s * 0.22);
      q.arc(x - s * 0.04, y, s * 0.22, -Math.PI / 2, Math.PI / 2);
    }
  b.line(p, c, w);
  b.line(q, c, w * 0.7);
}
/** The big almond-shaped Mithila eye, with brow. dir flips which corner droops. */
function almond(b, x, y, w, dir, c) {
  // the big Mithila eye
  const e = shape([
    [x - w, y + w * 0.1 * dir, 1],
    [x - w * 0.3, y - w * 0.46],
    [x + w * 0.35, y - w * 0.42],
    [x + w, y + w * 0.04, 1],
    [x + w * 0.3, y + w * 0.36],
    [x - w * 0.35, y + w * 0.36],
  ]);
  b.fill(e, c.paper).line(e, c.out, w * 0.13);
  b.dot(x, y - w * 0.03, w * 0.33, c.out).dot(x + w * 0.1, y - w * 0.13, w * 0.08, c.paper);
  b.curve(
    [
      [x - w * 1.15, y - w * 0.42],
      [x, y - w * 0.92],
      [x + w * 1.2, y - w * 0.45],
    ],
    c.out,
    w * 0.13,
  );
}
/** The round animal eye: rings of ink and paper, and a glint. */
function beadEye(b, x, y, r, c) {
  b.dot(x, y, r, c.out)
    .dot(x, y, r * 0.8, c.paper)
    .dot(x, y, r * 0.5, c.out)
    .dot(x + r * 0.16, y - r * 0.16, r * 0.13, c.paper);
}
/** One leaf with veins, growing from x,y in direction a. l = length, w = half width. */
function leaf(b, x, y, a, l, w, fill, c, veins = true) {
  const p = petal(x, y, a, 0, l, w, 0.5),
    lw = Math.min(0.013, l * 0.05);
  b.fill(p, fill).line(p, c.out, lw);
  if (veins && l > 0.13) {
    const q = new Path2D(),
      n = l > 0.22 ? 6 : 4;
    q.moveTo(...p.T(l * 0.06, 0));
    q.lineTo(...p.T(l * 0.86, 0));
    for (let i = 1; i < n; i++) {
      const r = l * (0.1 + (i * 0.7) / n),
        o = w * 0.42 * Math.sin(Math.PI * (i / (n + 1) + 0.1));
      q.moveTo(...p.T(r, 0));
      q.lineTo(...p.T(r + l * 0.1, o));
      q.moveTo(...p.T(r, 0));
      q.lineTo(...p.T(r + l * 0.1, -o));
    }
    b.line(q, fill === c.body ? c.ink : fill === c.paper ? c.out : c.vein, Math.min(0.008, l * 0.028));
  }
}
/**
 * A flower: one or more rings of petals. cols gives a fill (f) and a line colour (l) for each ring.
 * @returns radius of the innermost ring
 */
function rosette(b, x, y, R, n, layers, c, cols) {
  for (let k = 0; k < layers; k++) {
    const r1 = R * (1 - (k * 0.8) / (layers + 0.6)),
      r0 = r1 * 0.28,
      off = ((k % 2) * Math.PI) / n,
      w = ((Math.PI * r1) / n) * 0.78;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + off - Math.PI / 2,
        p = petal(x, y, a, r0, r1, w, 0.7);
      b.fill(p, cols[k % cols.length].f).line(p, c.out, R * 0.02);
      const q = new Path2D();
      for (const o of [-0.36, 0, 0.36]) {
        q.moveTo(...p.T(r0 + (r1 - r0) * 0.45, o * w * 0.7));
        q.lineTo(...p.T(r1 - (r1 - r0) * (0.16 + Math.abs(o) * 0.5), o * w * 0.55));
      }
      b.line(q, cols[k % cols.length].l, R * 0.013);
    }
  }
  return R * (1 - ((layers - 1) * 0.8) / (layers + 0.6));
}

/** Fish. Window: the body behind the gill. */
MB.fish = {
  sizes: [
    [2, 1],
    [3, 2],
  ],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      s = w / 2,
      y = h / 2,
      X = v => v * s,
      Y = v => y + v * s,
      m = (x, v) => [X(x), Y(v)];
    const plump = 0.3 + r() * 0.05;
    const body = shape([
      m(0.1, 0.02),
      m(0.2, -0.14),
      m(0.45, -0.27),
      m(0.8, -plump),
      m(1.15, -0.22),
      m(1.42, -0.08),
      m(1.5, 0),
      m(1.42, 0.08),
      m(1.15, 0.22),
      m(0.8, plump),
      m(0.45, 0.27),
      m(0.2, 0.15),
    ]);
    const tail = shape([
      m(1.4, 0),
      m(1.55, -0.13),
      m(1.72, -0.34),
      [X(1.93), Y(-0.4), 1],
      m(1.86, -0.2),
      [X(1.76), Y(0), 1],
      m(1.86, 0.2),
      [X(1.93), Y(0.4), 1],
      m(1.72, 0.34),
      m(1.55, 0.13),
    ]);
    // fins: a run of overlapping rounded lobes
    const fin = (x0, x1, sgn, n) => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          x = lerp(x0, x1, t),
          yy = -sgn * plump * Math.sin((Math.PI * (x - 0.05)) / 1.5) * 0.97;
        const p = petal(
          X(x),
          Y(yy * 0.92),
          (-sgn * Math.PI) / 2 + 0.55,
          0,
          s * (0.15 + 0.05 * Math.sin(Math.PI * t)),
          s * 0.075,
          0.7,
        );
        b.fill(p, i % 2 ? c.acc : c.acc2).line(p, c.out, 0.014 * s);
        b.seg(...p.T(0.03 * s, 0), ...p.T(0.11 * s, 0), c.out, 0.009 * s);
      }
    };
    fin(0.5, 1.28, 1, 8);
    fin(0.62, 1.2, -1, 6);
    b.fill(tail, c.acc);
    b.clip(tail, () => {
      for (let i = -7; i <= 7; i++) b.curve([m(1.42, i * 0.006), m(1.65, i * 0.034), m(1.98, i * 0.062)], c.out, 0.011 * s);
      const band = new Path2D();
      band.arc(X(1.35), y, 0.4 * s, -1, 1);
      b.line(band, c.body, 0.055 * s).line(band, c.out, 0.055 * s, [0.008 * s, 0.03 * s], 'butt');
    });
    b.dbl(tail, c.out, c.paper, 0.042 * s, 0.026 * s);
    b.fill(body, c.body);
    const gill = [m(0.52, -0.34), m(0.6, -0.17), m(0.63, 0), m(0.6, 0.17), m(0.52, 0.34)];
    b.clip(body, () => {
      scales(b, X(0.66), Y(-0.36), X(1.5), Y(0.36), 0.1 * s, c.ink, 0.0085 * s);
      const head = shape([m(0, -0.4), ...gill, m(0, 0.4)]);
      b.fill(head, c.acc2);
      for (let i = 1; i < 4; i++)
        b.line(
          shape(
            gill.map(p => [p[0] - i * 0.035 * s, p[1]]),
            false,
          ),
          c.out,
          0.009 * s,
        );
      b.line(shape(gill, false), c.out, 0.06 * s)
        .line(shape(gill, false), c.paper, 0.044 * s)
        .dots(shape(gill, false), c.out, 0.022 * s, 0.05 * s);
    });
    b.dbl(body, c.out, c.paper, 0.05 * s, 0.026 * s);
    beadEye(b, X(0.33), Y(-0.05), 0.085 * s, c);
    b.curve([m(0.155, 0.055), m(0.2, 0.085), m(0.27, 0.075)], c.out, 0.016 * s);
    for (let i = 0; i < 3; i++) b.dot(X(0.42), Y(0.06 + i * 0.045), 0.012 * s, c.out);
    const belly = shape([
      m(0.7, -0.2),
      m(0.85, -0.235),
      m(1.1, -0.17),
      m(1.33, -0.05),
      m(1.36, 0),
      m(1.33, 0.05),
      m(1.1, 0.17),
      m(0.85, 0.235),
      m(0.7, 0.2),
      m(0.72, 0),
    ]);
    return { sil: [body, tail], belly: [belly], pad: 0.12 * s };
  },
};

/** Elephant with a saddle cloth. Window: the cloth. */
MB.elephant = {
  sizes: [[3, 2]],
  draw(g, w, h, r, c) {
    const b = new Brush(g);
    const back = shape([
        [1.5, 1.2],
        [1.86, 1.2],
        [1.86, 1.84, 1],
        [1.5, 1.84, 1],
      ]),
      back2 = shape([
        [1.98, 1.15],
        [2.3, 1.15],
        [2.26, 1.84, 1],
        [1.93, 1.84, 1],
      ]);
    for (const q of [back, back2]) b.fill(q, c.acc2).dbl(q, c.out, c.paper, 0.04, 0.028);
    const tl = bez([2.6, 0.66], [2.86, 0.7], [2.8, 1.05], [2.84, 1.3]),
      tail = ribbon(tl, t => 0.07 - 0.03 * t);
    for (let i = -2; i <= 2; i++) leaf(b, 2.84, 1.27, Math.PI / 2 + i * 0.22, 0.26, 0.05, i % 2 ? c.acc : c.acc2, c, false);
    b.fill(tail, c.body).line(tail, c.out, 0.018);
    const body = shape([
      [0.94, 0.4],
      [1.22, 0.36],
      [1.7, 0.28],
      [2.2, 0.33],
      [2.54, 0.56],
      [2.68, 0.95],
      [2.68, 1.4],
      [2.7, 1.86, 1],
      [2.28, 1.86, 1],
      [2.26, 1.56],
      [2.13, 1.36],
      [1.8, 1.4],
      [1.53, 1.36],
      [1.44, 1.54],
      [1.45, 1.86, 1],
      [1.03, 1.86, 1],
      [1.02, 1.5],
      [0.95, 1.16],
      [0.8, 1.1],
      [0.74, 1.28],
      [0.66, 1.5],
      [0.48, 1.66],
      [0.27, 1.6],
      [0.17, 1.38],
      [0.2, 1.2, 1],
      [0.34, 1.2, 1],
      [0.34, 1.36],
      [0.42, 1.42],
      [0.5, 1.3],
      [0.5, 1.0],
      [0.53, 0.7],
      [0.7, 0.46],
    ]);
    b.fill(body, c.body);
    b.clip(body, () => {
      for (let i = 0; i < 13; i++) {
        const t = i / 12,
          p = bez([0.5, 0.82], [0.48, 1.2], [0.5, 1.6], [0.3, 1.5])(t);
        b.curve(
          [
            [p[0] - 0.02, p[1]],
            [p[0] + 0.1, p[1] + 0.025],
            [p[0] + 0.26, p[1] + 0.0],
          ],
          c.ink,
          0.011,
        );
      }
      for (const x of [1.03, 2.28]) {
        for (let k = 0; k < 2; k++) {
          b.seg(x - 0.1, 1.62 + k * 0.1, x + 0.55, 1.62 + k * 0.1, c.acc, 0.055);
          b.line(
            (() => {
              const p = new Path2D();
              p.moveTo(x, 1.62 + k * 0.1);
              p.lineTo(x + 0.5, 1.62 + k * 0.1);
              return p;
            })(),
            c.out,
            0.024,
            [0, 0.05],
          );
        }
        for (let k = 0; k < 4; k++) {
          const q = new Path2D();
          q.arc(x + 0.055 + k * 0.105, 1.88, 0.05, Math.PI, 0);
          b.fill(q, c.paper).line(q, c.out, 0.012);
        }
      }
      for (let y = 0.3, j = 0; y < 1.6; y += 0.062, j++)
        for (let x = 0.92 + (j % 2) * 0.036; x < 2.75; x += 0.072) b.dot(x, y, 0.0095, c.ink);
      for (const [x, y, R] of [
        [2.5, 0.86, 0.13],
        [2.5, 1.2, 0.1],
        [1.24, 1.38, 0.1],
        [2.5, 1.45, 0.08],
      ]) {
        b.dot(x, y, R * 1.12, c.body);
        rosette(b, x, y, R, 7, 1, c, [{ f: c.acc, l: c.out }]);
        b.dot(x, y, R * 0.3, c.out).dot(x, y, R * 0.18, c.paper);
      }
      const hd = shape([
        [0.5, 0.56],
        [0.72, 0.4],
        [0.95, 0.38],
        [1.0, 0.56],
        [0.88, 0.6],
        [0.7, 0.58],
      ]);
      b.fill(hd, c.acc2).line(hd, c.out, 0.014).dots(hd, c.out, 0.016, 0.034);
    });
    b.dbl(body, c.out, c.paper, 0.055, 0.028);
    // saddle cloth: the window
    const cloth = shape([
      [1.55, 0.31, 1],
      [1.95, 0.27],
      [2.36, 0.38, 1],
      [2.42, 0.8],
      [2.44, 1.14, 1],
      [2.0, 1.19],
      [1.54, 1.16, 1],
      [1.52, 0.7],
    ]);
    for (let i = 0; i < 9; i++) {
      const x = 1.59 + i * 0.1,
        q = petal(x, 1.13, Math.PI / 2, 0, 0.16, 0.055, 0.6);
      b.fill(q, i % 2 ? c.acc : c.acc2).line(q, c.out, 0.011);
      b.dot(x, 1.31, 0.016, c.ink);
    }
    b.fill(cloth, c.acc)
      .line(cloth, c.out, 0.13)
      .line(cloth, c.acc2, 0.108)
      .line(cloth, c.out, 0.05, [0.03, 0.05], 'butt')
      .line(cloth, c.out, 0.012);
    const win = shape([
      [1.63, 0.4, 1],
      [1.95, 0.36],
      [2.29, 0.45, 1],
      [2.34, 0.8],
      [2.36, 1.06, 1],
      [2.0, 1.1],
      [1.62, 1.07, 1],
      [1.6, 0.72],
    ]);
    b.fill(win, c.body).line(win, c.out, 0.016);
    b.clip(win, () =>
      rosette(b, 1.98, 0.73, 0.26, pick(r, [6, 8, 10]), pick(r, [2, 3]), c, [
        { f: c.acc, l: c.out },
        { f: c.acc2, l: c.out },
      ]),
    );
    const ear = shape([
      [1.0, 0.5],
      [1.24, 0.5],
      [1.42, 0.72],
      [1.38, 0.98],
      [1.2, 1.2],
      [1.08, 1.06],
      [1.0, 0.84],
    ]);
    b.fill(ear, c.acc2);
    b.clip(ear, () => {
      for (let i = 1; i < 5; i++) b.line(ear, i % 2 ? c.out : c.acc, 0.3 - i * 0.055);
      b.line(ear, c.acc2, 0.055);
    });
    b.dbl(ear, c.out, c.paper, 0.042, 0.026);
    const tusk = ribbon(bez([0.62, 1.02], [0.56, 1.2], [0.4, 1.12]), t => 0.085 * (1 - t) + 0.01);
    b.fill(tusk, c.paper).line(tusk, c.out, 0.014);
    // forehead ornament and eye
    almond(b, 0.76, 0.76, 0.125, 1, c);
    return { sil: [body, back, back2, tail, ear], belly: [win], pad: 0.06 };
  },
};

/** Dancing peacock. Window: the band of the fan. Its neck lies over the window, so it returns top(). */
MB.peacock = {
  sizes: [[2, 2]],
  draw(g, w, h, r, c) {
    const b = new Brush(g);
    g.save();
    g.translate(1, 1.95);
    g.scale(1.0, 1.06);
    g.translate(-1, -1.95);
    const cx = 1,
      cy = 1.24,
      n = 17,
      a0 = Math.PI * 0.92,
      a1 = Math.PI * 2.08;
    for (const L of [0, 1])
      for (let i = 0; i < n - L; i++) {
        const a = lerp(a0, a1, (i + L * 0.5) / (n - 1)),
          R = L ? 0.86 : 1.0 - Math.abs(i - 8) * 0.004,
          p = petal(cx, cy, a, 0.4, R, 0.108, 0.84);
        b.fill(p, L ? c.acc2 : c.acc).line(p, c.out, 0.016);
        const q = new Path2D();
        for (let k = 0; k < 6; k++) {
          const rr = 0.5 + k * 0.05;
          q.moveTo(...p.T(rr, -0.035));
          q.lineTo(...p.T(rr + 0.03, 0));
          q.lineTo(...p.T(rr, 0.035));
        }
        b.line(q, c.out, 0.008);
        const [ex, ey] = p.T(R - 0.13, 0);
        b.dot(ex, ey, 0.056, c.out).dot(ex, ey, 0.045, c.paper).dot(ex, ey, 0.032, c.body).dot(ex, ey, 0.013, c.paper);
      }
    const fan = new Path2D();
    fan.arc(cx, cy, 0.56, a0, a1);
    fan.arc(cx, cy, 0.2, a1, a0, true);
    fan.closePath();
    b.fill(fan, c.body);
    b.clip(fan, () => {
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 22; i++) {
          const a = lerp(a0, a1, (i + (k % 2) / 2) / 21),
            rr = 0.28 + k * 0.08;
          const q = new Path2D();
          q.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.034, a - 1.6, a + 1.6);
          b.line(q, c.ink, 0.008);
        }
    });
    b.dbl(fan, c.out, c.paper, 0.042, 0.026);
    const legs = [
      [0.94, 1.62, 0.88],
      [1.1, 1.62, 1.14],
    ];
    for (const [x, y, x2] of legs) {
      b.seg(x, y, x2, 1.9, c.gl, 0.03);
      for (const o of [-0.09, 0, 0.07]) b.seg(x2, 1.88, x2 + o, 1.95, c.gl, 0.02);
    }
    const neck = ribbon(bez([1.04, 1.42], [1.22, 1.12], [0.82, 1.02], [0.93, 0.7]), t => lerp(0.4, 0.13, Math.min(1, t * 1.25))),
      torso = disc(1.04, 1.45, 0.25, 0.235),
      head = disc(0.92, 0.69, 0.095, 0.085);
    const top = zz =>
      ((g, b) => {
        g.save();
        g.translate(1, 1.95);
        g.scale(1, 1.06);
        g.translate(-1, -1.95);
        const beak = shape([
          [0.86, 0.65, 1],
          [0.7, 0.73, 1],
          [0.86, 0.74, 1],
        ]);
        for (let i = -2; i <= 2; i++) {
          const a = -Math.PI / 2 + i * 0.24 + 0.1;
          b.seg(0.93, 0.63, 0.93 + Math.cos(a) * 0.2, 0.63 + Math.sin(a) * 0.2, c.out, 0.013);
          const x = 0.93 + Math.cos(a) * 0.22,
            y = 0.63 + Math.sin(a) * 0.22;
          b.dot(x, y, 0.03, c.out).dot(x, y, 0.019, c.acc);
        }
        for (const q of [neck, torso, head]) b.line(q, c.out, 0.07);
        for (const q of [neck, torso, head]) b.line(q, c.paper, 0.044);
        for (const q of [neck, torso, head]) b.fill(q, c.out);
        g.save();
        g.translate(0, 0);
        for (const q of [neck, torso, head]) b.fill(q, c.body);
        g.restore();
        for (let i = 0; i < 9; i++) {
          const p = bez([1.04, 1.42], [1.22, 1.12], [0.82, 1.02], [0.93, 0.7])(0.24 + i * 0.075),
            q = new Path2D(),
            ww = 0.15 - i * 0.011;
          q.moveTo(p[0] - ww * 0.8, p[1] - 0.02);
          q.quadraticCurveTo(p[0], p[1] + 0.05, p[0] + ww * 0.8, p[1] - 0.02);
          b.line(q, i % 2 ? c.ink : c.acc, 0.012);
        }
        b.fill(beak, c.acc).line(beak, c.out, 0.012);
        beadEye(b, 0.905, 0.68, 0.042, c);
        const wing = disc(1.05, 1.46, 0.165, 0.155);
        b.fill(wing, c.body).line(wing, c.out, 0.05).line(wing, c.acc, 0.034).dots(wing, c.out, 0.018, 0.036);
        rosette(b, 1.05, 1.46, 0.13, 7, 2, c, [
          { f: c.acc, l: c.out },
          { f: c.paper, l: c.out },
        ]);
        g.restore();
      })(zz || g, new Brush(zz || g));
    g.restore();
    top();
    const fanW = new Path2D();
    fanW.addPath(fan, new DOMMatrix([1, 0, 0, 1.06, 0, 1.95 * (1 - 1.06)]));
    return {
      top,
      sil: [
        shape([
          [0.01, 1.3],
          [0.12, 0.62],
          [0.5, 0.2],
          [1, 0.08],
          [1.5, 0.2],
          [1.88, 0.62],
          [1.99, 1.3],
          [1.85, 1.5, 1],
          [0.15, 1.5, 1],
        ]),
        torso,
        shape([
          [0.7, 1.6, 1],
          [1.3, 1.6, 1],
          [1.3, 1.96, 1],
          [0.7, 1.96, 1],
        ]),
      ],
      belly: [fanW],
      pad: 0.04,
    };
  },
};

/** Tree of life. Window: the whole canopy. The roomiest window there is, so the dive likes it best. */
MB.tree = {
  sizes: [[2, 3]],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      cy = 1.12;
    const trunk = shape([
      [0.9, 1.7],
      [0.93, 2.2],
      [0.84, 2.6],
      [0.6, 2.88, 1],
      [1.4, 2.88, 1],
      [1.16, 2.6],
      [1.07, 2.2],
      [1.1, 1.7],
    ]);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        leaf(b, 1 + s * 0.08, 2.52 - i * 0.24, s > 0 ? -0.5 : Math.PI + 0.5, 0.42 - i * 0.05, 0.12, i % 2 ? c.acc : c.acc2, c);
    b.fill(trunk, c.acc2);
    b.clip(trunk, () => {
      for (let i = 0; i < 26; i++)
        b.curve(
          [
            [0.5, 1.72 + i * 0.05],
            [1, 1.76 + i * 0.05],
            [1.5, 1.72 + i * 0.05],
          ],
          c.out,
          0.009,
        );
    });
    b.dbl(trunk, c.out, c.paper, 0.042, 0.026);
    const n = pick(r, [24, 30, 36]);
    for (const L of [0, 1])
      for (let i = 0; i < n; i++) {
        const a = ((i + L * 0.5) / n) * TAU + 0.05,
          k = 0.95 - 0.0 * L,
          rx = 0.66,
          ry = 0.8,
          x = 1 + Math.cos(a) * rx * 0.96,
          y = cy + Math.sin(a) * ry * 0.96,
          na = Math.atan2(Math.sin(a) / ry, Math.cos(a) / rx);
        leaf(b, x, y, na, L ? 0.22 : 0.3, 0.085, L ? c.acc : c.acc2, c);
      }
    const can = disc(1, cy, 0.67, 0.81);
    b.fill(can, c.body);
    b.clip(can, () => {
      const st = new Path2D();
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1]) {
          const y = 1.8 - i * 0.27;
          st.moveTo(1, y);
          st.quadraticCurveTo(1 + s * 0.3, y - 0.05, 1 + s * (0.5 - i * 0.05), y - 0.3);
        }
      st.moveTo(1, 1.95);
      st.lineTo(1, 0.5);
      b.line(st, c.ink, 0.02);
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1]) {
          const y = 1.8 - i * 0.27;
          for (let k = 0; k < 4; k++) {
            const t = 0.3 + k * 0.22,
              x = 1 + s * (t * 0.6 * (1 - i * 0.08)),
              yy = y - 0.3 * t * t - 0.02;
            leaf(b, x, yy, -Math.PI / 2 + s * (k % 2 ? 0.1 : 1.1), 0.15, 0.05, k % 2 ? c.acc : c.acc2, c, false);
          }
          rosette(b, 1 + s * (0.52 - i * 0.06), y - 0.32, 0.075, 7, 1, c, [{ f: c.paper, l: c.out }]);
          b.dot(1 + s * (0.52 - i * 0.06), y - 0.32, 0.02, c.out);
        }
    });
    b.dbl(can, c.out, c.paper, 0.055, 0.028);
    return {
      sil: [
        disc(1, cy, 0.95, 1.09),
        trunk,
        shape([
          [0.6, 1.95, 1],
          [1.4, 1.95, 1],
          [1.4, 2.6, 1],
          [0.6, 2.6, 1],
        ]),
      ],
      belly: [disc(1, cy, 0.63, 0.77)],
      pad: 0.03,
    };
  },
};

/** Lotus seen from above. Window: the centre. */
MB.lotus = {
  sizes: [
    [1, 1],
    [2, 2],
  ],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      R = w * 0.47,
      n = pick(r, w > 1 ? [12, 14, 16] : [8, 10, 12]),
      L = w > 1 ? 3 : 2;
    const cols = [
      { f: c.body, l: c.ink },
      { f: c.acc, l: c.out },
      { f: c.acc2, l: c.out },
    ];
    if (r() < 0.5) cols.reverse();
    rosette(b, w / 2, h / 2, R, n, L, c, cols);
    const d = disc(w / 2, h / 2, R * 0.36);
    b.fill(d, c.body).dbl(d, c.out, c.paper, 0.05 * w * 0.8, 0.028);
    for (let k = 1; k < 4; k++)
      for (let i = 0; i < k * 6; i++) {
        const a = (i / (k * 6)) * TAU;
        b.dot(w / 2 + Math.cos(a) * R * 0.085 * k, h / 2 + Math.sin(a) * R * 0.085 * k, R * 0.022, c.ink);
      }
    b.dot(w / 2, h / 2, R * 0.03, c.acc);
    return { sil: [disc(w / 2, h / 2, R * 0.97)], belly: [disc(w / 2, h / 2, R * 0.315)], pad: 0.02 };
  },
};

/** Sun with a face. Window: the ring around the face. */
MB.sun = {
  sizes: [[2, 2]],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      x = 1,
      y = 1,
      n = pick(r, [16, 20, 24, 28]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const p = petal(x, y, a, 0.66, i % 2 ? 0.93 : 0.98, i % 2 ? 0.1 : 0.085, 0.35);
      b.fill(p, i % 2 ? c.acc : c.acc2).line(p, c.out, 0.015);
      b.seg(...p.T(0.74, 0), ...p.T(0.88, 0), c.out, 0.01);
    }
    const o = disc(x, y, 0.72),
      f = disc(x, y, 0.5);
    b.fill(o, c.body);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU,
        p = petal(x, y, a, 0.53, 0.69, 0.055, 0.6);
      b.fill(p, i % 2 ? c.acc : c.paper).line(p, c.out, 0.01);
    }
    b.dbl(o, c.out, c.paper, 0.045, 0.027);
    b.fill(f, c.acc).dbl(f, c.out, c.paper, 0.05, 0.027);
    almond(b, x - 0.19, y - 0.06, 0.145, 1, c);
    g.save();
    g.translate(2 * x, 0);
    g.scale(-1, 1);
    almond(b, x - 0.19, y - 0.06, 0.145, 1, c);
    g.restore();
    b.curve(
      [
        [x - 0.035, y - 0.1],
        [x - 0.04, y + 0.08],
        [x - 0.075, y + 0.14],
        [x, y + 0.175],
        [x + 0.075, y + 0.14],
        [x + 0.04, y + 0.08],
        [x + 0.035, y - 0.1],
      ],
      c.out,
      0.015,
    );
    b.ring(x + 0.1, y + 0.16, 0.035, c.out, 0.01);
    const lip = shape([
      [x - 0.13, y + 0.26, 1],
      [x - 0.05, y + 0.235],
      [x, y + 0.25],
      [x + 0.05, y + 0.235],
      [x + 0.13, y + 0.26, 1],
      [x, y + 0.33],
    ]);
    b.fill(lip, c.body).line(lip, c.out, 0.012);
    b.seg(x - 0.11, y + 0.265, x + 0.11, y + 0.265, c.out, 0.009);
    const til = petal(x, y - 0.16, -Math.PI / 2, 0, 0.22, 0.055, 0.5);
    b.fill(til, c.body).line(til, c.out, 0.012);
    b.dot(x, y - 0.25, 0.016, c.paper);
    for (const s of [-1, 1]) {
      rosette(b, x + s * 0.31, y + 0.14, 0.075, 7, 1, c, [{ f: c.body, l: c.ink }]);
      b.dot(x + s * 0.31, y + 0.14, 0.02, c.paper);
    }
    const ann = new Path2D();
    ann.arc(x, y, 0.69, 0, TAU);
    ann.closePath();
    ann.moveTo(x + 0.53, y); // lift the pen, or a stray line joins the two circles
    ann.arc(x, y, 0.53, 0, TAU, true);
    ann.closePath();
    return { sil: [disc(x, y, 0.95)], belly: [ann], pad: 0.02 };
  },
};

/** Turtle seen from above. Window: the shell. */
MB.turtle = {
  sizes: [
    [1, 1],
    [2, 2],
  ],
  draw(g, w, h, r, c) {
    const b = new Brush(g, w > 1 ? 0.6 : 1);
    g.save();
    g.scale(w, h);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const l = petal(0.5 + sx * 0.2, 0.54 + sy * 0.19, Math.atan2(sy * 0.8, sx), 0, 0.24, 0.085, 0.75);
      b.fill(l, c.acc).line(l, c.out, 0.016);
      for (let k = 1; k < 4; k++) b.seg(...l.T(0.07 + k * 0.035, -0.03), ...l.T(0.07 + k * 0.035, 0.03), c.out, 0.009);
    }
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const l = petal(0.5 + sx * 0.2, 0.54 + sy * 0.19, Math.atan2(sy * 0.8, sx), 0, 0.24, 0.085, 0.75);
      b.dots(l, c.out, 0.012, 0.026);
    }
    const tl = petal(0.5, 0.86, Math.PI / 2, 0, 0.1, 0.03);
    b.fill(tl, c.acc).line(tl, c.out, 0.013);
    const head = shape([
      [0.44, 0.24],
      [0.42, 0.12],
      [0.5, 0.04],
      [0.58, 0.12],
      [0.56, 0.24],
    ]);
    b.fill(head, c.acc2).line(head, c.out, 0.018);
    for (const s of [-1, 1]) beadEye(b, 0.5 + s * 0.045, 0.12, 0.026, c);
    const sh = disc(0.5, 0.54, 0.3, 0.335);
    b.fill(sh, c.body);
    b.clip(sh, () => {
      rosette(
        b,
        0.5,
        0.54,
        0.3,
        pick(r, [6, 8, 9, 11]),
        pick(r, [2, 2, 3]),
        c,
        r() < 0.5
          ? [
              { f: c.body, l: c.ink },
              { f: c.acc, l: c.out },
            ]
          : [
              { f: c.acc2, l: c.out },
              { f: c.body, l: c.ink },
            ],
      );
    });
    b.dbl(sh, c.out, c.paper, 0.05, 0.03);
    b.dot(0.5, 0.54, 0.05, c.acc2).ring(0.5, 0.54, 0.05, c.out, 0.012);
    g.restore();
    return {
      sil: [
        disc(0.5 * w, 0.54 * h, 0.33 * w, 0.36 * h),
        disc(0.5 * w, 0.13 * h, 0.09 * w),
        disc(0.22 * w, 0.28 * h, 0.11 * w),
        disc(0.78 * w, 0.28 * h, 0.11 * w),
        disc(0.22 * w, 0.8 * h, 0.11 * w),
        disc(0.78 * w, 0.8 * h, 0.11 * w),
      ],
      belly: [disc(0.5 * w, 0.54 * h, 0.27 * w, 0.305 * h)],
      pad: 0.02,
    };
  },
};

/** Parrot-like bird. Window: the wing. */
MB.bird = {
  sizes: [
    [1, 1],
    [2, 2],
  ],
  draw(g, w, h, r, c) {
    const b = new Brush(g, w > 1 ? 0.58 : 1);
    g.save();
    g.scale(w, h);
    for (let i = 0; i < 7; i++) {
      const a = -0.62 + i * 0.16,
        p = petal(0.6, 0.58, a, 0.04, 0.42 - Math.abs(i - 2.5) * 0.022, 0.055, 0.74);
      b.fill(p, [c.acc, c.acc2, c.paper][i % 3]).line(p, c.out, 0.013);
      for (let k = 0; k < 4; k++) b.seg(...p.T(0.16 + k * 0.045, -0.016), ...p.T(0.16 + k * 0.045, 0.016), c.out, 0.008);
      const e = p.T(0.35 - Math.abs(i - 2.5) * 0.022, 0);
      b.dot(...e, 0.017, c.out).dot(...e, 0.009, c.paper);
    }
    for (const x of [0.4, 0.5]) {
      b.seg(x, 0.78, x - 0.02, 0.92, c.gl, 0.02);
      for (const o of [-0.06, 0, 0.05]) b.seg(x - 0.02, 0.91, x - 0.02 + o, 0.955, c.gl, 0.014);
    }
    const body = shape([
      [0.15, 0.3],
      [0.19, 0.17],
      [0.31, 0.11],
      [0.42, 0.19],
      [0.43, 0.33],
      [0.54, 0.4],
      [0.72, 0.5],
      [0.77, 0.6],
      [0.64, 0.76],
      [0.45, 0.83],
      [0.27, 0.76],
      [0.18, 0.6],
      [0.19, 0.43],
    ]);
    const beak = shape([
      [0.2, 0.18, 1],
      [0.05, 0.25],
      [0.06, 0.36, 1],
      [0.12, 0.31],
      [0.18, 0.32, 1],
    ]);
    b.fill(beak, c.acc).line(beak, c.out, 0.014);
    b.fill(body, c.body);
    b.clip(body, () => {
      const cap = shape([
        [0.05, 0.05],
        [0.5, 0.05],
        [0.45, 0.17],
        [0.32, 0.15],
        [0.22, 0.2],
        [0.1, 0.2],
      ]);
      b.fill(cap, c.acc2).line(cap, c.out, 0.012);
      g.save();
      g.translate(0.3, 0.62);
      g.rotate(Math.PI / 2 - 0.35);
      scales(b, -0.32, -0.42, 0.34, 0.42, 0.06, c.ink, 0.0085);
      g.restore();
      const col = [
        [0.1, 0.38],
        [0.3, 0.45],
        [0.5, 0.34],
      ];
      b.line(shape(col, false), c.out, 0.075).line(shape(col, false), c.acc, 0.055).dots(shape(col, false), c.out, 0.02, 0.042);
    });
    b.dbl(body, c.out, c.paper, 0.044, 0.026);
    const wing = shape([
      [0.33, 0.52],
      [0.48, 0.46],
      [0.66, 0.53],
      [0.76, 0.63, 1],
      [0.6, 0.71],
      [0.42, 0.72],
      [0.32, 0.64],
    ]);
    b.fill(wing, c.acc2)
      .line(wing, c.out, 0.06)
      .line(wing, c.paper, 0.042)
      .dots(wing, c.out, 0.02, 0.034)
      .line(wing, c.out, 0.008);
    b.clip(wing, () => {
      for (let i = 0; i < 9; i++)
        b.curve(
          [
            [0.38 + i * 0.042, 0.46],
            [0.42 + i * 0.042, 0.59],
            [0.37 + i * 0.042, 0.74],
          ],
          c.out,
          0.009,
        );
      rosette(b, 0.46, 0.59, 0.07, 7, 1, c, [{ f: c.acc, l: c.out }]);
      b.dot(0.46, 0.59, 0.02, c.out);
    });
    beadEye(b, 0.285, 0.24, 0.05, c);
    for (const o of [-0.45, 0, 0.45]) {
      const x = 0.32 + Math.sin(o) * 0.1,
        y = 0.115 - Math.cos(o) * 0.085;
      b.seg(0.32, 0.1, x, y, c.gl, 0.011).dot(x, y, 0.017, c.acc);
    }
    g.restore();
    const tail = shape([
        [0.6, 0.5],
        [0.92, 0.28],
        [0.99, 0.5],
        [0.95, 0.75],
        [0.64, 0.7],
      ]),
      legs = shape([
        [0.33, 0.78, 1],
        [0.55, 0.78, 1],
        [0.55, 0.97, 1],
        [0.33, 0.97, 1],
      ]);
    return {
      sil: [body, beak, tail, legs].map(s => ({ p: pathOf(s.pts, w, h) })),
      belly: [{ p: pathOf(wing.pts, w, h, 0.84) }],
      pad: 0.035,
    };
  },
};

/** Mithila woman in profile, holding a lotus. Window: a panel of her sari, with a ticked rim. */
MB.woman = {
  sizes: [[2, 3]],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      skin = c.paper,
      kind = Math.floor(r() * 3);
    const sari = shape([
      [1.06, 0.16],
      [1.38, 0.26],
      [1.55, 0.62],
      [1.62, 1.1],
      [1.72, 1.7],
      [1.84, 2.4],
      [1.88, 2.8, 1],
      [0.52, 2.8, 1],
      [0.62, 2.3],
      [0.74, 1.85],
      [0.78, 1.5],
      [0.84, 1.2],
      [0.96, 1.02],
      [1.0, 0.8],
      [0.98, 0.5],
      [0.86, 0.3],
    ]);
    for (const x of [0.6, 0.98]) {
      const f = shape([
        [x + 0.34, 2.7, 1],
        [x + 0.06, 2.76],
        [x - 0.1, 2.88],
        [x - 0.08, 2.93, 1],
        [x + 0.36, 2.93, 1],
      ]);
      b.fill(f, skin).line(f, c.out, 0.014);
      b.seg(x - 0.04, 2.905, x + 0.33, 2.905, c.acc2, 0.02);
    }
    // arm raised with a lotus, coming out from under the veil
    const stem = shape(
      [
        [0.4, 1.4],
        [0.33, 1.08],
        [0.4, 0.62],
      ],
      false,
    );
    b.line(stem, c.gl, 0.035).line(stem, c.acc2, 0.018);
    leaf(b, 0.345, 1.12, -2.5, 0.2, 0.07, c.acc2, c, false);
    for (let i = -3; i <= 3; i++) {
      const j = 3 - Math.abs(i),
        p = petal(0.4, 0.7, -Math.PI / 2 + i * 0.36, 0, 0.32 + j * 0.02, 0.1, 0.6);
      b.fill(p, i % 2 ? c.acc2 : c.acc).line(p, c.out, 0.014);
      for (const o of [-0.02, 0, 0.02]) b.seg(...p.T(0.14, o), ...p.T(0.26, o * 0.6), c.out, 0.008);
    }
    const al = t =>
        t < 0.5 ? bez([1.2, 1.3], [0.95, 1.62], [0.68, 1.68])(t * 2) : bez([0.68, 1.68], [0.48, 1.7], [0.41, 1.4])(t * 2 - 1),
      arm = ribbon(al, t => lerp(0.2, 0.1, t), 22);
    b.fill(arm, skin).line(arm, c.out, 0.018);
    b.clip(arm, () => {
      for (let k = 0; k < 6; k++) {
        const p = al(0.8 + k * 0.028),
          q = al(0.81 + k * 0.028),
          a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
        b.seg(
          p[0] - Math.cos(a) * 0.1,
          p[1] - Math.sin(a) * 0.1,
          p[0] + Math.cos(a) * 0.1,
          p[1] + Math.sin(a) * 0.1,
          [c.acc, c.out, c.body][k % 3],
          0.02,
        );
      }
    });
    const hand = disc(0.41, 1.37, 0.07, 0.085);
    b.fill(hand, skin).line(hand, c.out, 0.014);
    for (let k = 0; k < 3; k++) b.seg(0.375, 1.34 + k * 0.032, 0.43, 1.335 + k * 0.032, c.out, 0.009);
    b.dot(0.445, 1.4, 0.02, c.acc2);
    const face = shape([
      [0.94, 0.26],
      [0.76, 0.34],
      [0.68, 0.48],
      [0.655, 0.58],
      [0.54, 0.745, 1],
      [0.645, 0.775],
      [0.6, 0.84],
      [0.645, 0.88],
      [0.615, 0.935],
      [0.68, 1.04],
      [0.84, 1.06],
      [0.92, 1.24],
      [1.2, 1.2],
      [1.2, 0.5],
    ]);
    b.fill(face, skin).line(face, c.out, 0.02);
    const hair = shape([
      [0.93, 0.24],
      [0.72, 0.37],
      [0.68, 0.47],
      [0.86, 0.42],
      [1.0, 0.62],
      [1.1, 0.9],
      [1.3, 0.8],
      [1.3, 0.3],
    ]);
    b.fill(hair, c.out);
    b.fill(sari, c.body);
    b.clip(sari, () => {
      for (let y = 0.2, j = 0; y < 2.7; y += 0.13, j++)
        for (let x = 0.5 + (j % 2) * 0.075; x < 1.95; x += 0.15) {
          if (kind === 0)
            for (let q = 0; q < 4; q++) {
              const a = (q * Math.PI) / 2 + Math.PI / 4;
              b.dot(x + Math.cos(a) * 0.019, y + Math.sin(a) * 0.019, 0.0095, c.ink);
            }
          else if (kind === 1) {
            b.ring(x, y, 0.03, c.ink, 0.009).dot(x, y, 0.012, c.acc);
          } else {
            for (let q = 0; q < 5; q++) {
              const a = (q * TAU) / 5;
              b.dot(x + Math.cos(a) * 0.022, y + Math.sin(a) * 0.022, 0.012, j % 2 ? c.acc : c.ink);
            }
            b.dot(x, y, 0.009, c.acc2);
          }
        }
      const hem = shape(
        [
          [0.4, 2.62],
          [1.2, 2.66],
          [2, 2.62],
        ],
        false,
      );
      b.line(hem, c.out, 0.2)
        .line(hem, c.acc, 0.175)
        .line(hem, c.out, 0.11, [0.012, 0.05], 'butt')
        .line(hem, c.acc2, 0.06)
        .dots(hem, c.out, 0.026, 0.06);
    });
    b.line(sari, c.out, 0.115)
      .line(sari, c.acc, 0.09)
      .line(sari, c.out, 0.045)
      .line(sari, c.paper, 0.03)
      .dots(sari, c.out, 0.018, 0.045);
    const win = shape([
      [1.2, 1.36],
      [1.44, 1.42],
      [1.52, 1.8],
      [1.6, 2.2],
      [1.54, 2.42],
      [1.2, 2.47],
      [0.84, 2.4],
      [0.84, 2.15],
      [0.96, 1.78],
      [1.04, 1.5],
    ]);
    b.fill(win, c.body).dbl(win, c.out, c.paper, 0.042, 0.026);
    b.clip(win, () => {
      for (let k = 0; k < 10; k++)
        for (let i = 0; i < 9; i++)
          rosette(b, 0.8 + i * 0.13 + (k % 2) * 0.065, 1.36 + k * 0.125, 0.055, 6, 1, c, [
            { f: k % 2 ? c.acc : c.paper, l: c.out },
          ]);
    });
    almond(b, 0.775, 0.56, 0.118, -1, c);
    b.dot(0.735, 0.4, 0.026, c.acc2).ring(0.735, 0.4, 0.026, c.out, 0.008);
    b.curve(
      [
        [0.625, 0.865],
        [0.68, 0.873],
        [0.73, 0.85],
      ],
      c.out,
      0.012,
    );
    b.ring(0.615, 0.775, 0.03, c.out, 0.011).dot(0.645, 0.775, 0.014, c.acc);
    const chk = disc(0.82, 0.82, 0.05);
    b.dots(chk, c.acc2, 0.016, 0.032).dot(0.82, 0.82, 0.018, c.acc2);
    b.dot(0.97, 0.8, 0.085, c.out).dot(0.97, 0.8, 0.068, c.acc).dot(0.97, 0.8, 0.04, c.out).dot(0.97, 0.8, 0.022, c.paper);
    for (let i = -1; i <= 1; i++)
      b.dot(0.97 + i * 0.045, 0.905 - Math.abs(i) * 0.012, 0.02, c.out).dot(
        0.97 + i * 0.045,
        0.905 - Math.abs(i) * 0.012,
        0.011,
        c.acc,
      );
    for (let k = 0; k < 3; k++) {
      const nk = shape(
        [
          [0.76 + k * 0.03, 1.05 + k * 0.045],
          [0.83 + k * 0.015, 1.085 + k * 0.045],
          [0.9, 1.08 + k * 0.045],
        ],
        false,
      );
      b.dots(nk, k % 2 ? c.out : c.acc2, 0.03, 0.038);
    }
    return {
      sil: [
        sari,
        face,
        arm,
        disc(0.4, 0.56, 0.28, 0.28),
        disc(0.38, 1.0, 0.06, 0.4),
        shape([
          [0.48, 2.7, 1],
          [1.4, 2.7, 1],
          [1.4, 2.95, 1],
          [0.48, 2.95, 1],
        ]),
      ],
      belly: [win],
      rim: 'dbl',
      pad: 0.075,
    };
  },
};

/** Snake. The only figure with no window. */
MB.snake = {
  sizes: [[3, 1]],
  draw(g, w, h, r, c) {
    const b = new Brush(g),
      line = t => [0.42 + t * 2.4, 0.5 + Math.sin(t * TAU * 1.5 + 0.4) * 0.27 * (1 - 0.3 * t)],
      wid = t => lerp(0.28, 0.03, Math.pow(t, 2.2)),
      s = ribbon(line, wid, 44);
    b.fill(s, c.body);
    b.clip(s, () => {
      for (let i = 2; i < 44; i++) {
        const t = i / 46,
          p = line(t),
          q = line(t + 0.01),
          a = Math.atan2(q[1] - p[1], q[0] - p[0]),
          k = wid(t) / 2;
        b.line(
          (() => {
            const z = new Path2D();
            z.moveTo(p[0] - Math.sin(a) * k, p[1] + Math.cos(a) * k);
            z.quadraticCurveTo(
              p[0] + Math.cos(a) * 0.06,
              p[1] + Math.sin(a) * 0.06,
              p[0] + Math.sin(a) * k,
              p[1] - Math.cos(a) * k,
            );
            return z;
          })(),
          i % 3 ? c.ink : c.acc,
          i % 3 ? 0.01 : 0.03,
        );
      }
    });
    b.dbl(s, c.out, c.paper, 0.045, 0.026);
    const hx = line(0.012),
      head = shape([
        [hx[0] + 0.12, hx[1] - 0.13],
        [hx[0] - 0.06, hx[1] - 0.16],
        [hx[0] - 0.28, hx[1] - 0.04],
        [hx[0] - 0.27, hx[1] + 0.06],
        [hx[0] - 0.06, hx[1] + 0.15],
        [hx[0] + 0.12, hx[1] + 0.16],
        [hx[0] + 0.17, hx[1]],
      ]);
    b.curve(
      [
        [hx[0] - 0.28, hx[1] + 0.02],
        [hx[0] - 0.36, hx[1]],
        [hx[0] - 0.4, hx[1] - 0.05],
      ],
      c.gl,
      0.016,
    );
    b.fill(head, c.acc2).dbl(head, c.out, c.paper, 0.04, 0.026);
    beadEye(b, hx[0] - 0.1, hx[1] - 0.02, 0.06, c);
    return { sil: [s, head], belly: [], pad: 0.06 };
  },
};

// ---- Filler: Madhubani leaves no empty ground ----
/** Filler: a stem with paired leaves. */
function sprig(b, x, y, R, a, f, f2, c) {
  const T = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v],
    st = [T(-R, 0), T(-R * 0.3, R * 0.08), T(R * 0.4, 0)];
  b.curve(st, c.gl, Math.min(0.016, R * 0.1));
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const u = -R * 0.72 + i * R * 0.34,
        p = T(u, 0);
      leaf(b, p[0], p[1], a + s * 0.95, R * (0.62 - i * 0.07), R * 0.2, i % 2 ? f2 : f, c, R > 0.13);
    }
  leaf(b, ...T(R * 0.3, 0), a, R * 0.68, R * 0.24, f, c, R > 0.13);
}
/** Filler: a half-open lotus. */
function bud(b, x, y, R, a, f, f2, c) {
  // half-open lotus
  const bx = x - Math.cos(a) * R * 0.7,
    by = y - Math.sin(a) * R * 0.7;
  b.seg(bx - Math.cos(a) * R * 0.3, by - Math.sin(a) * R * 0.3, bx, by, c.gl, Math.min(0.016, R * 0.14));
  for (const i of R > 0.1 ? [-3, 3, -2, 2, -1, 1, 0] : [-2, 2, -1, 1, 0]) {
    const p = petal(bx, by, a + i * (R > 0.1 ? 0.36 : 0.5), 0, R * (1.62 - Math.abs(i) * 0.16), R * 0.36, 0.62);
    b.fill(p, i % 2 ? f2 : f).line(p, c.out, Math.min(0.012, R * 0.1));
    if (R > 0.1) b.seg(...p.T(R * 0.7, 0), ...p.T(R * 1.2, 0), c.out, 0.008);
  }
}
/**
 * One piece of filler in a free circle of radius R at x,y. What it is depends on how much room there is:
 * rosettes and sprigs in big gaps, then buds, three-leaf sprays, ringed dots, and single dots in the smallest.
 */
function filler(b, x, y, R, r, c) {
  const k = r(),
    F = [c.body, c.acc, c.acc2],
    f = pick(r, F),
    f2 = pick(
      r,
      F.filter(v => v !== f),
    ),
    a = r() * TAU;
  if (R > 0.06 && k < 0.36) {
    rosette(b, x, y, R * 0.97, pick(r, R > 0.12 ? [8, 9, 10] : [6, 7]), R > 0.12 ? 2 : 1, c, [
      { f, l: f === c.body ? c.ink : c.out },
      { f: f2, l: f2 === c.body ? c.ink : c.out },
    ]);
    b.dot(x, y, R * 0.27, c.out)
      .dot(x, y, R * 0.19, c.paper)
      .dot(x, y, R * 0.08, c.out);
  } else if (R > 0.1 && k < 0.72) sprig(b, x, y, R, a, f, f2, c);
  else if (R > 0.06) bud(b, x, y, R, a, f, f2, c);
  else if (R > 0.038) {
    for (const o of [-0.75, 0, 0.75])
      leaf(b, x - Math.cos(a) * R * 0.9, y - Math.sin(a) * R * 0.9, a + o, R * (o ? 1.5 : 1.9), R * 0.5, o ? f : f2, c, false);
  } else if (R > 0.024) b.dot(x, y, R * 0.8, c.out).dot(x, y, R * 0.55, f);
  else b.dot(x, y, 0.012, c.gl);
}
/** Filler sizes, tried from largest to smallest. Order matters: big gaps must be used up first. */
const RADII = [0.26, 0.21, 0.17, 0.14, 0.115, 0.09, 0.07, 0.054, 0.042, 0.03, 0.021];
// ---- Palettes: dark figures on light ground, and light figures on dark ground. Each world inside flips. ----
// Every ground colour must also exist as a body colour in the OTHER theme. Zooming out relies on it: the scene you are
// in has to be able to turn out to be the inside of some figure's body.
// Contrast is carried by lightness, never by red against green, so it reads for colour-blind viewers too.
const K = '#19141f',
  CR = '#f8ecd2';
const MB_DAY = {
  grounds: ['#f5e4c0'],
  sets: [
    { body: '#232f70', acc: '#f0a92c', acc2: '#d9462f' },
    { body: '#b8301c', acc: '#f3b02e', acc2: '#2b7f86' },
    { body: '#0f5352', acc: '#ef7f4a', acc2: '#f3c04a' },
    { body: '#5a1f4d', acc: '#f4b13a', acc2: '#e5674b' },
    { body: '#7a1f2b', acc: '#f6d9a0', acc2: '#ef8a3c' },
    { body: '#1d4f7a', acc: '#f4a27c', acc2: '#f3c04a' },
  ].map(s => ({ out: K, paper: CR, ink: CR, gl: K, vein: CR, ...s })),
};
const MB_NIGHT = {
  grounds: ['#232f70', '#0f5352', '#5a1f4d', '#1d4f7a'],
  sets: [
    { body: '#f6dca0', acc: '#d9462f', acc2: '#3f8f9c' },
    { body: '#f2b134', acc: '#c5371f', acc2: '#f8ecd2' },
    { body: '#f3a184', acc: '#f8ecd2', acc2: '#e8a52b' },
    { body: '#f5e4c0', acc: '#ef7f4a', acc2: '#f0b43a' },
    { body: '#f3c98b', acc: '#1f6f6b', acc2: '#d9462f' },
    { body: '#a9d3c4', acc: '#f3b02e', acc2: '#d9462f' },
  ].map(s => ({ out: K, paper: CR, ink: K, gl: CR, vein: K, ...s })),
};
