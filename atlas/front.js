// The front page: flowers that grow, a peacock that falls into itself as you scroll, the map, and the nineteen pictures.
// Without this script everything is there and every link works; it only moves things.
const $ = id => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = t => t * t * (3 - 2 * t),
  still = matchMedia('(prefers-reduced-motion: reduce)').matches,
  root = document.documentElement;

// an address of an art form, from before there was a front page
const old = () => ARTS[location.hash.slice(1).split('/')[0]] && location.replace('view' + location.hash);
old();
addEventListener('hashchange', old);

const lens = lensOf(HOST),
  H = () => innerHeight;

// ---- everything that follows the scroll ----
const sprays = [...document.querySelectorAll('.spray')].map(el => ({
    el,
    hero: !!el.closest('.hero'),
    box: el.parentElement,
    p: 0,
  })),
  inside = document.querySelector('.inside'),
  stage = document.querySelector('.stage'),
  lines = [...document.querySelectorAll('.line')].map(el => ({ el, at: +el.dataset.at, stays: 'stays' in el.dataset })),
  drifts = [...document.querySelectorAll('.drift')].map(el => ({
    el,
    x: +el.dataset.x,
    at: +el.dataset.at,
    z: +el.dataset.z,
    a: +el.dataset.a,
  })),
  cloths = [...document.querySelectorAll('.cloth')].map((el, i) => ({ el, i, x: +el.dataset.x, y: +el.dataset.y })),
  land = document.querySelector('.land'),
  sheets = [...document.querySelectorAll('.table a')].map((el, i) => ({ el, z: [170, 40, 250][i] })),
  tiles = [...document.querySelectorAll('.wall a')].map(el => ({
    el,
    pic: el.querySelector('.pic > span'),
    id: el.dataset.art,
    y: 0,
    near: 0,
  }));
let deep = null, // the peacock
  at = scrollY, // where the page is, smoothly
  mouse = [0, 0],
  sway = [0, 0],
  born = performance.now(),
  before = born;
if (!still)
  addEventListener(
    'pointermove',
    e => e.pointerType === 'mouse' && (mouse = [(e.clientX / innerWidth - 0.5) * -16, (e.clientY / H() - 0.5) * -12]),
    { passive: true },
  );

