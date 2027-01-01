// Draws what you make on /make, in the background: words cut out of cloth, patterns, and pictures at any place.
// The engine and compose.mjs stand before this. Every answer is a bitmap.
const texts = {};
/** How unlike two colours are, 0 to about 1.7. */
const unlike = (a, b) => {
  const [p, q] = [a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
  return Math.hypot(...p.map((v, i) => v - q[i])) + 1.2 * Math.abs(lightness(a) - lightness(b));
};
/** All good ways to print an art form, the one from the map first: {on, big, small, line} with [shape, colour name]. */
function ways(id, data) {
  const first = PRINTED[id],
    back = [first.on, ...data.fills.map(f => [f])].map(f => f[0]),
    colour = data.colours[0],
    s = sheet(data),
    flat = k => ((z = s.size(k.id)) => Math.max(z.w, z.h) / Math.min(z.w, z.h))(),
    shapes = data.kinds.filter(k => k.holds.length > 1 && flat(k) < 2.3).map(k => k.id),
    all = [{ on: first.on, big: first.big, small: first.small }];
  let n = 1;
  // go through them in an order that looks free, but is always the same
  const pick = m => ((n = Math.imul(n ^ (n >>> 15), 2246822519) + 2654435761), ((n ^ (n >>> 13)) >>> 0) % m);
  for (let i = 0; i < 400 && all.length < 24; i++) {
    const on = back[pick(back.length)],
      big = shapes[pick(shapes.length)],
      small = shapes[pick(shapes.length)],
      [b, c] = [data.fills[pick(data.fills.length)], data.fills[pick(data.fills.length)]];
    if (big === small || on === b || on === c || unlike(colour[on], colour[b]) < 0.62 || unlike(colour[on], colour[c]) < 0.62)
      continue;
    if (all.some(w => w.on[0] === on && w.big[0] === big)) continue;
    all.push({ on: [on], big: [big, [b]], small: [small, [c]] });
  }
  return all;
}
const load = async (id, text) => JSON.parse((texts[id] ||= text));
const canvas = (W, H) => {
  const c = new OffscreenCanvas(W, H);
  return [c, c.getContext('2d', { willReadFrequently: true })];
};
/** Paints a sheet: k pixels per unit, x, y = the middle. */
function draw(s, root, style, start, { x, y, W, H, k, small = 2 }) {
  const w = world(dress(s.data, style, start)),
    [c, g] = canvas(W, H);
  painter(w)(g, {
    id: root,
    look: w.also.find(a => a.id === root).looks[0],
    e: 0,
    T: HERE,
    left: x - W / k / 2,
    top: y + H / k / 2,
    k,
    W,
    H,
    small,
  });
  return [c, g, w];
}
const PAPER_SIZE = 9e4,
  paper = s => s.kind('my paper', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => p.map(v => v * PAPER_SIZE)), { root: true }); // prettier-ignore
