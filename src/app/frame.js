/*
 * Frame: composes one picture from the tiles we have, and decides which to ask for next.
 */
// ---- Drawing a frame ----
/**
 * dirty = something changed, draw again   snap, snapT = cover shown while a new world is painted, and since when
 * lastZ, dirZ = last zoom, and whether we are going in (1) or out (-1)   lag = tiles are late   pace = dive speed, 0.3..1
 */
let dirty = true,
  snap = null,
  snapT = 0,
  lastZ = 0,
  dirZ = 0,
  lag = false,
  pace = 1;
/** Blend between two zoom steps. Only sharpness changes here, never the picture. */
const fadeOf = f => ease(0.3, 0.62, f);
/**
 * Draw a list of tiles. New ones fade in over 220 ms.
 * @returns true if all were there and fully shown
 */
function layer(list, alpha) {
  let full = true;
  for (const t of list) {
    const c = tiles.get(t.key);
    if (!c) {
      full = false;
      continue;
    }
    c.used = now;
    const k = clamp((now - c.born) / 220, 0, 1);
    if (k < 1) {
      full = false;
      dirty = true;
    }
    const x0 = Math.round(t.x0 * dpr),
      y0 = Math.round(t.y0 * dpr),
      x1 = Math.round(t.x1 * dpr),
      y1 = Math.round(t.y1 * dpr);
    Screen.draw(c.t, x0, y0, x1, y1, alpha * k);
  }
  return full;
}
/** Are all these tiles there and fully faded in? */
const ready = list =>
  list.every(t => {
    const c = tiles.get(t.key);
    return c && now - c.born > 220;
  });
/**
 * Draw one frame. Two zoom steps are involved: the step below the current zoom (enlarged) and the one above (shrunk).
 * They blend as you pass between them. Both show the same picture, so only sharpness changes. While tiles are missing,
 * coarser and finer ones we happen to have are laid underneath.
 */
function frame() {
  look();
  const z = Math.floor(cam.z),
    f = cam.z - z,
    fade = fadeOf(f),
    low = cover(z),
    high = f > 0.12 ? cover(z + 1) : [],
    lowDone = ready(low),
    highDone = high.length && ready(high);
  Screen.begin(
    cam.N.ground ||
      plainAt(cam.N.up, (cam.x - cam.N.ln.s[0]) / DUST + cam.N.ln.b[0], (cam.y - cam.N.ln.s[1]) / DUST + cam.N.ln.b[1]) ||
      '#f5e4c0',
  );
  lag = fade > 0.5 ? !highDone : !lowDone;
  if (!(fade === 1 && highDone) && !lowDone) {
    for (let i = 6; i > 0; i--) layer(cover(z - i), 1);
    if (fade < 1) {
      layer(cover(z + 2), 1);
      layer(cover(z + 1), 1);
    }
  }
  if (!(fade === 1 && highDone)) layer(low, 1);
  if (fade > 0) layer(high, fade);
  // what to paint next, nearest the middle first
  const near = l => l.sort((a, b) => a.far - b.far),
    want = [];
  if (fade > 0.5) want.push(...near(high), ...near(low));
  else want.push(...near(low), ...(f > 0.2 ? near(high) : []));
  want.push(...cover(z - 3), ...(dirZ > 0 && f <= 0.2 ? near(cover(z + 1)) : []), ...near(cover(fade > 0.5 ? z + 1 : z, 1)));
  queue = want.filter(t => !have(t.key) && !busy.has(t.key));
  if (snap && (!lag || now - snapT > 5000)) {
    const s = snap;
    snap = null;
    s.style.opacity = 0;
    setTimeout(() => s.remove(), 750);
  }
}
