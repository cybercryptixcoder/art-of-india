// An endless plane of blocks. Each block is packed with figures of different sizes; every figure has a "window" that holds another plane.
const B = 6, RATIO = 7;
const hash = (...v) => { let h = 0x9E3779B9; for (const x of v) { h = Math.imul(h ^ (x | 0), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16; } return h >>> 0; };
function pack(art, r) {
  const G = Array.from({ length: B }, () => Array(B).fill(0)), out = [], used = {};
  const opts = []; for (const k in art) for (const s of art[k].sizes) opts.push([k, ...s]);
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    if (G[y][x]) continue;
    const fit = opts.filter(([k, w, h]) => { if (x + w > B || y + h > B) return 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (G[y + j][x + i]) return 0; return 1; });
    const wt = fit.map(([k, w, h]) => Math.pow(w * h, .95) / (1 + 9 * (used[k] || 0))); let t = r() * wt.reduce((a, b) => a + b, 0), i = 0; while ((t -= wt[i]) > 0 && i < fit.length - 1) i++;
    const [k, w, h] = fit[i]; used[k] = (used[k] || 0) + 1; for (let j = 0; j < h; j++) for (let q = 0; q < w; q++) G[y + j][x + q] = 1;
    out.push({ k, x, y, w, h, flip: r() < .5, seed: r() * 1e9 | 0, col: r() * 97 | 0 });
  }
  return out;
}
// Each figure's outline and window become small lookup grids once, so packing never has to test real paths.
const GR = 24, metaCache = {};
function meta(art, k, w, h) {
  const key = art.id + k + w + h; if (metaCache[key]) return metaCache[key];
  const W = w * GR, H = h * GR, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  const off = document.createElement('canvas'); off.width = off.height = 1; const m = art.figs[k].draw(off.getContext('2d'), w, h, rng(1), art.themes[0].sets[0]);
  const grab = (paths, pad) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(GR, GR); g.lineWidth = 2 * pad; g.lineJoin = 'round'; for (const p of paths) { g.fill(p.p || p); if (pad) g.stroke(p.p || p); } const d = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0; return a; };
  return metaCache[key] = { W, H, sil: grab(m.sil, m.pad), win: grab(m.belly, .02) };
}
function blockPlan(art, id, bx, by) { // figures plus the circles left free between them
  const r = rng(hash(id, bx, by)), items = pack(art.figs, r), N = B * GR, D = new Float32Array(N * N).fill(9);
  for (const o of items) { const m = o.meta = meta(art, o.k, o.w, o.h); for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (m.sil[y * m.W + (o.flip ? m.W - 1 - x : x)]) D[(o.y * GR + y) * N + o.x * GR + x] = 0; }
  const s = 1 / GR, q = s * Math.SQRT2; // two-pass distance map
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x) D[i] = Math.min(D[i], D[i - 1] + s); if (y) { D[i] = Math.min(D[i], D[i - N] + s); if (x) D[i] = Math.min(D[i], D[i - N - 1] + q); if (x < N - 1) D[i] = Math.min(D[i], D[i - N + 1] + q); } }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (x < N - 1) D[i] = Math.min(D[i], D[i + 1] + s); if (y < N - 1) { D[i] = Math.min(D[i], D[i + N] + s); if (x < N - 1) D[i] = Math.min(D[i], D[i + N + 1] + q); if (x) D[i] = Math.min(D[i], D[i + N - 1] + q); } }
  const fill = [];
  for (const R of RADII) { const tries = Math.min(9000, 3 * B * B / (R * R)) | 0; for (let t = 0; t < tries; t++) {
    const x = R + r() * (B - 2 * R), y = R + r() * (B - 2 * R); if (D[(y * GR | 0) * N + (x * GR | 0)] < R + .012) continue;
    fill.push([x, y, R, r() * 1e9 | 0]); const e = R + .3, x0 = Math.max(0, (x - e) * GR | 0), x1 = Math.min(N - 1, (x + e) * GR | 0), y0 = Math.max(0, (y - e) * GR | 0), y1 = Math.min(N - 1, (y + e) * GR | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.hypot((i + .5) / GR - x, (j + .5) / GR - y) - R; if (d < D[j * N + i]) D[j * N + i] = Math.max(0, d); }
  } }
  return { items, fill };
}
const plans = new Map();
function plan(art, id, bx, by) { const k = art.id + id + ',' + bx + ',' + by; let p = plans.get(k); if (!p) { p = blockPlan(art, id, bx, by); plans.set(k, p); if (plans.size > 3000) plans.delete(plans.keys().next().value); } return p; }
// g is already in this plane's units. view = visible rectangle in those units, u = pixels per unit, win = test for being inside the parent's window.
function drawPlane(g, art, id, depth, view, u, win) {
  if (u < 5) return; const T = art.themes[depth & 1], b = new Brush(g);
  for (let by = Math.floor(view[1] / B); by * B < view[3]; by++) { const off = (by & 1) * 3; for (let bx = Math.floor((view[0] - off) / B); bx * B + off < view[2]; bx++) {
    const X = bx * B + off, Y = by * B, P = plan(art, id, bx, by), sees = (x, y, w, h) => x < view[2] && x + w > view[0] && y < view[3] && y + h > view[1];
    for (const [x, y, R, s] of P.fill) { if (R * u < 1 || !sees(X + x - R, Y + y - R, 2 * R, 2 * R) || (win && !win(X + x, Y + y, R))) continue; const fr = rng(s); g.save(); g.translate(X, Y); art.filler(b, x, y, R, fr, T.sets[(fr() * T.sets.length) | 0]); g.restore(); }
    for (const o of P.items) {
      const ox = X + o.x, oy = Y + o.y; if (!sees(ox, oy, o.w, o.h)) continue;
      if (win) { let on = false; for (let i = 0; i <= 4 && !on; i++) for (let j = 0; j <= 4; j++) if (win(ox + o.w * i / 4, oy + o.h * j / 4, 0)) { on = true; break; } if (!on) continue; }
      const c = T.sets[o.col % T.sets.length]; g.save(); g.translate(ox, oy); if (o.flip) { g.translate(o.w, 0); g.scale(-1, 1); }
      const m = art.figs[o.k].draw(g, o.w, o.h, rng(o.seed), c), z = RATIO;
      if (u / z > 5) for (const p of m.belly) {
        g.save(); g.clip(p.p || p); g.fillStyle = c.body; g.fillRect(0, 0, o.w, o.h); g.scale(1 / z, 1 / z);
        const a = o.flip ? o.w - (view[2] - ox) : view[0] - ox, e = o.flip ? o.w - (view[0] - ox) : view[2] - ox;
        const v = [Math.max(0, a) * z, Math.max(0, view[1] - oy) * z, Math.min(o.w, e) * z, Math.min(o.h, view[3] - oy) * z], M = o.meta;
        drawPlane(g, art, hash(id, bx, by, o.x, o.y, 7), depth + 1, v, u / z, (x, y) => { const i = x / z * GR | 0, j = y / z * GR | 0; return i >= 0 && j >= 0 && i < M.W && j < M.H && M.win[j * M.W + i]; });
        g.restore();
      }
      if (m.top) m.top(); g.restore();
    }
  } }
}
