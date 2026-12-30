# Every shape: a second mockup

The same peacock as [`../one-line`](../one-line/README.md), which is kept unchanged. There, only the feather repeats. Here **every closed shape is filled with smaller copies of itself**.

![Every shape](out/peacock.jpg)

Open [`out/index.html`](out/index.html) to zoom in. A button switches between the two designs at the same spot.

## What decides where it repeats

**In the first mockup, a person did.** Copies went into the 20 spots where the outline of the whole feather fits: the nine feathers, the young bird, and the small gaps. Everything else stayed plain.

**Here, one rule does.** It is the rule used for colouring, and it was the owner's idea:

> Take a closed shape. Fill the plain colour left inside it with smaller copies of that shape, each with **everything that sits inside it**.

The feather was always just one case of this. So:

| Shape | Is filled with |
|---|---|
| Eye | eyes, each with its own iris and glint |
| Central circle | circles, each with the whole bird, her crest and the rays |
| Head and neck | heads with necklaces, beak and eye |
| Body | bodies, each carrying a young one |
| Border | whole feathers |
| Petals, leaves, rays, beads, beak, crest | the same, inside each other |

![Close-ups](out/close-ups.jpg)

There are 247 shapes. `pack.mjs` finds the places for 1,189 copies: look for the largest copy that fits and touches a line, put it there, look again.

## Is it still one line?

Yes, in this sense: everything is a closed loop, and every loop touches the drawing. A drawing like that can always be made without lifting the pen. `check.mjs` tests it for every shape and fails if a single copy floats free.

Two differences from the first mockup. Where two shapes share an edge, the pen goes over that edge twice. And copies touch the *inked edge* of a line instead of its middle, because otherwise half of each copy was hidden under the line.

## What it gives and what it costs

- **Better:** there is something to find in every shape, and the eye, the circle and the petals each lead somewhere different.
- **Worse:** from a distance it is busier. The calm blue neck and cream circle made the bird stand out more in the first mockup.
- To keep the bird readable, copies are never more than 42% of their shape, use a second tone of its colour, and have finer lines.
- Between the copies there are still plain gaps, and inside a black line there is only black.

## Painting only what you see

`paint.mjs` skips every shape that is off screen, with everything in it, and every shape too small to make out. So the cost depends on the size of the screen, not on the depth.

Measured on a slow computer without a graphics chip, in a 760 x 820 window: a sharp picture took 0.46 seconds typically and 0.85 at worst, over 40 random places. It happens in a background worker, so moving stays smooth.

Zooming towards a copy in a copy in a copy, down to between a hundred million and six billion times, gave the identical picture at every second level (0% different) for the iris, the head, the circle and the body, once the main drawing's own outline had left the screen. A petal differed by 0.9%. The test of the eye landed on a black line, so it says nothing.

## If this one is chosen: the endless version

1. **Forget the outside.** Going in, make the shape you are in the new starting point and drop what lies outside. This page stops at about a hundred billion times, because numbers run out of digits.
2. **Keep filling.** As a gap between copies grows on screen, look for more, smaller copies to put there. Then no plain spot is left anywhere.
3. **Paint in tiles,** as on `main`, so that moving sideways only paints the new strip and drops the old one.
4. **How much margin?** A whole screen on every side means painting nine screens. Half a screen means four. Start with half.
5. **How deep?** By size, not by a fixed number of levels: stop when a shape is about a pixel wide. That comes to two to four levels.
6. **Lines.** Steer the zoom off black lines, as `easeOffLines()` does on `main`.

## Files

| | |
|---|---|
| `shapes.mjs` | The shapes and what sits inside what. The curves are those of the first mockup. |
| `pack.mjs` | Finds places for the copies. Writes `copies.json`. About 5 seconds. |
| `check.mjs` | Is everything connected? Does anything stick out? |
| `paint.mjs` | Paints any part at any size |
| `page.html`, `build.mjs` | The page. Writes `out/index.html`. |
| `stills.mjs` | The pictures above |

```bash
cd mockups/every-shape
node pack.mjs && node check.mjs && node build.mjs && node stills.mjs
```
