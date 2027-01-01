// The page where you make your own: words cut from cloth, patterns, and pictures at any place in an art form.
// A worker draws; this page lays out the sheet, adds the flowers and saves it.
const $ = id => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  view = $('view'),
  g = view.getContext('2d');
const FORMATS = { card: [1500, 2100], phone: [1290, 2796], desktop: [2880, 1800], square: [2048, 2048] },
  state = {
    kind: 'words',
    text: '',
    art: 'rajasthani',
    start: 0,
    way: 0,
    layout: 'strewn',
    scale: 45,
    letters: 'plain',
    flowers: 'corners',
    format: 'card',
    seed: 1,
    zoom: 0,
    x: 0,
    y: 0,
  };

// ---- the worker ----
const worker = new Worker(HOST.worker),
  asked = new Map(),
  sent = {};
let number = 0;
worker.onmessage = ({ data }) => {
  const done = asked.get(data.number);
  asked.delete(data.number);
  if (!done) return data.bitmap?.close();
  if (data.error) {
    console.error(data.error);
    done[1](Error(data.error));
  } else done[0](data);
};
worker.onerror = e => say('Something went wrong while drawing. Please reload the page.');
async function ask(job, more = []) {
  await (sent[job.id] ||= HOST.shapes(job.id)
    .then(text => worker.postMessage({ id: job.id, text }))
    .catch(e => {
      delete sent[job.id];
      throw e;
    }));
  job.number = ++number;
  return new Promise((...done) => {
    asked.set(job.number, done);
    worker.postMessage(job, more);
  });
}
const say = text => ($('say').textContent = text || '');

// ---- flowers ----
const kept = {};
const print = name =>
  (kept[name] ||= new Promise((done, lost) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = lost;
    i.src = PRINTS[name].src;
  }));