/** Each time the peacock fits exactly, it rests for a moment. */
const steps = v => {
  const n = Math.floor(v);
  return n + ease(clamp((v - n) * 1.25, 0, 1));
};
const DEPTH = 3;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp(now - before, 1, 60);
  before = now;
  const jump = Math.abs(scrollY - at) > H() * 2.5;
  at = jump || still ? scrollY : at + (scrollY - at) * (1 - Math.exp(-dt / 90));
  if (Math.abs(at - scrollY) < 0.05) at = scrollY;
  const lag = at - scrollY; // positions on the screen are taken from the browser, and then moved by this
  sway = sway.map((v, i) => v + (mouse[i] - v) * (1 - Math.exp(-dt / 260)));

  for (const s of sprays) {
    const b = s.box.getBoundingClientRect();
    if (b.bottom < -H() || b.top > H() * 1.6) continue;
    const grown = s.hero ? clamp((now - born) / 2600, 0, 1) : clamp((H() * 1.02 - b.top + lag) / (H() * 0.95), 0, 1);
    s.p = still ? 1 : s.hero ? 1 - (1 - grown) ** 2 : grown;
    s.el.style.setProperty('--p', (s.p * 1.2).toFixed(4)); // the last flowers need a little more to open all the way
    if (still) continue;
    s.el.style.setProperty('--mx', sway[0].toFixed(2));
    s.el.style.setProperty('--my', sway[1].toFixed(2));
    if (s.hero) s.el.style.setProperty('--s', (-at * 0.32).toFixed(1));
  }

  // the peacock
  const b = inside.getBoundingClientRect(),
    top = b.top - lag;
  if (top < H() * 1.6 && b.bottom > -H()) {
    deep ||= lens($('deep'), 'madhubani', ARTS.madhubani.it);
    const way = b.height - H(),
      q = way > 10 ? clamp(-top / way, 0, 1) : 0,
      come = clamp(1 - top / H(), 0, 1);
    if (!still) {
      deep.to(steps(q * DEPTH), dt);
      $('lens').style.transform =
        `translate(-50%, -50%) translateY(${((1 - come) * H() * 0.1).toFixed(1)}px) scale(${(0.8 + 0.2 * ease(come)).toFixed(4)})`;
      const narrow = innerWidth <= 860;
      for (const l of lines) {
        let d = (q - l.at) / (narrow ? 0.085 : 0.13); // 0 = in the middle of its time
        if (l.stays && d > 0) d = 0;
        if (l.at < 0.15 && d < 0 && !narrow) d = Math.min(0, d * 0.6);
        const away = Math.sign(d) * Math.max(0, Math.abs(d) - 0.35);
        l.el.style.transform = `translateY(calc(-50% - ${(away * (narrow ? 26 : H() * 0.2)).toFixed(1)}px))`;
        l.el.style.opacity = clamp(1 - (Math.abs(away) - 0.25) * (narrow ? 2.4 : 1.5), 0, 1).toFixed(3);
        l.el.style.visibility = Math.abs(away) > 1 ? 'hidden' : '';
      }
      for (const d of drifts) {
        const y = (d.at - q) * (way / H()) * d.z * H() + H() * 0.5;
        d.el.style.transform = `translate(-50%, -50%) translate(${(sway[0] * d.z).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(d.a + (q - d.at) * 110 * (d.a < 0 ? -1 : 1)).toFixed(2)}deg)`;
      }
    }
  }

  // the states come down onto the map, from the outside in and from north to south
  const m = land.getBoundingClientRect();
  if (!still && m.top < H() * 1.3 && m.bottom > -200) {
    const q = (H() * 0.98 - m.top + lag) / (H() * 0.82);
    for (const c of cloths) {
      const t = ease(clamp(q * 1.7 - 0.2 - c.y * 0.62, 0, 1)),
        away = 1 - t;
      c.el.style.transform = away
        ? `translate(${((c.x - 0.45) * away * 320).toFixed(1)}px, ${((-0.35 - c.y * 0.2) * away * 300).toFixed(1)}px) scale(${(1 + away * 0.5).toFixed(3)}) rotate(${((c.i % 2 ? 9 : -9) * away).toFixed(2)}deg)`
        : '';
      c.el.style.opacity = clamp(t * 2.2, 0, 1).toFixed(3);
    }
  }

  // the pictures hang at two depths
  const w = tiles[0].el.parentElement.getBoundingClientRect();
  if (!still && w.top < H() * 1.2 && w.bottom > -H() * 0.2) {
    const columns = +getComputedStyle(tiles[0].el.parentElement).getPropertyValue('--n');
    tiles.forEach((t, i) => {
      const shift = (i % columns) % 2 ? ((w.top + w.height / 2 - lag - H() / 2) / (w.height + H())) * 120 + 18 : 0;
      t.el.style.transform = shift ? `translateY(${shift.toFixed(1)}px)` : '';
    });
  }
  // three sheets, each at its own height above the table
  const o = sheets[0].el.parentElement.getBoundingClientRect();
  if (!still && o.top < H() * 1.3 && o.bottom > -200)
    for (const s of sheets)
      s.el.style.setProperty('--y', (((o.top + o.height / 2 - lag - H() / 2) / H()) * s.z).toFixed(1) + 'px');
  fall?.step(dt);
}

// ---- a picture falls into itself while you rest on it ----
let fall = null;
function falling(t) {
  if (fall?.t === t) return;
  fall?.end();
  fall = null;
  if (!t || still) return;
  const canvas = document.createElement('canvas'),
    it = ARTS[t.id].it,
    me = (fall = {
      t,
      u: 0,
      pace: 0,
      step(dt) {
        if (me.glass.pictures) me.pace += (1 - me.pace) * (1 - Math.exp(-dt / 700));
        me.u += (me.pace * dt * 0.00055) / -Math.log2(it.inner[2]); // just over half a doubling in a second
        me.glass.to(me.u, dt);
        if (me.u > it.period) (me.u -= it.period), me.glass.back(it.period);
      },
      end() {
        me.glass.end();
        canvas.remove();
      },
    });
  canvas.setAttribute('aria-hidden', 'true');
  t.pic.append(canvas);
  me.glass = lens(canvas, t.id, it);
}
let soon = 0,
  over = null; // Safari may say a second time, and late, that the picture before was left
