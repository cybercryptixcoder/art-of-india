// Original Madhubani-style figures. c = {out, body, ink, acc, acc2, paper}
// out: outline against the ground · body: main fill · ink: line work on the body · acc/acc2: second colours · paper: light gap in the double line
const MB = {};
function scales(b, x0, y0, x1, y1, s, c, w) {
  const p = new Path2D(), q = new Path2D(); let row = 0;
  for (let x = x0 - s; x < x1 + s; x += s * .72, row++) for (let y = y0 - s + (row % 2) * s / 2; y < y1 + s; y += s) {
    p.moveTo(x, y - s / 2); p.arc(x - s * .06, y, s / 2, -Math.PI / 2, Math.PI / 2);
    q.moveTo(x, y - s * .22); q.arc(x - s * .04, y, s * .22, -Math.PI / 2, Math.PI / 2);
  }
  b.line(p, c, w); b.line(q, c, w * .7);
}
function almond(b, x, y, w, dir, c) { // the big Mithila eye
  const e = shape([[x - w, y + w * .10 * dir, 1], [x - w * .3, y - w * .46], [x + w * .35, y - w * .42], [x + w, y + w * .04, 1], [x + w * .3, y + w * .36], [x - w * .35, y + w * .36]]);
  b.fill(e, c.paper).line(e, c.out, w * .13); b.dot(x, y - w * .03, w * .33, c.out).dot(x + w * .1, y - w * .13, w * .08, c.paper);
  b.curve([[x - w * 1.15, y - w * .42], [x, y - w * .92], [x + w * 1.2, y - w * .45]], c.out, w * .13);
}
function beadEye(b, x, y, r, c) { b.dot(x, y, r, c.out).dot(x, y, r * .8, c.paper).dot(x, y, r * .5, c.out).dot(x + r * .16, y - r * .16, r * .13, c.paper); }
function leaf(b, x, y, a, l, w, fill, c, veins = true) {
  const p = petal(x, y, a, 0, l, w, .5), lw = Math.min(.013, l * .05); b.fill(p, fill).line(p, c.out, lw);
  if (veins && l > .13) { const q = new Path2D(), n = l > .22 ? 6 : 4; q.moveTo(...p.T(l * .06, 0)); q.lineTo(...p.T(l * .86, 0)); for (let i = 1; i < n; i++) { const r = l * (.1 + i * .7 / n), o = w * .42 * Math.sin(Math.PI * (i / (n + 1) + .1)); q.moveTo(...p.T(r, 0)); q.lineTo(...p.T(r + l * .1, o)); q.moveTo(...p.T(r, 0)); q.lineTo(...p.T(r + l * .1, -o)); } b.line(q, fill === c.body ? c.ink : fill === c.paper ? c.out : c.vein, Math.min(.008, l * .028)); }
}
function rosette(b, x, y, R, n, layers, c, cols) {
  for (let k = 0; k < layers; k++) {
    const r1 = R * (1 - k * .8 / (layers + .6)), r0 = r1 * .28, off = k % 2 * Math.PI / n, w = Math.PI * r1 / n * .78;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + off - Math.PI / 2, p = petal(x, y, a, r0, r1, w, .7);
      b.fill(p, cols[k % cols.length].f).line(p, c.out, R * .02);
      const q = new Path2D(); for (const o of [-.36, 0, .36]) { q.moveTo(...p.T(r0 + (r1 - r0) * .45, o * w * .7)); q.lineTo(...p.T(r1 - (r1 - r0) * (.16 + Math.abs(o) * .5), o * w * .55)); }
      b.line(q, cols[k % cols.length].l, R * .013);
    }
  }
  return R * (1 - (layers - 1) * .8 / (layers + .6));
}

