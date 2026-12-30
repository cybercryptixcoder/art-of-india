/*
 * Patches: how figures are packed together.
 *
 * The plane is cut into patches of 6 x 6 units. A patch is filled with figures of different sizes, then every gap is
 * filled with flowers, leaves and dots. There are 640 ready-made patch designs. Which one goes where, and in which
 * colours, is decided by a hash of the world's id and the patch's position, so any spot can be worked out on its own,
 * in any order, on any thread, and always comes out the same.
 */
/**
 * B = patch size in units. RATIO = how much finer a child world is. STEP = one zoom step (three steps make a factor of 7).
 * GR = grid cells per unit in the lookup grids. DESIGNS = number of ready-made patches. VARIANTS = versions of each figure.
 */
const B = 6,
  RATIO = 7,
  STEP = Math.cbrt(RATIO),
  GR = 24,
  DESIGNS = 640,
  VARIANTS = 8;
/** Turn any list of whole numbers into one well-mixed 32-bit number. All variety comes from here. */
const hash = (...v) => {
  let h = 0x9e3779b9;
  for (const x of v) {
    h = Math.imul(h ^ (x | 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
};
/** A new off-screen canvas, in a worker or on the page. */
const mk = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
/**
 * Its 2D context, kept in ordinary memory. Do not drop willReadFrequently: without it Chrome may put every one of
 * thousands of small canvases on the graphics chip. See 'the black flicker' in docs/11-history-and-lessons.md.
 */
const pen = (c, o) => c.getContext('2d', { willReadFrequently: true, ...o });
/** The art form in use. A second art form would be another object of this shape. */
const ART = { figs: MB, themes: [MB_DAY, MB_NIGHT], filler };
/**
 * Fill a 6 x 6 patch with figures. Scans cell by cell; at each free cell picks among the figures that fit, favouring
 * large ones and those not used yet in this patch.
 * @returns list of {k: figure name, x, y, w, h, flip, v: variant, col: colour choice}
 */
function pack(art, r) {
  const G = Array.from({ length: B }, () => Array(B).fill(0)),
    out = [],
    used = {},
    opts = [];
  for (const k in art) for (const s of art[k].sizes) opts.push([k, ...s]);
  for (let y = 0; y < B; y++)
    for (let x = 0; x < B; x++) {
      if (G[y][x]) continue;
      const fit = opts.filter(([k, w, h]) => {
        if (x + w > B || y + h > B) return 0;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (G[y + j][x + i]) return 0;
        return 1;
      });
      const wt = fit.map(([k, w, h]) => Math.pow(w * h, 0.95) / (1 + 9 * (used[k] || 0)));
      let t = r() * wt.reduce((a, b) => a + b, 0),
        i = 0;
      while ((t -= wt[i]) > 0 && i < fit.length - 1) i++;
      const [k, w, h] = fit[i];
      used[k] = (used[k] || 0) + 1;
      for (let j = 0; j < h; j++) for (let q = 0; q < w; q++) G[y + j][x + q] = 1;
      out.push({ k, x, y, w, h, flip: r() < 0.5, v: (r() * VARIANTS) | 0, col: (r() * 97) | 0 });
    }
  return out;
}
const metas = {};
/**
 * Facts about a figure at one size, worked out once and kept: small grids (24 cells per unit) instead of real paths,
 * because testing thousands of points against real paths took 13 seconds a frame.
 *   sil   1 where the figure is solid     win   1 inside its window (slightly enlarged)
 *   deep  distance to the window's edge, from inside, 0 outside
 *   spot  [x, y, radius] of the roomiest place in the window: where a dive aims
 */
function meta(k, w, h) {
  // outline and window of a figure as small lookup grids
  const key = k + w + h;
  if (metas[key]) return metas[key];
  const W = w * GR,
    H = h * GR,
    g = pen(mk(W, H)),
    m = ART.figs[k].draw(pen(mk(1, 1)), w, h, rng(1), ART.themes[0].sets[0]);
  const grab = (paths, pad) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.scale(GR, GR);
    g.lineWidth = 2 * pad;
    g.lineJoin = 'round';
    for (const p of paths) {
      g.fill(p.p || p);
      g.stroke(p.p || p);
    }
    const d = g.getImageData(0, 0, W, H).data,
      a = new Uint8Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0;
    return a;
  };
  const M = (metas[key] = {
    W,
    H,
    sil: grab(m.sil, m.pad),
    win: grab(m.belly, 0.05),
    belly: m.belly,
    rim: m.rim,
    top: !!m.top,
    spot: null,
    deep: null,
  });
  {
    const inn = grab(m.belly, 0),
      D = (M.deep = new Float32Array(W * H)),
      s = 1 / GR; // distance to the window's edge, from inside
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        D[i] = !inn[i]
          ? 0
          : Math.min(
              x ? D[i - 1] + s : s,
              y ? D[i - W] + s : s,
              x && y ? D[i - W - 1] + s * 1.41 : s,
              y && x < W - 1 ? D[i - W + 1] + s * 1.41 : s,
            );
      }
    for (let y = H - 1; y >= 0; y--)
      for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x;
        if (D[i])
          D[i] = Math.min(
            D[i],
            x < W - 1 ? D[i + 1] + s : s,
            y < H - 1 ? D[i + W] + s : s,
            x < W - 1 && y < H - 1 ? D[i + W + 1] + s * 1.41 : s,
            y < H - 1 && x ? D[i + W - 1] + s * 1.41 : s,
          );
      }
  }
  let bi = 0;
  for (let i = 0; i < M.deep.length; i++) if (M.deep[i] > M.deep[bi]) bi = i;
  if (M.deep[bi]) M.spot = [((bi % W) + 0.5) / GR, (((bi / W) | 0) + 0.5) / GR, M.deep[bi]];
  return M;
}
const designs = [];
/**
 * Patch design number n: its figures, and the filler circles between them.
 * The gaps come from a distance map: for every grid cell, how far is the nearest solid thing? A circle fits wherever
 * that distance is larger than its radius. After each circle the map is updated around it.
 * fill is a flat Float32Array, 6 numbers each: x, y, radius, radius index, variant, colour choice.
 */
