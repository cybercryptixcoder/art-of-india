// The page: one canvas, a label, a dock, a gallery. It never paints shapes: workers do that in the background, for the part you are looking at and what lies around
// it. The page only moves and scales the latest pictures, so moving stays smooth however long a picture takes.
//
// Zooming changes scale and nothing else. Each picture is painted anew from the shapes, for exactly the size it is shown at.

const $ = id => document.getElementById(id);
let WORLD, way; // of the art form that is shown. The page needs to know the shapes too, to find its way

const view = $('view'),
  g = view.getContext('2d', { alpha: false });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let W, H, dpr;

// ---- where we are ----
let place = null, // the shape that fills the screen
  T = null, // where it is: units are pixels, 0,0 is the middle of the screen, y points up
  depth = 0, // how far in, in doublings since the start
  home = null, // where the first picture is on the screen, as long as that can still be said: {x, y, s}
  speed = { zoom: 0, x: 0, y: 0 }, // how fast things move: doublings and pixels per millisecond
  spot = [0, 0], // the point the zoom is aimed at
  moved = -1e9, // when anything last moved
  settled = null; // place and T for the current view, worked out once for each position

/** The whole picture, as large as fits between the buttons: {s: size, x, y: where its 0,0 comes to lie}. */
function framed() {
  const { out } = WORLD.S[WORLD.whole.id],
    xs = out.map(p => p[0]),
    ys = out.map(p => p[1]),
    [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    [above, below] = W <= 700 ? [72, 138] : W <= 1160 ? [22, 84] : [22, 82],
    s = Math.min((W * 0.95) / (r - l), Math.max(120, H - above - below) / (t - b));
  return { s, x: (-s * (l + r)) / 2, y: (-s * (b + t)) / 2 + (below - above) / 2 };
}
const startSize = () => framed().s;
function start() {
  const { s, x, y } = framed();
  place = way.first();
  home = { x: 0, y: 0, s };
  T = { x, y, s, a: 0, m: 1 };
  depth = 0;
  arrive();
}
/** Go over to the smallest shape that fills the screen. */
function arrive() {
  [place, T] = way.enclosing(place, T, { x: 0, y: 0, w: W, h: H });
  touch();
}
function touch() {
  moved = performance.now();
  settled = null;
  dirty = true;
}
/** Zoom by a factor around a point of the screen, then slide. Every picture we have moves along. */
function shift(f, cx, cy, dx, dy) {
  T = { ...T, x: cx + (T.x - cx) * f + dx, y: cy + (T.y - cy) * f + dy, s: T.s * f };
  home = { ...home, x: cx + (home.x - cx) * f + dx, y: cy + (home.y - cy) * f + dy, s: home.s * f };
  for (const p of pictures.concat(making || [])) {
    p.x = cx + (p.x - cx) * f + dx;
    p.y = cy + (p.y - cy) * f + dy;
    p.w *= f;
    p.h *= f;
  }
  depth += Math.log2(f);
  arrive();
}
const slide = (dx, dy) => {
  shift(1, 0, 0, dx, dy);
  art.trace.x += dx;
  art.trace.y += dy;
};
/** Zoom in or out at a point. Going in, the fixed point is the nearest one that has something in it all the way down. */
function zoom(f, x, y) {
  let c = [x, y];
  if (f > 1) {
    c = way.footing(place, T, x, y);
    // a point far off would be zoomed out of sight, so bring it nearer meanwhile
    const reach = 0.42 * Math.min(W, H),
      d = Math.hypot(c[0] - x, c[1] - y);
    spot = c;
    if (d > reach) {
      const k = 1 / f;
      return shift(f, c[0], c[1], (x - c[0]) * (1 - k), (y - c[1]) * (1 - k));
    }
  } else spot = c;
  shift(f, c[0], c[1], 0, 0);
}

// ---- pictures ----
// {x, y: middle, w, h: size on the screen now, W: pixels across, strips: [{bitmap, top, h}]}
let pictures = [],
  making = null,
  dirty = true,
  quality = 0.6, // of pictures made while moving, 1 = as sharp as the screen
  delay = 60, // how long such a picture takes, in ms
  count = 0,
  turn = 0;
const STRIP_EDGE = 2; // strips overlap by this many pixels, so that no line shows between them
const crew = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1));
const idle = [],
  queue = [],
  team = [];
