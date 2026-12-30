// Drawing kit shared by every art form. All motifs are drawn in "units" (1 = one lattice cell).
const TAU = Math.PI * 2;
function rng(a) { a = a >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (r, a) => a[Math.floor(r() * a.length)];

// Smooth outline through points. A point [x,y,1] is a sharp corner.
function shape(P, closed = true) {
  const n = P.length, p = new Path2D(), pts = [];
  const at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  p.moveTo(P[0][0], P[0][1]); pts.push([P[0][0], P[0][1]]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6;
    const c1 = b[2] ? [b[0], b[1]] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k];
    const c2 = c[2] ? [c[0], c[1]] : [c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k];
    p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]);
    for (let j = 1; j <= 8; j++) { const t = j / 8, u = 1 - t; pts.push([0, 1].map(q => u * u * u * b[q] + 3 * u * u * t * c1[q] + 3 * u * t * t * c2[q] + t * t * t * c[q])); }
  }
  if (closed) p.closePath();
  return { p, pts, closed };
}
function disc(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); p.closePath();
  const pts = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * TAU, X = rx * Math.cos(a), Y = ry * Math.sin(a); return [x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)]; });
  return { p, pts, closed: true };
}
// A tapering band that follows a centre line: necks, trunks, tails, snakes, arms.
function ribbon(line, wid, n = 16) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = line(Math.max(0, t - .01)), b = line(Math.min(1, t + .01)), c = line(t);
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = wid(t) / 2;
    L.push([c[0] - dy / m * w, c[1] + dx / m * w]); R.push([c[0] + dy / m * w, c[1] - dx / m * w]);
  }
  return shape(L.concat(R.reverse()));
}
const bez = (...P) => t => { let Q = P.map(p => p.slice()); while (Q.length > 1) Q = Q.slice(1).map((q, i) => [lerp(Q[i][0], q[0], t), lerp(Q[i][1], q[1], t)]); return Q[0]; };
function petal(cx, cy, a, r0, r1, w, tip = .62) { // pointed petal pointing along angle a
  const c = Math.cos(a), s = Math.sin(a), T = (r, o) => [cx + c * r - s * o, cy + s * r + c * o], l = r1 - r0;
  const p = new Path2D(), A = T(r0, 0), B = T(r1, 0), q = [T(r0 + l * .12, w * .75), T(r0 + l * tip, w * .85), T(r0 + l * tip, -w * .85), T(r0 + l * .12, -w * .75)];
  p.moveTo(...A); p.bezierCurveTo(...q[0], ...q[1], ...B); p.bezierCurveTo(...q[2], ...q[3], ...A); p.closePath();
  return { p, T };
}
class Brush {
  constructor(g, k = 1) { this.g = g; this.k = k; g.lineJoin = 'round'; g.lineCap = 'round'; }
  P(s) { return s.p || s; }
  fill(s, c) { this.g.fillStyle = c; this.g.fill(this.P(s)); return this; }
  line(s, c, w, dash, cap = 'round') { const g = this.g, k = this.k; w *= k; if (dash && k !== 1) dash = dash.map(v => v * k); g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap; if (dash) g.setLineDash(dash); g.stroke(this.P(s)); if (dash) g.setLineDash([]); return this; }
  dots(s, c, d, gap) { return this.line(s, c, d, [0, gap]); }
  seg(x1, y1, x2, y2, c, w) { const p = new Path2D(); p.moveTo(x1, y1); p.lineTo(x2, y2); return this.line(p, c, w); }
  curve(P, c, w) { return this.line(shape(P, false), c, w); }
  dot(x, y, r, c) { const g = this.g; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return this; }
  ring(x, y, r, c, w) { const g = this.g; g.strokeStyle = c; g.lineWidth = w * this.k; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); return this; }
  clip(s, fn) { const g = this.g; g.save(); g.clip(this.P(s)); fn(); g.restore(); return this; }
  // The Mithila double line: two parallel lines with fine ticks between them.
  dbl(s, ink, paper, w = .055, tick = .028) {
    this.line(s, ink, w + .012); this.line(s, paper, w - .012);
    return this.line(s, ink, w - .008, [.0075, tick], 'butt');
  }
}

function pathOf(pts, w = 1, h = 1, k = 1) { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, p = new Path2D(); pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo']((cx + (q[0] - cx) * k) * w, (cy + (q[1] - cy) * k) * h)); p.closePath(); return p; }
function inside(s, x, y) { let c = false; const P = s.pts; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
