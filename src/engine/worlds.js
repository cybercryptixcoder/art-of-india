/*
 * Worlds: how pictures live inside pictures.
 *
 * A world is one plane of patches on one ground colour. It is described by a small "spec" object:
 *   { id, ground }             a normal world. Everything in it follows from id.
 *   { id, ground, special }    a world made while zooming out: one of its figures holds the world you came from
 *   { id, ground: null, dust } dust: a world 343 times finer lying on the plain areas of another world
 *
 * THE RULE: a child world exists only inside its figure's window. Nothing is ever faded out, moved or swapped as you
 * zoom. Zooming only changes scale. An earlier version broke this rule and felt fake at once; see docs/11.
 */
/** DUST = how much finer dust is (7 x 7 x 7). lum = lightness of a #rrggbb colour, 0..1. apart = how different two colours are. */
const DUST = 343,
  lum = h => {
    const n = parseInt(h.slice(1), 16);
    return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  },
  apart = (a, b) => {
    const x = parseInt(a.slice(1), 16),
      y = parseInt(b.slice(1), 16);
    return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255));
  };
/** Which theme suits a ground colour: 0 = day (dark figures), 1 = night (light figures). */
const dayOf = ground => (lum(ground) > 0.56 ? 0 : 1); // light ground: dark figures. dark ground: light figures.
/** Colour set number n for this ground, skipping any whose body would vanish into it. */
const setOf = (ground, n) => {
  const S = ART.themes[dayOf(ground)].sets;
  for (let i = 0; i < S.length; i++) if (apart(S[(n + i) % S.length].body, ground) > 60) return (n + i) % S.length;
  return 0;
};
/** Everything about a patch follows from this number. */
const patchHash = (W, bx, by) => hash(W.id, bx, by);
/**
 * Call fn for every patch that touches the rectangle x0,y0..x1,y1 of world W.
 * Odd rows are shifted by half a patch, like bricks, so the grid does not show.
 * fn(design, X, Y, hash, bx, by, special) - X,Y is the patch's corner; special is set only on the one patch that holds the
 * world you zoomed out from.
 */
function eachPatch(W, x0, y0, x1, y1, fn) {
  for (let by = Math.floor(y0 / B); by * B < y1; by++) {
    const off = (by & 1) * 3;
    for (let bx = Math.floor((x0 - off) / B); bx * B + off < x1; bx++) {
      const h = patchHash(W, bx, by),
        sp = W.special && W.special.bx === bx && W.special.by === by ? W.special : null;
      fn(design(sp ? sp.n : h % DESIGNS), bx * B + off, by * B, h >>> 12, bx, by, sp);
    }
  }
}
/** Id of the world inside figure i of patch bx,by. */
const childId = (W, bx, by, i) => hash(W.id, bx, by, i, 7);
/** 0 or 1: a nudge that keeps the tile grids of a parent and its child lined up, so tiles can be shared. */
const parity = (S, b) => (((S * b) % 2) + 2) % 2;
