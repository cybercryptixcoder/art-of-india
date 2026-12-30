/*
 * Motion: drag, scroll, pinch, keys, double-click, and the endless dive.
 */
// ---- Moving: drag, scroll, pinch, dive ----
/**
 * vx, vy = sliding speed after a flick, CSS pixels per second   zq = zoom steps still to be applied, zp = around which point
 * glide = a running move to a place   dive = is the endless dive on   keys = keys and buttons held down
 */
let vx = 0,
  vy = 0,
  zq = 0,
  zp = [0, 0],
  glide = null,
  dive = false,
  keys = {};
/** The person did something. */
const stir = () => {
  dirty = true;
  $('hint').classList.add('gone');
};
/** Where to aim inside figure f, and how much room there is (r). */
const spotOf = f => {
  const s = f.M.spot;
  return s && { x: f.x + (f.o.flip ? f.o.w - s[0] : s[0]), y: f.y + s[1], r: s[2] };
};
/** Total zoom at which a window of N with radius r fills the screen. */
const fill = (N, r) => N.zoff + Math.max(3.05, Math.log((Math.hypot(W, H) * 0.5) / (r * A)) / Math.log(STEP));
/** Double-click: step inside the figure under px,py. Looks one world deeper first, if figures there are big enough. */
function diveInto(px, py) {
  const u = unit(),
    p = { x: cam.x + (px - W / 2) / u, y: cam.y + (py - H / 2) / u },
    outer = figAt(cam.N, p.x, p.y);
  let best = null;
  const w = inWindow(cam.N, p.x, p.y);
  if (w && (u / RATIO) * 1.5 > 95) {
    const k = w.f.kid(),
      q = { ...p };
    toKid(q, k.ln);
    const f = figAt(k, q.x, q.y),
      s = f && spotOf(f);
    if (s) {
      best = { x: s.x, y: s.y, z: fill(k, s.r) };
      toUp(best, k.ln);
    }
  }
  if (!best && outer) {
    const s = spotOf(outer);
    if (s) best = { x: s.x, y: s.y, z: fill(cam.N, s.r) };
  }
  setDive(false);
  vx = vy = zq = 0;
  start(best || { x: p.x, y: p.y, z: Z() + 1.4 }, calm ? 1 : best ? 900 + 330 * Math.max(2, best.z - Z()) : 900);
}
/** Glide to {x, y, z} in ms milliseconds. */
function start(to, ms) {
  const u = unit();
  carry.delete(target);
  carry.delete(glide);
  target = null;
  glide = { x: to.x, y: to.y, z0: Z(), z1: to.z, px: (to.x - cam.x) * u, py: (to.y - cam.y) * u, t0: performance.now(), ms };
  carry.add(glide);
  dirty = true;
}
let target = null;
/**
 * Choose the next window for the endless dive: near the middle, roomy, and itself inside the window we are in. If none
 * qualifies, search wider and accept ones that are partly cut off.
 */
function pickTarget() {
  carry.delete(target);
  const N = cam.N,
    L = N.ln,
    room = s => (L && !L.dust ? depthIn(L, (s.x - L.s[0]) / L.S, (s.y - L.s[1]) / L.S) * L.S : 9);
  let best = null,
    bd = 1e9;
  for (const [R, need] of [
    [2.6, 1],
    [5, 1],
    [5, 0.4],
    [7, 0.05],
  ]) {
    for (const f of figures(N, cam.x - R, cam.y - R, cam.x + R, cam.y + R)) {
      const s = spotOf(f);
      if (!s || room(s) < s.r * need) continue;
      const q = Math.hypot(s.x - cam.x, s.y - cam.y) - s.r * 5;
      if (q < bd) {
        bd = q;
        best = s;
      }
    }
    if (best) break;
  }
  target = best ? { x: best.x, y: best.y, z: fill(N, best.r) } : { x: cam.x, y: cam.y, z: Z() + 3 };
  carry.add(target);
}
/** Turn the endless dive on or off, and update its button. */
function setDive(on) {
  dive = on;
  $('dive').setAttribute('aria-pressed', on);
  $('dive').querySelector('span').textContent = on ? 'Pause' : 'Dive';
  $('dive')
    .querySelector('path')
    .setAttribute('d', on ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5l11 7-11 7z');
  if (on) {
    glide = null;
    target = null;
    vx = vy = 0;
  }
  dirty = true;
}
/** Advance all motion by dt seconds. Runs every frame. */
function step(dt) {
  if (glide) {
    const t = clamp((now - glide.t0) / glide.ms, 0, 1),
      e = ease(0, 1, t),
      G = glide,
      slide = 1 - ease(0, 0.7, t);
    cam.z = lerp(G.z0, G.z1, e) - cam.N.zoff;
    const u = unit();
    cam.x = G.x - (G.px * slide) / u;
    cam.y = G.y - (G.py * slide) / u;
    settleIn();
    if (t >= 1) {
      carry.delete(glide);
      glide = null;
    }
    dirty = true;
    return;
  }
  if (dive) {
    if (!target || Z() > target.z) pickTarget();
    const e = 1 - Math.exp(-dt * 1.15);
    cam.x += (target.x - cam.x) * e;
    cam.y += (target.y - cam.y) * e;
    pace += ((lag ? 0.3 : 1) - pace) * Math.min(1, dt * 2.5);
    cam.z += dt * 0.42 * pace;
    settleIn();
    dirty = true;
  }
  const kx = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0),
    ky = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0),
    hold = keys.in ? 1 : keys.out ? -1 : 0;
  if (kx || ky) {
    vx = lerp(vx, kx * 620, 0.15);
    vy = lerp(vy, ky * 620, 0.15);
  }
  if (!drag.size && (Math.abs(vx) > 3 || Math.abs(vy) > 3)) {
    move(vx * dt, vy * dt);
    const k = Math.exp(-dt * 3.2);
    vx *= k;
    vy *= k;
    dirty = true;
  }
  if (hold) {
    zq += hold * dt * 1.5;
    zp = [W / 2, H / 2];
  }
  if (Math.abs(zq) > 0.0005) {
    const s = zq * (1 - Math.exp(-dt * 11));
    zq -= s;
    zoomAt(s, ...zp);
    if (s > 0) easeOffLines();
    dirty = true;
  }
}
/** Fingers or buttons currently down, by pointer id. */
const drag = new Map();
let pinch = null,
  tap = [0, 0, 0],
  moved = 0;