const jobs = {
  /** Words. mask = how much of each pixel is letter, w by h pixels, one pixel = one unit. size = of the large shapes. */
  words({ data, id, way, start, mask, w, h, k, size }) {
    const s = sheet(data),
      root = paper(s),
      // distance from the edge of the letters: twice a pass for each direction (Felzenszwalb and Huttenlocher)
      far = inside => {
        const f = new Float64Array(w * h).map((_, i) => (mask[i] > 127 === inside ? 1e9 : 0)),
          line = (get, set, n) => {
            const v = new Int32Array(n),
              z = new Float64Array(n + 1),
              d = new Float64Array(n);
            let m = 0;
            z[0] = -1e18;
            z[1] = 1e18;
            for (let q = 1; q < n; q++) {
              let t;
              while (((t = (get(q) + q * q - get(v[m]) - v[m] * v[m]) / (2 * q - 2 * v[m])), t <= z[m])) m--;
              v[++m] = q;
              z[m] = t;
              z[m + 1] = 1e18;
            }
            for (let q = 0, j = 0; q < n; q++) {
              while (z[j + 1] < q) j++;
              d[q] = (q - v[j]) ** 2 + get(v[j]);
            }
            for (let q = 0; q < n; q++) set(q, d[q]);
          };
        for (let i = 0; i < w; i++) line(q => f[q * w + i], (q, x) => (f[q * w + i] = x), h); // prettier-ignore
        for (let j = 0; j < h; j++) line(q => f[j * w + q], (q, x) => (f[j * w + q] = x), w); // prettier-ignore
        return f;
      },
      [a, b] = [far(true), far(false)],
      // rows from the top down in the mask, from the bottom up here
      grid = new Float64Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const q = j * w + i,
          m = mask[q];
        grid[(h - 1 - j) * w + i] =
          m > 2 && m < 253 && Math.sqrt(a[q]) < 1.5 && Math.sqrt(b[q]) < 1.5
            ? m / 255 - 0.5
            : Math.sqrt(a[q]) - Math.sqrt(b[q]) + (m > 127 ? -0.5 : 0.5);
      }
    const all = field(grid, w, h, 0, 0, 1),
      turned = L => L.reduce((t, p, i) => ((q = L[(i + 1) % L.length]), t + p[0] * q[1] - q[0] * p[1]), 0),
      loops = all.loops(0),
      parts = loops.filter(L => turned(L) > 0).sort((p, q) => Math.min(...p.map(v => v[0])) - Math.min(...q.map(v => v[0])));
    let order = 0;
    parts.forEach((L, n) => {
      const xs = L.map(p => p[0]),
        ys = L.map(p => p[1]),
        [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)],
        L2 = (name, by = 0) => s.look(name, by + (way.many ? order : 0)),
        me = s.kind('my ' + n, L);
      s.put(root, me, ...s.size(me).c, 1, 0, L2(...way.on));
      // only this letter, with the distances of all
      const land = {
        x0: x0 - 2,
        y0: y0 - 2,
        nx: x1 - x0 + 4,
        ny: y1 - y0 + 4,
        step: 1,
        dist: (x, y) => (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1 ? -9 : all.dist(x, y)),
      };
      weave(s, me, land, {
        big: [way.big[0], L2(...way.big[1])],
        small: [way.small[0], L2(...way.small[1])],
        size,
        margin: size * 0.1,
        wide: 1.5,
        high: 0.8,
      });
      if (y1 - y0 > h * 0.1) order++;
    });
    s.data.deep = 40;
    for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.35);
    const [c, g, made] = draw(s, root, 'painted', start, {
        x: w / 2,
        y: h / 2,
        W: Math.round(w * k),
        H: Math.round(h * k),
        k,
        small: 1.6,
      }),
      path = new Path2D();
    for (const L of loops) {
      L.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo'](x * k, (h - y) * k));
      path.closePath();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.fill(path, 'evenodd');
    g.globalCompositeOperation = 'source-over';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(1, size * 0.04 * k);
    g.strokeStyle = made.all[s.look(...way.on)].line;
    g.stroke(path);
    return c;
  },
  /** A pattern that fills W by H pixels. size = of the large shapes, in pixels. tile: exactly one repeat, so that copies join up. */
  pattern({ data, id, way, start, W, H, size, rows, tile }) {
    const s = sheet(data),
      root = paper(s),
      L = (name, by = 0) => s.look(name, by),
      fit = (kind, h) => ((z = s.size(kind)) => h / Math.max(z.w, z.h))();
    for (const q of s.data.kinds) q.pen = Math.min(q.pen, 0.4);
    s.data.deep = 40;
    if (!rows) {
      const dx = size * 1.62,
        dy = size * 0.84;
      if (tile) (W = Math.round(dx)), (H = Math.round(2 * dy));
      const [ex, ey] = tile ? [W, H / 2] : [dx, dy],
        [nx, ny] = [Math.ceil(W / ex / 2) + 1, Math.ceil(H / ey / 2) + 1];
      const ground = s.kind('my ground', [[-W, -H], [W, -H], [W, H], [-W, H]]); // prettier-ignore
      s.put(root, ground, 0, 0, 1, 0, L(...way.on));
      for (let j = -ny; j <= ny; j++)
        for (let i = -nx; i <= nx; i++)
          for (const q of [0, 1]) {
            const [kind, look] = q ? way.small : way.big;
            s.put(ground, kind, (i + (j & 1 ? 0.5 : 0) + q / 2) * ex, j * ey, fit(kind, size * (q ? 0.46 : 1)), 0, L(...look));
          }
    } else {
      // rows on strips of cloth, each with its own shapes. Every row repeats a whole number of times across the width
      const plan = [
          { h: 1.3, on: way.on, items: [way.big, way.small], of: [0.8, 0.42] },
          { h: 0.44, on: way.big[1], items: [way.small], of: [0.72], swap: true },
          { h: 0.8, on: way.small[1], items: [way.big], of: [0.8], swap: true },
          { h: 0.44, on: way.big[1], items: [way.small], of: [0.72], swap: true }, // shapes this high, in parts of the strip
        ],
        period = plan.reduce((t, r) => t + r.h, 0) * size;
      if (tile) (W = Math.round(size * 6)), (H = Math.round(period));
      const scale = tile ? H / period : 1;
      let y = H / 2 + (tile ? 0 : period * 0.4);
      for (let n = 0; y > -H / 2; n++) {
        const r = plan[n % 4],
          h = r.h * size * scale,
          strip = s.kind('my strip ' + n, [[-W, y - h], [W, y - h], [W, y], [-W, y]], { pen: size * 0.022 }); // prettier-ignore
        s.put(root, strip, ...s.size(strip).c, 1, 0, L(...r.on));
        const wide = r.items.map(([kind], i) =>
            ((z = s.size(kind), k = Math.min((r.of[i] * h) / z.h, (1.5 * r.of[i] * h) / z.w)) => ({ kind, k, w: z.w * k }))(),
          ),
          need = wide.reduce((t, i) => t + i.w, 0) + size * 0.16 * wide.length,
          times = Math.max(1, Math.round(W / need)),
          step = W / times;
        for (let i = -times; i < 2 * times; i++) {
          let x = -W / 2 + i * step + (step - (need - size * 0.16 * wide.length)) / 2 / wide.length;
          const gap = (step - wide.reduce((t, i) => t + i.w, 0)) / wide.length;
          wide.forEach((it, j) => {
            s.put(strip, it.kind, x + it.w / 2, y - h / 2, it.k, 0, L(...(r.swap ? way.on : r.items[j][1])));
            x += it.w + gap;
          });
        }
        y -= h;
      }
    }
    return draw(s, root, 'painted', start, { x: 0, y: 0, W: Math.round(W), H: Math.round(H), k: 1, small: 1.8 })[0];
  },
};
onmessage = async ({ data: job }) => {
  try {
    if (job.text) return void (texts[job.id] = job.text);
    const data = JSON.parse(texts[job.id]),
      list = ways(job.id, data),
      way = { ...list[job.way % list.length], many: job.many },
      c = jobs[job.kind]({ ...job, data, way }),
      bitmap = c.transferToImageBitmap();
    postMessage({ number: job.number, bitmap, ways: list.length, sets: data.sets }, [bitmap]);
  } catch (e) {
    postMessage({ number: job.number, error: String(e?.stack || e) });
  }
};
