// Keeps the plan honest.    Run: node mockups/one-rule/check.mjs
//   1. Only the biggest of each shape holds anything. If another one did, the plan would contradict the rule.
//   2. Shapes do not overlap, and none sticks out of the one around it.
//   3. Everything touches: a drawing of closed loops that all touch can be drawn without lifting the pen.
import { PEN } from './plan.mjs';
import { read } from './rule.mjs';

const { big, items } = read(),
  half = i => (PEN[i.shape] * i.to.s) / 2, // half the width of its line
  near = (a, b) => half(a) + half(b) + 0.02; // ink meets ink; units: the picture is 100 tall
const gap = (p, Q) => {
  let m = 1e9;
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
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
const name = i => `${i.shape} ${i.id} at ${i.x.toFixed(1)},${i.y.toFixed(1)}`;
const deep = (A, B) => Math.max(0, ...A.line.filter(p => inside(p, B.line)).map(p => gap(p, B.line))); // how far A reaches into B
let bad = 0;
const fail = text => (bad++, console.log('  ', text));

for (const i of items)
  if (!i.isBig && i.holds.length) fail(`${name(i)} is not the biggest ${i.shape}, but holds ${i.holds.map(name).join(', ')}`);
for (const home of items) {
  const kids = home.holds;
  for (const k of kids) {
    const out = Math.max(0, ...k.line.filter(p => !inside(p, home.line)).map(p => gap(p, home.line)));
    if (out > 0.05) fail(`${name(k)} sticks out of ${home.shape} by ${out.toFixed(2)}`);
    for (const o of kids) if (o !== k && deep(k, o) > 0.05) fail(`${name(k)} overlaps ${name(o)} by ${deep(k, o).toFixed(2)}`);
  }
  const all = [home, ...kids],
    reached = new Set([home]),
    queue = [home];
  while (queue.length) {
    const a = queue.pop();
    for (const b of all)
      if (!reached.has(b) && (b.line.some(p => gap(p, a.line) < near(a, b)) || a.line.some(p => gap(p, b.line) < near(a, b))))
        reached.add(b), queue.push(b);
  }
  for (const b of all) if (!reached.has(b)) fail(`${name(b)} touches nothing in ${home.shape}`);
}
console.log('The plan:', items.length, 'shapes.');
for (const s in big) {
  const n = {};
  for (const k of big[s].holds) n[k.shape] = (n[k.shape] || 0) + 1;
  console.log(
    ` ${s.padEnd(8)} used ${String(items.filter(i => i.shape === s).length).padStart(3)} times. The biggest holds: ${
      Object.entries(n)
        .map(([k, v]) => `${v} ${k}`)
        .join(', ') || 'nothing'
    }`,
  );
}
console.log(bad ? `${bad} PROBLEMS` : 'No contradictions, no overlaps, everything touches.');
process.exitCode = bad ? 1 : 0;
