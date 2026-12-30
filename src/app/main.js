/*
 * Main: starting up, new worlds, resizing, and the loop that runs every frame.
 */
/** Throw away every tile and ignore results still on their way. */
function wipe() {
  epoch++;
  for (const v of tiles.values()) Screen.drop(v.t);
  tiles.clear();
  for (const m of inbox.splice(0)) m.img.close();
  busy.clear();
  queue = [];
}
$('new').addEventListener('click', () => {
  if (snap) snap.remove();
  frame();
  snap = document.createElement('canvas');
  snap.className = 'snap';
  snap.width = view.width;
  snap.height = view.height;
  snap.getContext('2d').drawImage(view, 0, 0);
  view.after(snap);
  snapT = performance.now();
  const d = dive;
  setDive(false);
  glide = null;
  vx = vy = zq = 0;
  seed = (1 + Math.random() * 2 ** 30) | 0;
  home();
  wipe();
  if (d) setDive(true);
  stir();
});
/** Go to the opening view of the current seed. A brand-new root world, with nothing around it yet. */
function home() {
  const r = rng(hash(seed, 31));
  nodes.clear();
  addr.clear();
  plainCache.clear();
  carry.clear();
  seen = null;
  Object.assign(cam, {
    N: { id: hash(seed, 1), key: 'r' + seed, ground: MB_DAY.grounds[0], up: null, zoff: 0, depth: 0 },
    x: 40 + r() * 6,
    y: 40 + r() * 6,
    z: 0.35,
  });
}
/** Fit the window. Repaints in the same moment: a resized canvas is blank, and blank showed as a black flash. */
function resize() {
  const w = innerWidth,
    h = innerHeight;
  if (!w || !h) return;
  W = w;
  H = h;
  const want = clamp(Math.sqrt(W * H) * 0.165, 74, 330),
    keep = Math.abs(want / A - 1) < 0.12 && pxOf.length;
  if (!keep) A = want;
  const d = Math.min(devicePixelRatio || 1, 2, 660 / (2 * A), quality);
  if (!keep || d !== dpr) {
    dpr = d;
    pxOf = [0, 1, 2].map(m => Math.round(TU[m] * A * dpr * STEP ** m));
    limit = clamp(Math.floor(1.15e8 / (4 * pxOf[0] ** 2)), 84, 150);
    wipe();
    Screen.trim();
  }
  const vw = Math.round(W * dpr),
    vh = Math.round(H * dpr);
  if (view.width !== vw || view.height !== vh) {
    view.width = vw;
    view.height = vh;
  }
  if (!Screen.down) frame();
  dirty = true;
}
/** Text of the depth counter now showing. */
let label = '';
/** The loop. Asks for the next frame first, so one error cannot stop it. */
function tick(t) {
  requestAnimationFrame(tick);
  const dt = clamp((t - now) / 1000, 0, 0.05);
  now = t;
  step(dt);
  if (!Number.isFinite(cam.x + cam.y + cam.z)) {
    home();
    wipe();
  }
  const zz = Z();
  if (Math.abs(zz - lastZ) > 0.0004) dirZ = Math.sign(zz - lastZ);
  lastZ = zz;
  for (let i = 0; i < 3 && inbox.length; i++) {
    const m = inbox.shift();
    busy.delete(m.key);
    store(m.key, m.img, m.draft);
  }
  if (dirty && W && !Screen.down) {
    dirty = false;
    frame();
  }
  if (local) {
    if (queue.length && !Screen.down) {
      local();
      dirty = true;
    }
  } else dispatch();
  const n = cam.N.depth,
    s = n === 0 ? 'Where you began' : Math.abs(n) + (Math.abs(n) === 1 ? ' world ' : ' worlds ') + (n > 0 ? 'in' : 'out');
  if (s !== label) $('depth').textContent = label = s;
}
// If the graphics chip drops us anyway: show plain paper, never black, then repaint more lightly.
Screen.onLost(back => {
  if (!back) {
    tiles.clear();
    wipe();
    return;
  }
  if (++losses > 1) quality = 1;
  tiles.clear();
  wipe();
  resize();
});
if (matchMedia('(pointer: coarse)').matches)
  $('hint').textContent = 'Drag to wander, pinch to go deeper, or double-tap a figure to step inside it.';
new ResizeObserver(resize).observe(document.documentElement);
// a new version of the page keeps your place
const freeze = N => ({
  id: N.id,
  key: N.key,
  ground: N.ground,
  dust: N.dust,
  zoff: N.zoff,
  depth: N.depth,
  ln: N.ln,
  up: N.up && freeze(N.up),
  sp: N.special && { ...N.special, node: below(N.special.node) },
});
const below = N => ({ ...N, up: null, special: N.special && { ...N.special, node: below(N.special.node) } });
const thaw = (F, kid) => {
  const N = { ...F, up: null };
  if (F.sp) {
    N.special = { ...F.sp };
    if (kid && kid.id === F.sp.node.id) N.special.node = kid;
    else N.special.node.up = N;
  }
  delete N.sp;
  if (F.up) N.up = thaw(F.up, N);
  return N;
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ v: 2, seed, x: cam.x, y: cam.y, z: cam.z, N: freeze(cam.N) }));
/** Start. s = the place saved from an earlier version of the page, if any. */
const boot = s => {
  home();
  try {
    if (s && s.v === 2) {
      seed = s.seed;
      Object.assign(cam, { x: s.x, y: s.y, z: s.z, N: thaw(s.N) });
    }
  } catch {
    home();
  }
  resize();
  startWorkers();
  requestAnimationFrame(tick);
};
if (hot && hot.ready) hot.ready(boot);
else boot(hot && hot.data);
/** Handles for the tests in tests/. Nothing in the page itself uses them. */
window.__art = {
  stepDive(d) {
    const p = pace;
    pace = 1;
    const l = lag;
    lag = false;
    step(d);
    lag = l;
    pace = p;
  },
  cam,
  carry,
  settleIn,
  setSeed(n) {
    seed = n;
    home();
    wipe();
    dirty = true;
  },
  tiles,
  Z,
  zoomAt,
  move,
  unit,
  address,
  cover,
  get queue() {
    return queue;
  },
  get busy() {
    return busy.size;
  },
  setDive,
  diveInto,
  Screen,
  get size() {
    return [view.width, view.height, pxOf, limit, workers.length];
  },
  get warm() {
    return warm;
  },
  get done() {
    return done;
  },
};
