{
const $ = i => document.getElementById(i), view = $('view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mod = (a, n) => ((a % n) + n) % n;
let quality = 2, losses = 0, W = 0, H = 0, dpr = 1, A = 200, now = performance.now(), seed = 39599;
// Camera: depth k, zoom q within it (0..3), position x,y measured from an exact anchor kept a few depths up.
const cam = { k: 0, q: .1, x: 9, y: 4.6, b: -3, a: [0n, 0n] }; let anchors = new Map();
const TU = [2, 1, .5], unit = () => A * Math.pow(STEP, cam.q), Z = () => cam.k * 3 + cam.q;
function anchor(d) { if (d === cam.b) return cam.a; let a = anchors.get(d); if (!a) { const p = anchor(d - 1); a = [p[0] * 7n + shiftOf(seed, d, 0), p[1] * 7n + shiftOf(seed, d, 1)]; anchors.set(d, a); } return a; }
function rebase() {
  while (cam.q >= 3) { cam.q -= 3; cam.k++; cam.x *= 7; cam.y *= 7; } while (cam.q < 0) { cam.q += 3; cam.k--; cam.x /= 7; cam.y /= 7; }
  let ch = false;
  while (cam.b > cam.k - 3) { const s = [0, 1].map(i => shiftOf(seed, cam.b, i)), up = s.map((v, i) => fdiv(cam.a[i] - v, 7n)), r = s.map((v, i) => Number(cam.a[i] - v - up[i] * 7n)), f = 7 ** (cam.k - cam.b); cam.x += r[0] * f; cam.y += r[1] * f; cam.a = up; cam.b--; ch = true; }
  while (cam.b < cam.k - 4) { cam.a = cam.a.map((v, i) => v * 7n + shiftOf(seed, cam.b + 1, i)); cam.b++; ch = true; }
  const f = 7 ** (cam.k - cam.b), sx = Math.floor(cam.x / f), sy = Math.floor(cam.y / f);
  if (ch || Math.abs(sx) > 50 || Math.abs(sy) > 50) { cam.a = [cam.a[0] + BigInt(sx), cam.a[1] + BigInt(sy)]; cam.x -= sx * f; cam.y -= sy * f; anchors = new Map(); return [sx * f, sy * f]; }
  return null;
}
function move(dx, dy) { const u = unit(); cam.x -= dx / u; cam.y -= dy / u; }
function zoomAt(dz, px, py) { const u0 = unit(); cam.x += (px - W / 2) / u0; cam.y += (py - H / 2) / u0; cam.q += dz; const u1 = unit(); cam.x -= (px - W / 2) / u1; cam.y -= (py - H / 2) / u1; rebaseAll(); }
function rebaseAll() { const k = cam.k, x = cam.x, y = cam.y; rebase(); if (glide) { const f = 7 ** (cam.k - k); glide.x = glide.x * f + cam.x - x * f; glide.y = glide.y * f + cam.y - y * f; } }

// ---- The screen: a small, fixed set of textures that are reused, so memory cannot grow ----
const Screen = (() => {
  let gl = null, prog, uR, uA, ctx = null, down = false; const spare = [];
  const init = () => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;uniform vec4 r;varying vec2 v;void main(){v=p;gl_Position=vec4(mix(r.xy,r.zw,p),0.,1.);}')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float a;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,a);}'));
    gl.linkProgram(prog); gl.useProgram(prog); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(prog, 'r'); uA = gl.getUniformLocation(prog, 'a'); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); spare.length = 0;
  };
  try { gl = view.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false }); if (gl) init(); } catch { gl = null; }
  if (!gl) ctx = view.getContext('2d', { alpha: false });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return {
    get down() { return down; }, get kind() { return gl ? 'webgl' : '2d'; },
    onLost(fn) { const no = e => { e.preventDefault(); down = true; view.style.visibility = 'hidden'; fn(false); }, yes = () => { if (gl) init(); down = false; view.style.visibility = ''; fn(true); }; for (const p of ['webgl', '']) { view.addEventListener(p + 'contextlost', no); view.addEventListener(p + 'contextrestored', yes); } },
    load(img) { // copy one painted tile into a texture, reusing an old one when possible
      if (!gl) { if (img instanceof ImageBitmap) return { img, px: img.width }; const c = document.createElement('canvas'); c.width = c.height = img.width; c.getContext('2d').drawImage(img, 0, 0); return { img: c, px: img.width }; }
      const px = img.width, i = spare.findIndex(s => s.px === px), t = i >= 0 ? spare.splice(i, 1)[0] : { px, tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, t.tex);
      if (i >= 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); }
      if (img.close) img.close(); return t;
    },
    drop(t) { if (!gl) { t.img.close && t.img.close(); return; } if (spare.length < 12 && pxOf.includes(t.px)) spare.push(t); else gl.deleteTexture(t.tex); },
    trim() { if (gl) { for (const t of spare) gl.deleteTexture(t.tex); spare.length = 0; } },
    begin(hex) { if (gl) { gl.viewport(0, 0, view.width, view.height); gl.clearColor(...rgb(hex), 1); gl.clear(gl.COLOR_BUFFER_BIT); } else { ctx.globalAlpha = 1; ctx.fillStyle = hex; ctx.fillRect(0, 0, view.width, view.height); } },
    draw(t, x0, y0, x1, y1, a) { if (gl) { const W2 = 2 / view.width, H2 = 2 / view.height; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform4f(uR, x0 * W2 - 1, 1 - y0 * H2, x1 * W2 - 1, 1 - y1 * H2); gl.uniform1f(uA, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } else { ctx.globalAlpha = a; ctx.drawImage(t.img, x0, y0, x1 - x0, y1 - y0); ctx.globalAlpha = 1; } },
    lose() { const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) { e.loseContext(); setTimeout(() => e.restoreContext(), 600); } },
  };
})();

