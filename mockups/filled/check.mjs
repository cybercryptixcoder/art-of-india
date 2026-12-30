// Tests both drawings against the rules of level 1.    Run: node mockups/filled/check.mjs
//   1. Whole shapes only: no shape covers or cuts another, and none sticks out of the one around it.
//   2. Patterns only: whatever stands in a pattern has the same size as the others in it.
//   3. Each kind is opened once: exactly one of each is the biggest, and it really is the biggest.
import { move } from '../../endless/place.mjs';
import { away, round, within } from './sheet.mjs';

let failed = 0;
for (const name of ['same-drawing', 'denser']) {
  const { design } = await import(`./${name}.mjs`),
    { shapes, first } = design(),
    used = {},
    opened = { [first]: 1 };
  let bad = 0;
  const fail = text => ++bad <= 25 && console.log('   ', text);
  for (const home in shapes) {
    const box = shapes[home].out,
      kids = shapes[home].holds.map((h, i) => {
        const pts = shapes[h.shape].out.map(p => move(h.T, ...p));
        return {
          ...h,
          i,
          pts,
          ...round(pts),
          name: `${h.shape}${h.group ? ` (${h.group})` : ' ' + i} at ${round(pts).c.map(v => v.toFixed(1))}`,
        };
      });
    const size = {};
    for (const k of kids) {
      used[k.shape] = (used[k.shape] || 0) + 1;
      if (k.big) opened[k.shape] = (opened[k.shape] || 0) + 1;
      if (k.T.s > 1.0001) fail(`${k.name} in ${home} is larger than the "biggest"`);
      const out = Math.max(0, ...k.pts.filter(p => !within(p, box)).map(p => away(p, box)));
      if (out > 0.06) fail(`${k.name} sticks out of ${home} by ${out.toFixed(2)}`);
      if (/^(ring|field)/.test(k.group || '')) {
        const s = (size[k.group] ||= k.T.s);
        if (Math.abs(s - k.T.s) > 1e-9) fail(`${k.name}: not the same size as the rest of its pattern`);
      }
      for (const o of kids) {
        if (o === k || Math.hypot(o.c[0] - k.c[0], o.c[1] - k.c[1]) > o.r + k.r) continue;
        const deep = Math.max(0, ...k.pts.filter(p => within(p, o.pts)).map(p => away(p, o.pts)));
        if (deep > 0.06) fail(`${k.name} covers ${o.name} by ${deep.toFixed(2)}`);
      }
    }
  }
  for (const k in shapes) if (opened[k] !== 1) fail(`${k} is opened ${opened[k] || 0} times`);
  const total = Object.values(used).reduce((a, b) => a + b, 0) + 1,
    again = Object.keys(used).filter(k => used[k] > 1 || k === first);
  console.log(
    `${name}: ${total} shapes of ${Object.keys(shapes).length} kinds, ${again.length} of them used again: ${again.map(k => `${k} ${used[k] + (k === first ? 1 : 0)}`).join(', ')}`,
  );
  console.log(bad ? `  ${bad} PROBLEMS` : '  Every shape is whole, every pattern is even, each kind is opened once.');
  failed += bad;
}
process.exitCode = failed ? 1 : 0;
