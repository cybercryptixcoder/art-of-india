/*
 * Paint: turns a world into pixels, one square tile at a time. Runs in the workers.
 *
 * Figures larger than 180 pixels per unit are drawn from their real curves. Smaller ones are stamped from "sprites":
 * copies drawn once and reused.
 */
// ---- Sprites: small copies, drawn once and reused. The cache is capped, oldest out first. ----
const sprites = new Map();
let spritePx = 0;
/** Get a small ready-made picture, painting it with paint() the first time. mip = pixels per unit. */
function sprite(key, w, h, mip, paint) {
  let s = sprites.get(key);
  if (s) return s;
  const pad = 0.08,
    c = mk(Math.ceil((w + 2 * pad) * mip), Math.ceil((h + 2 * pad) * mip)),
    g = pen(c);
  g.scale(mip, mip);
  g.translate(pad, pad);
  paint(g);
  s = { c, pad, W: c.width / mip, H: c.height / mip };
  sprites.set(key, s);
  spritePx += c.width * c.height;
  while (spritePx > 1.1e7) {
    const [k, v] = sprites.entries().next().value;
    sprites.delete(k);
    spritePx -= v.c.width * v.c.height;
  }
  return s;
}
/** Sprite sizes. The next size up is used and shrunk, so sprites are never blown up beyond 180 pixels per unit. */
const mipFor = px => (px <= 12 ? 12 : px <= 24 ? 24 : px <= 48 ? 48 : px <= 96 ? 96 : 180);
/** Marker colour for 'this is a window, not plain ground'. No palette may use it. */
const HOLE = '#010203';
let finest = 2; // smallest inner world worth painting, in pixels per unit (raised for quick first drafts)
/** Limit to 0..1. */
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
/**
 * Paint world W. This calls itself for the world inside every window, and for dust, until things are too small to see.
 * @param g canvas context
 * @param W world spec
 * @param u scale: pixels per unit of W
 * @param px,py pixel position of W's point 0,0. Point x lands on pixel px + x * u.
 * @param view [x0, y0, x1, y1] the part of W that is needed
 * @param dpr screen pixels per CSS pixel, so 'too small to see' means the same on every screen
 * @param win test (x, y) -> inside the parent's window? null when there is no parent to clip to
 * @param bare true = only W's own flat shapes, windows filled with HOLE, no child worlds. Used to find plain areas.
 * @param al opacity. Tiny detail fades in between 2 and 5.5 pixels per unit as it grows out of a speck.
 */
