// One line, one bird, forever.
//
// A peacock feather. In its eye stands a peacock. Every feather of that peacock is this same feather.
//
// The whole drawing is ONE closed line. It starts at the tip of the quill (0,0), ends there too, and the pen is never
// lifted and never goes over the same line twice. That works because everything in it is a loop that touches the loop
// it hangs from: walk along a line, reach the touching point, go round the loop that hangs there, arrive back where you
// left, carry on. A smaller copy is just another loop, since it also starts and ends at the tip of its own quill. So the
// copies are part of the same stroke, and so are the copies inside them, without end.
//
// Units: the feather is 100 tall, its tip is at 0,0, and y points up. Angles are in degrees, clockwise from up.

const RAD = Math.PI / 180;
const H = [0, 57]; // middle of the feather's eye, and of the fan
const RING = 18.9; // radius of the disc behind the head; the fan grows from it
export const SIZE = { fan: 0.192, young: 0.186, gap: 0.058, side: 0.088 }; // how large each kind of copy is
export const polar = (deg, r, c = H) => [c[0] + r * Math.sin(deg * RAD), c[1] + r * Math.cos(deg * RAD)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const mirror = pts => pts.map(([x, y, k]) => [-x, y, k]);

// ---- Curves. Every curve is a list of points. ----
const bez = (a, b, c, d, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
const arc = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(a0 + ((a1 - a0) * i) / n, r, c));
/** Join curves that follow on from each other. */
const join = (...curves) => curves.flatMap((c, i) => (i ? c.slice(1) : c));
/** Smooth line through points. A third value of 1 makes a corner. */
export function through(P, n) {
  const parts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      d = P[Math.min(P.length - 1, i + 2)],
      t1 = b[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6],
      t2 = c[2] ? [(c[0] - b[0]) / 3, (c[1] - b[1]) / 3] : [(d[0] - b[0]) / 6, (d[1] - b[1]) / 6];
    parts.push(bez(b, [b[0] + t1[0], b[1] + t1[1]], [c[0] - t2[0], c[1] - t2[1]], c, n));
  }
  return join(...parts);
}
/** The feather's outline: a circle drawn out into a curved tip. Clockwise, from the tip and back to it. */
export function drop(R, tip, n) {
  const a = 118,
    p = polar(-a, R),
    k = R * 0.5,
    left = bez([0, tip], [-R * 0.13, tip + R * 0.16], [p[0] - Math.cos(a * RAD) * k, p[1] - Math.sin(a * RAD) * k], p, Math.ceil(n / 4));
  return join(left, arc(H, R, -a, a, n), mirror(left).reverse());
}
/** Turn 'l along direction deg from p, b to the side' into a point. */
const frame = (p, deg) => (l, b) => [p[0] + Math.sin(deg * RAD) * l + Math.cos(deg * RAD) * b, p[1] + Math.cos(deg * RAD) * l - Math.sin(deg * RAD) * b];
/** A leaf from p: full near its base, drawn out to a point. */
function leafShape(p, deg, len, wide, n) {
  const at = frame(p, deg),
    e = at(len, 0);
  return join(bez(p, at(len * 0.14, -wide * 1.4), at(len * 0.62, -wide * 0.7), e, n), bez(e, at(len * 0.62, wide * 0.7), at(len * 0.14, wide * 1.4), p, n));
}
/** A crest feather from p: a thin stalk that opens into a round end. */
function spoonShape(p, deg, len, wide, n) {
  const at = frame(p, deg),
    side = k => [at(len * 0.45, 0.16 * k), at(len * 0.66, wide * 0.62 * k), at(len * 0.84, wide * k), at(len * 0.97, wide * 0.55 * k)];
  return through([[...p, 1], ...side(-1), at(len, 0), ...side(1).reverse(), [...p, 1]], n);
}
/** Where a curve crosses height y. */
const xAt = (pts, y) => {
  for (let i = 1; i < pts.length; i++) if ((pts[i - 1][1] - y) * (pts[i][1] - y) <= 0 && pts[i][1] !== pts[i - 1][1]) return mix(pts[i - 1], pts[i], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]))[0];
  return null;
};
const lengths = pts => {
  let t = 0;
  return pts.map((p, i) => (t += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
};
/** The point a share t (0..1) of the way along. */
const along = (pts, L, t) => {
  const g = t * L[L.length - 1];
  let a = 0,
    b = L.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    L[m] < g ? (a = m) : (b = m);
  }
  return mix(pts[a], pts[b], (g - L[a]) / (L[b] - L[a] || 1));
};

/**
 * Draw it.
 * @param depth how many copies deep   @param size height of the whole in pixels   @param minPx copies smaller than this stay plain
 * @param view optional [x0, y0, x1, y1]: copies entirely outside it stay plain too (they are still part of the line)
 * @returns {{line: number[][], fills: {pts, color}[], lifts: number}} line = [x, y, width] for the one line; fills lie beneath it, in
 *   order; lifts = how often the pen had to jump, which must be 0
 */
export function draw({ depth = 4, size = 1000, palettes, minPx = 5, view }) {
  const line = [],
    fills = [];
  let lifts = 0;

  function feather(M, lv, pal) {
    const cos = Math.cos(M.a),
      sin = Math.sin(M.a),
      P = palettes[pal % palettes.length],
      at = ([x, y]) => [M.x + M.s * (M.m * x * cos + y * sin), M.y + M.s * (-M.m * x * sin + y * cos)],
      px = (M.s * size) / 100, // pixels per unit
      q = k => Math.max(2, Math.ceil(k * Math.min(2, Math.sqrt(px / 4)))), // how finely to cut a curve
      fill = (pts, color) => fills.push({ pts: pts.map(at), color });
    let w = 0.52;
    const pen = p => {
      const [x, y] = at(p);
      line.push([x, y, w * M.s]);
    };
    const thin = (k, f) => {
      const o = w;
      w = k;
      f();
      w = o;
    };
    /** Walk along a line. stops = [[point on it, what to draw there]]: detours, each ending where it began. */
    const walk = (pts, stops = []) => {
      const a = at(pts[0]),
        z = line[line.length - 1];
      if (z && Math.hypot(a[0] - z[0], a[1] - z[1]) > 1e-9 * Math.max(1, M.s)) lifts++;
      const plan = stops
        .map(([p, go]) => {
          let best = 0,
            bd = 1e9;
          pts.forEach((v, i) => {
            const d = (v[0] - p[0]) ** 2 + (v[1] - p[1]) ** 2;
            if (d < bd) [bd, best] = [d, i];
          });
          return [best, go];
        })
        .sort((a, b) => a[0] - b[0]);
      let j = 0;
      pts.forEach((p, i) => {
        pen(p);
        for (; j < plan.length && plan[j][0] === i; j++) {
          plan[j][1](p);
          const e = line[line.length - 1],
            s = at(p);
          if (Math.hypot(e[0] - s[0], e[1] - s[1]) > 1e-9) lifts++;
          pen(p);
        }
      });
    };
    /** A smaller copy of everything, hanging from p and pointing towards deg. */
    const copy = (p, deg, s, shift = 1, flip = 1) => {
      const [x, y] = at(p);
      feather({ x, y, s: M.s * s, a: M.a + M.m * deg * RAD, m: M.m * flip }, lv + 1, pal + shift);
    };
    /** A leaf with a smaller one inside it, both from the same point. */
    const leaf = (p, deg, len, wide, c1, c2) => {
      const big = leafShape(p, deg, len, wide, q(9)),
        small = leafShape(p, deg, len * 0.62, wide * 0.5, q(7));
      fill(big, c1);
      fill(small, c2);
      walk(big);
      thin(0.34, () => walk(small));
    };
    /** A string of beads along a path: out as a wave, back as the opposite wave. path(t) and side(t) give the middle and the half width. */
    const beads = (n, path, side, colors, hang = []) => {
      const k = q(6),
        out = [],
        back = [];
      for (let j = 0; j <= n * k; j++) {
        const t = j / (n * k),
          [x, y] = path(t),
          [dx, dy] = side(t),
          f = Math.sin((Math.PI * j) / k);
        out.push([x + dx * f, y + dy * f]);
        back.push([x - dx * f, y - dy * f]);
      }
      for (let b = 0; b < n; b++) fill([...out.slice(b * k, (b + 1) * k + 1), ...back.slice(b * k, (b + 1) * k + 1).reverse()], colors[b % colors.length]);
      thin(0.36, () => walk([...out, ...back.reverse().slice(1)], hang));
    };

    const T = [0, 8], // inner tip: the bird stands on it
      outer = drop(43, 0, q(90)),
      inner = drop(38.4, T[1], q(90));
    fill(outer, P.band);
    const [mx, my] = at(H),
      r = 58 * M.s,
      unseen = view && (mx + r < view[0] || mx - r > view[2] || my + r < view[1] || my - r > view[3]);
    if (px * 100 < minPx || lv > depth || unseen) return walk(outer); // nothing to see inside

    // 1. Round the outside, back to the tip. Then up the quill.
    walk(outer);
    const quill = join(bez([0, 0], [-1.3, 3], [-1.3, 5], T, q(5)), bez(T, [1.3, 5], [1.3, 3], [0, 0], q(5)));
    fill(quill, P.b2);

    // 2. The border: a ring of petals between the two edges, then a ring of smaller petals inside them.
    const N = 47,
      k = q(8),
      Lo = lengths(outer),
      Li = lengths(inner),
      ring = (reach, c1, c2) => {
        const wave = [];
        for (let i = 0; i < N; i++) {
          const near = Math.min(i, N - 1 - i),
            r = reach * (near === 0 ? 0.42 : near === 1 ? 0.8 : 1), // shorter by the quill, where there is no room
            petal = [];
          for (let j = 0; j <= k; j++) {
            const u = j / k,
              t = (i + u) / N;
            petal.push(mix(along(inner, Li, t), along(outer, Lo, t), r * (1 - Math.abs(2 * u - 1) ** 1.9) ** 0.85));
          }
          petal[0] = along(inner, Li, i / N);
          fill(petal, i % 2 ? c1 : c2);
          wave.push(...(i ? petal.slice(1) : petal));
        }
        wave[0] = wave[wave.length - 1] = T;
        return wave;
      },
      big = ring(0.93, P.b1, P.b2),
      little = ring(0.5, P.b3, P.b1);
    fill(inner, P.ground);

    walk(quill, [[T, () => {
      walk(big);
      thin(0.34, () => walk(little));

      // 3. Round the inner edge. Small copies hang from it, in the gaps between the big feathers.
      const gaps = [-115.5, -82.5, -49.5, -16.5, 16.5, 49.5, 82.5, 115.5];
      walk(inner, [
        ...gaps.map((g, i) => [polar(g, 38.4), p => copy(p, g + 180, SIZE.gap, 1 + (i % 2))]),
        [[-16.8, 20.4], p => copy(p, 4, SIZE.side, 2)],
        [[16.8, 20.4], p => copy(p, -4, SIZE.side, 2, -1)],
      ]);

      // 4. The bird. Everything from here grows from one point at her foot.
      const sh = 157,
        SL = polar(-sh, RING), // her shoulders
        SR = polar(sh, RING),
        bodyL = through([[...T, 1], [-5.4, 12.6], [-10.2, 19.5], [-10.9, 27], [-8.8, 34.4], [...SL, 1]], q(9)),
        bodyR = mirror(bodyL).reverse(),
        disc = arc(H, RING, -sh, sh, q(80)),
        K = [5.5, 62.2], // where the beak meets the face: above and below
        C = [4.7, 58.4],
        neckR = through([[...SR, 1], [5.5, 43.4], [2.7, 47.6], [1.6, 51.6], [2.5, 55.6], [...C, 1]], q(7)),
        beak = through([[...C, 1], [7.4, 58.9], [10.6, 58.1, 1], [8.5, 61], [...K, 1]], q(6)),
        nape = through([[...K, 1], [3.8, 64.7], [0.4, 66.2], [-3.4, 65.2], [-5.7, 61.8], [-5.6, 57.2], [-4.8, 52.4], [-5.4, 47.4], [-6.6, 43], [...SL, 1]], q(8)),
        collar = bez(SL, [-4, 36.6], [4, 36.6], SR, q(10));

      fill(join(bodyL, collar, bodyR), P.body);
      fill(disc, P.disc);
      fill(join(neckR, beak, nape, collar), P.neck);
      fill([...beak, C], P.beak);

      // up her left side, with leaves outside. Inside, a stalk grows from her foot and carries the young one.
      const flank = [[[-9.9, 31.6], -62, 4.3, 1.7]],
        S = [0, 12.6],
        stalk = join(bez(T, [-0.9, 9.6], [-0.9, 11], S, q(4)), bez(S, [0.9, 11], [0.9, 9.6], T, q(4)));
      fill(stalk, P.p2);
      walk([T], [[T, () => walk(stalk, [[S, p => copy(p, 0, SIZE.young, 1)]])]]);
      walk(bodyL, [
        ...flank.map(([a, g, l, b]) => [a, p => leaf(p, g, l, b, P.l1, P.l2)]),
        // a string of beads across her breast
        [[-8.75, 34.6], p => beads(7, t => [p[0] * (1 - 2 * t), p[1] + 1.4 * Math.sin(Math.PI * t) - 0.2 * Math.sin(Math.PI * t)], () => [0, 1.3], [P.p1, P.p2])],
      ]);

      // over the fan: nine feathers, and a leaf between each two
      const fan = [];
      for (let f = -4; f <= 4; f++) fan.push([polar(f * 33, RING), p => copy(p, f * 33, SIZE.fan, 1 + ((f + 4) % 2), f < 0 ? -1 : 1)]);
      for (const g of [...gaps, -146.5, 146.5]) fan.push([polar(g, RING), p => leaf(p, g, Math.abs(g) > 140 ? 4.8 : 6.6, Math.abs(g) > 140 ? 2 : 2.6, P.p1, P.p2)]);
      // a string of pearls just inside the disc, with rays growing from them; the crest needs the room at the top
      const taper = t => Math.min(1, t * 45, (1 - t) * 45),
        rays = [];
      for (let b = 0; b < 50; b++) {
        const g = -sh + (2 * sh * (b + 0.5)) / 50,
          long = b % 2;
        if (Math.abs(g) > 40 && Math.abs(g) < 142) rays.push([polar(g, RING - 2.2), p => {
          const l = leafShape(p, g + 180, long ? 4.4 : 2.9, 0.74, q(6));
          fill(l, long ? P.r1 : P.r2);
          walk(l);
        }]);
      }
      walk([SL], [[SL, () => beads(50, t => polar(-sh + 2 * sh * t, RING - 1.15 * taper(t)), t => polar(-sh + 2 * sh * t, 1.05 * taper(t), [0, 0]), [P.p1, P.white], rays)]]);
      walk(disc, fan);

      // up her throat, round the beak, over her head and down her back
      walk(neckR);
      walk(beak);
      walk([K], [[K, p => {
        // the edge of the beak; the eye hangs from it
        const cere = join(bez(p, [4.3, 61.4], [3.9, 59.4], C, q(6)), bez(C, [4.9, 59.6], [5.4, 61], p, q(6)));
        fill(cere, P.b1);
        thin(0.4, () => walk(cere, [[[4.25, 60.4], c => {
          const back = [-4, 61.6],
            lid = join(bez(c, [2.4, 64.3], [-1.6, 64.7], back, q(9)), bez(back, [-1.9, 58.8], [1.6, 58.2], c, q(9))),
            top = lid[Math.round(lid.length * 0.22)],
            iris = arc([top[0], top[1] - 1.75], 1.75, 0, 360, q(16)),
            glint = arc([top[0], top[1] - 0.62], 0.62, 0, 360, q(8));
          fill(lid, P.white);
          fill(iris, P.ink);
          fill(glint, P.white);
          walk(lid, [[top, () => (walk(iris), walk(glint))]]);
        }]]));
      }]]);
      const rows = [55.4, 52, 48.6, 45.2, 41.8];
      walk(nape, [
        ...[[3.5, 65, 32], [1.9, 65.9, 16], [0.2, 66.2, 0], [-1.6, 65.9, -16], [-3.3, 65.2, -32]].map(([x, y, g], i) => [[x, y], p => {
          const s = spoonShape(p, g, 6.6, 1.35, q(4));
          fill(s, i % 2 ? P.p2 : P.p1);
          walk(s);
        }]),
        // necklaces
        ...rows.map((y, i) => [[xAt(nape.slice(nape.length >> 1), y), y], p => {
          const r = xAt(neckR, p[1]),
            n = i < 1 ? 4 : i < 4 ? 4 : 5;
          beads(n, t => [p[0] + (r - p[0]) * t, p[1] - 0.5 * Math.sin(Math.PI * t)], () => [0, 1.12], i % 2 ? [P.white, P.p1] : [P.p2, P.white]);
        }]),
      ]);
      walk(collar);
      walk(bodyR, [
        ...flank.map(([a, g, l, b]) => [[-a[0], a[1]], p => leaf(p, -g, l, b, P.l1, P.l2)]),
      ]);
    }]]);
  }

  feather({ x: 0, y: 0, s: 1, a: 0, m: 1 }, 0, 0);
  return { line, fills, lifts };
}
