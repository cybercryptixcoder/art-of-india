// ---- The endless world. Shared by the page and by its background workers. ----
// Every depth is its own infinite plane of figures. Depth d+1 is 7 times finer than depth d and shows
// through the "window" in each figure. Positions are exact (BigInt), so there is no last depth and no edge.
const B = 6, RATIO = 7, STEP = Math.cbrt(RATIO), GR = 24, DESIGNS = 640, VARIANTS = 8;
const hash = (...v) => { let h = 0x9E3779B9; for (const x of v) { h = Math.imul(h ^ (x | 0), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16; } return h >>> 0; };
const fdiv = (a, b) => { const q = a / b; return a % b < 0n ? q - 1n : q; };
const lo = x => Number(BigInt.asIntN(32, x)), hi = x => Number(BigInt.asIntN(32, x >> 32n));
const shiftOf = (seed, d, axis) => BigInt(hash(seed, d, axis, 11) % 89);
const mk = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pen = (c, o) => c.getContext('2d', { willReadFrequently: true, ...o });
const ART = { figs: MB, themes: [MB_DAY, MB_NIGHT], filler };
const themeOf = d => ART.themes[((d % 2) + 2) % 2];
const groundOf = (seed, d) => { const g = themeOf(d).grounds; return g[hash(seed, d, 5) % g.length]; };

function pack(art, r) {
  const G = Array.from({ length: B }, () => Array(B).fill(0)), out = [], used = {}, opts = [];
  for (const k in art) for (const s of art[k].sizes) opts.push([k, ...s]);
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    if (G[y][x]) continue;
    const fit = opts.filter(([k, w, h]) => { if (x + w > B || y + h > B) return 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (G[y + j][x + i]) return 0; return 1; });
    const wt = fit.map(([k, w, h]) => Math.pow(w * h, .95) / (1 + 9 * (used[k] || 0))); let t = r() * wt.reduce((a, b) => a + b, 0), i = 0; while ((t -= wt[i]) > 0 && i < fit.length - 1) i++;
    const [k, w, h] = fit[i]; used[k] = (used[k] || 0) + 1; for (let j = 0; j < h; j++) for (let q = 0; q < w; q++) G[y + j][x + q] = 1;
    out.push({ k, x, y, w, h, flip: r() < .5, v: r() * VARIANTS | 0, col: r() * 97 | 0 });
  }
  return out;
}
const metas = {};
function meta(k, w, h) { // outline and window of a figure as small lookup grids
  const key = k + w + h; if (metas[key]) return metas[key];
  const W = w * GR, H = h * GR, g = pen(mk(W, H)), m = ART.figs[k].draw(pen(mk(1, 1)), w, h, rng(1), ART.themes[0].sets[0]);
  const grab = (paths, pad) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(GR, GR); g.lineWidth = 2 * pad; g.lineJoin = 'round'; for (const p of paths) { g.fill(p.p || p); g.stroke(p.p || p); } const d = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0; return a; };
  const M = metas[key] = { W, H, sil: grab(m.sil, m.pad), win: grab(m.belly, .02), belly: m.belly, top: !!m.top, spot: null };
  // roomiest point of the window: where a dive should aim
  let best = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (!M.win[y * W + x]) continue; let q = 1; for (; q < 40; q++) { let ok = 1; for (let a = 0; a < 8 && ok; a++) { const i = Math.round(x + q * Math.cos(a * TAU / 8)), j = Math.round(y + q * Math.sin(a * TAU / 8)); ok = i >= 0 && j >= 0 && i < W && j < H && M.win[j * W + i]; } if (!ok) break; } if (q > best) { best = q; M.spot = [(x + .5) / GR, (y + .5) / GR, q / GR]; } }
  return M;
}
const designs = [];
function design(n) { // a 6 x 6 patch: figures, then the free circles between them
  if (designs[n]) return designs[n];
  const r = rng(hash(n, 77)), items = pack(ART.figs, r), N = B * GR, D = new Float32Array(N * N).fill(9), s = 1 / GR, q = s * Math.SQRT2;
  for (const o of items) { const m = o.meta = meta(o.k, o.w, o.h); for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (m.sil[y * m.W + (o.flip ? m.W - 1 - x : x)]) D[(o.y * GR + y) * N + o.x * GR + x] = 0; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x) D[i] = Math.min(D[i], D[i - 1] + s); if (y) { D[i] = Math.min(D[i], D[i - N] + s); if (x) D[i] = Math.min(D[i], D[i - N - 1] + q); if (x < N - 1) D[i] = Math.min(D[i], D[i - N + 1] + q); } }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (x < N - 1) D[i] = Math.min(D[i], D[i + 1] + s); if (y < N - 1) { D[i] = Math.min(D[i], D[i + N] + s); if (x < N - 1) D[i] = Math.min(D[i], D[i + N + 1] + q); if (x) D[i] = Math.min(D[i], D[i + N - 1] + q); } }
  const fill = [];
  RADII.forEach((R, ri) => { const tries = Math.min(9000, 3 * B * B / (R * R)) | 0; for (let t = 0; t < tries; t++) {
    const x = R + r() * (B - 2 * R), y = R + r() * (B - 2 * R); if (D[(y * GR | 0) * N + (x * GR | 0)] < R + .012) continue;
    fill.push(x, y, R, ri, r() * 20 | 0, r() * 97 | 0); const e = R + .3, x0 = Math.max(0, (x - e) * GR | 0), x1 = Math.min(N - 1, (x + e) * GR | 0), y0 = Math.max(0, (y - e) * GR | 0), y1 = Math.min(N - 1, (y + e) * GR | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.hypot((i + .5) / GR - x, (j + .5) / GR - y) - R; if (d < D[j * N + i]) D[j * N + i] = Math.max(0, d); }
  } });
  return designs[n] = { items, fill: Float32Array.from(fill) };
}
const exportDesign = n => { const D = design(n); return { n, items: D.items.map(({ meta, ...o }) => o), fill: D.fill }; };
const importDesign = d => { if (!designs[d.n]) { for (const o of d.items) o.meta = meta(o.k, o.w, o.h); designs[d.n] = { items: d.items, fill: d.fill }; } };
// Visit every patch of depth d that touches a view. a = exact corner, [x0,y0,x1,y1] = view measured from it.
function eachPatch(seed, d, a, x0, y0, x1, y1, fn) {
  const by0 = fdiv(a[1], 6n), ry = Number(a[1] - by0 * 6n);
  for (let n = Math.floor((y0 + ry) / B); n * B - ry < y1; n++) {
    const by = by0 + BigInt(n), off = (by & 1n) ? 3n : 0n, bx0 = fdiv(a[0] - off, 6n), rx = Number(a[0] - off - bx0 * 6n);
    for (let i = Math.floor((x0 + rx) / B); i * B - rx < x1; i++) { const bx = bx0 + BigInt(i), h = hash(seed, d, lo(bx), hi(bx), lo(by), hi(by)); fn(design(h % DESIGNS), i * B - rx, n * B - ry, h >>> 12); }
  }
}
// Small copies are drawn once and reused.
const sprites = new Map(); let spritePx = 0;
function sprite(key, w, h, mip, paint) {
  let s = sprites.get(key); if (s) return s;
  const pad = .08, c = mk(Math.ceil((w + 2 * pad) * mip), Math.ceil((h + 2 * pad) * mip)), g = pen(c); g.scale(mip, mip); g.translate(pad, pad); paint(g);
  s = { c, pad, W: c.width / mip, H: c.height / mip }; sprites.set(key, s); spritePx += c.width * c.height;
  while (spritePx > 1.1e7) { const [k, v] = sprites.entries().next().value; sprites.delete(k); spritePx -= v.c.width * v.c.height; }
  return s;
}
const mipFor = px => px <= 12 ? 12 : px <= 24 ? 24 : px <= 48 ? 48 : px <= 96 ? 96 : 180;
function drawPlane(g, seed, d, a, view, u, minU, win) {
  const T = themeOf(d), dd = ((d % 2) + 2) % 2, [vx0, vy0, vx1, vy1] = view, mip = mipFor(u), big = u > 180, base = g.getTransform(), later = [];
  eachPatch(seed, d, a, vx0, vy0, vx1, vy1, (P, X, Y, h) => {
    const cs = h % 6;
    const F = P.fill; for (let n = 0; n < F.length; n += 6) {
      const x = F[n], y = F[n + 1], R = RADII[F[n + 3]], ri = F[n + 3], v = mip > 24 ? F[n + 4] : F[n + 4] % 6, col = F[n + 5];
      if (R * u < 1) break; const wx = X + x, wy = Y + y, e = R * 1.6;
      if (wx + e < vx0 || wx - e > vx1 || wy + e < vy0 || wy - e > vy1 || (win && !win(wx, wy))) continue;
      const ci = (col + cs) % T.sets.length, c = T.sets[ci];
      if (big) { g.save(); g.translate(wx, wy); ART.filler(new Brush(g), 0, 0, R, rng(hash(v, ri, 9)), c); g.restore(); }
      else { const q = R * 3.4, s = sprite('f' + dd + ri + '.' + v + '.' + ci + '.' + mip, q, q, mip, z => { z.translate(q / 2, q / 2); ART.filler(new Brush(z), 0, 0, R, rng(hash(v, ri, 9)), c); }); g.drawImage(s.c, wx - q / 2 - s.pad, wy - q / 2 - s.pad, s.W, s.H); }
    }
    for (const o of P.items) {
      const ox = X + o.x, oy = Y + o.y; if (ox + o.w + .08 < vx0 || ox - .08 > vx1 || oy + o.h + .08 < vy0 || oy - .08 > vy1) continue;
      if (win) { let on = 0; for (let i = 0; i <= 4 && !on; i++) for (let j = 0; j <= 4; j++) if (win(ox + o.w * i / 4, oy + o.h * j / 4)) { on = 1; break; } if (!on) continue; }
      const ci = (o.col + cs) % T.sets.length, c = T.sets[ci], M = o.meta, place = () => { g.translate(ox, oy); if (o.flip) { g.translate(o.w, 0); g.scale(-1, 1); } };
      g.save(); place(); let top = null, belly = M.belly;
      if (big) { const m = ART.figs[o.k].draw(g, o.w, o.h, rng(hash(o.v, 3)), c); top = m.top; belly = m.belly; }
      else { const vv = mip > 24 ? o.v : o.v % 2, id = o.k + dd + o.w + o.h + vv + '.' + ci + '.' + mip, s = sprite(id, o.w, o.h, mip, z => { ART.figs[o.k].draw(z, o.w, o.h, rng(hash(vv, 3)), c); }); g.drawImage(s.c, -s.pad, -s.pad, s.W, s.H);
        if (M.top) top = () => { const t = sprite('t' + id, o.w, o.h, mip, z => ART.figs[o.k].draw(pen(mk(1, 1)), o.w, o.h, rng(hash(vv, 3)), c).top(z)); g.drawImage(t.c, -t.pad, -t.pad, t.W, t.H); }; }
      const u2 = u / RATIO;
      if (u2 >= minU && belly.length) {
        g.save(); const p2 = new Path2D(); for (const p of belly) p2.addPath(p.p || p); g.clip(p2); g.fillStyle = c.body; g.fillRect(0, 0, o.w, o.h); g.setTransform(base); g.scale(1 / RATIO, 1 / RATIO);
        const a2 = [a[0] * 7n + shiftOf(seed, d + 1, 0), a[1] * 7n + shiftOf(seed, d + 1, 1)], z = RATIO;
        drawPlane(g, seed, d + 1, a2, [Math.max(vx0, ox) * z, Math.max(vy0, oy) * z, Math.min(vx1, ox + o.w) * z, Math.min(vy1, oy + o.h) * z], u2, minU, (x, y) => { let lx = x / z - ox; const ly = y / z - oy; if (lx < 0 || ly < 0 || lx >= o.w || ly >= o.h) return 0; if (o.flip) lx = o.w - lx; return M.win[(ly * GR | 0) * M.W + Math.min(M.W - 1, lx * GR | 0)]; });
        g.restore(); if (top) top();
      }
      g.restore();
    }
  });
}
// One square of the picture. d = depth of its main figures, a = exact corner at that depth, size in units, px in pixels.
const sheets = {};
function renderTile(seed, d, a, frac, size, px, minU) {
  const c = sheets[px] ||= mk(px, px), g = pen(c, { alpha: false }), u = px / size; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = groundOf(seed, d); g.fillRect(0, 0, px, px); g.scale(u, u); g.translate(-frac[0], -frac[1]);
  const view = [frac[0], frac[1], frac[0] + size, frac[1] + size], s = [shiftOf(seed, d, 0), shiftOf(seed, d, 1)];
  // which giant, one depth up, are we inside? Its body colour is our ground.
  const up = [fdiv(a[0] - s[0], 7n), fdiv(a[1] - s[1], 7n)], rx = Number(a[0] - s[0] - up[0] * 7n), ry = Number(a[1] - s[1] - up[1] * 7n), T = themeOf(d - 1);
  eachPatch(seed, d - 1, up, (rx + view[0]) / 7, (ry + view[1]) / 7, (rx + view[2]) / 7, (ry + view[3]) / 7, (P, X, Y, h) => { for (const o of P.items) {
    if (!o.meta.belly.length || X + o.x > (rx + view[2]) / 7 || X + o.x + o.w < (rx + view[0]) / 7 || Y + o.y > (ry + view[3]) / 7 || Y + o.y + o.h < (ry + view[1]) / 7) continue;
    g.save(); g.translate(-rx, -ry); g.scale(7, 7); g.translate(X + o.x, Y + o.y); if (o.flip) { g.translate(o.w, 0); g.scale(-1, 1); } g.fillStyle = T.sets[(o.col + h % 6) % T.sets.length].body; for (const p of o.meta.belly) g.fill(p.p || p); g.restore();
  } });
  drawPlane(g, seed, d, a, view, u, minU, null);
  return c;
}