/** A fixed number from 0 to 1 for each pair. */
const pick = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
async function put(c, name, x, y, size, a) {
  const i = await print(name),
    [w, h] = PRINTS[name].size,
    k = size / Math.max(w, h);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.imageSmoothingQuality = 'high';
  c.drawImage(i, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
  c.restore();
}
async function spray(c, { lines, items }, x, y, size) {
  const k = size / 100;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.strokeStyle = '#2f5d45';
  c.lineCap = 'round';
  for (const l of lines) (c.lineWidth = l.w), c.stroke(new Path2D(l.d));
  c.restore();
  for (const i of items) await put(c, i.name, x + i.x * k, y + i.y * k, i.size * k, i.a);
}
/** Flowers all over the sheet, but not near the words: box = [x0, y0, x1, y1] to keep free. */
async function strew(c, W, H, box) {
  const names = ['marigold', 'rose', 'lotus', 'olive', 'aster', 'bud', 'teal', 'saffron', 'forest', 'poppy', 'indigo', 'plum'],
    step = Math.sqrt(W * H) / 7.2,
    dy = step * 0.86;
  let n = 0;
  for (let j = -1; j * dy < H + step; j++)
    for (let i = -1; i * step < W + step; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * step + (pick(n, 1) - 0.5) * step * 0.2,
        y = j * dy + (pick(n, 2) - 0.5) * step * 0.2,
        name = names[(i * 5 + j * 7 + 600) % names.length],
        leaf = /olive|teal|forest|indigo|plum|bud/.test(name),
        size = step * (leaf ? 0.34 : 0.44);
      n++;
      if (box && x > box[0] - size && x < box[2] + size && y > box[1] - size && y < box[3] + size) continue;
      await put(c, name, x, y, size, (pick(n, 3) - 0.5) * (leaf ? 6.2 : 1));
    }
}

// ---- what is on the sheet ----
/** Lines of the text, broken where they become too long for the shape of the sheet. */
function broken(text, ratio, c) {
  const wide = t => c.measureText(t).width / 100;
  let best = null;
  const words = text.trim().split(/\s+/),
    given = text
      .trim()
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);
  const size = lines => Math.min(ratio / Math.max(...lines.map(wide)), 1 / (lines.length * 1.02));
  if (given.length > 1) return given;
  // every way to break it into 1 to 4 lines: the one with the largest letters
  const go = (left, lines) => {
    if (!left.length) {
      const s = size(lines);
      if (!best || s > best[0]) best = [s, lines];
      return;
    }
    if (lines.length === 4) return;
    for (let i = 1; i <= left.length; i++)
      if (i === left.length || lines.length < 3) go(left.slice(i), [...lines, left.slice(0, i).join(' ')]);
  };
  go(words, []);
  return best[1];
}
const FACES = {
  cloth: '800 100px "Baloo 2", "Noto Sans", system-ui, sans-serif',
  plain: '400 100px Gotu, "Noto Sans", system-ui, sans-serif',
};
/** The words as a sheet of grey: how much of each pixel is letter. */
async function letters(W, H, flowers) {
  const text = state.text.trim() || $('text').placeholder,
    FACE = FACES[state.letters],
    c = new OffscreenCanvas(8, 8).getContext('2d');
  await document.fonts.load(FACE, text);
  c.font = FACE;
  const plain = state.letters === 'plain',
    // how much of the sheet the words may take: less where flowers stand in the corners
    room =
      flowers === 'corners'
        ? W > H
          ? [W * 0.6, H * (plain ? 0.3 : 0.36)]
          : [W * (plain ? 0.68 : 0.8), H * (W / H > 0.9 ? 0.27 : 0.3)]
        : [W * (plain ? 0.68 : 0.84), H * (plain ? 0.4 : 0.6)],
    lines = broken(text, room[0] / room[1], c),
    lead = plain ? 1.16 : 0.98,
    seen = lines.map(l => c.measureText(l)),
    wide = Math.max(...seen.map(m => m.actualBoundingBoxRight + m.actualBoundingBoxLeft)) / 100,
    top = seen[0].actualBoundingBoxAscent / 100,
    foot = seen.at(-1).actualBoundingBoxDescent / 100,
    high = top + foot + (lines.length - 1) * lead,
    em = Math.min(room[0] / wide, room[1] / high, H * (plain ? 0.17 : 0.34)),
    // the letters are worked out on a sheet of about this many pixels, and painted as sharply as needed
    k = Math.min(1, 1500 / (wide * em)),
    pad = 6;
  if (plain) {
    const baseline = (H - high * em) / 2 + top * em;
    return { w: wide * em, h: high * em, k: 1, write: o => ((o.font = FACE.replace('100px', em + 'px')), (o.textAlign = 'center'), (o.fillStyle = '#1d1a24'), lines.forEach((l, i) => o.fillText(l, W / 2, baseline + i * lead * em))) }; // prettier-ignore
  }
  const w = Math.ceil(wide * em * k) + 2 * pad,
    h = Math.ceil(high * em * k) + 2 * pad,
    m = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  m.font = FACE.replace('100px', em * k + 'px');
  m.textAlign = 'center';
  lines.forEach((l, i) => m.fillText(l, w / 2, pad + (top + i * lead) * em * k));
  const grey = m.getImageData(0, 0, w, h).data,
    mask = new Uint8Array(w * h).map((_, i) => grey[4 * i + 3]);
  return { mask, w, h, k: 1 / k, em: em * k };
}
/** Draws the sheet W pixels wide. */
async function compose(W, H, q = 1) {
  const c = new OffscreenCanvas(W, H),
    o = c.getContext('2d'),
    { art: id, start, way } = state,
    t = (state.scale / 100) ** 1.2;
  let more = null;
  o.fillStyle = '#fff';
  o.fillRect(0, 0, W, H);
  if (state.kind === 'words') {
    const { mask, w, h, k, em, write } = await letters(W, H, state.flowers),
      size = em * (0.05 + 0.15 * t);
    if (!write) more = await ask({ kind: 'words', id, way, start, mask, w, h, k, size }, [mask.buffer]);
    const [x, y] = [(W - w * k) / 2, (H - h * k) / 2];
    if (state.flowers === 'corners') {
      const s = W > H ? Math.min(W * 0.4, H * 0.72) : Math.min(W * 0.66, H * 0.36);
      await spray(o, SPRAYS.first, 0, 0, s);
      await spray(o, SPRAYS.second, W - s, H - s, s);
    } else if (state.flowers === 'strewn') await strew(o, W, H, [x, y, x + w * k, y + h * k]);
    if (write) write(o);
    else o.drawImage(more.bitmap, Math.round(x), Math.round(y));
  } else if (state.kind === 'pattern') {
    more = await ask({
      kind: 'pattern',
      id,
      way,
      start,
      W,
      H,
      size: Math.sqrt(W * H) * (0.045 + 0.2 * t),
      rows: state.layout === 'rows',
    });
    o.drawImage(more.bitmap, 0, 0);
  } else {
    more = await picture(W, H);
    o.drawImage(more.bitmap, 0, 0);
  }
  more?.bitmap.close();
  return { canvas: c, ...(more || { ways: drawn?.ways, sets: drawn?.sets }) };
}