// ---- Tiles: small painted squares, made by workers, cached here ----
const tiles = new Map(), busy = new Map(); let queue = [], free = [], workers = [], pxOf = [], limit = 90, epoch = 0, warm = 0, local = null;
function cover(z, margin = 0) {
  const d = Math.floor(z / 3), m = z - d * 3, t = TU[m], f = 7 ** (d - cam.k), s = unit() / f, cx = cam.x * f, cy = cam.y * f, hw = W / 2 / s + margin * t, hh = H / 2 / s + margin * t, a = anchor(d), out = [];
  const ax = i => { const e = m ? 0 : Number(((a[i] % 2n) + 2n) % 2n); return { e, base: m === 0 ? (a[i] - BigInt(e)) / 2n : m === 1 ? a[i] : a[i] * 2n }; }, X = ax(0), Y = ax(1);
  for (let j = Math.floor((cy - hh + Y.e) / t); j * t - Y.e < cy + hh; j++) for (let i = Math.floor((cx - hw + X.e) / t); i * t - X.e < cx + hw; i++) {
    const ix = X.base + BigInt(i), iy = Y.base + BigInt(j), x0 = (i * t - X.e - cx) * s + W / 2, y0 = (j * t - Y.e - cy) * s + H / 2;
    out.push({ key: z + '|' + ix + '|' + iy, d, m, ix, iy, x0, y0, x1: x0 + t * s, y1: y0 + t * s, far: Math.hypot(x0 + t * s / 2 - W / 2, y0 + t * s / 2 - H / 2) });
  }
  return out;
}
const job = t => { const n = TU[t.m] === 2 ? [t.ix * 2n, t.iy * 2n, 0, 0] : t.m === 1 ? [t.ix, t.iy, 0, 0] : [fdiv(t.ix, 2n), fdiv(t.iy, 2n), Number(((t.ix % 2n) + 2n) % 2n) / 2, Number(((t.iy % 2n) + 2n) % 2n) / 2]; return { epoch, key: t.key, seed, d: t.d, a: [n[0], n[1]], frac: [n[2], n[3]], size: TU[t.m], px: pxOf[t.m], minU: 5.2 * dpr }; };
const inbox = [];
function store(key, img) { if (Screen.down) { img.close && img.close(); return; } tiles.set(key, { t: Screen.load(img), born: performance.now(), used: now }); if (tiles.size > limit) { const old = [...tiles].sort((a, b) => a[1].used - b[1].used); for (const [k, v] of old.slice(0, tiles.size - limit)) { Screen.drop(v.t); tiles.delete(k); } } dirty = true; }
function dispatch() {
  while (free.length) {
    let t; while ((t = queue.shift()) && (tiles.has(t.key) || busy.has(t.key)));
    const w = free.pop();
    if (t) { busy.set(t.key, 1); w.postMessage(job(t)); }
    else if (warm < DESIGNS) { w.postMessage({ warm: [warm, warm = Math.min(DESIGNS, warm + 6)] }); }
    else { free.push(w); return; }
  }
}
function startWorkers() {
  try {
    if (typeof OffscreenCanvas === 'undefined') throw 0;
    const src = $('engine').textContent + `\nonmessage = e => { const m = e.data; if (m.share) { m.share.forEach(importDesign); return; }
      if (m.warm) { const out = []; for (let n = m.warm[0]; n < m.warm[1]; n++) out.push(exportDesign(n)); postMessage({ share: out }); return; }
      const c = renderTile(m.seed, m.d, m.a, m.frac, m.size, m.px, m.minU), img = c.transferToImageBitmap(); postMessage({ epoch: m.epoch, key: m.key, img }, [img]); };`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), n = clamp((navigator.hardwareConcurrency || 4) - 1, 2, 3);
    for (let i = 0; i < n; i++) { const w = new Worker(url); workers.push(w); free.push(w); w.onerror = fallback;
      w.onmessage = e => { const m = e.data; free.push(w); if (m.share) { for (const o of workers) if (o !== w) o.postMessage(m); m.share.forEach(importDesign); } else { if (m.epoch === epoch) inbox.push(m); else m.img.close(); } dispatch(); }; }
  } catch { fallback(); }
}
function fallback() { if (local) return; workers.forEach(w => w.terminate()); workers = []; free = []; busy.clear(); local = () => { let t; while ((t = queue.shift()) && tiles.has(t.key)); if (t) { const j = job(t); store(t.key, renderTile(j.seed, j.d, j.a, j.frac, j.size, j.px, j.minU)); } }; dirty = true; }

