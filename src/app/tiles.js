/*
 * Tiles: like a map app. The view is covered with small squares. Background workers paint them, nearest the middle
 * first, and the page only slides and scales the finished ones. That is what keeps movement smooth.
 */
// ---- Tiles: small painted squares, made by workers, cached here ----
/**
 * tiles = finished squares by key   busy = squares being painted   queue = squares wanted, best first
 * free, workers = idle and all workers   pxOf = tile side in pixels for the three steps   limit = most tiles kept
 * epoch = goes up when everything is thrown away, so late results are ignored
 * warm, done = patch designs handed out / finished   local = painter used when workers are unavailable
 */
const tiles = new Map(),
  busy = new Map();
let queue = [],
  free = [],
  workers = [],
  pxOf = [],
  limit = 90,
  epoch = 0,
  warm = 0,
  done = 0,
  local = null;
/** The tiles covering the view at whole zoom step z (relative to the camera's world), plus margin extra around it. */
function cover(z, margin = 0) {
  const p = { x: cam.x, y: cam.y };
  let N = cam.N,
    u = unit();
  while (z < 0) {
    if (!N.up) return [];
    toUp(p, N.ln);
    u *= N.ln.S;
    z += N.ln.dz;
    N = N.up;
  }
  const t = T(z),
    hw = W / 2 / u + margin * t,
    hh = H / 2 / u + margin * t,
    out = [];
  for (let j = Math.floor((p.y - hh) / t); j * t < p.y + hh; j++)
    for (let i = Math.floor((p.x - hw) / t); i * t < p.x + hw; i++) {
      const r = address(N, z, i, j),
        x0 = (i * t - p.x) * u + W / 2,
        y0 = (j * t - p.y) * u + H / 2,
        q = t * u;
      out.push({
        key: r.key,
        r,
        m: r.z % 3,
        x0,
        y0,
        x1: x0 + q,
        y1: y0 + q,
        far: Math.hypot(x0 + q / 2 - W / 2, y0 + q / 2 - H / 2),
      });
    }
  return out;
}
/** What a worker needs to paint tile t. */
const job = t => ({
  epoch,
  key: t.key,
  W: spec(t.r.N),
  x: t.r.i * t.r.t,
  y: t.r.j * t.r.t,
  size: t.r.t,
  px: pxOf[t.m],
  dpr,
  draft: warm < DESIGNS && !local,
});
/** Finished tiles waiting to be uploaded, at most 3 a frame, so uploads never cause a stutter. */
const inbox = [];
/** Do we have a tile good enough to keep? Drafts stop counting once all patch designs are ready. */
const have = k => {
  const t = tiles.get(k);
  return t && !(t.draft && done >= DESIGNS);
};
/** File a finished tile, dropping the least recently used ones over the limit. */
function store(key, img, draft) {
  if (Screen.down) {
    img.close && img.close();
    return;
  }
  const old = tiles.get(key);
  tiles.set(key, { t: Screen.load(img), born: old ? old.born : performance.now(), used: now, draft });
  if (old) Screen.drop(old.t);
  if (tiles.size > limit) {
    const old = [...tiles].sort((a, b) => a[1].used - b[1].used);
    for (const [k, v] of old.slice(0, tiles.size - limit)) {
      Screen.drop(v.t);
      tiles.delete(k);
    }
  }
  dirty = true;
}
/** Hand work to idle workers: wanted tiles first, otherwise prepare patch designs for later. */
function dispatch() {
  while (free.length) {
    let t;
    while ((t = queue.shift()) && (have(t.key) || busy.has(t.key)));
    const w = free.pop();
    if (t) {
      busy.set(t.key, 1);
      w.postMessage(job(t));
    } else if (warm < DESIGNS) {
      w.postMessage({ warm: [warm, (warm = Math.min(DESIGNS, warm + 6))] });
    } else {
      free.push(w);
      return;
    }
  }
}
/**
 * Start 2 or 3 workers from the text of the engine script, so the page needs no other file.
 * Messages: {warm: [from, to]} -> {share: designs}, relayed to the other workers. Anything else is a tile job.
 */
function startWorkers() {
  try {
    if (typeof OffscreenCanvas === 'undefined') throw 0;
    const src =
      $('engine').textContent +
      `\nonmessage = e => { const m = e.data; if (m.share) { m.share.forEach(importDesign); return; }
    if (m.warm) { const out = []; for (let n = m.warm[0]; n < m.warm[1]; n++) out.push(exportDesign(n)); postMessage({ share: out }); return; }
    const c = renderTile(m.W, m.x, m.y, m.size, m.px, m.dpr, m.draft), img = c.transferToImageBitmap(); postMessage({ epoch: m.epoch, key: m.key, img, draft: m.draft }, [img]); };`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })),
      n = clamp((navigator.hardwareConcurrency || 4) - 1, 2, 3);
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      workers.push(w);
      free.push(w);
      w.onerror = fallback;
      w.onmessage = e => {
        const m = e.data;
        free.push(w);
        if (m.share) {
          for (const o of workers) if (o !== w) o.postMessage(m);
          m.share.forEach(importDesign);
          done += m.share.length;
          if (done >= DESIGNS) dirty = true;
        } else {
          if (m.epoch === epoch) inbox.push(m);
          else m.img.close();
        }
        dispatch();
      };
    }
  } catch {
    fallback();
  }
}
/** No workers? Paint on the page itself, one tile a frame. Slower, but it works. */
function fallback() {
  if (local) return;
  workers.forEach(w => w.terminate());
  workers = [];
  free = [];
  busy.clear();
  local = () => {
    let t;
    while ((t = queue.shift()) && tiles.has(t.key));
    if (t) {
      const j = job(t);
      store(t.key, renderTile(j.W, j.x, j.y, j.size, j.px, j.dpr));
    }
  };
  dirty = true;
}