// ---- a picture at any place. It knows the shapes itself, to find its way ----
let made = {},
  spot = null; // {place, T} for a sheet 1000 pixels high
async function ground() {
  const key = state.art + state.start;
  if (made.key !== key) {
    const data = JSON.parse(await HOST.shapes(state.art)),
      art = ARTS.find(a => a.id === state.art),
      w = world(dress(data, art.style || 'painted', state.start));
    made = { key, w, way: traveller(w), sets: data.sets, art: state.art };
  }
  return made;
}
/** To the start of an art form, or for a seed above 1 to some place a way inside. */
async function begin() {
  const { w, way } = await ground(),
    [W, H] = FORMATS[state.format],
    R = (1000 * W) / H,
    { out } = w.S[w.whole.id],
    xs = out.map(p => p[0]),
    ys = out.map(p => p[1]),
    [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
    s = Math.min((R * 0.92) / (r - l), 860 / (t - b)),
    box = { x: 0, y: 0, w: R, h: 1000 };
  let [p, T] = way.enclosing(way.first(), { x: (-s * (l + r)) / 2, y: (-s * (b + t)) / 2, s, a: 0, m: 1 }, box);
  spot = { place: p, T };
  // every seed makes a dozen dives of its own. The best place is one where things stand upright and where there is a lot to see
  const look = new OffscreenCanvas(150, 150).getContext('2d', { willReadFrequently: true }),
    brush = painter(w);
  let most = -1;
  for (let n = 0; state.seed > 1 && n < 12; n++) {
    let [q, U] = [p, T];
    const d = way.diver(q, U, state.seed * 16 + n);
    for (let i = 0; i < 8 + pick(state.seed, n) * 40; i++) {
      const [x, y] = d.goal(q, U),
        f = 1.12;
      U = { ...U, x: x * 0.97 + (U.x - x) * f, y: y * 0.97 + (U.y - y) * f, s: U.s * f };
      [q, U] = way.enclosing(q, U, box);
    }
    brush(look, { id: q.id, look: q.look, T: U, e: way.height(q), left: -500, top: 500, k: 0.15, W: 150, H: 150, small: 2 });
    const d4 = look.getImageData(0, 0, 150, 150).data;
    let busy = 0; // how much changes from one pixel to the next
    for (let i = 4; i < d4.length; i += 4)
      busy += Math.abs(d4[i] - d4[i - 4]) + Math.abs(d4[i + 1] - d4[i - 3]) + Math.abs(d4[i + 2] - d4[i - 2]) > 40;
    const good = busy * (Math.cos(U.a) > 0.93 ? 1 : 0.3);
    if (good > most) (most = good), (spot = { place: q, T: U });
  }
}
async function picture(W, H) {
  const { way, w, sets } = await ground();
  if (!spot) await begin();
  const k = H / 1000,
    art = ARTS.find(a => a.id === state.art),
    [p, T] = way.enclosing(spot.place, spot.T, { x: 0, y: 0, w: W / k, h: 1000 }),
    c = new OffscreenCanvas(W, H);
  painter(w)(c.getContext('2d', { willReadFrequently: true, alpha: false }), {
    id: p.id,
    look: p.look,
    T,
    e: way.height(p),
    left: -W / k / 2,
    top: 500,
    k,
    W,
    H,
    small: live ? 2.6 : 1.8,
  });
  return { bitmap: c.transferToImageBitmap(), ways: 1, sets };
}
let live = false;
function moved(f, x, y, dx = 0, dy = 0) {
  if (!spot) return;
  const { way } = made,
    [W, H] = FORMATS[state.format];
  if (f > 1) [x, y] = ((a, b) => (Math.hypot(a - x, b - y) < 300 ? [a, b] : [x, y]))(...way.footing(spot.place, spot.T, x, y));
  const T = { ...spot.T, x: x + (spot.T.x - x) * f + dx, y: y + (spot.T.y - y) * f + dy, s: spot.T.s * f },
    [place, U] = way.enclosing(spot.place, T, { x: 0, y: 0, w: (1000 * W) / H, h: 1000 });
  spot = { place, T: U };
  live = true;
  clearTimeout(rest);
  rest = setTimeout(() => ((live = false), again()), 160);
  again();
}
let rest = 0;
const at = e => {
  const r = view.getBoundingClientRect();
  return [((e.clientX - r.left - r.width / 2) * 1000) / r.height, ((r.top + r.height / 2 - e.clientY) * 1000) / r.height];
};
const down = new Map();
view.addEventListener(
  'pointerdown',
  e => state.kind === 'picture' && (view.setPointerCapture(e.pointerId), down.set(e.pointerId, at(e))),
);
view.addEventListener('pointermove', e => {
  const p = down.get(e.pointerId);
  if (!p) return;
  const [x, y] = at(e),
    other = [...down].find(([id]) => id !== e.pointerId)?.[1],
    f = other ? clamp(Math.hypot(x - other[0], y - other[1]) / (Math.hypot(p[0] - other[0], p[1] - other[1]) || 1), 0.5, 2) : 1;
  moved(f, ...(other ? [(x + other[0]) / 2, (y + other[1]) / 2] : [0, 0]), (x - p[0]) / down.size, (y - p[1]) / down.size);
  down.set(e.pointerId, [x, y]);
});
for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, e => down.delete(e.pointerId));
view.addEventListener(
  'wheel',
  e => {
    if (state.kind !== 'picture') return;
    e.preventDefault();
    moved(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1), -160, 160) * (e.ctrlKey ? 0.01 : 0.0025)), ...at(e));
  },
  { passive: false },
);

