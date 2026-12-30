/*
 * Drawing kit, shared by every art form.
 *
 * All figures are drawn in "units": 1 unit is one cell of the 6 x 6 patch they are packed into. The canvas is scaled
 * before a figure draws, so a figure never needs to know how many pixels it will cover.
 *
 * No DOM access here: this file also runs inside Web Workers.
 */
const TAU = Math.PI * 2;
/**
 * Seeded random numbers (mulberry32). The same seed always gives the same sequence, which is what makes
 * every world repeatable: nothing in the picture ever uses Math.random().
 * @param {number} a seed
 * @returns {() => number} a function returning numbers in [0, 1)
 */
function rng(a) {
  a = a >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Straight-line blend from a to b. t = 0 gives a, t = 1 gives b. */
const lerp = (a, b, t) => a + (b - a) * t;
/** Pick one entry of array a, using random source r. */
const pick = (r, a) => a[Math.floor(r() * a.length)];

/**
 * A smooth outline through points (Catmull-Rom turned into Beziers). A point [x, y, 1] is a sharp corner.
 * @returns {{p: Path2D, pts: number[][], closed: boolean}} the path, plus sampled points along it
 */
function shape(P, closed = true) {
  const n = P.length,
    p = new Path2D(),
    pts = [];
  const at = i => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  p.moveTo(P[0][0], P[0][1]);
  pts.push([P[0][0], P[0][1]]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2),
      k = 1 / 6;
    const c1 = b[2] ? [b[0], b[1]] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k];
    const c2 = c[2] ? [c[0], c[1]] : [c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k];
    p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]);
    for (let j = 1; j <= 8; j++) {
      const t = j / 8,
        u = 1 - t;
      pts.push([0, 1].map(q => u * u * u * b[q] + 3 * u * u * t * c1[q] + 3 * u * t * t * c2[q] + t * t * t * c[q]));
    }
  }
  if (closed) p.closePath();
  return { p, pts, closed };
}
/** A circle or ellipse, optionally rotated, in the same {p, pts} form as shape(). */
function disc(x, y, rx, ry = rx, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  p.closePath();
  const pts = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * TAU,
      X = rx * Math.cos(a),
      Y = ry * Math.sin(a);
    return [x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)];
  });
  return { p, pts, closed: true };
}
/**
 * A tapering band that follows a centre line: necks, trunks, tails, snakes, arms.
 * @param line function t -> [x, y], for t from 0 to 1
 * @param wid function t -> full width at that point
 */
function ribbon(line, wid, n = 16) {
  const L = [],
    R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = line(Math.max(0, t - 0.01)),
      b = line(Math.min(1, t + 0.01)),
      c = line(t);
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      m = Math.hypot(dx, dy) || 1,
      w = wid(t) / 2;
    L.push([c[0] - (dy / m) * w, c[1] + (dx / m) * w]);
    R.push([c[0] + (dy / m) * w, c[1] - (dx / m) * w]);
  }
  return shape(L.concat(R.reverse()));
}
/** A Bezier curve through any number of control points. Returns a function t -> [x, y]. Made for ribbon(). */
const bez =
  (...P) =>
  t => {
    let Q = P.map(p => p.slice());
    while (Q.length > 1) Q = Q.slice(1).map((q, i) => [lerp(Q[i][0], q[0], t), lerp(Q[i][1], q[1], t)]);
    return Q[0];
  };
/**
 * One pointed petal or leaf.
 * @param cx,cy centre of the flower the petal grows from
 * @param a direction in radians
 * @param r0,r1 distance from the centre at which it starts and ends
 * @param w half width
 * @param tip how far along (0..1) the widest part sits
 * @returns {{p: Path2D, T: Function}} T(r, o) turns 'r out from the centre, o sideways' into a point,
 *   which is how veins and dots are placed on it
 */
function petal(cx, cy, a, r0, r1, w, tip = 0.62) {
  // pointed petal pointing along angle a
  const c = Math.cos(a),
    s = Math.sin(a),
    T = (r, o) => [cx + c * r - s * o, cy + s * r + c * o],
    l = r1 - r0;
  const p = new Path2D(),
    A = T(r0, 0),
    B = T(r1, 0),
    q = [T(r0 + l * 0.12, w * 0.75), T(r0 + l * tip, w * 0.85), T(r0 + l * tip, -w * 0.85), T(r0 + l * 0.12, -w * 0.75)];
  p.moveTo(...A);
  p.bezierCurveTo(...q[0], ...q[1], ...B);
  p.bezierCurveTo(...q[2], ...q[3], ...A);
  p.closePath();
  return { p, T };
}
/**
 * A thin wrapper over a 2D canvas context. Every method returns the brush, so calls can be chained.
 * k scales all line widths at once: use it when a figure is drawn into a larger box, so its lines do not get fat.
 * Shapes may be a Path2D or anything with a .p that is one.
 */
class Brush {
  constructor(g, k = 1) {
    this.g = g;
    this.k = k;
    g.lineJoin = 'round';
    g.lineCap = 'round';
  }
  P(s) {
    return s.p || s;
  }
  /** Fill a shape with a flat colour. */
  fill(s, c) {
    this.g.fillStyle = c;
    this.g.fill(this.P(s));
    return this;
  }
  /** Stroke a shape. dash is a canvas dash pattern; cap 'butt' gives square ticks. */
  line(s, c, w, dash, cap = 'round') {
    const g = this.g,
      k = this.k;
    w *= k;
    if (dash && k !== 1) dash = dash.map(v => v * k);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = cap;
    if (dash) g.setLineDash(dash);
    g.stroke(this.P(s));
    if (dash) g.setLineDash([]);
    return this;
  }
  /** A row of round dots along an outline: dots of diameter d, spaced gap apart. */
  dots(s, c, d, gap) {
    return this.line(s, c, d, [0, gap]);
  }
  /** One straight line. */
  seg(x1, y1, x2, y2, c, w) {
    const p = new Path2D();
    p.moveTo(x1, y1);
    p.lineTo(x2, y2);
    return this.line(p, c, w);
  }
  /** A smooth open curve through points. */
  curve(P, c, w) {
    return this.line(shape(P, false), c, w);
  }
  /** A filled circle. */
  dot(x, y, r, c) {
    const g = this.g;
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    return this;
  }
  /** A circle outline. */
  ring(x, y, r, c, w) {
    const g = this.g;
    g.strokeStyle = c;
    g.lineWidth = w * this.k;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
    return this;
  }
  /** Run fn with drawing limited to the inside of a shape. */
  clip(s, fn) {
    const g = this.g;
    g.save();
    g.clip(this.P(s));
    fn();
    g.restore();
    return this;
  }
  /**
   * The Mithila double line: two parallel lines with fine ticks between them. This one stroke does more than any other
   * to make a figure read as Madhubani. Three strokes on one path: wide ink, narrower paper, then a dashed ink stroke
   * whose dashes become the ticks.
   */
  dbl(s, ink, paper, w = 0.055, tick = 0.028) {
    this.line(s, ink, w + 0.012);
    this.line(s, paper, w - 0.012);
    return this.line(s, ink, w - 0.008, [0.0075, tick], 'butt');
  }
}

/** A plain closed path from sampled points, stretched by w,h and shrunk about its own centre by k. */
function pathOf(pts, w = 1, h = 1, k = 1) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
    cy = pts.reduce((a, p) => a + p[1], 0) / pts.length,
    p = new Path2D();
  pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo']((cx + (q[0] - cx) * k) * w, (cy + (q[1] - cy) * k) * h));
  p.closePath();
  return p;
}