function paint(g, W, u, px, py, view, dpr, win, bare, al = 1) {
  // Nothing of this world is in view: the tile only grazes the edge of the figure around it. Without this line the dust
  // probe below asks for a canvas of negative size, which throws, which stops the workers.
  if (view[2] <= view[0] || view[3] <= view[1]) return;
  g.globalAlpha = al;
  const [vx0, vy0, vx1, vy1] = view,
    big = u > 180,
    mip = mipFor(u),
    b = new Brush(g);
  const look = W.dust ? probe(W.dust.up, W.dust, view) : null,
    groundAt = look ? look.at : () => W.ground;
  const at = (x, y, s = 1) => g.setTransform(s * u, 0, 0, u, px + x * u, py + y * u);
  eachPatch(W, vx0, vy0, vx1, vy1, (P, X, Y, h, bx, by, sp) => {
    const cs = h % 6,
      F = P.fill;
    for (let n = 0; n < F.length; n += 6) {
      const x = X + F[n],
        y = Y + F[n + 1],
        ri = F[n + 3],
        R = RADII[ri],
        v = mip > 24 ? F[n + 4] : F[n + 4] % 6,
        e = R * 1.7;
      if (R * u < 1) break;
      if (x + e < vx0 || x - e > vx1 || y + e < vy0 || y - e > vy1 || (win && !win(x, y))) continue;
      const gd = groundAt(x - R, y - R, 2 * R, 2 * R);
      if (!gd) continue;
      const day = dayOf(gd),
        ci = (F[n + 5] + cs) % 6,
        c = ART.themes[day].sets[ci];
      if (big) {
        at(x, y);
        ART.filler(b, 0, 0, R, rng(hash(v, ri, 9)), c);
      } else {
        const q = R * 3.4,
          s = sprite('f' + day + ri + '.' + v + '.' + ci + '.' + mip, q, q, mip, z => {
            z.translate(q / 2, q / 2);
            ART.filler(new Brush(z), 0, 0, R, rng(hash(v, ri, 9)), c);
          });
        at(x - q / 2 - s.pad, y - q / 2 - s.pad);
        g.drawImage(s.c, 0, 0, s.W, s.H);
      }
    }
    P.items.forEach((o, i) => {
      const x = X + o.x,
        y = Y + o.y;
      if (x + o.w + 0.08 < vx0 || x - 0.08 > vx1 || y + o.h + 0.08 < vy0 || y - 0.08 > vy1) return;
      if (win) {
        let on = 0;
        for (let a = 0; a <= 4 && !on; a++)
          for (let d = 0; d <= 4; d++)
            if (win(x + (o.w * a) / 4, y + (o.h * d) / 4)) {
              on = 1;
              break;
            }
        if (!on) return;
      }
      const gd = groundAt(x, y, o.w, o.h);
      if (!gd) return;
      const own = sp && sp.i === i,
        day = dayOf(gd),
        ci = own ? sp.ci : setOf(gd, o.col + cs),
        c = ART.themes[day].sets[ci],
        M = o.meta,
        vv = big || mip > 24 ? o.v : o.v % 2;
      const place = () => (o.flip ? at(x + o.w, y, -1) : at(x, y));
      place();
      let top = null,
        belly = M.belly,
        rim = null;
      if (big) {
        const m = ART.figs[o.k].draw(g, o.w, o.h, rng(hash(o.v, 3)), c);
        top = m.top;
        belly = m.belly;
        rim = m.rim;
        if (!bare) shut(b, g, belly, rim, c, top, 1);
      } else {
        const id = o.k + day + o.w + o.h + vv + '.' + ci + '.' + mip,
          s = sprite(id, o.w, o.h, mip, z => {
            const m = ART.figs[o.k].draw(z, o.w, o.h, rng(hash(vv, 3)), c);
            shut(new Brush(z), z, m.belly, m.rim, c, m.top && (() => m.top(z)), 1);
          });
        g.drawImage(s.c, -s.pad, -s.pad, s.W, s.H);
        if (M.top)
          top = () => {
            const t = sprite('t' + id, o.w, o.h, mip, z =>
              ART.figs[o.k].draw(pen(mk(1, 1)), o.w, o.h, rng(hash(vv, 3)), c).top(z),
            );
            g.drawImage(t.c, -t.pad, -t.pad, t.W, t.H);
          };
      }
      if (!belly.length) return;
      const S = own ? sp.S : RATIO;
      if (bare) {
        g.fillStyle = HOLE;
        for (const p of belly) g.fill(p.p || p);
        if (top) top();
        return;
      }
      const uk = u / S / dpr;
      if (uk < finest) return;
      rim = rim || M.rim;
      g.save();
      const p2 = new Path2D();
      for (const p of belly) p2.addPath(p.p || p);
      g.clip(p2);
      g.fillStyle = c.body;
      g.fillRect(0, 0, o.w, o.h);
      const s0 = own ? sp.s[0] : parity(S, x),
        s1 = own ? sp.s[1] : parity(S, y),
        kid = own ? sp.spec : { id: childId(W, bx, by, i), ground: c.body };
      paint(
        g,
        kid,
        u / S,
        px + x * u - (s0 * u) / S,
        py + y * u - (s1 * u) / S,
        [
          (Math.max(vx0, x) - x) * S + s0,
          (Math.max(vy0, y) - y) * S + s1,
          (Math.min(vx1, x + o.w) - x) * S + s0,
          (Math.min(vy1, y + o.h) - y) * S + s1,
        ],
        dpr,
        (a, d) => {
          let lx = (a - s0) / S;
          const ly = (d - s1) / S;
          if (lx < 0 || ly < 0 || lx >= o.w || ly >= o.h) return 0;
          if (o.flip) lx = o.w - lx;
          return M.win[((ly * GR) | 0) * M.W + Math.min(M.W - 1, (lx * GR) | 0)];
        },
        false,
        al * clamp01((uk - 2) / 3.5),
      );
      g.restore();
      g.globalAlpha = al;
      place();
      shut(b, g, belly, rim, c, top);
    });
  });
  if (!bare && u / DUST >= 3 * dpr) {
    const D = dustOf(W, (vx0 + vx1) / 2, (vy0 + vy1) / 2),
      d = D.dust,
      uu = u / DUST;
    paint(
      g,
      D,
      uu,
      px + d.b[0] * u - d.s[0] * uu,
      py + d.b[1] * u - d.s[1] * uu,
      [
        (vx0 - d.b[0]) * DUST + d.s[0],
        (vy0 - d.b[1]) * DUST + d.s[1],
        (vx1 - d.b[0]) * DUST + d.s[0],
        (vy1 - d.b[1]) * DUST + d.s[1],
      ],
      dpr,
      win && ((x, y) => win((x - d.s[0]) / DUST + d.b[0], (y - d.s[1]) / DUST + d.b[1])),
      false,
      al * clamp01((uu / dpr - 3) / 9),
    );
  }
  g.globalAlpha = 1;
}
/** Close a figure's window: plain body colour (first = true), its rim, and whatever lies over it, like a peacock's neck. */
function shut(b, g, belly, rim, c, top, first) {
  if (!belly.length) return;
  for (const p of belly) {
    if (first) b.fill(p, c.body);
    if (rim === 'dbl') b.dbl(p, c.out, c.paper, 0.042, 0.026);
    else b.line(p, c.out, 0.013);
  }
  if (top) top();
}
/** The dust world lying on W near a point. Its ground is null because the ground is whatever W shows there. */
function dustOf(W, x, y) {
  const c = [Math.floor(x / DUST), Math.floor(y / DUST)],
    b = c.map(v => v * DUST);
  return { id: hash(W.id, c[0], c[1], 343), ground: null, dust: { up: W, b, s: b.map(v => parity(DUST, v)) } };
}
/** Probe resolution: pixels per unit of dust. Fixed, so every tile and every zoom level gives the same answer. */
const FINE = 4;
/**
 * What colour lies under a piece of dust? Paints the shapes beneath it, very small, on a fixed grid.
 * @returns {{at: Function}} at(x, y, w, h) -> '#rrggbb' if that rectangle is one plain colour, otherwise null.
 * A dust figure is only placed where this gives a colour, so none ever straddles a line.
 */