MB.fish = { sizes: [[2, 1], [3, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g), s = w / 2, y = h / 2, X = v => v * s, Y = v => y + v * s, m = (x, v) => [X(x), Y(v)];
  const plump = .3 + r() * .05;
  const body = shape([m(.1, .02), m(.2, -.14), m(.45, -.27), m(.8, -plump), m(1.15, -.22), m(1.42, -.08), m(1.5, 0), m(1.42, .08), m(1.15, .22), m(.8, plump), m(.45, .27), m(.2, .15)]);
  const tail = shape([m(1.4, 0), m(1.55, -.13), m(1.72, -.34), [X(1.93), Y(-.4), 1], m(1.86, -.2), [X(1.76), Y(0), 1], m(1.86, .2), [X(1.93), Y(.4), 1], m(1.72, .34), m(1.55, .13)]);
  // fins: a run of overlapping rounded lobes
  const fin = (x0, x1, sgn, n) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), yy = -sgn * plump * Math.sin(Math.PI * (x - .05) / 1.5) * .97; const p = petal(X(x), Y(yy * .92), -sgn * Math.PI / 2 + .55, 0, s * (.15 + .05 * Math.sin(Math.PI * t)), s * .075, .7); b.fill(p, i % 2 ? c.acc : c.acc2).line(p, c.out, .014 * s); b.seg(...p.T(.03 * s, 0), ...p.T(.11 * s, 0), c.out, .009 * s); } };
  fin(.5, 1.28, 1, 8); fin(.62, 1.2, -1, 6);
  b.fill(tail, c.acc); b.clip(tail, () => { for (let i = -7; i <= 7; i++) b.curve([m(1.42, i * .006), m(1.65, i * .034), m(1.98, i * .062)], c.out, .011 * s); const band = new Path2D(); band.arc(X(1.35), y, .4 * s, -1, 1); b.line(band, c.body, .055 * s).line(band, c.out, .055 * s, [.008 * s, .03 * s], 'butt'); });
  b.dbl(tail, c.out, c.paper, .042 * s, .026 * s);
  b.fill(body, c.body);
  const gill = [m(.52, -.34), m(.6, -.17), m(.63, 0), m(.6, .17), m(.52, .34)];
  b.clip(body, () => {
    scales(b, X(.66), Y(-.36), X(1.5), Y(.36), .1 * s, c.ink, .0085 * s);
    const head = shape([m(0, -.4), ...gill, m(0, .4)]); b.fill(head, c.acc2);
    for (let i = 1; i < 4; i++) b.line(shape(gill.map(p => [p[0] - i * .035 * s, p[1]]), false), c.out, .009 * s);
    b.line(shape(gill, false), c.out, .06 * s).line(shape(gill, false), c.paper, .044 * s).dots(shape(gill, false), c.out, .022 * s, .05 * s);
  });
  b.dbl(body, c.out, c.paper, .05 * s, .026 * s);
  beadEye(b, X(.33), Y(-.05), .085 * s, c);
  b.curve([m(.155, .055), m(.2, .085), m(.27, .075)], c.out, .016 * s); for (let i = 0; i < 3; i++) b.dot(X(.42), Y(.06 + i * .045), .012 * s, c.out);
  const belly = shape([m(.7, -.2), m(.85, -.235), m(1.1, -.17), m(1.33, -.05), m(1.36, 0), m(1.33, .05), m(1.1, .17), m(.85, .235), m(.7, .2), m(.72, 0)]);
  return { sil: [body, tail], belly: [belly], pad: .12 * s };
} };

MB.elephant = { sizes: [[3, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g);
  const back = shape([[1.5, 1.2], [1.86, 1.2], [1.86, 1.84, 1], [1.5, 1.84, 1]]), back2 = shape([[1.98, 1.15], [2.3, 1.15], [2.26, 1.84, 1], [1.93, 1.84, 1]]);
  for (const q of [back, back2]) b.fill(q, c.acc2).dbl(q, c.out, c.paper, .04, .028);
  const tl = bez([2.6, .66], [2.86, .7], [2.8, 1.05], [2.84, 1.3]), tail = ribbon(tl, t => .07 - .03 * t);
  for (let i = -2; i <= 2; i++) leaf(b, 2.84, 1.27, Math.PI / 2 + i * .22, .26, .05, i % 2 ? c.acc : c.acc2, c, false);
  b.fill(tail, c.body).line(tail, c.out, .018);
  const body = shape([[.94, .4], [1.22, .36], [1.7, .28], [2.2, .33], [2.54, .56], [2.68, .95], [2.68, 1.4], [2.7, 1.86, 1], [2.28, 1.86, 1], [2.26, 1.56], [2.13, 1.36], [1.8, 1.4], [1.53, 1.36], [1.44, 1.54], [1.45, 1.86, 1], [1.03, 1.86, 1], [1.02, 1.5], [.95, 1.16], [.8, 1.1], [.74, 1.28], [.66, 1.5], [.48, 1.66], [.27, 1.6], [.17, 1.38], [.2, 1.2, 1], [.34, 1.2, 1], [.34, 1.36], [.42, 1.42], [.5, 1.3], [.5, 1.0], [.53, .7], [.7, .46]]);
  b.fill(body, c.body);
  b.clip(body, () => {
    for (let i = 0; i < 13; i++) { const t = i / 12, p = bez([.5, .82], [.48, 1.2], [.5, 1.6], [.3, 1.5])(t); b.curve([[p[0] - .02, p[1]], [p[0] + .1, p[1] + .025], [p[0] + .26, p[1] + .0]], c.ink, .011); }
    for (const x of [1.03, 2.28]) { for (let k = 0; k < 2; k++) { b.seg(x - .1, 1.62 + k * .1, x + .55, 1.62 + k * .1, c.acc, .055); b.line((() => { const p = new Path2D(); p.moveTo(x, 1.62 + k * .1); p.lineTo(x + .5, 1.62 + k * .1); return p; })(), c.out, .024, [0, .05]); } for (let k = 0; k < 4; k++) { const q = new Path2D(); q.arc(x + .055 + k * .105, 1.88, .05, Math.PI, 0); b.fill(q, c.paper).line(q, c.out, .012); } }
    for (let y = .3, j = 0; y < 1.6; y += .062, j++) for (let x = .92 + (j % 2) * .036; x < 2.75; x += .072) b.dot(x, y, .0095, c.ink);
    for (const [x, y, R] of [[2.5, .86, .13], [2.5, 1.2, .1], [1.24, 1.38, .1], [2.5, 1.45, .08]]) { b.dot(x, y, R * 1.12, c.body); rosette(b, x, y, R, 7, 1, c, [{ f: c.acc, l: c.out }]); b.dot(x, y, R * .3, c.out).dot(x, y, R * .18, c.paper); }
    const hd = shape([[.5, .56], [.72, .4], [.95, .38], [1.0, .56], [.88, .6], [.7, .58]]); b.fill(hd, c.acc2).line(hd, c.out, .014).dots(hd, c.out, .016, .034);
  });
  b.dbl(body, c.out, c.paper, .055, .028);
  // saddle cloth: the window
  const cloth = shape([[1.55, .31, 1], [1.95, .27], [2.36, .38, 1], [2.42, .8], [2.44, 1.14, 1], [2.0, 1.19], [1.54, 1.16, 1], [1.52, .7]]);
  for (let i = 0; i < 9; i++) { const x = 1.59 + i * .1, q = petal(x, 1.13, Math.PI / 2, 0, .16, .055, .6); b.fill(q, i % 2 ? c.acc : c.acc2).line(q, c.out, .011); b.dot(x, 1.31, .016, c.ink); }
  b.fill(cloth, c.acc).line(cloth, c.out, .13).line(cloth, c.acc2, .108).line(cloth, c.out, .05, [.03, .05], 'butt').line(cloth, c.out, .012);
  const win = shape([[1.63, .4, 1], [1.95, .36], [2.29, .45, 1], [2.34, .8], [2.36, 1.06, 1], [2.0, 1.1], [1.62, 1.07, 1], [1.6, .72]]);
  b.fill(win, c.body).line(win, c.out, .016); b.clip(win, () => rosette(b, 1.98, .73, .26, pick(r, [6, 8, 10]), pick(r, [2, 3]), c, [{ f: c.acc, l: c.out }, { f: c.acc2, l: c.out }]));
  const ear = shape([[1.0, .5], [1.24, .5], [1.42, .72], [1.38, .98], [1.2, 1.2], [1.08, 1.06], [1.0, .84]]);
  b.fill(ear, c.acc2); b.clip(ear, () => { for (let i = 1; i < 5; i++) b.line(ear, i % 2 ? c.out : c.acc, .3 - i * .055); b.line(ear, c.acc2, .055); });
  b.dbl(ear, c.out, c.paper, .042, .026);
  const tusk = ribbon(bez([.62, 1.02], [.56, 1.2], [.4, 1.12]), t => .085 * (1 - t) + .01); b.fill(tusk, c.paper).line(tusk, c.out, .014);
  // forehead ornament and eye
    almond(b, .76, .76, .125, 1, c);
  return { sil: [body, back, back2, tail, ear], belly: [win], pad: .06 };
} };