for (let i = 0; i < crew; i++) {
  const w = new Worker(HOST.worker);
  team.push(w);
  w.onmessage = ({ data }) => {
    idle.push(w);
    if (data.bitmap) finished(data);
    hand();
  };
  w.onerror = e => {
    console.error('a background worker stopped: ' + e.message);
    note('Something went wrong while painting. Please reload the page.');
  };
}
function hand() {
  while (idle.length && queue.length) idle.pop().postMessage(queue.shift());
}
/** Start a picture of a box on the screen. k = pixels per screen pixel. */
function make(kind, box, k, small) {
  const PW = Math.round(box.w * k),
    PH = Math.round(box.h * k),
    n = crew === 1 ? 1 : clamp(Math.round(PH / 90), 1, crew * 2),
    [p, M] = way.enclosing(place, T, box),
    pic = { ...box, W: PW, H: PH, kind, id: ++count, strips: [], left: n, began: performance.now(), shapes: 0 };
  k = PW / box.w;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.round((PH * i) / n) - STRIP_EDGE),
      b = Math.min(PH, Math.round((PH * (i + 1)) / n) + STRIP_EDGE);
    pic.strips.push({ top: a / PH, h: (b - a) / PH });
    queue.push({
      picture: pic.id,
      strip: i,
      id: p.id,
      look: p.look,
      T: M,
      e: way.height(p),
      left: box.x - box.w / 2,
      top: box.y + box.h / 2 - a / k,
      k,
      W: PW,
      H: b - a,
      small,
    });
  }
  making = pic;
  hand();
}
function drop(p) {
  for (const s of p.strips) s.bitmap?.close();
}
function finished({ picture, strip, bitmap, shapes }) {
  if (!making || making.id !== picture) return bitmap.close();
  making.strips[strip].bitmap = bitmap;
  making.shapes += shapes;
  if (--making.left) return;
  const pic = making;
  making = null;
  pic.ms = performance.now() - pic.began;
  if (pic.kind === 'moving') {
    delay += (pic.ms - delay) * 0.3;
    quality = clamp(quality * clamp((55 / pic.ms) ** 0.35, 0.85, 1.12), 0.34, 1);
  }
  if (fresh) pictures.splice(0).forEach(drop), (fresh = false);
  if (ghost && !ghost.t) ghost.t = performance.now();
  pictures.push(pic);
  tidy();
  dirty = true;
  window.last = pic;
}
let fresh = false; // true after a jump: the old pictures show another place
/** How far a picture is from exactly the right sharpness, in doublings. */
const off = p => Math.abs(Math.log2(p.W / p.w / dpr));
const covers = (p, w, h) => Math.abs(p.x) + w / 2 <= p.w / 2 + 0.5 && Math.abs(p.y) + h / 2 <= p.h / 2 + 0.5;
/** Would some picture still cover the screen after zooming by f around a point? */
const ready = (f = 1, x = 0, y = 0) =>
  pictures.some(p => covers({ x: x + (p.x - x) * f, y: y + (p.y - y) * f, w: p.w * f, h: p.h * f }, W, H));
