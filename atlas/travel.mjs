// Knows where you are, however deep that is.
//
// Numbers in a computer have about 16 digits, so a position measured from where you began is useless after a zoom of
// a million billion times. So nothing is measured from there. You are always "in some shape": the smallest one that fills
// the whole screen. Its place is kept in ordinary numbers, everything outside it is only remembered as a way back, and when
// a shape inside it grows to fill the screen, that one takes over. Zooming out does the same the other way.
//
// Since the picture holds itself, there is always a next shape, in both directions.
//
// A place is {id, look, up: the place around it, kid: which of its kids this is}. T (always kept apart from it) says where
// that shape lies on the screen: units there are pixels, 0,0 is the middle, y points up.

import { move, then, undo, HERE } from '../endless/place.mjs';

/** A fixed number from 0 to 1 for each pair. The same every time: nothing here is left to chance. */
export const pick = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function traveller({ S, whole, exits }) {
  // ---- small geometry ----
  const inside = (o, x, y) => {
    let c = false;
    for (let Q = o.out, i = 0, j = Q.length - 1; i < Q.length; j = i++)
      if (Q[i][1] > y !== Q[j][1] > y && x < ((Q[j][0] - Q[i][0]) * (y - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c;
    return c;
  };
  /** The point of an outline nearest to x, y: [distance, x, y]. */
  const nearest = (o, x, y) => {
    let best = Infinity,
      bx = 0,
      by = 0;
    for (let Q = o.out, i = 0; i < Q.length; i++) {
      const a = Q[i],
        b = Q[(i + 1) % Q.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
        px = a[0] + dx * t,
        py = a[1] + dy * t,
        d = (px - x) ** 2 + (py - y) ** 2;
      if (d < best) (best = d), (bx = px), (by = py);
    }
    return [Math.sqrt(best), bx, by];
  };
  /** The roomiest spot in a shape: {x, y, r: how far its edge is}. Worked out when first needed. */
  const roomiest = o => {
    if (o.room) return o.room;
    let best = { x: o.c[0], y: o.c[1], r: 0 };
    for (let step = o.r / 8, x0 = o.c[0], y0 = o.c[1], n = 8; step > o.r / 200; step /= 4, x0 = best.x, y0 = best.y, n = 4)
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = x0 + i * step,
            y = y0 + j * step;
          if (!inside(o, x, y)) continue;
          const r = nearest(o, x, y)[0];
          if (r > best.r) best = { x, y, r };
        }
    return (o.room = best);
  };

  // ---- places ----
  const first = () => ({ id: whole.id, look: whole.looks[0], up: null, kid: -1, out: 0 });
  /** The place around a place. If there is none yet, the whole picture turns out to lie in a bigger one. */
  const around = p => {
    if (p.up) return p.up;
    const n = p.out || 0,
      way = exits[n ? Math.floor(pick(7, n) * exits.length) : 0];
    for (const look of whole.looks) {
      let q = { id: whole.id, look, up: null, kid: -1, out: n + 1 };
      for (const i of way) {
        const kid = S[q.id].kids[i];
        q = { id: kid.id, look: kid.look[q.look], up: q, kid: i };
      }
      if (q.look !== p.look) continue;
      p.up = q.up;
      p.kid = q.kid;
      return p.up;
    }
    throw new Error('no way out');
  };
  const outward = (p, T) => {
    const up = around(p);
    return [up, then(T, S[up.id].kids[p.kid].back)];
  };
  const inward = (p, T, i) => {
    const kid = S[p.id].kids[i];
    return [{ id: kid.id, look: kid.look[p.look], up: p, kid: i }, then(T, kid.T)];
  };
  /** Does the shape fill the disc of radius r round x, y (in its own units), clear of its line? */
  const fills = (o, x, y, r) =>
    Math.hypot(x - o.c[0], y - o.c[1]) + r < o.r && inside(o, x, y) && nearest(o, x, y)[0] > r + o.pen / 2;
  const touches = (o, x, y, r) =>
    Math.hypot(x - o.c[0], y - o.c[1]) < o.r + r + o.pen && (inside(o, x, y) || nearest(o, x, y)[0] < r + o.pen / 2);

  /** How far the shape of a place stands out of the stone, in its own units. */
  const height = p => S[around(p).id].kids[p.kid].e;

  /** The smallest shape that fills a box on the screen, given any place nearby. box = {x, y: middle, w, h} */
  const enclosing = (p, T, box) => {
    const R = Math.hypot(box.w, box.h) / 2;
    const at = T => move(undo(T), box.x, box.y);
    for (let i = 0; i < 400; i++) {
      const [x, y] = at(T);
      if (fills(S[p.id], x, y, R / T.s)) break;
      [p, T] = outward(p, T);
    }
    deeper: for (let i = 0; i < 4000; i++) {
      const { kids } = S[p.id],
        [x, y] = at(T),
        r = R / T.s;
      for (let j = kids.length - 1; j >= 0; j--) {
        const k = kids[j],
          o = S[k.id],
          [X, Y] = move(k.back, x, y),
          rr = r / k.T.s;
        if (Math.hypot(X - o.c[0], Y - o.c[1]) > o.r + rr + o.pen) continue;
        if (fills(o, X, Y, rr)) {
          [p, T] = inward(p, T, j);
          continue deeper;
        }
        if (touches(o, X, Y, rr)) break; // drawn on top of whatever comes before it, and it does not fill the box
      }
      break;
    }
    return [p, T];
  };

  /**
   * Zooming needs a point that stays where it is. Under the pointer there may be plain colour or a black line, and zooming
   * into that for ever would show nothing else. So this returns the nearest point to x, y that lies in a shape, in a shape,
   * in a shape, all the way down to where nothing can be told apart any more. Usually that is a few pixels away.
   */
  const footing = (p, T, x, y) => {
    let [X, Y] = move(undo(T), x, y),
      id = p.id,
      M = T;
    for (let i = 0; i < 60 && S[id].r * M.s > 0.4; i++) {
      let best = null,
        close = Infinity;
      const { kids } = S[id];
      for (let j = kids.length - 1; j >= 0; j--) {
        const k = kids[j],
          o = S[k.id];
        if (!o.leads) continue;
        const [u, v] = move(k.back, X, Y),
          // on plain colour, rather go to a shape from which there is a way back to the whole picture
          pull = k.T.s * (S[id].returns && !o.returns ? 2.5 : 1),
          far = Math.max(0, Math.hypot(u - o.c[0], v - o.c[1]) - o.r) * pull;
        if (far >= close) continue;
        if (!far && inside(o, u, v)) {
          best = { k, o, u, v, in: true };
          break;
        }
        const [d, nx, ny] = nearest(o, u, v);
        if (d < o.pen / 2) {
          // on the line around it, which lies on top of what comes before
          best = { k, o, u, v, nx, ny };
          break;
        }
        if (d * pull < close) (close = d * pull), (best = { k, o, u, v, nx, ny });
      }
      const { k, o } = best,
        room = roomiest(o),
        edge = best.in ? nearest(o, best.u, best.v) : [0, best.nx, best.ny],
        want = 0.12 * room.r;
      let [u, v] = [best.u, best.v];
      if (edge[0] < want) {
        // too near the edge, or outside: step in a little, towards the roomiest spot
        const dx = room.x - edge[1],
          dy = room.y - edge[2],
          len = Math.hypot(dx, dy) || 1;
        for (let t = want; ; t *= 1.5) {
          if (t >= len) {
            [u, v] = [room.x, room.y];
            break;
          }
          u = edge[1] + (dx / len) * t;
          v = edge[2] + (dy / len) * t;
          if (inside(o, u, v) && nearest(o, u, v)[0] >= want * 0.6) break;
        }
      }
      [X, Y, id, M] = [u, v, k.id, then(M, k.T)];
    }
    return move(M, X, Y);
  };

  // ---- the dive ----
  /** How good each kid of a shape is to dive into: large, well away from the line around it, and with a lot to find in it. */
  const worth = id => {
    if (S[id].worth) return S[id].worth;
    const back = S[id].kids.some(k => S[k.id].returns);
    return (S[id].worth = S[id].kids.map(k => {
      const o = S[k.id];
      if (!o.leads || (back && !o.returns)) return 0;
      const heart = roomiest(o),
        [x, y] = move(k.T, heart.x, heart.y),
        clear = Math.min(1, nearest(S[id], x, y)[0] / roomiest(S[id]).r),
        size = (o.r * k.T.s) / S[id].r; // on the way to a tiny one there would be nothing to see
      return size ** 1.7 * Math.min(1, size / 0.07) ** 3 * clear ** 1.5 * (o.reach / S[id].reach);
    }));
  };
  /** Is a spot on the screen covered by the line of something that lies on top? above = the way here: [{id, T, kid}]. */
  const covered = (x, y, r, above) =>
    above.slice(-4).some(({ id, T, kid }) => {
      const [X, Y] = move(undo(T), x, y),
        { kids } = S[id];
      if (nearest(S[id], X, Y)[0] < S[id].pen / 2 + r / T.s) return true; // or by the line around it all
      for (let j = kid + 1; j < kids.length; j++) {
        const k = kids[j],
          o = S[k.id];
        if (Math.hypot(X - k.T.x, Y - k.T.y) > (Math.hypot(...o.c) + 2 * o.r) * k.T.s + (2 * r) / T.s) continue;
        const [u, v] = move(k.back, X, Y);
        if (touches(o, u, v, r / T.s / k.T.s)) return true;
      }
      return false;
    });
  /** Which kid to dive into next. Also prefers what keeps things upright and what has not been seen lately. */
  const choose = (id, T, recent, dive, n, above) => {
    const list = [];
    worth(id).forEach((w, i) => {
      if (!w) return;
      const k = S[id].kids[i],
        a = T.a + T.m * k.T.a,
        tilt = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
        likes = w * Math.exp(-1.1 * tilt) * 0.2 ** recent.filter(r => r === k.id).length,
        score = pick(dive * 977 + n, i) ** (1 / Math.max(likes, 1e-9)); // a fair draw in which each kid has "likes" tickets
      list.push([score, i]);
    });
    list.sort((a, b) => b[0] - a[0]);
    for (const [, i] of list.slice(0, 300)) {
      const k = S[id].kids[i],
        o = S[k.id],
        M = then(T, k.T);
      if (!covered(...move(M, ...o.c), 0.3 * o.r * M.s, [...above, { id, T, kid: i }])) return i;
    }
    return list[0][1];
  };
  /**
   * A dive follows a path: kid, kid of that kid, and so on. All of them close in on a single point, and zooming in on
   * exactly that point needs no sideways steering at all.
   */
  const diver = (p, T, dive) => {
    let path = [],
      n = 0,
      at = p,
      recent = [];
    // start with what is in the middle of the screen, as long as it is large
    {
      let [q, M] = [p, T];
      for (let i = 0; i < 40; i++) {
        const [x, y] = footing(q, M, 0, 0),
          j = S[q.id].kids.findLastIndex(k => S[k.id].leads && inside(S[k.id], ...move(k.back, ...move(undo(M), x, y))));
        if (j < 0) break;
        const [a, b] = inward(q, M, j);
        if (S[a.id].r * b.s < 150 || (S[q.id].returns && !S[a.id].returns)) break;
        path.push(j);
        [q, M] = [a, b];
      }
    }
    return {
      /** Where the path leads, on the screen. */
      goal(p, T) {
        if (p !== at) {
          // the camera has gone over to another shape: usually the next one on the path
          const line = [];
          let q = p;
          while (q && q !== at) line.unshift(q.kid), (q = q.up);
          if (q === at && line.every((k, i) => k === path[i])) path.splice(0, line.length);
          else {
            let back = [];
            for (q = at; q && q !== p; q = q.up) back.unshift(q.kid);
            if (q === p) path = [...back, ...path];
            else path = [];
          }
          at = p;
        }
        let M = T,
          { id, look } = p;
        const above = [];
        for (let i = 0; i < 60; i++) {
          if (i === path.length) {
            const j = choose(id, M, recent, dive, n++, above);
            path.push(j);
            recent = [S[id].kids[j].id, ...recent].slice(0, 6);
          }
          const k = S[id].kids[path[i]];
          above.push({ id, T: M, kid: path[i] });
          [id, look, M] = [k.id, k.look[look], then(M, k.T)];
          if (S[id].r * M.s < 0.02) break;
        }
        return move(M, S[id].c[0], S[id].c[1]);
      },
    };
  };

  return { first, around, height, outward, inward, enclosing, footing, diver, roomiest: id => roomiest(S[id]), HERE };
}