MB.peacock = { sizes: [[2, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g); g.save(); g.translate(1, 1.95); g.scale(1.0, 1.06); g.translate(-1, -1.95); const cx = 1, cy = 1.24, n = 17, a0 = Math.PI * .92, a1 = Math.PI * 2.08;
  for (const L of [0, 1]) for (let i = 0; i < n - L; i++) {
    const a = lerp(a0, a1, (i + L * .5) / (n - 1)), R = L ? .86 : 1.0 - Math.abs(i - 8) * .004, p = petal(cx, cy, a, .4, R, .108, .84);
    b.fill(p, L ? c.acc2 : c.acc).line(p, c.out, .016);
    const q = new Path2D(); for (let k = 0; k < 6; k++) { const rr = .5 + k * .05; q.moveTo(...p.T(rr, -.035)); q.lineTo(...p.T(rr + .03, 0)); q.lineTo(...p.T(rr, .035)); } b.line(q, c.out, .008);
    const [ex, ey] = p.T(R - .13, 0); b.dot(ex, ey, .056, c.out).dot(ex, ey, .045, c.paper).dot(ex, ey, .032, c.body).dot(ex, ey, .013, c.paper);
  }
  const fan = new Path2D(); fan.arc(cx, cy, .56, a0, a1); fan.arc(cx, cy, .2, a1, a0, true); fan.closePath();
  b.fill(fan, c.body); b.clip(fan, () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 22; i++) { const a = lerp(a0, a1, (i + (k % 2) / 2) / 21), rr = .28 + k * .08; const q = new Path2D(); q.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, .034, a - 1.6, a + 1.6); b.line(q, c.ink, .008); } });
  b.dbl(fan, c.out, c.paper, .042, .026);
  const legs = [[.94, 1.62, .88], [1.1, 1.62, 1.14]]; for (const [x, y, x2] of legs) { b.seg(x, y, x2, 1.9, c.gl, .03); for (const o of [-.09, 0, .07]) b.seg(x2, 1.88, x2 + o, 1.95, c.gl, .02); }
  const neck = ribbon(bez([1.04, 1.42], [1.22, 1.12], [.82, 1.02], [.93, .7]), t => lerp(.4, .13, Math.min(1, t * 1.25))), torso = disc(1.04, 1.45, .25, .235), head = disc(.92, .69, .095, .085);
  const top = zz => ((g, b) => { g.save(); g.translate(1, 1.95); g.scale(1, 1.06); g.translate(-1, -1.95);
  const beak = shape([[.86, .65, 1], [.7, .73, 1], [.86, .74, 1]]);
  for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * .24 + .1; b.seg(.93, .63, .93 + Math.cos(a) * .2, .63 + Math.sin(a) * .2, c.out, .013); const x = .93 + Math.cos(a) * .22, y = .63 + Math.sin(a) * .22; b.dot(x, y, .03, c.out).dot(x, y, .019, c.acc); }
  for (const q of [neck, torso, head]) b.line(q, c.out, .07); for (const q of [neck, torso, head]) b.line(q, c.paper, .044); for (const q of [neck, torso, head]) b.fill(q, c.out);
  g.save(); g.translate(0, 0); for (const q of [neck, torso, head]) b.fill(q, c.body); g.restore();
  for (let i = 0; i < 9; i++) { const p = bez([1.04, 1.42], [1.22, 1.12], [.82, 1.02], [.93, .7])(.24 + i * .075), q = new Path2D(), ww = .15 - i * .011; q.moveTo(p[0] - ww * .8, p[1] - .02); q.quadraticCurveTo(p[0], p[1] + .05, p[0] + ww * .8, p[1] - .02); b.line(q, i % 2 ? c.ink : c.acc, .012); }
  b.fill(beak, c.acc).line(beak, c.out, .012); beadEye(b, .905, .68, .042, c);
  const wing = disc(1.05, 1.46, .165, .155); b.fill(wing, c.body).line(wing, c.out, .05).line(wing, c.acc, .034).dots(wing, c.out, .018, .036);
  rosette(b, 1.05, 1.46, .13, 7, 2, c, [{ f: c.acc, l: c.out }, { f: c.paper, l: c.out }]);
  g.restore(); })(zz || g, new Brush(zz || g));
  g.restore(); top(); const fanW = new Path2D(); fanW.addPath(fan, new DOMMatrix([1, 0, 0, 1.06, 0, 1.95 * (1 - 1.06)]));
  return { top, sil: [shape([[.01, 1.3], [.12, .62], [.5, .2], [1, .08], [1.5, .2], [1.88, .62], [1.99, 1.3], [1.85, 1.5, 1], [.15, 1.5, 1]]), torso, shape([[.7, 1.6, 1], [1.3, 1.6, 1], [1.3, 1.96, 1], [.7, 1.96, 1]])], belly: [fanW], pad: .04 };
} };