/** Throw away pictures that are of no more use. */
function tidy() {
  pictures.sort((a, b) => off(b) - off(a)); // best last
  const best = pictures.findLast(p => covers(p, W, H));
  pictures = pictures.filter((p, i) => {
    const gone = Math.abs(p.x) - p.w / 2 > W * 1.5 || Math.abs(p.y) - p.h / 2 > H * 1.5;
    // worse than one that already covers the screen, unless it shows more of what lies around
    const spare = best && p !== best && off(p) > off(best) && (p.w <= best.w || p.w < W * 1.8 || off(p) > 5);
    if (gone || spare || pictures.length - i > 6) return drop(p), false;
    return true;
  });
}
/** Decide what to paint next. */
function plan(now) {
  if (!idle.length && !making) return;
  const still = now - moved > 130 && !gliding && !diving;
  if (making) {
    // moving again: do not wait for a slow picture of where we were
    if (!still && making.kind !== 'moving' && making.kind !== 'around' && !fresh) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].picture === making.id) queue.splice(i, 1);
      drop(making);
      making = null;
    } else return;
  }
  if (idle.length < crew && crew > 1 && queue.length) return;
  const around = pictures.some(p => covers(p, W * 1.7, H * 1.7) && off(p) < 4);
  if (still || fresh) {
    if (settled !== 'sharp' && settled !== 'done') {
      make('sharp', { x: 0, y: 0, w: W * 1.06, h: H * 1.06 }, dpr, 2.2);
      settled = 'sharp';
    } else if (settled === 'sharp') {
      // a whole screen on every side, a little coarser: ready for the next move
      settled = 'done';
      make('around', { x: 0, y: 0, w: W * 3, h: H * 3 }, dpr * 0.35, 2.6);
    }
    return;
  }
  // Moving: paint where the screen will be when the picture is ready.
  const ahead = delay + 30,
    F = 2 ** clamp(speed.zoom * ahead, -1.2, 1.2),
    out = F < 0.995;
  if (!around && (out || turn++ % 3 === 2))
    return make(
      'around',
      { x: 0, y: 0, w: W * 3 * Math.max(1, 1 / F), h: H * 3 * Math.max(1, 1 / F) },
      dpr * 0.3 * Math.min(1, F),
      3,
    );
  const x = spot[0] - (spot[0] + speed.x * ahead) / F,
    y = spot[1] - (spot[1] + speed.y * ahead) / F,
    m = out ? 1.5 : 1.22;
  make('moving', { x, y, w: (W * m) / F, h: (H * m) / F }, dpr * F * quality, 2.8);
}
/** After a switch the old picture fades away over the new one. */
let ghost = null;
function haunt(now) {
  if (!ghost) return;
  const a = ghost.t ? 1 - (now - ghost.t) / FADE : 1;
  if (a <= 0) return void (ghost = null);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = a * a * (3 - 2 * a);
  g.drawImage(ghost.canvas, 0, 0, view.width, view.height);
  g.globalAlpha = 1;
}
const FADE = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420;
function show() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (!pictures.length) {
    g.fillStyle = WORLD.S[place.id].mean[place.look];
    g.fillRect(0, 0, view.width, view.height);
    return;
  }
  pictures.sort((a, b) => off(b) - off(a));
  const first = Math.max(
    0,
    pictures.findLastIndex(p => covers(p, W, H)),
  );
  if (!covers(pictures[first], W, H)) {
    g.fillStyle = WORLD.S[place.id].mean[place.look];
    g.fillRect(0, 0, view.width, view.height);
  }
  for (const p of pictures.slice(first)) {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = off(p) > 0.7 && p.W / p.w > dpr ? 'high' : 'low';
    const x = (p.x - p.w / 2 + W / 2) * dpr,
      y = (H / 2 - p.y - p.h / 2) * dpr,
      w = p.w * dpr,
      h = p.h * dpr;
    if (settled && Math.abs(p.W - w) < 0.01) {
      // exactly the right size: put it on whole pixels, so that it stays perfectly sharp
      for (const s of p.strips) g.drawImage(s.bitmap, Math.round(x), Math.round(y) + Math.round(s.top * p.H));
      continue;
    }
    for (const s of p.strips) g.drawImage(s.bitmap, x, y + s.top * h, w, s.h * h);
  }
}

// ---- moving ----
let gliding = null, // {left: doublings still to go, x, y}
  fling = null,
  diving = null,
  dives = 0,
  pace = 0;
