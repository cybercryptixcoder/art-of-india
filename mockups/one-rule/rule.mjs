// THE RULE. One sentence, one function, no exceptions:
//
//     Every shape holds whatever the biggest one of that shape holds in the plan.
//
// Nothing in this file mentions a feather, an eye or any other shape by name, and nothing here chooses where a copy goes.
// It reads the plan, sees which shape is the biggest of its kind and what lies inside it, and that is all it knows.

import { SHAPES, plan } from './plan.mjs';

// ---- Placements: move, turn, mirror, resize. {x, y, s: scale, a: angle, m: 1 or -1 if mirrored} ----
export const move = (T, [x, y]) => {
  const c = Math.cos(T.a),
    n = Math.sin(T.a),
    X = T.m * x;
  return [T.x + T.s * (X * c + y * n), T.y + T.s * (-X * n + y * c)];
};
/** Do B, then A. */
export const then = (A, B) => {
  const [x, y] = move(A, [B.x, B.y]);
  return { x, y, s: A.s * B.s, a: A.a + A.m * B.a, m: A.m * B.m };
};
/** The placement that takes A back. */
export const undo = A => {
  const T = { x: 0, y: 0, s: 1 / A.s, a: -A.m * A.a, m: A.m },
    [x, y] = move(T, [A.x, A.y]);
  return { ...T, x: -x, y: -y };
};

const area = P => Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2);
const inside = (p, Q) => {
  let c = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
    if (Q[i][1] > p[1] !== Q[j][1] > p[1] && p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0])
      c = !c;
  return c;
};

/**
 * Read the plan.
 * @returns {{first: item, big: Object<string, item>, items: item[]}} first = the whole picture; big = the biggest of each shape.
 *   Each item has gained: line (its outline on the paper), holds (what lies directly inside it), isBig, and to (the
 *   placement that takes the biggest of its shape to this one).
 */
export function read() {
  const items = plan().map((it, id) => ({ ...it, id, line: (it.out || SHAPES[it.shape]).map(p => move(it, p)), holds: [] }));
  const big = {};
  for (const it of items) if (!big[it.shape] || it.s > big[it.shape].s) big[it.shape] = it;
  for (const it of items) {
    it.isBig = big[it.shape] === it;
    it.to = then(it, undo(big[it.shape]));
    it.size = area(it.line);
  }
  // what lies inside what: each shape belongs to the smallest one around it
  let first = null;
  for (const it of items) {
    // a point well inside it, and a few near its edge drawn in a little, so that touching does not matter
    const mid = [0, 1].map(k => it.line.reduce((t, p) => t + p[k], 0) / it.line.length),
      test = it.line.filter((_, i) => i % 7 === 0).map(p => [p[0] + (mid[0] - p[0]) * 0.06, p[1] + (mid[1] - p[1]) * 0.06]);
    const around = items.filter(
      o => o !== it && o.size > it.size && test.filter(p => inside(p, o.line)).length > test.length * 0.95,
    );
    const home = around.sort((a, b) => a.size - b.size)[0];
    if (home) home.holds.push(it);
    else if (first) throw new Error('two shapes with nothing around them');
    else first = it;
  }
  return { first, big, items };
}

/**
 * What a shape holds. This line is the whole fractal.
 */
export const holds = (big, item) => big[item.shape].holds;