function design(n) {
  // a 6 x 6 patch: figures, then the free circles between them
  if (designs[n]) return designs[n];
  const r = rng(hash(n, 77)),
    items = pack(ART.figs, r),
    N = B * GR,
    D = new Float32Array(N * N).fill(9),
    s = 1 / GR,
    q = s * Math.SQRT2;
  for (const o of items) {
    const m = (o.meta = meta(o.k, o.w, o.h));
    for (let y = 0; y < m.H; y++)
      for (let x = 0; x < m.W; x++) if (m.sil[y * m.W + (o.flip ? m.W - 1 - x : x)]) D[(o.y * GR + y) * N + o.x * GR + x] = 0;
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (x) D[i] = Math.min(D[i], D[i - 1] + s);
      if (y) {
        D[i] = Math.min(D[i], D[i - N] + s);
        if (x) D[i] = Math.min(D[i], D[i - N - 1] + q);
        if (x < N - 1) D[i] = Math.min(D[i], D[i - N + 1] + q);
      }
    }
  for (let y = N - 1; y >= 0; y--)
    for (let x = N - 1; x >= 0; x--) {
      const i = y * N + x;
      if (x < N - 1) D[i] = Math.min(D[i], D[i + 1] + s);
      if (y < N - 1) {
        D[i] = Math.min(D[i], D[i + N] + s);
        if (x < N - 1) D[i] = Math.min(D[i], D[i + N + 1] + q);
        if (x) D[i] = Math.min(D[i], D[i + N - 1] + q);
      }
    }
  const fill = [];
  RADII.forEach((R, ri) => {
    const tries = Math.min(9000, (3 * B * B) / (R * R)) | 0;
    for (let t = 0; t < tries; t++) {
      const x = R + r() * (B - 2 * R),
        y = R + r() * (B - 2 * R);
      if (D[((y * GR) | 0) * N + ((x * GR) | 0)] < R + 0.012) continue;
      fill.push(x, y, R, ri, (r() * 20) | 0, (r() * 97) | 0);
      const e = R + 0.3,
        x0 = Math.max(0, ((x - e) * GR) | 0),
        x1 = Math.min(N - 1, ((x + e) * GR) | 0),
        y0 = Math.max(0, ((y - e) * GR) | 0),
        y1 = Math.min(N - 1, ((y + e) * GR) | 0);
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const d = Math.hypot((i + 0.5) / GR - x, (j + 0.5) / GR - y) - R;
          if (d < D[j * N + i]) D[j * N + i] = Math.max(0, d);
        }
    }
  });
  return (designs[n] = { items, fill: Float32Array.from(fill) });
}
/** A design in a form that can be sent between threads. */
const exportDesign = n => {
  const D = design(n);
  return { n, items: D.items.map(({ meta, ...o }) => o), fill: D.fill };
};
/** Accept a design made by another thread. */
const importDesign = d => {
  if (!designs[d.n]) {
    for (const o of d.items) o.meta = meta(o.k, o.w, o.h);
    designs[d.n] = { items: d.items, fill: d.fill };
  }
};