const RATE = 0.62 / 1000; // of a dive, in doublings per millisecond
function glide(by, x = 0, y = 0) {
  const left = gliding && Math.sign(gliding.left) === Math.sign(by) ? gliding.left : 0;
  back = null;
  stop();
  gliding = { left: by + left, x, y };
}
function stop() {
  gliding = null;
  fling = null;
  if (diving) dive(false);
}
function dive(on) {
  diving = on ? way.diver(place, T, ++dives) : null;
  pace = 0;
  $('dive').setAttribute('aria-pressed', !!on);
  $('dive').textContent = on ? 'Pause' : 'Dive';
  if (!on) stir();
}
function jumpHome() {
  stop();
  const s = startSize();
  // near enough to fly back: do that. Otherwise jump.
  if (Math.abs(depth) < 14) {
    back = {
      t: performance.now(),
      last: performance.now(),
      ms: 500 + 320 * Math.abs(depth),
      from: { ...home },
      to: { x: 0, y: 0, s },
    };
    return;
  }
  fresh = true;
  if (making) drop(making), (making = null), (queue.length = 0);
  start();
}
let back = null;
let before = performance.now(),
  was = { depth: 0, x: 0, y: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp(now - before, 1, 50);
  before = now;
  const d0 = depth;
  let mx = 0,
    my = 0;
  if (back) {
    if (now - back.last > 50) back.t += now - back.last - 50; // the page was held up: go on from where it was
    back.last = now;
    const t = clamp((now - back.t) / back.ms, 0, 1),
      e = t * t * (3 - 2 * t),
      s = back.from.s * (back.to.s / back.from.s) ** e,
      q = Math.abs(back.to.s / back.from.s - 1) < 1e-6 ? e : (s - back.from.s) / (back.to.s - back.from.s),
      // the first picture moves in a straight line while it grows or shrinks
      x = back.from.x + (back.to.x - back.from.x) * q,
      y = back.from.y + (back.to.y - back.from.y) * q,
      f = s / home.s;
    spot = f === 1 ? [0, 0] : [(x - home.x * f) / (1 - f), (y - home.y * f) / (1 - f)];
    if (!spot.every(Number.isFinite) || Math.hypot(...spot) > 1e5) spot = [0, 0];
    shift(f, home.x, home.y, x - home.x, y - home.y);
    if (t === 1) {
      back = null;
      if (Math.abs(depth) < 1e-3) start(); // no rounding left over
    }
  } else if (gliding) {
    // not faster than new pictures can be painted: seven doublings a second going in, five going out
    let part = clamp(gliding.left * (1 - Math.exp(-dt / 95)), -0.005 * dt, 0.007 * dt);
    if (Math.abs(gliding.left) < 0.004) part = gliding.left;
    // going out, wait a moment rather than show the edge of what has been painted
    for (let i = 0; i < 8 && part < 0 && ready() && !ready(2 ** part, gliding.x, gliding.y); i++) part = i < 7 ? part / 2 : 0;
    gliding.left -= part;
    zoom(2 ** part, gliding.x, gliding.y);
    if (!gliding.left) gliding = null;
  } else if (fling) {
    slide((mx = fling.x * dt), (my = fling.y * dt));
    fling.x *= Math.exp(-dt / 260);
    fling.y *= Math.exp(-dt / 260);
    if (Math.hypot(fling.x, fling.y) < 0.02) fling = null;
  } else if (diving) {
    pace += (RATE - pace) * (1 - Math.exp(-dt / 500));
    const [x, y] = diving.goal(place, T),
      f = 2 ** (pace * dt),
      near = 1 - f ** -0.55; // the goal drifts to the middle of the screen and stays there
    spot = [x, y];
    shift(f, x, y, -x * near, -y * near);
  }
  // how fast is everything moving?
  const ease = 1 - Math.exp(-dt / 60);
  speed.zoom += ((depth - was.depth) / dt - speed.zoom) * ease;
  speed.x += (slid.x / dt - speed.x) * ease;
  speed.y += (slid.y / dt - speed.y) * ease;
  if (fling) (speed.x = fling.x), (speed.y = fling.y);
  slid.x = slid.y = 0;
  was.depth = depth;
  if (now - moved > 130) speed = { zoom: 0, x: 0, y: 0 };
  plan(now);
  if (depth !== d0 || dirty || ghost) {
    show();
    haunt(now);
    tell();
  }
  dirty = false;
  if (diving && now - stirred > 2600 && !gallery.open) document.body.classList.add('quiet');
}
const slid = { x: 0, y: 0 };
/** How far in, in words. */
function tell() {
  const far = Math.abs(depth),
    ten = far * Math.log10(2),
    n = 2 ** far;
  let text = '';
  if (far > 0.4) {
    if (n < 10) text = n.toFixed(1);
    else if (n < 1e6) text = Number(n.toPrecision(2)).toLocaleString('en');
    else if (ten < 15) {
      const [name, size] = ten < 9 ? ['million', 6] : ten < 12 ? ['billion', 9] : ['trillion', 12];
      text = Number((n / 10 ** size).toPrecision(2)).toLocaleString('en') + ' ' + name;
    } else text = `10<sup>${Math.floor(ten)}</sup>`;
    text += depth > 0 ? '× closer' : '× further out';
  }
  if ($('depth').innerHTML !== text) $('depth').innerHTML = text;
}