for (const t of tiles) {
  t.el.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    over = t;
    clearTimeout(soon);
    soon = setTimeout(falling, 90, t);
  });
  t.el.addEventListener('pointerleave', () => {
    if (over !== t) return;
    over = null;
    clearTimeout(soon);
    falling(null);
  });
}

// ---- the map ----
const told = $('told'),
  states = [...document.querySelectorAll('.over path')];
let chosen = null, // the state that was clicked
  shown;
const count = n => ['', 'one', 'two', 'three', 'four', 'five', 'six'][n] || n,
  touch = matchMedia('(hover: none)').matches;
function tell(name) {
  if (name === shown) return;
  shown = name;
  for (const c of cloths) c.el.classList.toggle('up', c.el.dataset.state === name);
  if (!name) {
    told.innerHTML = `<h2>Where it comes from</h2><p>${MAP.text} ${touch ? 'Touch' : 'Rest on'} a state to see what is made there.</p>`;
    return;
  }
  const arts = MAP.states[name];
  told.innerHTML = `<h2>${name}</h2><ul class="${arts.length > 3 ? 'few' : ''}">${arts
    .map(
      id =>
        `<li><a href="view#${id}" data-art="${id}"><img alt="" src="${ARTS[id].whole}"><div><b>${ARTS[id].name}</b><span>${ARTS[id].place}. ${ARTS[id].holds}</span></div></a></li>`,
    )
    .join('')}</ul>`;
  for (const a of told.querySelectorAll('a'))
    for (const type of ['pointerenter', 'focus']) a.addEventListener(type, () => wear(name, a.dataset.art));
}
/** Print a state with another of its art forms. */
function wear(name, art) {
  const { el } = cloths.find(c => c.el.dataset.state === name);
  let img = el.querySelector(`[data-art=${art}]`);
  if (!img) {
    img = Object.assign(new Image(), { alt: '', src: ARTS[art].cloth });
    img.dataset.art = art;
    el.append(img);
    return void img.decode().finally(() => wear(name, art));
  }
  for (const i of el.children) i.classList.toggle('on', i === img);
}
let rest = 0;
for (const p of states) {
  const name = p.dataset.state;
  p.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse' || chosen) return;
    clearTimeout(rest);
    rest = setTimeout(tell, shown ? 110 : 0, name); // on the way to the list you cross other states
  });
  p.addEventListener('pointerleave', () => clearTimeout(rest));
  const pick = () => {
    clearTimeout(rest);
    const arts = MAP.states[name];
    if (arts.length === 1 && !touch && shown === name) return void (location.href = 'view#' + arts[0]);
    chosen = name;
    tell(name);
    if (innerWidth <= 860 && told.getBoundingClientRect().top > H() * 0.72) told.scrollIntoView({ block: 'center' });
  };
  p.addEventListener('click', pick);
  p.addEventListener(
    'keydown',
    e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(), told.querySelector('a')?.focus()),
  );
  p.addEventListener('focus', () => p.matches(':focus-visible') && ((chosen = null), tell(name)));
}
document.addEventListener('click', e => {
  if (!e.target.closest('.over path, .told')) (chosen = null), tell(null);
});
tell(null);

/** The peacock gets a whole, even number of pixels each way, so that it is not blurred by lying between them. */
function even() {
  const e = $('lens'),
    { w, h } = ARTS.madhubani.it;
  e.style.width = e.style.height = '';
  const W = 2 * Math.round(e.offsetWidth / 2);
  e.style.width = W + 'px';
  e.style.height = 2 * Math.round((W * h) / w / 2) + 'px';
}
even();
addEventListener('resize', even);

document.body.classList.add('on');
requestAnimationFrame(frame);
// the live view is next: have it ready
addEventListener('load', () =>
  setTimeout(() => document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: 'view' })), 1500),
);
window.front = {
  get deep() {
    return deep;
  },
  get fall() {
    return fall;
  },
  get at() {
    return at;
  },
};
