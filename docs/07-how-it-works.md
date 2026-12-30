# How it works

One HTML file. No libraries, no server, no images. Plain JavaScript draws everything.

![Patches and windows](images/patches-and-windows.jpg)

*What the engine sees. Dark squares: patches of 6 x 6 units, laid like bricks. White boxes: one figure each. Orange: windows, where another world lives.*

## The path from a number to a picture

```
seed ──> world id ──> hash(world, patch position) ──> one of 640 patch designs + a colour shift
                                                            │
                     figures and filler, painted <──────────┘
                            │
                     each figure's window ──> child world id = hash(world, patch, figure) ──> the same again, 7x finer
```

Nothing is stored. Any spot in any world can be worked out on its own, in any order, on any thread, and it always comes out the same. That one property is what makes the thing endless, and it is why **nothing in the picture may ever use `Math.random()`**.

## 1. Figures

A figure is a function that draws itself into a box measured in units. It returns its outline (so filler can keep clear) and its window (so a world can be put there). All curves come from a small kit in `src/engine/kit.js`.

## 2. Patches

`patches.js` prepares 640 patches:

1. **Pack.** Go through the 36 cells of a patch. At each free cell, pick a figure that fits, favouring big ones and ones not used yet.
2. **Measure the gaps.** Stamp every silhouette on a grid of 24 cells per unit, then work out for each cell how far the nearest solid thing is.
3. **Fill.** Try circles at random places, largest size first. Wherever the distance is larger than the circle, there is room: put a flower, leaf or dot there and update the distances around it.

It takes about 6.5 ms per patch. The workers share the job while you are already looking around.

## 3. Worlds inside worlds

- A world is one ground colour and an id.
- Inside a window, the ground is **the figure's body colour**, so there is no seam and no change of colour as you go in.
- Light ground gets dark figures, dark ground gets light ones. So levels alternate, and you can always see what is on top.
- The ratio is 7. It is large enough that a scene seems tiny when you first notice it, and small enough that the next one is always coming.

![A night world](images/night.jpg)

*A world on dark ground, such as the inside of a blue fish.*

### Dust

What if you zoom into bare paper, or a petal, or a black outline? Those have no window. So every plain patch of colour also carries a world **343 times finer** (7 x 7 x 7). You can't see it until you are very close.

Dust must never straddle a line, or it would look like dirt on the picture. So before placing a dust figure, the engine paints the shapes beneath it at a tiny fixed scale and checks that the whole box is one colour (`probe` in `paint.js`). The scale is fixed so that every tile, at every zoom, gets the same answer.

## 4. The camera and endless depth

The obvious approach is one big coordinate system. It fails: somewhere before 18 worlds in, ordinary numbers run out of digits and everything jitters.

Instead, you are always *in* one world, at an ordinary position with an ordinary zoom. When the middle of the screen enters a window, the camera is moved into the child world:

```
child point = S x (parent point - b) + s          S = 7, or 343 for dust
```

`settleIn()` does this in both directions, all the time, and the picture doesn't change at all when it happens. Numbers stay small forever. Tested: 60 worlds down and back lands 0.000 pixels from the start.

### Zooming out past the beginning

You start in a world with nothing around it. If you zoom out, `surround()` invents a parent: it chooses a figure whose window is big enough to contain **everything you have seen so far**, and builds a world around that figure. So nothing you saw can turn out to be wrong. From then on that parent is fixed, and it can itself be surrounded.

A consequence: which figure you turn out to be inside depends on how far you had wandered before zooming out, not only on the seed.

## 5. Tiles, workers and the screen

Painting is slow. Moving a finished picture is fast. So:

1. The view is covered with square tiles, as in a map app.
2. Two or three background workers paint them, nearest the middle first.
3. The page only slides and scales finished tiles, using WebGL.

Between two zoom steps, tiles from both are blended. They show the *same* picture at two sharpnesses, so this blend never changes what you see.

**One address per tile.** The same bit of screen can be described from several worlds (as deep in this one, or shallow in the next). `address()` picks the one everyone agrees on, the deepest world that wholly contains the tile, so finished tiles are reused.

**Drafts.** The very first tiles skip tiny inner worlds, so the picture appears sooner. They are replaced within seconds.

**Memory is capped.** 84 to 150 tiles, at most about 115 MB, in a fixed pool of reused textures. Small copies of figures ("sprites") are capped at 11 million pixels per worker.

**If something fails.** Lost graphics: the canvas hides, you see paper, and everything is repainted. No WebGL: an ordinary canvas is used. No workers: the page paints one tile per frame itself.

## Numbers that matter

| Name | Value | Where | What happens if you change it |
|---|---|---|---|
| `B` | 6 | patches.js | Patch size. Figures must fit in it. |
| `RATIO` | 7 | patches.js | How much finer each world is. Tile sizes and `parity` assume an odd number, and `TU` in camera.js assumes 7. |
| `DUST` | 343 | worlds.js | Must be `RATIO` cubed. |
| `DESIGNS` | 640 | patches.js | More variety, longer preparation. |
| `VARIANTS` | 8 | patches.js | Small differences between copies of one figure. More uses more sprite memory. |
| `GR` | 24 | patches.js | Accuracy of gaps and window edges. |
| `RADII` | 11 sizes | madhubani.js | Filler sizes, largest first. |
| Start zoom | 0.35 | main.js, `home()` | How the first view is framed. |
| Fade-in of inner worlds | 2 to 5.5 px per unit | paint.js | When a world becomes visible in its window. |
| Fade-in of dust | 3 to 12 px per unit | paint.js | When dust appears. |
| Deepest zoom in one world | 13.3 | camera.js, `zoomAt` | A safety stop. You are normally moved into a new world long before. |

## Limits worth knowing

- **Endless is not the same as endlessly different.** There are ten figures and 640 patches. The arrangement and colours keep changing, but you will start to recognise things. More figures is the cure.
- Figures at the edge of a window are cut off by it. That is correct (it is a window), but some people may prefer whole figures only.
- World ids are 32-bit numbers. In principle two places far apart could be the same world. You will not notice.
