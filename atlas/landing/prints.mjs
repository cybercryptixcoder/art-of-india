// The little prints on the site: one shape of an art form each, cut out, on nothing. They are drawn by the engine, so a flower here
// holds what that flower holds in its picture.
import { sheet } from '../compose.mjs';
import { ARTS } from '../arts.mjs';
import { art, paint, sharp } from './draw.mjs';

/** name: [art form, shape, colour, sets further, turned by (so that it grows upwards), style] */
export const PRINTS = {
  marigold: ['rajasthani', 'flower', 'b'],
  rose: ['rajasthani', 'flower', 'ground'],
  poppy: ['kalamkari', 'flower', 'a'],
  saffron: ['kalamkari', 'flower', 'd'],
  lotus: ['pichwai', 'lotus', 'pink'],
  aster: ['ajrakh', 'star', 'c'],
  cream: ['pattachitra', 'flower', 'white'],
  sun: ['gopuram', 'flower', 'a', 0, 0, 'painted'],
  coral: ['gopuram', 'flower', 'e', 0, 0, 'painted'],
  olive: ['kalamkari', 'leaf', 'e'],
  forest: ['gond', 'leaf', 'ground'],
  indigo: ['ajrakh', 'leaf', 'c'],
  plum: ['rajasthani', 'leaf', 'd'],
  teal: ['rajasthani', 'leaf', 'a'],
  gold: ['pattachitra', 'leaf', 'a'],
  ember: ['gopuram', 'leaf', 'b', 0, 0, 'painted'],
  bud: ['pichwai', 'drop', 'rose', 0, Math.PI],
  drop: ['rajasthani', 'drop', 'b'],
  feather: ['madhubani', 'feather', 'b1'],
  plume: ['madhubani', 'feather', 'body'],
  bird: ['gond', 'bird', 'bird'],
  parrot: ['pattachitra', 'bird', 'leaf'],
  wren: ['pattachitra', 'bird', 'b'],
  fish: ['pichwai', 'fish', 'gold'],
  carp: ['madhubani', 'fish', 'fish'],
  elephant: ['rajasthani', 'elephant', 'e'],
  deer: ['gond', 'deer', 'deer'],
  paisley: ['rajasthani', 'paisley', 'a'],
  mango: ['kalamkari', 'paisley', 'ground', 1],
};
/** One print, px pixels across its longer side. small = the smallest thing that is still drawn, in pixels. */
export async function print(name, px, small = 3) {
  const [id, kind, fill, turn = 0, a = 0, style = ARTS.find(x => x.id === id).style || 'painted'] = PRINTS[name],
    s = sheet(await art(id)),
    root = s.kind('my paper', [[-9e3, -9e3], [9e3, -9e3], [9e3, 9e3], [-9e3, 9e3]], { root: true }), // prettier-ignore
    z = s.size(kind),
    k = 100 / Math.max(z.w, z.h),
    me = s.data.kinds.find(q => q.id === kind),
    pen = (me.pen = Math.min((me.pen || 0) * k, 1.3) / k) * k, // a fine line, as in a print
    [c, d] = [Math.cos(a), Math.sin(a)],
    out = z.out.map(([x, y]) => [x - z.c[0], y - z.c[1]]).map(([x, y]) => [(x * c - y * d) * k, (x * d + y * c) * k]),
    w = 2 * Math.max(...out.map(p => Math.abs(p[0]))) + pen + 0.6,
    h = 2 * Math.max(...out.map(p => Math.abs(p[1]))) + pen + 0.6;
  s.put(root, kind, 0, 0, k, a, s.look(fill, turn));
  const png = await paint(s.data, {
    root,
    style,
    box: { x: 0, y: 0, w, h },
    k: px / Math.max(w, h),
    keep: [out],
    pen: pen * 0.96,
    small,
  });
  return { png, w: Math.round((w * px) / Math.max(w, h)), h: Math.round((h * px) / Math.max(w, h)) };
}
export { sharp };
