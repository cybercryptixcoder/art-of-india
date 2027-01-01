// A picture that falls into itself, inside its own outline. Two or three workers paint it; the page only scales what they made.
// A picture holds an upright copy of itself. Zooming about the one point that stays where it is, that copy grows until it lies
// exactly where the whole picture was. u counts how often that has happened: 0.5 = halfway to the first copy.
function lensOf(host) {
  const crew = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)),
    team = [],
    wait = new Map();
  let number = 0;
  const load = id => {
    // one drawing at a time: the workers are dressed anew for another
    if (load.id === id) return load.ready;
    load.id = id;
    return (load.ready = host.shapes(id).then(text => {
      if (load.id !== id) return;
      while (team.length < crew) {
        const w = new Worker(host.worker);
        w.onmessage = ({ data }) => data.bitmap && wait.get(data.picture)?.(data);
        team.push(w);
      }
      for (const w of team) w.postMessage({ dress: text, style: host.style(id), start: 0 });
    }));
  };
  return function lens(canvas, id, it) {
    const g = canvas.getContext('2d'),
      [bx, by, bw, bh] = it.box,
      [ix, iy, s] = it.inner,
      fixed = [ix / (1 - s), iy / (1 - s)], // the point that stays
      outline = new Path2D();
    for (let i = 0; i < it.out.length; i += 2) outline[i ? 'lineTo' : 'moveTo'](it.out[i] - bx, by - it.out[i + 1]);
    outline.closePath();
    let W = 0,
      H = 0,
      k = 1, // pixels per unit of the drawing
      u = 0,
      speed = 0,
      pics = [], // {u, parts: [{bitmap, top, h}]}
      busy = null,
      alive = true,
      ready = false;
    const size = () => {
      const r = canvas.getBoundingClientRect(),
        d = Math.min(2, devicePixelRatio || 1),
        w = Math.round(canvas.offsetWidth * d) || Math.round(r.width * d);
      if (!w || w === W) return;
      W = canvas.width = w;
      H = canvas.height = Math.round((w * bh) / bw);
      k = W / bw;
      pics.forEach(drop);
      pics = [];
    };
    const drop = p => p.parts.forEach(q => q.bitmap?.close());
    const grown = v => s ** -v;
    function make(v) {
      const f = grown(v),
        F = [k * (fixed[0] - bx), k * (fixed[1] - by)],
        T = { x: F[0] + (-k * bx - F[0]) * f, y: F[1] + (-k * by - F[1]) * f, s: k * f, a: 0, m: 1 },
        pic = { u: v, parts: [] },
        me = ++number;
      busy = pic;
      let left = team.length;
      wait.set(me, ({ strip, bitmap }) => {
        pic.parts[strip].bitmap = bitmap;
        if (--left) return;
        wait.delete(me);
        busy = null;
        if (!alive || pic.W !== W) return drop(pic);
        pics.push(pic);
        // the first one covers everything, so it stays; of the others those nearest to where we are
        pics.sort((a, b) => (a.u === 0 ? -1 : b.u === 0 ? 1 : Math.abs(a.u - u) - Math.abs(b.u - u)));
        pics.splice(8).forEach(drop);
        draw();
      });
      pic.W = W;
      team.forEach((w, i) => {
        const a = Math.max(0, Math.round((H * i) / team.length) - 1),
          b = Math.min(H, Math.round((H * (i + 1)) / team.length) + 1);
        pic.parts.push({ top: a, h: b - a });
        w.postMessage({ picture: me, strip: i, id: it.id, look: it.look, T, e: 0, left: -W / 2, top: H / 2 - a, k: 1, W, H: b - a, small: 2 }); // prettier-ignore
      });
    }
    function draw() {
      if (!pics.length) return;
      const order = [...pics].sort((a, b) => a.u - b.u),
        exact = order.find(p => Math.abs(p.u - u) < 1e-6), // at rest: nothing but the picture made for just this place
        from = Math.max(
          0,
          order.findLastIndex(p => p.u <= u + 1e-6),
        ),
        F = [W / 2 + k * (fixed[0] - bx), H / 2 - k * (fixed[1] - by)];
      g.globalCompositeOperation = 'source-over';
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, H);
      for (const p of exact ? [exact] : order.slice(from)) {
        const f = grown(u - p.u);
        if (f < 0.12) continue;
        g.imageSmoothingQuality = f < 0.7 ? 'high' : 'low';
        for (const q of p.parts) g.drawImage(q.bitmap, F[0] - F[0] * f, F[1] + (q.top - F[1]) * f, W * f, q.h * f);
      }
      // only what lies within the outline
      g.setTransform(k, 0, 0, k, W / 2, H / 2);
      g.globalCompositeOperation = 'destination-in';
      g.fill(outline);
      g.globalCompositeOperation = 'source-over';
      if (it.pen) {
        g.lineWidth = it.pen * 1.6;
        g.lineJoin = 'round';
        g.strokeStyle = it.line;
        g.stroke(outline);
      }
      canvas.dataset.on = '';
    }
    load(id).then(() => (ready = load.id === id));
    return {
      get u() {
        return u;
      },
      get pictures() {
        return pics.length;
      },
      /** How far the picture on the screen is from perfectly sharp, in doublings. */
      get blur() {
        return Math.min(...pics.map(p => (p.u <= u + 1e-6 ? Math.log2(grown(u - p.u)) : 99)));
      },
      /** Go to u. dt = milliseconds since the last time. */
      to(v, dt) {
        if (!ready || !alive) return;
        size();
        if (!W) return;
        speed += ((v - u) / Math.max(1, dt) - speed) * 0.3;
        const moved = Math.abs(v - u) > 1e-5;
        u = v;
        if (!busy) {
          const ahead = moved ? Math.max(0, u + speed * 110 - (speed < 0 ? 0.04 : 0)) : u,
            near = Math.min(...pics.map(p => Math.abs(p.u - ahead)));
          if (!pics.some(p => p.u === 0)) make(0);
          else if (near > (moved ? 0.02 : 1e-5)) make(ahead);
        }
        if (moved || !('on' in canvas.dataset)) draw();
      },
      /** The colours come round again after so many: go on from the start, unseen. */
      back(by) {
        u -= by;
        for (const p of pics) if (p.u) p.u -= by;
        pics = pics.filter(p => p.u >= 0 || drop(p));
      },
      end() {
        alive = false;
        pics.forEach(drop);
        pics = [];
      },
    };
  };
}