function probe(W, d, view) {
  const x0 = Math.floor(view[0] - 3.2),
    y0 = Math.floor(view[1] - 3.2),
    w = Math.ceil(view[2] + 3.2) - x0,
    h = Math.ceil(view[3] + 3.2) - y0,
    c = mk(w * FINE, h * FINE),
    g = pen(c, { alpha: false }),
    u = FINE * DUST;
  const wx = (x0 - d.s[0]) / DUST + d.b[0],
    wy = (y0 - d.s[1]) / DUST + d.b[1];
  under(g, W, u, -wx * u, -wy * u, [wx, wy, wx + w / DUST, wy + h / DUST], c.width, c.height);
  const px = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer);
  return {
    at(x, y, w2, h2) {
      const a = Math.max(0, ((x - x0) * FINE) | 0),
        b = Math.max(0, ((y - y0) * FINE) | 0),
        e = Math.min(c.width - 1, Math.ceil((x + w2 - x0) * FINE)),
        f = Math.min(c.height - 1, Math.ceil((y + h2 - y0) * FINE));
      if (e < a || f < b) return null;
      const v = px[b * c.width + a];
      for (let j = b; j <= f; j++) for (let i = a; i <= e; i++) if (px[j * c.width + i] !== v) return null;
      const s = '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(n => n.toString(16).padStart(2, '0')).join('');
      return s === HOLE ? null : s;
    },
  };
}
/** Paint just the flat shapes of W: no child worlds, no dust on top. */
function under(g, W, u, px, py, view, cw, ch) {
  if (W.dust && !W.ground) {
    const d = W.dust,
      U = u * DUST;
    under(
      g,
      d.up,
      U,
      px - d.b[0] * U + d.s[0] * u,
      py - d.b[1] * U + d.s[1] * u,
      view.map((v, i) => (v - d.s[i & 1]) / DUST + d.b[i & 1]),
      cw,
      ch,
    );
  } else {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = W.ground;
    g.fillRect(0, 0, cw, ch);
  }
  paint(g, W, u, px, py, view, 1, null, true);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
/** One reusable canvas per tile size. */
const sheets = {};
/**
 * Paint one square tile. This is the only entry point the workers use.
 * @param W world spec   @param x,y corner of the tile, in units of W   @param size side in units   @param px side in pixels
 * @param draft true = skip tiny inner worlds for a quick first picture; the page asks again later
 */
function renderTile(W, x, y, size, px, dpr, draft) {
  finest = draft ? 11 : 2;
  const c = (sheets[px] ||= mk(px, px)),
    g = pen(c, { alpha: false }),
    u = px / size,
    view = [x, y, x + size, y + size];
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (W.dust && !W.ground) {
    const d = W.dust,
      U = u * DUST;
    under(
      g,
      d.up,
      U,
      -x * u + d.s[0] * u - d.b[0] * U,
      -y * u + d.s[1] * u - d.b[1] * U,
      view.map((v, i) => (v - d.s[i & 1]) / DUST + d.b[i & 1]),
      px,
      px,
    );
  } else {
    g.fillStyle = W.ground;
    g.fillRect(0, 0, px, px);
  }
  paint(g, W, u, -x * u, -y * u, view, dpr, null, false);
  g.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}