MB.tree = { sizes: [[2, 3]], draw(g, w, h, r, c) {
  const b = new Brush(g), cy = 1.12;
  const trunk = shape([[.9, 1.7], [.93, 2.2], [.84, 2.6], [.6, 2.88, 1], [1.4, 2.88, 1], [1.16, 2.6], [1.07, 2.2], [1.1, 1.7]]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) leaf(b, 1 + s * .08, 2.52 - i * .24, s > 0 ? -.5 : Math.PI + .5, .42 - i * .05, .12, i % 2 ? c.acc : c.acc2, c);
  b.fill(trunk, c.acc2); b.clip(trunk, () => { for (let i = 0; i < 26; i++) b.curve([[.5, 1.72 + i * .05], [1, 1.76 + i * .05], [1.5, 1.72 + i * .05]], c.out, .009); }); b.dbl(trunk, c.out, c.paper, .042, .026);
  const n = pick(r, [24, 30, 36]); for (const L of [0, 1]) for (let i = 0; i < n; i++) { const a = (i + L * .5) / n * TAU + .05, k = .95 - .0 * L, rx = .66, ry = .8, x = 1 + Math.cos(a) * rx * .96, y = cy + Math.sin(a) * ry * .96, na = Math.atan2(Math.sin(a) / ry, Math.cos(a) / rx); leaf(b, x, y, na, L ? .22 : .3, .085, L ? c.acc : c.acc2, c); }
  const can = disc(1, cy, .67, .81); b.fill(can, c.body);
  b.clip(can, () => { const st = new Path2D(); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 1.8 - i * .27; st.moveTo(1, y); st.quadraticCurveTo(1 + s * .3, y - .05, 1 + s * (.5 - i * .05), y - .3); } st.moveTo(1, 1.95); st.lineTo(1, .5); b.line(st, c.ink, .02);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 1.8 - i * .27; for (let k = 0; k < 4; k++) { const t = .3 + k * .22, x = 1 + s * (t * .6 * (1 - i * .08)), yy = y - .3 * t * t - .02; leaf(b, x, yy, -Math.PI / 2 + s * (k % 2 ? .1 : 1.1), .15, .05, k % 2 ? c.acc : c.acc2, c, false); } rosette(b, 1 + s * (.52 - i * .06), y - .32, .075, 7, 1, c, [{ f: c.paper, l: c.out }]); b.dot(1 + s * (.52 - i * .06), y - .32, .02, c.out); } });
  b.dbl(can, c.out, c.paper, .055, .028);
  return { sil: [disc(1, cy, .95, 1.09), trunk, shape([[.6, 1.95, 1], [1.4, 1.95, 1], [1.4, 2.6, 1], [.6, 2.6, 1]])], belly: [disc(1, cy, .63, .77)], pad: .03 };
} };

MB.lotus = { sizes: [[1, 1], [2, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g), R = w * .47, n = pick(r, w > 1 ? [12, 14, 16] : [8, 10, 12]), L = w > 1 ? 3 : 2;
  const cols = [{ f: c.body, l: c.ink }, { f: c.acc, l: c.out }, { f: c.acc2, l: c.out }]; if (r() < .5) cols.reverse();
  rosette(b, w / 2, h / 2, R, n, L, c, cols);
  const d = disc(w / 2, h / 2, R * .36); b.fill(d, c.body).dbl(d, c.out, c.paper, .05 * w * .8, .028);
  for (let k = 1; k < 4; k++) for (let i = 0; i < k * 6; i++) { const a = i / (k * 6) * TAU; b.dot(w / 2 + Math.cos(a) * R * .085 * k, h / 2 + Math.sin(a) * R * .085 * k, R * .022, c.ink); } b.dot(w / 2, h / 2, R * .03, c.acc);
  return { sil: [disc(w / 2, h / 2, R * .97)], belly: [disc(w / 2, h / 2, R * .33)], pad: .02 };
} };