// ---- drawing it on the screen ----
let want = 0,
  busy = false,
  drawn = null;
/** Draws anew. Only the last of many changes counts. */
async function again() {
  const mine = ++want;
  if (busy) return;
  busy = true;
  $('sheet').classList.toggle('late', state.kind !== 'picture' && !!drawn);
  const slow = setTimeout(() => say('Drawing'), 900);
  let n = mine;
  try {
    do {
      n = want;
      const [W, H] = FORMATS[state.format],
        r = $('sheet').getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio || 1) * (live ? 0.6 : 1),
        w = Math.max(40, Math.round(Math.min(W, r.width * d))),
        made = await compose(w, Math.round((w * H) / W));
      if (n !== want && !live) continue;
      view.width = made.canvas.width;
      view.height = made.canvas.height;
      g.drawImage(made.canvas, 0, 0);
      drawn = { ...made, canvas: null, at: n };
      say();
    } while (n !== want);
  } catch (e) {
    console.error(e);
    say('This did not load. Please try again.');
  }
  clearTimeout(slow);
  busy = false;
  $('sheet').classList.remove('late');
  if (n !== want) again();
}
/** As large as the desk allows. */
function fit() {
  const [W, H] = FORMATS[state.format],
    desk = document.querySelector('.desk'),
    css = getComputedStyle(desk),
    w = desk.clientWidth - 2 * parseFloat(css.paddingLeft),
    h = desk.clientHeight - 2 * parseFloat(css.paddingTop),
    k = Math.min(w / W, h / H);
  $('sheet').style.width = Math.round(W * k) + 'px';
  $('sheet').style.height = Math.round(H * k) + 'px';
}
addEventListener('resize', () => (fit(), again()));