// ---- Drawing a frame ----
let dirty = true, snap = null, snapT = 0, lastZ = 0, dirZ = 0, lag = false, pace = 1;
const fadeOf = (z, f) => z % 3 === 0 ? ease(.3, .76, f) : ease(.3, .62, f);
function layer(list, alpha) { let full = true; for (const t of list) { const c = tiles.get(t.key); if (!c) { full = false; continue; } c.used = now; const k = clamp((now - c.born) / 220, 0, 1); if (k < 1) { full = false; dirty = true; }
  const x0 = Math.round(t.x0 * dpr), y0 = Math.round(t.y0 * dpr), x1 = Math.round(t.x1 * dpr), y1 = Math.round(t.y1 * dpr); Screen.draw(c.t, x0, y0, x1, y1, alpha * k); } return full; }
const ready = list => list.every(t => { const c = tiles.get(t.key); return c && now - c.born > 220; });
function frame() {
  const z = Math.floor(Z()), f = Z() - z, fade = fadeOf(z + 1, f), low = cover(z), high = f > .12 ? cover(z + 1) : [], lowDone = ready(low), highDone = high.length && ready(high);
  Screen.begin(groundOf(seed, cam.k)); lag = fade > .5 ? !highDone : !lowDone;
  if (!(fade === 1 && highDone) && !lowDone) { for (let i = 6; i > 0; i--) layer(cover(z - i), 1); if (fade < 1) { layer(cover(z + 2), 1); layer(cover(z + 1), 1); } }
  if (!(fade === 1 && highDone)) layer(low, 1);
  if (fade > 0) layer(high, fade);
  // what to paint next, nearest the middle first
  const near = l => l.sort((a, b) => a.far - b.far), want = [];
  if (fade > .5) want.push(...near(high), ...near(low)); else want.push(...near(low), ...(f > .2 ? near(high) : []));
  want.push(...cover(z - 3), ...(dirZ > 0 && f <= .2 ? near(cover(z + 1)) : []), ...near(cover(fade > .5 ? z + 1 : z, 1)));
  queue = want.filter(t => !tiles.has(t.key) && !busy.has(t.key));
  if (snap && (!lag || now - snapT > 5000)) { const s = snap; snap = null; s.style.opacity = 0; setTimeout(() => s.remove(), 750); }
}