MB.sun = { sizes: [[2, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g), x = 1, y = 1, n = pick(r, [16, 20, 24, 28]);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; const p = petal(x, y, a, .66, i % 2 ? .93 : .98, i % 2 ? .1 : .085, .35); b.fill(p, i % 2 ? c.acc : c.acc2).line(p, c.out, .015); b.seg(...p.T(.74, 0), ...p.T(.88, 0), c.out, .01); }
  const o = disc(x, y, .72), f = disc(x, y, .5); b.fill(o, c.body);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, p = petal(x, y, a, .53, .69, .055, .6); b.fill(p, i % 2 ? c.acc : c.paper).line(p, c.out, .01); }
  b.dbl(o, c.out, c.paper, .045, .027); b.fill(f, c.acc).dbl(f, c.out, c.paper, .05, .027);
  almond(b, x - .19, y - .06, .145, 1, c); g.save(); g.translate(2 * x, 0); g.scale(-1, 1); almond(b, x - .19, y - .06, .145, 1, c); g.restore();
  b.curve([[x - .035, y - .1], [x - .04, y + .08], [x - .075, y + .14], [x, y + .175], [x + .075, y + .14], [x + .04, y + .08], [x + .035, y - .1]], c.out, .015); b.ring(x + .1, y + .16, .035, c.out, .01);
  const lip = shape([[x - .13, y + .26, 1], [x - .05, y + .235], [x, y + .25], [x + .05, y + .235], [x + .13, y + .26, 1], [x, y + .33]]); b.fill(lip, c.body).line(lip, c.out, .012); b.seg(x - .11, y + .265, x + .11, y + .265, c.out, .009);
  const til = petal(x, y - .16, -Math.PI / 2, 0, .22, .055, .5); b.fill(til, c.body).line(til, c.out, .012); b.dot(x, y - .25, .016, c.paper);
  for (const s of [-1, 1]) { rosette(b, x + s * .31, y + .14, .075, 7, 1, c, [{ f: c.body, l: c.ink }]); b.dot(x + s * .31, y + .14, .02, c.paper); }
  const ann = new Path2D(); ann.arc(x, y, .69, 0, TAU); ann.arc(x, y, .53, 0, TAU, true); ann.closePath();
  return { sil: [disc(x, y, .95)], belly: [ann], pad: .02 };
} };

MB.turtle = { sizes: [[1, 1], [2, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g, w > 1 ? .6 : 1); g.save(); g.scale(w, h); 
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = petal(.5 + sx * .2, .54 + sy * .19, Math.atan2(sy * .8, sx), 0, .24, .085, .75); b.fill(l, c.acc).line(l, c.out, .016); for (let k = 1; k < 4; k++) b.seg(...l.T(.07 + k * .035, -.03), ...l.T(.07 + k * .035, .03), c.out, .009); }
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = petal(.5 + sx * .2, .54 + sy * .19, Math.atan2(sy * .8, sx), 0, .24, .085, .75); b.dots(l, c.out, .012, .026); }
  const tl = petal(.5, .86, Math.PI / 2, 0, .1, .03); b.fill(tl, c.acc).line(tl, c.out, .013);
  const head = shape([[.44, .24], [.42, .12], [.5, .04], [.58, .12], [.56, .24]]); b.fill(head, c.acc2).line(head, c.out, .018); for (const s of [-1, 1]) beadEye(b, .5 + s * .045, .12, .026, c);
  const sh = disc(.5, .54, .3, .335); b.fill(sh, c.body); b.clip(sh, () => { rosette(b, .5, .54, .3, pick(r, [6, 8, 9, 11]), pick(r, [2, 2, 3]), c, r() < .5 ? [{ f: c.body, l: c.ink }, { f: c.acc, l: c.out }] : [{ f: c.acc2, l: c.out }, { f: c.body, l: c.ink }]); }); b.dbl(sh, c.out, c.paper, .05, .03);
  b.dot(.5, .54, .05, c.acc2).ring(.5, .54, .05, c.out, .012); g.restore();
  return { sil: [disc(.5 * w, .54 * h, .33 * w, .36 * h), disc(.5 * w, .13 * h, .09 * w), disc(.22 * w, .28 * h, .11 * w), disc(.78 * w, .28 * h, .11 * w), disc(.22 * w, .8 * h, .11 * w), disc(.78 * w, .8 * h, .11 * w)], belly: [disc(.5 * w, .54 * h, .27 * w, .305 * h)], pad: .02 };
} };

