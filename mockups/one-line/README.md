# One-line peacock: a design mockup

A peacock in the eye of a feather. **Every feather of that peacock is this same feather**, with the same peacock in it, and so on without end. The whole picture is one closed line.

![The design](out/peacock.jpg)

This is a picture to judge, not an engine. Nothing here zooms yet.

## Why it exists

The version on `main` was judged not to be a real fractal, and that is fair. Zooming there leads from one scatter of figures to another scatter of figures. The levels are *linked*, but no figure is *made of* anything, so at any one moment you mostly see a pattern. The owner asked for two things instead:

1. **One line.** Everything connected, as if drawn without lifting the pencil. Loops are fine. Then every space the line makes is coloured, like a colouring book.
2. **A true fractal** made from a real drawing with a real outline, that goes inward forever.

## What makes it a fractal

Not the line on its own: you can draw a cat without lifting the pen, and it is still just a cat. It is the rule that **the bird's feathers are the picture itself**. Because the copies are large (about a fifth of the whole), you see three or four levels at a glance.

| Copies | How many | Size compared with the whole |
|---|---|---|
| Feathers of the fan | 9 | 19% |
| The young bird inside her | 1 | 19% |
| Between the feathers | 8 | 6% |
| At her sides | 2 | 9% |

![Zooming into the top feather](out/zoom.jpg)

*Zooming into the top feather. After 5.2 times, the feather has become the whole picture. This is exact, not similar: it is the same code drawing the same thing.*

## What makes it one line

Everything is a **loop that touches the loop it hangs from**. Walk along a line, reach a touching point, go round the loop there, arrive back where you left, carry on. A feather begins and ends at the tip of its quill, so a small feather is just one more loop, and the pen draws all of it on the way past.

![The line alone](out/peacock-line-only.png)

The code proves it: `draw()` counts how often the pen would have to jump, and `render.mjs` fails unless that is **0**. At four levels deep the line has about 2.8 million points and no lifts. Open [`out/pen.html`](out/pen.html) to watch it being drawn.

It also gives Madhubani's features a reason to be there. The ticked double border becomes a wave between two lines. A necklace is a wave that goes out and comes back.

## Files

| | |
|---|---|
| `design.mjs` | The drawing. `draw()` returns the line and the coloured shapes beneath it. |
| `palettes.mjs` | Three colour sets. Each copy uses the next one, so it stands out from what it lies on. |
| `render.mjs` | Makes everything in `out/`. Run `node mockups/one-line/render.mjs`. |
| `pen.html` | Template for the page that draws it with a pen |

## Known limits

- **It is the same picture forever.** That is what an exact fractal is. Only the colours change, in a cycle of three. If that gets dull, let the copies differ: a peacock whose feathers hold fish whose scales hold peacocks.
- **Plain patches stay plain.** You can zoom forever into any of the 20 copies, but in the middle of the blue neck there is only blue. Either more copies go there, or the zoom is steered towards the nearest one.
- **The paper around it is empty** because this is one feather by itself. In the full version you would always be inside a bigger feather, so the whole screen is drawn.
- Not seen by a Mithila artist.

## If it is approved: how to build the zoom

Much simpler than the engine on `main`. There is one picture, so no worlds, patches, dust or hashing are needed. A place is a chain of copies ("feather 3, feather 5, the young one") and a position within the last. When a copy fills the screen, make it the whole and drop the first link; when zooming out, add one. The drawing in `design.mjs` is made of points, so it stays sharp at any size. The tiles, workers, screen and controls in `src/app` can probably be reused.
