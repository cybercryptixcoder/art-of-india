// Is the rule really applied the same way everywhere? Looks at the finished picture, not at the code.
// Run: node mockups/one-rule/test.mjs
//
// Every shape in the plan is magnified in turn until it lies exactly where the biggest of its kind lies. Then the two
// pictures are compared, pixel by pixel. If the rule had an exception anywhere, that shape would look different.
// Colours are left out: they take turns, so that a shape stands out from what it lies on.
import { launch } from '../../tests/lib.mjs';
import { ENGINE } from './build.mjs';

const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', e => (console.log('script error:', e.message), (process.exitCode = 1)));
await page.setContent(`<script>${ENGINE}; const plan_ = read(), paint = painter(plan_, PALETTES, INK);</script>`);
const result = await page.evaluate(() => {
  const N = 700,
    out = {};
  const picture = (start, view) => {
    const c = Object.assign(document.createElement('canvas'), { width: N, height: N }),
      g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff';
    g.fillRect(0, 0, N, N);
    paint(g, N, N, view, { plain: true, start, small: 0.8 });
    return g.getImageData(0, 0, N, N).data;
  };
  for (const shape in plan_.big) {
    const big = plan_.big[shape],
      xs = big.line.map(p => p[0]),
      ys = big.line.map(p => p[1]),
      w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.02,
      view = [(Math.min(...xs) + Math.max(...xs) - w) / 2, (Math.min(...ys) + Math.max(...ys) - w) / 2, w];
    const at = p => [((p[0] - view[0]) * N) / w, N - ((p[1] - view[1]) * N) / w];
    // Everything inside the shape counts, except a hair along its very edge, where the surroundings begin.
    const within = pen => {
      const m = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      m.canvas.width = m.canvas.height = N;
      m.beginPath();
      big.line.forEach((p, i) => (i ? m.lineTo(...at(p)) : m.moveTo(...at(p))));
      m.closePath();
      m.fill();
      m.globalCompositeOperation = 'destination-out';
      m.lineJoin = 'round';
      m.lineWidth = pen;
      m.stroke();
      return m.getImageData(0, 0, N, N).data;
    };
    const mask = within(6),
      model = picture(undefined, view);
    let ink = 0,
      size = 0;
    for (let i = 0; i < mask.length; i += 4) if (mask[i + 3] > 250) size++, (ink += model[i] < 128);
    const r = (out[shape] = { shapes: 0, worst: 0, ink: ((ink / size) * 100).toFixed(0) });
    for (const it of plan_.items.filter(i => i.shape === shape)) {
      const seen = it === big ? model : picture(undo(it.to), view);
      let n = 0;
      for (let i = 0; i < mask.length; i += 4) if (mask[i + 3] > 250 && Math.abs(seen[i] - model[i]) > 100) n++;
      r.shapes++;
      r.worst = Math.max(r.worst, (n / size) * 100);
    }
  }
  return out;
});
let bad = 0;
for (const [shape, r] of Object.entries(result)) {
  if (r.worst > 0.5) bad++;
  console.log(
    `${r.worst > 0.5 ? 'DIFFERENT' : 'same     '} ${shape.padEnd(8)} ${String(r.shapes).padStart(3)} looked at, ${r.worst.toFixed(2)}% of pixels differ at most (${r.ink}% is line)`,
  );
}
console.log(bad ? 'THE RULE HAS AN EXCEPTION' : 'One rule, everywhere.');
if (bad) process.exitCode = 1;
await browser.close();