// ---- Moving: drag, scroll, pinch, dive ----
let vx = 0, vy = 0, zq = 0, zp = [0, 0], glide = null, dive = false, lastTouch = 0, keys = {};
const stir = () => { lastTouch = performance.now(); dirty = true; $('hint').classList.add('gone'); };
function figuresNear(d, x, y, rad, fn) { const a = anchor(d); eachPatch(seed, d, a, x - rad, y - rad, x + rad, y + rad, (P, X, Y) => { for (const o of P.items) fn(o, X + o.x, Y + o.y); }); }
const spotOf = (o, ox, oy) => { const s = o.meta.spot; return s && [ox + (o.flip ? o.w - s[0] : s[0]), oy + s[1], s[2]]; };
function diveInto(px, py) { // step inside the figure under the pointer
  const u = unit(), wx = cam.x + (px - W / 2) / u, wy = cam.y + (py - H / 2) / u; let best = null;
  for (const [d, f] of [[cam.k + 1, 7], [cam.k, 1]]) { if (best || u / f * 1.5 < 95) continue;
    figuresNear(d, wx * f, wy * f, .01, (o, ox, oy) => { const s = spotOf(o, ox, oy); if (s && wx * f > ox && wx * f < ox + o.w && wy * f > oy && wy * f < oy + o.h) best = { x: s[0] / f, y: s[1] / f, z: d * 3 + 3 + .12 }; }); }
  setDive(false); vx = vy = zq = 0;
  start(best || { x: wx, y: wy, z: Z() + 1.4 }, calm ? 1 : 1700);
}
function start(to, ms) { const u = unit(); glide = { x: to.x, y: to.y, z0: Z(), z1: to.z, px: (to.x - cam.x) * u, py: (to.y - cam.y) * u, t0: performance.now(), ms }; dirty = true; }
let target = null;
function pickTarget() { // the window nearest the middle, for the endless dive
  const f = cam.q > 2 ? 7 : 1, d = cam.k + (f > 1 ? 1 : 0); let best = null, bd = 1e9;
  figuresNear(d, cam.x * f, cam.y * f, 2.2, (o, ox, oy) => { const s = spotOf(o, ox, oy); if (!s || s[2] < .2) return; const q = Math.hypot(s[0] - cam.x * f, s[1] - cam.y * f) - s[2] * 2.4; if (q < bd) { bd = q; best = s; } });
  target = best ? { x: best[0], y: best[1], d } : { x: cam.x, y: cam.y, d: cam.k };
}
function setDive(on) { dive = on; $('dive').setAttribute('aria-pressed', on); $('dive').querySelector('span').textContent = on ? 'Pause' : 'Dive'; $('dive').querySelector('path').setAttribute('d', on ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5l11 7-11 7z'); if (on) { glide = null; target = null; vx = vy = 0; } dirty = true; }
function step(dt) {
  if (glide) { const t = clamp((now - glide.t0) / glide.ms, 0, 1), e = ease(0, 1, t), G = glide, z = lerp(G.z0, G.z1, e), slide = 1 - ease(0, .85, t); cam.q = z - cam.k * 3; const u = unit(); cam.x = G.x - G.px * slide / u; cam.y = G.y - G.py * slide / u; if (t >= 1) glide = null; rebaseAll(); dirty = true; return; }
  if (dive) {
    if (!target) pickTarget();
    const f = 7 ** (cam.k - target.d), k0 = cam.k, tx = target.x * f, ty = target.y * f, e = 1 - Math.exp(-dt * 1.15); cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e;
    const bx = cam.x, by = cam.y; pace += ((lag ? .3 : 1) - pace) * Math.min(1, dt * 2.5); cam.q += dt * .36 * pace; const kk = cam.k; rebase(); const s = 7 ** (cam.k - kk); // keep the target in step with a moved anchor
    target = { x: tx * s + cam.x - bx * s, y: ty * s + cam.y - by * s, d: cam.k }; if (cam.k > k0) target = null; dirty = true;
  }
  const kx = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0), ky = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), hold = keys.in ? 1 : keys.out ? -1 : 0;
  if (kx || ky) { vx = lerp(vx, kx * 620, .15); vy = lerp(vy, ky * 620, .15); }
  if (!drag.size && (Math.abs(vx) > 3 || Math.abs(vy) > 3)) { move(vx * dt, vy * dt); const k = Math.exp(-dt * 3.2); vx *= k; vy *= k; rebaseAll(); dirty = true; }
  if (hold) { zq += hold * dt * 1.5; zp = [W / 2, H / 2]; lastTouch = now; }
  if (Math.abs(zq) > .0005) { const s = zq * (1 - Math.exp(-dt * 11)); zq -= s; zoomAt(s, ...zp); dirty = true; }
  // never rest halfway through one world melting into the next
  else if (!dive && !drag.size && now - lastTouch > 260 && mod(Math.floor(Z()), 3) === 2) { const f = Z() - Math.floor(Z()); if (f > .32 && f < .75) { const to = (dirZ >= 0 ? f > .42 : f > .64) ? .8 : .28; zoomAt((to - f) * Math.min(1, dt * 4) + Math.sign(to - f) * dt * .05, W / 2, H / 2); dirty = true; } }
}
const drag = new Map(); let pinch = null, tap = [0, 0, 0], moved = 0;
view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); drag.set(e.pointerId, [e.clientX, e.clientY]); vx = vy = 0; glide = null; if (drag.size === 1) moved = 0; pinch = null; setDive(false); stir(); view.classList.add('held'); });
view.addEventListener('pointermove', e => { const p = drag.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; drag.set(e.pointerId, [e.clientX, e.clientY]); stir();
  if (drag.size === 1) { moved += Math.hypot(dx, dy); move(dx, dy); rebaseAll(); const t = Math.max(8, e.timeStamp - (p.t || e.timeStamp - 16)); vx = lerp(vx, dx / t * 1000, .35); vy = lerp(vy, dy / t * 1000, .35); drag.get(e.pointerId).t = e.timeStamp; }
  else if (drag.size === 2) { moved = 99; const [a, b] = [...drag.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { move(m[0] - pinch.m[0], m[1] - pinch.m[1]); zoomAt(Math.log(l / pinch.l) / Math.log(STEP), ...m); } pinch = { m, l }; } });
const lift = e => { if (!drag.delete(e.pointerId)) return; pinch = null; const p = [...drag.values()][0]; if (p) p.t = 0; if (!drag.size) { view.classList.remove('held'); if (calm || e.timeStamp - lastMoveT(e) > 80) vx = vy = 0; const t = performance.now(); if (moved < 8 && e.type === 'pointerup') { if (t - tap[0] < 340 && Math.hypot(e.clientX - tap[1], e.clientY - tap[2]) < 26) { diveInto(e.clientX, e.clientY); tap = [0, 0, 0]; } else tap = [t, e.clientX, e.clientY]; } } stir(); };
let moveT = 0; view.addEventListener('pointermove', e => { if (drag.size) moveT = e.timeStamp; }, true); const lastMoveT = () => moveT;
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
let wheelT = 0, mouse = false;
view.addEventListener('wheel', e => { e.preventDefault(); stir(); setDive(false); glide = null; const n = performance.now(), unitY = e.deltaMode === 1 ? 33 : 1;
  if (n - wheelT > 220 && !e.ctrlKey) mouse = e.deltaMode === 1 || (e.wheelDeltaY && !e.deltaX && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1); wheelT = n;
  if (e.ctrlKey || e.metaKey || mouse) { const pinched = e.ctrlKey && Math.abs(e.deltaY) < 50; zq = clamp(zq - (pinched ? e.deltaY * .017 : clamp(e.deltaY * unitY, -160, 160) * .0034), -2.4, 2.4); zp = [e.clientX, e.clientY]; }
  else { vx = vy = 0; move(-e.deltaX, -e.deltaY); rebaseAll(); } }, { passive: false });
let gs = 1; view.addEventListener('gesturestart', e => { e.preventDefault(); gs = 1; }); view.addEventListener('gesturechange', e => { e.preventDefault(); if (drag.size) return; stir(); setDive(false); zoomAt(Math.log(e.scale / gs) / Math.log(STEP), e.clientX, e.clientY); gs = e.scale; });
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k.startsWith('Arrow')) keys[k] = 1; else if (k === '+' || k === '=') keys.in = 1; else if (k === '-' || k === '_') keys.out = 1; else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) setDive(!dive); else return; e.preventDefault(); if (k !== ' ') { setDive(false); glide = null; } stir(); });
addEventListener('keyup', e => { delete keys[e.key]; if ('+=_-'.includes(e.key)) delete keys.in, delete keys.out; }); addEventListener('blur', () => { keys = {}; });
for (const [id, k] of [['in', 'in'], ['out', 'out']]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); setDive(false); glide = null; keys[k] = 1; zq += k === 'in' ? .5 : -.5; zp = [W / 2, H / 2]; stir(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => delete keys[k]); b.addEventListener('click', e => { if (!e.detail) { setDive(false); zq += k === 'in' ? .7 : -.7; zp = [W / 2, H / 2]; stir(); } }); }
$('dive').addEventListener('click', () => { setDive(!dive); stir(); });
function wipe() { epoch++; for (const v of tiles.values()) Screen.drop(v.t); tiles.clear(); for (const m of inbox.splice(0)) m.img.close(); busy.clear(); queue = []; anchors = new Map(); }
$('new').addEventListener('click', () => { if (snap) snap.remove(); frame(); snap = document.createElement('canvas'); snap.className = 'snap'; snap.width = view.width; snap.height = view.height; snap.getContext('2d').drawImage(view, 0, 0); view.after(snap); snapT = performance.now(); const d = dive; setDive(false); glide = null; vx = vy = zq = 0; seed = 1 + Math.random() * 2 ** 30 | 0; home(); wipe(); if (d) setDive(true); stir(); });
function home() { const r = rng(hash(seed, 31)); Object.assign(cam, { k: 0, q: .1, x: r() * 6, y: r() * 6, b: -3, a: [BigInt(r() * 4000 | 0), BigInt(r() * 4000 | 0)] }); anchors = new Map(); cam.x += 40; rebase(); }
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; W = w; H = h;
  const want = clamp(Math.sqrt(W * H) * .165, 74, 330), keep = Math.abs(want / A - 1) < .12 && pxOf.length; if (!keep) A = want;
  const d = Math.min(devicePixelRatio || 1, 2, 660 / (2 * A), quality);
  if (!keep || d !== dpr) { dpr = d; pxOf = [0, 1, 2].map(m => Math.round(TU[m] * A * dpr * STEP ** m)); limit = clamp(Math.floor(1.15e8 / (4 * pxOf[0] ** 2)), 84, 150); wipe(); Screen.trim(); }
  const vw = Math.round(W * dpr), vh = Math.round(H * dpr); if (view.width !== vw || view.height !== vh) { view.width = vw; view.height = vh; } if (!Screen.down) frame(); dirty = true;
}
let label = '';
function tick(t) {
  requestAnimationFrame(tick); const dt = clamp((t - now) / 1000, 0, .05); now = t; step(dt);
  if (!Number.isFinite(cam.x + cam.y + cam.q)) { home(); wipe(); }
  const zz = Z(); if (Math.abs(zz - lastZ) > .0004) dirZ = Math.sign(zz - lastZ); lastZ = zz;
  for (let i = 0; i < 3 && inbox.length; i++) { const m = inbox.shift(); busy.delete(m.key); store(m.key, m.img); }
  if (dirty && W && !Screen.down) { dirty = false; frame(); }
  if (local) { if (queue.length && !Screen.down) { local(); dirty = true; } } else dispatch();
  const n = Math.round((zz - .1) / 3), s = n === 0 ? 'Where you began' : Math.abs(n) + (Math.abs(n) === 1 ? ' world ' : ' worlds ') + (n > 0 ? 'in' : 'out'); if (s !== label) $('depth').textContent = label = s;
}
// If the graphics chip drops us anyway: show plain paper, never black, then repaint more lightly.
Screen.onLost(back => { if (!back) { tiles.clear(); wipe(); return; } if (++losses > 1) quality = 1; tiles.clear(); wipe(); resize(); });
if (matchMedia('(pointer: coarse)').matches) $('hint').textContent = 'Drag to wander, pinch to go deeper, or double-tap a figure to step inside it.';
new ResizeObserver(resize).observe(document.documentElement);
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ seed, cam: { ...cam, a: cam.a.map(String) } }));
const boot = s => { home(); if (s && s.cam) { seed = s.seed; Object.assign(cam, s.cam, { a: s.cam.a.map(BigInt) }); anchors = new Map(); } resize(); startWorkers(); requestAnimationFrame(tick); };
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
window.__art = { cam, tiles, Z, get queue() { return queue; }, get busy() { return busy.size; }, setDive, diveInto, Screen, get size() { return [view.width, view.height, pxOf, limit, workers.length]; }, get warm() { return warm; } };
}