// ---- mouse, trackpad, touch, keys ----
const at = e => [e.clientX - W / 2, H / 2 - e.clientY];
let wheelT = 0,
  mouse = false;
const mac = /^Mac/.test(navigator.platform);
/** Is this the wheel of a mouse, or two fingers on a trackpad? Browsers do not say, but the first number of a movement does. */
function isWheel(e) {
  if (e.deltaMode === 1) return true; // counted in lines: Firefox with a mouse
  if (e.deltaX) return false;
  if (Math.abs(e.deltaY) >= 100) return true; // fingers start slowly, a wheel has notches
  if (e.wheelDeltaY && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1) return true;
  const y = e.deltaY * devicePixelRatio;
  return mac && Math.abs(y - Math.round(y)) > 1e-4; // a Mac makes fractions of notches, and whole pixels of fingers
}
view.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const n = performance.now();
    // a mouse wheel zooms; two fingers on a trackpad slide, and pinching them zooms
    if (n - wheelT > 220 && !e.ctrlKey) mouse = isWheel(e);
    wheelT = n;
    if (mouse && !e.ctrlKey && e.deltaY) {
      const y = e.deltaY * (e.deltaMode === 1 ? 33 : 1), // a slow notch on a Mac is only 4 pixels
        by = -Math.sign(y) * clamp(Math.abs(y), 14, 160) * 0.0042;
      return glide(by, ...at(e));
    }
    back = null;
    stop();
    if (e.ctrlKey || e.metaKey)
      zoom(Math.exp(-(Math.abs(e.deltaY) < 50 ? e.deltaY * 0.011 : clamp(e.deltaY, -160, 160) * 0.0025)), ...at(e));
    else {
      slide(-e.deltaX, e.deltaY);
      slid.x -= e.deltaX;
      slid.y += e.deltaY;
    }
  },
  { passive: false },
);
let gs = 1;
view.addEventListener('gesturestart', e => (e.preventDefault(), (gs = 1)));
view.addEventListener('gesturechange', e => {
  e.preventDefault();
  stop();
  zoom(e.scale / gs, ...at(e));
  gs = e.scale;
});
const down = new Map();
let tap = null,
  trail = [];