view.addEventListener('pointerdown', e => {
  view.setPointerCapture(e.pointerId);
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  vx = vy = 0;
  glide = null;
  if (drag.size === 1) moved = 0;
  pinch = null;
  setDive(false);
  stir();
  view.classList.add('held');
});
view.addEventListener('pointermove', e => {
  const p = drag.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  stir();
  if (drag.size === 1) {
    moved += Math.hypot(dx, dy);
    move(dx, dy);
    const t = Math.max(8, e.timeStamp - (p.t || e.timeStamp - 16));
    vx = clamp(lerp(vx, (dx / t) * 1000, 0.35), -1800, 1800);
    vy = clamp(lerp(vy, (dy / t) * 1000, 0.35), -1800, 1800);
    drag.get(e.pointerId).t = e.timeStamp;
  } else if (drag.size === 2) {
    moved = 99;
    const [a, b] = [...drag.values()],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) {
      move(m[0] - pinch.m[0], m[1] - pinch.m[1]);
      zoomAt(Math.log(l / pinch.l) / Math.log(STEP), ...m);
    }
    pinch = { m, l };
  }
});
/** A finger or button came up. Two quick taps in one place count as a double-click. */
const lift = e => {
  if (!drag.delete(e.pointerId)) return;
  pinch = null;
  const p = [...drag.values()][0];
  if (p) p.t = 0;
  if (!drag.size) {
    view.classList.remove('held');
    if (calm || e.timeStamp - lastMoveT(e) > 80) vx = vy = 0;
    const t = e.timeStamp;
    if (moved < 8 && e.type === 'pointerup') {
      if (t - tap[0] < 450 && Math.hypot(e.clientX - tap[1], e.clientY - tap[2]) < 26) {
        diveInto(e.clientX, e.clientY);
        tap = [0, 0, 0];
      } else tap = [t, e.clientX, e.clientY];
    }
  }
  stir();
};
let moveT = 0;
view.addEventListener(
  'pointermove',
  e => {
    if (drag.size) moveT = e.timeStamp;
  },
  true,
);
const lastMoveT = () => moveT;
view.addEventListener('pointerup', lift);
view.addEventListener('pointercancel', lift);
// Telling a trackpad from a mouse wheel. A pinch arrives as a wheel event with ctrlKey set. A two-finger scroll has
// wheelDeltaY equal to -3 x deltaY; a mouse wheel does not. Never let pinch events decide 'mouse': that made pinching
// five times too weak once.
let wheelT = 0,
  mouse = false;
view.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    stir();
    setDive(false);
    glide = null;
    const n = performance.now(),
      unitY = e.deltaMode === 1 ? 33 : 1;
    if (n - wheelT > 220 && !e.ctrlKey)
      mouse = e.deltaMode === 1 || (e.wheelDeltaY && !e.deltaX && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1);
    wheelT = n;
    if (e.ctrlKey || e.metaKey || mouse) {
      const pinched = e.ctrlKey && Math.abs(e.deltaY) < 50;
      zq = clamp(zq - (pinched ? e.deltaY * 0.017 : clamp(e.deltaY * unitY, -160, 160) * 0.0034), -2.4, 2.4);
      zp = [e.clientX, e.clientY];
    } else {
      vx = vy = 0;
      move(-e.deltaX, -e.deltaY);
    }
  },
  { passive: false },
);
// Safari sends its own pinch events.
let gs = 1;
view.addEventListener('gesturestart', e => {
  e.preventDefault();
  gs = 1;
});
view.addEventListener('gesturechange', e => {
  e.preventDefault();
  if (drag.size) return;
  stir();
  setDive(false);
  zoomAt(Math.log(e.scale / gs) / Math.log(STEP), e.clientX, e.clientY);
  gs = e.scale;
});
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k.startsWith('Arrow')) keys[k] = 1;
  else if (k === '+' || k === '=') keys.in = 1;
  else if (k === '-' || k === '_') keys.out = 1;
  else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) setDive(!dive);
  else return;
  e.preventDefault();
  if (k !== ' ') {
    setDive(false);
    glide = null;
  }
  stir();
});
addEventListener('keyup', e => {
  delete keys[e.key];
  if ('+=_-'.includes(e.key)) delete keys.in, delete keys.out;
});
addEventListener('blur', () => {
  keys = {};
});
for (const [id, k] of [
  ['in', 'in'],
  ['out', 'out'],
]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    b.setPointerCapture(e.pointerId);
    setDive(false);
    glide = null;
    keys[k] = 1;
    zq += k === 'in' ? 0.5 : -0.5;
    zp = [W / 2, H / 2];
    stir();
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => delete keys[k]);
  b.addEventListener('click', e => {
    if (!e.detail) {
      setDive(false);
      zq += k === 'in' ? 0.7 : -0.7;
      zp = [W / 2, H / 2];
      stir();
    }
  });
}
$('dive').addEventListener('click', () => {
  setDive(!dive);
  stir();
});
