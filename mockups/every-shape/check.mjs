// Is it still one line? A drawing made of closed loops can be drawn without lifting the pen exactly when it is all
// connected (Euler). So: in every shape, everything inside must touch the outline, directly or through its neighbours.
// Also checks that no copy sticks out of its shape.        Run: node mockups/every-shape/check.mjs
import { readFileSync } from 'node:fs';
import { shapes } from './shapes.mjs';
import { move } from './pack.mjs';
import { SLIM } from './paint.mjs';

const S = shapes(),
  copies = JSON.parse(readFileSync(new URL('copies.json', import.meta.url))),
  NEAR = 1e-4; // in units; the whole drawing is 100 tall. Copies touch the inked edge of a line, half its width from the middle.
const gap = (p, Q) => {
  // distance from a point to a closed outline
  let m = 1e9;
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
    m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return m;
};
const inside = (p, Q) => {
  let c = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
    if (Q[i][1] > p[1] !== Q[j][1] > p[1] && p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0])
      c = !c;
  return c;
};
let loose = 0,
  out = 0,
  total = 0,
  empty = [];
for (const id in S) {
  const parts = [S[id].out, ...S[id].kids.map(k => (k.T ? S[k.id].out.map(p => move(k.T, p)) : S[k.id].out))];
  const names = [id, ...S[id].kids.map(k => k.id)];
  const at = names.map(() => null);
  for (const [x, y, s, a, m, ax, ay] of copies[id]) {
    at.push([ax, ay]);
    parts.push(S[id].out.map(p => move({ x, y, s, a, m }, p)));
    names.push('copy');
  }
  const half = [
    S[id].w / 2,
    ...S[id].kids.map(k => (S[k.id].w * (k.T ? k.T.s : 1)) / 2),
    ...copies[id].map(c => (S[id].w * SLIM * c[2]) / 2),
  ];
  total += copies[id].length;
  if (!copies[id].length) empty.push(id);
  // a copy knows the point it hangs from: that point must be on its own line and on the line it hangs from
  const via = (i, j) => at[j] && gap(at[j], parts[j]) < NEAR && gap(at[j], parts[i]) < half[i] + NEAR;
  const touch = (i, j) =>
    at[i] || at[j]
      ? via(i, j) || via(j, i)
      : parts[j].some(p => gap(p, parts[i]) < NEAR) || parts[i].some(p => gap(p, parts[j]) < NEAR);
  const reached = new Set([0]),
    queue = [0];
  while (queue.length) {
    const i = queue.pop();
    parts.forEach((Q, j) => {
      if (!reached.has(j) && touch(i, j)) {
        reached.add(j);
        queue.push(j);
      }
    });
  }
  parts.forEach((Q, j) => {
    if (!reached.has(j)) {
      loose++;
      console.log('not connected:', names[j], j, 'in', id);
    }
  });
  parts.slice(1 + S[id].kids.length).forEach(Q => {
    if (
      Q.some(
        p =>
          !inside(p, S[id].out) &&
          gap(p, S[id].out) > 0.02 * Math.hypot(...S[id].out[0].map((v, k) => v - S[id].out[S[id].out.length >> 1][k])),
      )
    )
      out++;
  });
}
console.log(
  `${Object.keys(S).length} shapes, ${total} copies: ${loose} not connected, ${out} sticking out, ${empty.length} shapes without copies ${empty.join(' ')}`,
);
process.exitCode = loose || out ? 1 : 0;
