// Draws gateways side by side:     node mockups/gateways/draw.mjs rajasthani doorway ajrakh     -> mockups/gateways/out.png
import { art, close, paint, sharp } from '../../atlas/landing/draw.mjs';
import { GATES, gate } from './gates.mjs';

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GATES),
  k = 0.4, // pixels per unit; a wall is 2000 units wide
  size = 2000 * k,
  tiles = [];
for (const [i, id] of ids.entries()) {
  const q = gate(await art(id), GATES[id]),
    input = await paint(q.data, {
      root: q.root,
      style: GATES[id].style,
      box: { x: 0, y: 0, w: 2000, h: 2000 },
      k,
      drop: [q.open],
    });
  tiles.push({ input, left: i * (size + 10), top: 0 });
}
await sharp({ create: { width: ids.length * (size + 10), height: size, channels: 3, background: '#fff' } })
  .composite(tiles)
  .png()
  .toFile(new URL('out.png', import.meta.url).pathname);
await close();