view.addEventListener('pointerdown', e => {
  view.setPointerCapture(e.pointerId);
  down.set(e.pointerId, [...at(e), ...at(e)]);
  back = null;
  stop();
  trail = [];
});
view.addEventListener('pointermove', e => {
  const p = down.get(e.pointerId);
  if (!p) return;
  const other = [...down].find(([id]) => id !== e.pointerId)?.[1],
    [x, y] = at(e),
    dx = (x - p[0]) / down.size,
    dy = (y - p[1]) / down.size;
  if (other) {
    const f = Math.hypot(x - other[0], y - other[1]) / (Math.hypot(p[0] - other[0], p[1] - other[1]) || 1);
    if (f > 0 && Number.isFinite(f) && f !== 1) zoom(clamp(f, 0.5, 2), (x + other[0]) / 2, (y + other[1]) / 2);
    trail = [];
  } else trail = [...trail.filter(t => e.timeStamp - t[0] < 90), [e.timeStamp, x, y]];
  slide(dx, dy);
  slid.x += dx;
  slid.y += dy;
  p[0] = x;
  p[1] = y;
});
view.addEventListener('pointerup', e => {
  const p = down.get(e.pointerId);
  down.delete(e.pointerId);
  if (!p) return;
  const [x, y] = at(e);
  if (Math.hypot(x - p[2], y - p[3]) > 8) {
    tap = null;
    const [a, b] = [trail[0], trail[trail.length - 1]];
    if (!down.size && trail.length > 2 && e.timeStamp - b[0] < 40 && b[0] > a[0])
      fling = { x: clamp((b[1] - a[1]) / (b[0] - a[0]), -4, 4), y: clamp((b[2] - a[2]) / (b[0] - a[0]), -4, 4) };
    return;
  }
  if (tap && e.timeStamp - tap.t < 450 && Math.hypot(x - tap.x, y - tap.y) < 30) glide(1.7, x, y), (tap = null);
  else tap = { t: e.timeStamp, x, y };
});
view.addEventListener('pointercancel', e => down.delete(e.pointerId));
addEventListener('keydown', e => {
  if (!WORLD || e.metaKey || e.ctrlKey || e.altKey || gallery.open) return;
  stir();
  const go = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (go && e.target.getAttribute?.('role') === 'radio') return; // arrows choose a style there
  if (go) {
    stop();
    fling = { x: go[0] * 0.55, y: go[1] * 0.55 };
  } else if (e.key === '+' || e.key === '=') glide(1);
  else if (e.key === ']') step(1);
  else if (e.key === '[') step(-1);
  else if (e.key === 'g') openGallery();
  else if (e.key === 'c') recolour();
  else if (e.key === 'h') jumpHome();
  else if (/^[123]$/.test(e.key)) restyle(STYLES[e.key - 1]);
  else if (e.key === '-') glide(-1);
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') $('dive').click();
  else return;
  e.preventDefault();
});
$('in').onclick = () => glide(1);
$('out').onclick = () => glide(-1);
$('home').onclick = jumpHome;
$('dive').onclick = () => {
  const on = !diving;
  back = null;
  stop();
  dive(on);
};
function fit() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(W * dpr);
  view.height = Math.round(H * dpr);
}
addEventListener('resize', () => {
  if (!WORLD) return fit();
  const atHome = Math.abs(depth) < 1e-6;
  fit();
  if (atHome) {
    fresh = true;
    start();
  } else arrive();
});
// ---- art forms, styles and colours ----
const gallery = $('gallery'),
  chosen = { art: ARTS[0], style: null, start: 0 }; // style is null until somebody picks one: then it stays
const styleNow = () => chosen.style || chosen.art.style || 'painted';
/** A few words over the picture, for good or for some seconds. */
function note(words = '', seconds = 0) {
  if ($('note').textContent !== words) $('note').textContent = words;
  if (seconds) setTimeout(() => $('note').textContent === words && note(), seconds * 1000);
}
const texts = new Map();
/** The shapes of an art form, as text. They are fetched once; if that fails, twice more. */
function shapes(id) {
  if (!texts.has(id)) {
    const rest = ms => new Promise(done => setTimeout(done, ms)),
      text = HOST.shapes(id)
        .catch(() => rest(700).then(() => HOST.shapes(id)))
        .catch(() => rest(2000).then(() => HOST.shapes(id)));
    texts.set(id, text);
    text.catch(() => texts.delete(id)); // so that the next click tries again
  }
  return texts.get(id);
}
let shown = null, // what is on the screen: {art, style, start, kept: was the style picked}
  asked = 0, // how many changes have been asked for, and which of them is on the screen
  worn = 0,
  anew = false; // go to the start of the art form