// ---- controls ----
function mark() {
  for (const b of document.querySelectorAll('[role=radio]')) {
    const on = b.dataset.v === state[b.parentElement.dataset.sets || b.parentElement.id];
    b.setAttribute('aria-checked', on);
    b.tabIndex = on ? 0 : -1;
  }
  const plain = state.kind === 'words' && state.letters === 'plain';
  for (const b of document.querySelectorAll('[data-for]'))
    b.hidden = !b.dataset.for
      .split(' ')
      .some(w => w === state.kind || (w === 'cloth' && !plain) || (w === 'scale' && !plain && state.kind !== 'picture'));
  const art = ARTS.find(a => a.id === state.art);
  $('named').textContent = `${art.name}, ${art.place}`;
  view.classList.toggle('live', state.kind === 'picture');
  try {
    history.replaceState(null, '', '#' + new URLSearchParams(Object.entries({ make: state.kind, art: state.art, colours: state.start, shapes: state.way, size: state.format, ...(state.kind === 'words' ? { text: state.text, letters: state.letters, flowers: state.flowers, scale: state.scale } : state.kind === 'pattern' ? { layout: state.layout, scale: state.scale } : { place: state.seed }) }))); // prettier-ignore
  } catch {}
}
function set(change) {
  const was = { ...state };
  Object.assign(state, change);
  if (state.art !== was.art) Object.assign(state, { start: 0, way: 0 }, state.kind === 'picture' ? { seed: 1 } : {});
  if (state.art !== was.art || state.start !== was.start || state.format !== was.format || state.seed !== was.seed) spot = null;
  mark();
  fit();
  again();
}
$('arts').dataset.sets = 'art';
for (const group of document.querySelectorAll('[role=radiogroup]')) {
  const key = group.dataset.sets || group.id;
  group.addEventListener('click', e => {
    const b = e.target.closest('[role=radio]');
    if (b && state[key] !== b.dataset.v) set({ [key]: b.dataset.v });
  });
  group.addEventListener('keydown', e => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key],
      all = [...group.children];
    if (!by) return;
    e.preventDefault();
    const next = all[(all.indexOf(document.activeElement) + by + all.length) % all.length];
    set({ [key]: next.dataset.v });
    next.focus();
  });
}
let typing = 0;
$('text').addEventListener('input', () => {
  state.text = $('text').value;
  clearTimeout(typing);
  typing = setTimeout(() => set({}), 260);
});
$('scale').addEventListener('input', () => {
  state.scale = +$('scale').value;
  clearTimeout(typing);
  typing = setTimeout(() => set({}), 120);
});
$('colours').onclick = () => set({ start: (state.start + 1) % (drawn?.sets || 3) });
$('shapes').onclick = () => set({ way: (state.way + 1) % (drawn?.ways || 12) });
$('place').onclick = () => set({ seed: state.seed + 1 });
function keep(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
async function save(draw, name) {
  const b = $('save');
  b.disabled = true;
  b.textContent = 'Drawing';
  try {
    keep(await (await draw()).convertToBlob({ type: 'image/png' }), name);
    say();
  } catch (e) {
    console.error(e);
    say('This could not be saved. Please try again.');
  }
  b.disabled = false;
  b.textContent = 'Download';
}
const called = end => `endless ${state.art} ${end}.png`;
$('save').onclick = () => save(async () => (await compose(...FORMATS[state.format])).canvas, called(state.kind));
$('tile').onclick = () =>
  save(async () => {
    const [W, H] = FORMATS[state.format],
      t = (state.scale / 100) ** 1.2,
      { bitmap } = await ask({
        kind: 'pattern',
        id: state.art,
        way: state.way,
        start: state.start,
        W,
        H,
        size: Math.sqrt(W * H) * (0.045 + 0.2 * t),
        rows: state.layout === 'rows',
        tile: true,
      }),
      c = new OffscreenCanvas(bitmap.width, bitmap.height);
    c.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();
    return c;
  }, called('repeat'));

// ---- from the address, so that what you made can be passed on ----
(() => {
  const q = new URLSearchParams(location.hash.slice(1)),
    take = (key, name, good) =>
      q.has(name) && good(q.get(name)) && (state[key] = typeof state[key] === 'number' ? +q.get(name) : q.get(name)),
    whole = v => /^\d{1,4}$/.test(v);
  take('kind', 'make', v => ['words', 'pattern', 'picture'].includes(v));
  take('art', 'art', v => ARTS.some(a => a.id === v));
  take('format', 'size', v => v in FORMATS);
  take('flowers', 'flowers', v => ['corners', 'strewn', 'none'].includes(v));
  take('letters', 'letters', v => v in FACES);
  take('layout', 'layout', v => ['strewn', 'rows'].includes(v));
  take('start', 'colours', whole);
  take('way', 'shapes', whole);
  take('scale', 'scale', v => whole(v) && +v <= 100);
  take('seed', 'place', whole);
  state.text = (q.get('text') || '').slice(0, 60);
  $('text').value = state.text;
  $('scale').value = state.scale;
})();
set({});
window.studio = {
  state,
  get done() {
    return !busy && drawn?.at === want;
  },
  get drawn() {
    return drawn;
  },
};