MB.bird = { sizes: [[1, 1], [2, 2]], draw(g, w, h, r, c) {
  const b = new Brush(g, w > 1 ? .58 : 1); g.save(); g.scale(w, h);
  for (let i = 0; i < 7; i++) { const a = -.62 + i * .16, p = petal(.6, .58, a, .04, .42 - Math.abs(i - 2.5) * .022, .055, .74); b.fill(p, [c.acc, c.acc2, c.paper][i % 3]).line(p, c.out, .013); for (let k = 0; k < 4; k++) b.seg(...p.T(.16 + k * .045, -.016), ...p.T(.16 + k * .045, .016), c.out, .008); const e = p.T(.35 - Math.abs(i - 2.5) * .022, 0); b.dot(...e, .017, c.out).dot(...e, .009, c.paper); }
  for (const x of [.4, .5]) { b.seg(x, .78, x - .02, .92, c.gl, .02); for (const o of [-.06, 0, .05]) b.seg(x - .02, .91, x - .02 + o, .955, c.gl, .014); }
  const body = shape([[.15, .3], [.19, .17], [.31, .11], [.42, .19], [.43, .33], [.54, .4], [.72, .5], [.77, .6], [.64, .76], [.45, .83], [.27, .76], [.18, .6], [.19, .43]]);
  const beak = shape([[.2, .18, 1], [.05, .25], [.06, .36, 1], [.12, .31], [.18, .32, 1]]);
  b.fill(beak, c.acc).line(beak, c.out, .014); b.fill(body, c.body);
  b.clip(body, () => {
    const cap = shape([[.05, .05], [.5, .05], [.45, .17], [.32, .15], [.22, .2], [.1, .2]]); b.fill(cap, c.acc2).line(cap, c.out, .012);
    g.save(); g.translate(.3, .62); g.rotate(Math.PI / 2 - .35); scales(b, -.32, -.42, .34, .42, .06, c.ink, .0085); g.restore();
    const col = [[.1, .38], [.3, .45], [.5, .34]]; b.line(shape(col, false), c.out, .075).line(shape(col, false), c.acc, .055).dots(shape(col, false), c.out, .02, .042);
  });
  b.dbl(body, c.out, c.paper, .044, .026);
  const wing = shape([[.33, .52], [.48, .46], [.66, .53], [.76, .63, 1], [.6, .71], [.42, .72], [.32, .64]]);
  b.fill(wing, c.acc2).line(wing, c.out, .06).line(wing, c.paper, .042).dots(wing, c.out, .02, .034).line(wing, c.out, .008);
  b.clip(wing, () => { for (let i = 0; i < 9; i++) b.curve([[.38 + i * .042, .46], [.42 + i * .042, .59], [.37 + i * .042, .74]], c.out, .009); rosette(b, .46, .59, .07, 7, 1, c, [{ f: c.acc, l: c.out }]); b.dot(.46, .59, .02, c.out); });
  beadEye(b, .285, .24, .05, c); for (const o of [-.45, 0, .45]) { const x = .32 + Math.sin(o) * .1, y = .115 - Math.cos(o) * .085; b.seg(.32, .1, x, y, c.gl, .011).dot(x, y, .017, c.acc); }
  g.restore(); const tail = shape([[.6, .5], [.92, .28], [.99, .5], [.95, .75], [.64, .7]]), legs = shape([[.33, .78, 1], [.55, .78, 1], [.55, .97, 1], [.33, .97, 1]]);
  return { sil: [body, beak, tail, legs].map(s => ({ p: pathOf(s.pts, w, h) })), belly: [{ p: pathOf(wing.pts, w, h, .84) }], pad: .035 };
} };