/** Show what is chosen. Words and buttons change at once, the picture as soon as its shapes are here. */
async function wear(restart = false) {
  const mine = ++asked,
    { art, start: colouring } = chosen;
  anew ||= restart || art !== shown?.art;
  mark();
  note();
  const slow = setTimeout(() => note(`Loading ${art.name}`), 600);
  let text;
  try {
    text = await shapes(art.id);
  } catch {
    if (mine !== asked) return;
    if (shown) note(`${art.name} did not load. Please try again.`, 6);
    else note('The picture did not load. Please reload the page.');
    worn = asked;
    anew = false;
    if (shown) Object.assign(chosen, { art: shown.art, style: shown.kept, start: shown.start }), mark();
    return;
  } finally {
    clearTimeout(slow);
  }
  if (mine !== asked) return; // something else has been chosen meanwhile
  note();
  worn = mine;
  const data = JSON.parse(text),
    style = styleNow(),
    turns = colouring - (shown?.start ?? 0), // how many colourings further
    first = !shown;
  shown = { art, style, start: colouring, kept: chosen.style };
  // keep what is on the screen until the new picture is ready
  if (view.width && pictures.length) {
    const canvas = Object.assign(document.createElement('canvas'), { width: view.width, height: view.height });
    canvas.getContext('2d').drawImage(view, 0, 0);
    ghost = { canvas, t: 0 };
  }
  pictures.splice(0).forEach(drop);
  if (making) drop(making), (making = null);
  queue.length = 0;
  fresh = true;
  WORLD = world(dress(data, style, colouring));
  way = traveller(WORLD);
  for (const w of team) w.postMessage({ dress: text, style, start: colouring });
  if (anew) {
    anew = false;
    back = null;
    stop();
    start();
  } else {
    // the same place, with new colours: they follow from the outermost shape we know
    const line = [];
    for (let p = place; p; p = p.up) line.unshift(p);
    const sets = data.colours.length,
      set = line[0].look % sets;
    if (set < data.sets) line[0].look += ((((set + turns) % data.sets) + data.sets) % data.sets) - set;
    line.slice(1).forEach((p, i) => (p.look = WORLD.S[line[i].id].kids[p.kid].look[line[i].look]));
    if (diving) dive(true);
    touch();
  }
  // the two dots: the largest areas of colour
  const S = WORLD.S[WORLD.whole.id],
    l = WORLD.whole.looks[0],
    seen = [WORLD.all[l].fill];
  for (const k of [...S.kids].sort((a, b) => b.T.s * WORLD.S[b.id].r - a.T.s * WORLD.S[a.id].r)) {
    const { fill } = WORLD.all[k.look[l]];
    if (!seen.includes(fill)) seen.push(fill);
    if (seen.length === 2) break;
  }
  if (seen.length < 2) seen.push(WORLD.all[l].line);
  $('colours').firstElementChild.innerHTML = seen.map(c => `<i style="background:${c}"></i>`).join('');
  if (first) {
    for (const x of document.querySelectorAll('[inert]')) x.inert = false;
    before = performance.now();
    requestAnimationFrame(frame);
  }
  // have the neighbours ready, unless every byte counts
  if (!navigator.connection?.saveData)
    setTimeout(() => {
      if (mine === asked) for (const by of [1, -1]) shapes(beside(by).id).catch(() => {});
    }, 1500);
}
/** The words and buttons for what is chosen. */
function mark() {
  const { name, place: from, holds, thumb } = chosen.art,
    style = styleNow();
  $('name').textContent = name;
  $('place').textContent = from;
  $('holds').textContent = holds;
  if ($('thumb').getAttribute('src') !== thumb) $('thumb').src = thumb;
  document.title = `${name} · ${NAME}`;
  view.setAttribute('aria-label', `${name}, ${from}, endless. ${holds} Drag to move, pinch or scroll to zoom.`);
  for (const b of document.querySelectorAll('[data-style]')) {
    const on = b.dataset.style === style;
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1;
  }
  for (const b of $('rooms').querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.art === chosen.art.id);
  try {
    history.replaceState(null, '', '#' + [chosen.art.id, style, chosen.start].join('/'));
  } catch {} // some hosts forbid it; nothing depends on it
}
function visit(id) {
  if (id === chosen.art.id) return;
  chosen.art = ARTS.find(a => a.id === id);
  chosen.start = 0;
  wear();
}
const beside = by => ARTS[(ARTS.indexOf(chosen.art) + by + ARTS.length) % ARTS.length],
  step = by => visit(beside(by).id);