MB.woman = { sizes: [[2, 3]], draw(g, w, h, r, c) {
  const b = new Brush(g), skin = c.paper, kind = Math.floor(r() * 3);
  const sari = shape([[1.06, .16], [1.38, .26], [1.55, .62], [1.62, 1.1], [1.72, 1.7], [1.84, 2.4], [1.88, 2.8, 1], [.52, 2.8, 1], [.62, 2.3], [.74, 1.85], [.78, 1.5], [.84, 1.2], [.96, 1.02], [1.0, .8], [.98, .5], [.86, .3]]);
  for (const x of [.6, .98]) { const f = shape([[x + .34, 2.7, 1], [x + .06, 2.76], [x - .1, 2.88], [x - .08, 2.93, 1], [x + .36, 2.93, 1]]); b.fill(f, skin).line(f, c.out, .014); b.seg(x - .04, 2.905, x + .33, 2.905, c.acc2, .02); }
  // arm raised with a lotus, coming out from under the veil
  const stem = shape([[.4, 1.4], [.33, 1.08], [.4, .62]], false); b.line(stem, c.gl, .035).line(stem, c.acc2, .018); leaf(b, .345, 1.12, -2.5, .2, .07, c.acc2, c, false);
  for (let i = -3; i <= 3; i++) { const j = 3 - Math.abs(i), p = petal(.4, .7, -Math.PI / 2 + i * .36, 0, .32 + j * .02, .1, .6); b.fill(p, i % 2 ? c.acc2 : c.acc).line(p, c.out, .014); for (const o of [-.02, 0, .02]) b.seg(...p.T(.14, o), ...p.T(.26, o * .6), c.out, .008); }
  const al = t => t < .5 ? bez([1.2, 1.3], [.95, 1.62], [.68, 1.68])(t * 2) : bez([.68, 1.68], [.48, 1.7], [.41, 1.4])(t * 2 - 1), arm = ribbon(al, t => lerp(.2, .1, t), 22); b.fill(arm, skin).line(arm, c.out, .018);
  b.clip(arm, () => { for (let k = 0; k < 6; k++) { const p = al(.8 + k * .028), q = al(.81 + k * .028), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; b.seg(p[0] - Math.cos(a) * .1, p[1] - Math.sin(a) * .1, p[0] + Math.cos(a) * .1, p[1] + Math.sin(a) * .1, [c.acc, c.out, c.body][k % 3], .02); } });
  const hand = disc(.41, 1.37, .07, .085); b.fill(hand, skin).line(hand, c.out, .014); for (let k = 0; k < 3; k++) b.seg(.375, 1.34 + k * .032, .43, 1.335 + k * .032, c.out, .009); b.dot(.445, 1.4, .02, c.acc2);
  const face = shape([[.94, .26], [.76, .34], [.68, .48], [.655, .58], [.54, .745, 1], [.645, .775], [.6, .84], [.645, .88], [.615, .935], [.68, 1.04], [.84, 1.06], [.92, 1.24], [1.2, 1.2], [1.2, .5]]);
  b.fill(face, skin).line(face, c.out, .02);
  const hair = shape([[.93, .24], [.72, .37], [.68, .47], [.86, .42], [1.0, .62], [1.1, .9], [1.3, .8], [1.3, .3]]); b.fill(hair, c.out);
  b.fill(sari, c.body);
  b.clip(sari, () => {
    for (let y = .2, j = 0; y < 2.7; y += .13, j++) for (let x = .5 + (j % 2) * .075; x < 1.95; x += .15) { if (kind === 0) for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; b.dot(x + Math.cos(a) * .019, y + Math.sin(a) * .019, .0095, c.ink); } else if (kind === 1) { b.ring(x, y, .03, c.ink, .009).dot(x, y, .012, c.acc); } else { for (let q = 0; q < 5; q++) { const a = q * TAU / 5; b.dot(x + Math.cos(a) * .022, y + Math.sin(a) * .022, .012, j % 2 ? c.acc : c.ink); } b.dot(x, y, .009, c.acc2); } }
    const hem = shape([[.4, 2.62], [1.2, 2.66], [2, 2.62]], false); b.line(hem, c.out, .2).line(hem, c.acc, .175).line(hem, c.out, .11, [.012, .05], 'butt').line(hem, c.acc2, .06).dots(hem, c.out, .026, .06);
  });
  b.line(sari, c.out, .115).line(sari, c.acc, .09).line(sari, c.out, .045).line(sari, c.paper, .03).dots(sari, c.out, .018, .045);
  const win = shape([[1.2, 1.36], [1.44, 1.42], [1.52, 1.8], [1.6, 2.2], [1.54, 2.42], [1.2, 2.47], [.84, 2.4], [.84, 2.15], [.96, 1.78], [1.04, 1.5]]);
  b.fill(win, c.body).dbl(win, c.out, c.paper, .042, .026); b.clip(win, () => { for (let k = 0; k < 10; k++) for (let i = 0; i < 9; i++) rosette(b, .8 + i * .13 + (k % 2) * .065, 1.36 + k * .125, .055, 6, 1, c, [{ f: k % 2 ? c.acc : c.paper, l: c.out }]); });
  almond(b, .775, .56, .118, -1, c); b.dot(.735, .4, .026, c.acc2).ring(.735, .4, .026, c.out, .008);
  b.curve([[.625, .865], [.68, .873], [.73, .85]], c.out, .012); b.ring(.615, .775, .03, c.out, .011).dot(.645, .775, .014, c.acc);
  const chk = disc(.82, .82, .05); b.dots(chk, c.acc2, .016, .032).dot(.82, .82, .018, c.acc2);
  b.dot(.97, .8, .085, c.out).dot(.97, .8, .068, c.acc).dot(.97, .8, .04, c.out).dot(.97, .8, .022, c.paper); for (let i = -1; i <= 1; i++) b.dot(.97 + i * .045, .905 - Math.abs(i) * .012, .02, c.out).dot(.97 + i * .045, .905 - Math.abs(i) * .012, .011, c.acc);
  for (let k = 0; k < 3; k++) { const nk = shape([[.76 + k * .03, 1.05 + k * .045], [.83 + k * .015, 1.085 + k * .045], [.9, 1.08 + k * .045]], false); b.dots(nk, k % 2 ? c.out : c.acc2, .03, .038); }
  return { sil: [sari, face, arm, disc(.4, .56, .28, .28), disc(.38, 1.0, .06, .4), shape([[.48, 2.7, 1], [1.4, 2.7, 1], [1.4, 2.95, 1], [.48, 2.95, 1]])], belly: [win], pad: .075 };
} };

MB.snake = { sizes: [[3, 1]], draw(g, w, h, r, c) {
  const b = new Brush(g), line = t => [.42 + t * 2.4, .5 + Math.sin(t * TAU * 1.5 + .4) * .27 * (1 - .3 * t)], wid = t =>  lerp(.28, .03, Math.pow(t, 2.2)), s = ribbon(line, wid, 44);
  b.fill(s, c.body); b.clip(s, () => { for (let i = 2; i < 44; i++) { const t = i / 46, p = line(t), q = line(t + .01), a = Math.atan2(q[1] - p[1], q[0] - p[0]), k = wid(t) / 2; b.line((() => { const z = new Path2D(); z.moveTo(p[0] - Math.sin(a) * k, p[1] + Math.cos(a) * k); z.quadraticCurveTo(p[0] + Math.cos(a) * .06, p[1] + Math.sin(a) * .06, p[0] + Math.sin(a) * k, p[1] - Math.cos(a) * k); return z; })(), i % 3 ? c.ink : c.acc, i % 3 ? .01 : .03); } });
  b.dbl(s, c.out, c.paper, .045, .026);
  const hx = line(.012), head = shape([[hx[0] + .12, hx[1] - .13], [hx[0] - .06, hx[1] - .16], [hx[0] - .28, hx[1] - .04], [hx[0] - .27, hx[1] + .06], [hx[0] - .06, hx[1] + .15], [hx[0] + .12, hx[1] + .16], [hx[0] + .17, hx[1]]]);
  b.curve([[hx[0] - .28, hx[1] + .02], [hx[0] - .36, hx[1]], [hx[0] - .4, hx[1] - .05]], c.gl, .016); b.fill(head, c.acc2).dbl(head, c.out, c.paper, .04, .026); beadEye(b, hx[0] - .1, hx[1] - .02, .06, c);
  return { sil: [s, head], belly: [], pad: .06 };
} };

// Small things that fill every gap: Madhubani leaves no empty ground.
function sprig(b, x, y, R, a, f, f2, c) {
  const T = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v], st = [T(-R, 0), T(-R * .3, R * .08), T(R * .4, 0)];
  b.curve(st, c.gl, Math.min(.016, R * .1));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const u = -R * .72 + i * R * .34, p = T(u, 0); leaf(b, p[0], p[1], a + s * .95, R * (.62 - i * .07), R * .2, i % 2 ? f2 : f, c, R > .13); }
  leaf(b, ...T(R * .3, 0), a, R * .68, R * .24, f, c, R > .13);
}
function bud(b, x, y, R, a, f, f2, c) { // half-open lotus
  const bx = x - Math.cos(a) * R * .7, by = y - Math.sin(a) * R * .7; b.seg(bx - Math.cos(a) * R * .3, by - Math.sin(a) * R * .3, bx, by, c.gl, Math.min(.016, R * .14));
  for (const i of R > .1 ? [-3, 3, -2, 2, -1, 1, 0] : [-2, 2, -1, 1, 0]) { const p = petal(bx, by, a + i * (R > .1 ? .36 : .5), 0, R * (1.62 - Math.abs(i) * .16), R * .36, .62); b.fill(p, i % 2 ? f2 : f).line(p, c.out, Math.min(.012, R * .1)); if (R > .1) b.seg(...p.T(R * .7, 0), ...p.T(R * 1.2, 0), c.out, .008); }
}
function filler(b, x, y, R, r, c) {
  const k = r(), F = [c.body, c.acc, c.acc2], f = pick(r, F), f2 = pick(r, F.filter(v => v !== f)), a = r() * TAU;
  if (R > .06 && k < .36) { rosette(b, x, y, R * .97, pick(r, R > .12 ? [8, 9, 10] : [6, 7]), R > .12 ? 2 : 1, c, [{ f, l: f === c.body ? c.ink : c.out }, { f: f2, l: f2 === c.body ? c.ink : c.out }]); b.dot(x, y, R * .27, c.out).dot(x, y, R * .19, c.paper).dot(x, y, R * .08, c.out); }
  else if (R > .1 && k < .72) sprig(b, x, y, R, a, f, f2, c);
  else if (R > .06) bud(b, x, y, R, a, f, f2, c);
  else if (R > .038) { for (const o of [-.75, 0, .75]) leaf(b, x - Math.cos(a) * R * .9, y - Math.sin(a) * R * .9, a + o, R * (o ? 1.5 : 1.9), R * .5, o ? f : f2, c, false); }
  else if (R > .024) b.dot(x, y, R * .8, c.out).dot(x, y, R * .55, f);
  else b.dot(x, y, .012, c.gl);
}
const RADII = [.26, .21, .17, .14, .115, .09, .07, .054, .042, .03, .021];
// Dark figures on a light ground, then light figures on a dark ground: each level flips.
const K = '#19141f', CR = '#f8ecd2';
const MB_DAY = { grounds: ['#f5e4c0'], sets: [
  { body: '#232f70', acc: '#f0a92c', acc2: '#d9462f' }, { body: '#b8301c', acc: '#f3b02e', acc2: '#2b7f86' }, { body: '#0f5352', acc: '#ef7f4a', acc2: '#f3c04a' }, { body: '#5a1f4d', acc: '#f4b13a', acc2: '#e5674b' }, { body: '#7a1f2b', acc: '#f6d9a0', acc2: '#ef8a3c' }, { body: '#1d4f7a', acc: '#f4a27c', acc2: '#f3c04a' }].map(s => ({ out: K, paper: CR, ink: CR, gl: K, vein: CR, ...s })) };
const MB_NIGHT = { grounds: ['#232f70', '#0f5352', '#5a1f4d', '#1d4f7a'], sets: [
  { body: '#f6dca0', acc: '#d9462f', acc2: '#3f8f9c' }, { body: '#f2b134', acc: '#c5371f', acc2: '#f8ecd2' }, { body: '#f3a184', acc: '#f8ecd2', acc2: '#e8a52b' }, { body: '#f8ecd2', acc: '#ef7f4a', acc2: '#f0b43a' }, { body: '#f3c98b', acc: '#1f6f6b', acc2: '#d9462f' }, { body: '#a9d3c4', acc: '#f3b02e', acc2: '#d9462f' }].map(s => ({ out: K, paper: CR, ink: K, gl: CR, vein: K, ...s })) };