function restyle(style) {
  if (style === styleNow()) return;
  chosen.style = style;
  wear();
}
function recolour() {
  chosen.start = (chosen.start + 1) % chosen.art.sets;
  wear();
}
$('rooms').innerHTML = GROUPS.map(
  (g, i) =>
    `<h3>${g}</h3><div class="wall">${ARTS.filter(a => a.group === i)
      .map(
        a =>
          `<button data-art="${a.id}"><img alt="" src="${a.thumb}" width="260" height="260" loading="lazy"><b>${a.name}</b><small>${a.place}</small></button>`,
      )
      .join('')}</div>`,
).join('');
function openGallery() {
  stop();
  gallery.showModal();
  gallery.querySelector('[aria-current=true]')?.focus({ preventScroll: false });
}
$('open').onclick = openGallery;
$('close').onclick = () => gallery.close();
$('rooms').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  gallery.close();
  visit(b.dataset.art);
};
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('colours').onclick = recolour;
for (const b of document.querySelectorAll('[data-style]')) {
  b.onclick = () => restyle(b.dataset.style);
  b.onkeydown = e => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    restyle(STYLES[(STYLES.indexOf(b.dataset.style) + by + 3) % 3]);
    document.querySelector('[data-style][aria-checked=true]').focus();
  };
}
// while diving, everything but the picture goes away until you stir
let stirred = performance.now();
function stir() {
  stirred = performance.now();
  document.body.classList.remove('quiet');
}
for (const type of ['pointermove', 'pointerdown', 'wheel', 'focusin'])
  addEventListener(type, stir, { passive: true, capture: true });

// after a click with the mouse the keys belong to the picture again, so that the space bar dives
addEventListener('click', e => {
  if (e.detail && !gallery.open && e.target.closest('.dock, .styles')) view.focus({ preventScroll: true });
});

function open(words) {
  const [id, style, colour] = words.slice(1).split('/'),
    art = ARTS.find(a => a.id === id);
  if (!art) return false;
  chosen.art = art;
  chosen.style = STYLES.includes(style) && style !== (art.style || 'painted') ? style : null;
  chosen.start = Math.max(0, parseInt(colour) || 0) % art.sets;
  return true;
}
addEventListener('hashchange', () => {
  if (location.hash.slice(1) !== [chosen.art.id, styleNow(), chosen.start].join('/') && open(location.hash)) wear(true);
});
fit();
open(location.hash);
wear();
// for the tests
window.art = {
  get spot() {
    return spot;
  },
  trace: { x: 0, y: 0 }, // how far the picture has been slid, in all
  zoom,
  slide,
  crew,
  get place() {
    return place;
  },
  get T() {
    return T;
  },
  get depth() {
    return depth;
  },
  get pictures() {
    return pictures;
  },
  get quality() {
    return quality;
  },
  get chosen() {
    return { art: chosen.art.id, style: styleNow(), start: chosen.start };
  },
  get done() {
    return worn === asked && settled === 'done' && !making && !gliding && !back && !ghost;
  },
  /** How sharp is the coarsest thing on the screen? 1 = as sharp as the screen, 0 = there is an edge with nothing beyond it. */
  get sharpness() {
    const p = pictures.filter(p => covers(p, W, H)).sort((a, b) => off(a) - off(b))[0];
    return p ? Math.min(1, p.W / p.w / dpr) : 0;
  },
};
