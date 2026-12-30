# Endless zoom

Two peacocks you can zoom into for ever, and out of for ever. One engine runs both; the drawings are those of the mockups, unchanged.

| Page | Drawing | What repeats |
|---|---|---|
| [`dist/one-rule.html`](dist/one-rule.html) | [`mockups/one-rule`](../mockups/one-rule/README.md) | Every shape holds whatever the biggest one of that shape holds |
| [`dist/every-shape.html`](dist/every-shape.html) | [`mockups/every-shape`](../mockups/every-shape/README.md) | Every closed shape is filled with smaller copies of itself |

Drag to move. Pinch, mouse wheel, + and − or double-click to zoom. **Dive** falls in by itself, **Home** goes back to the start.

![One dive into the one-rule peacock](images/one-rule-dive.jpg)

![One dive into the every-shape peacock](images/every-shape-dive.jpg)

*Twelve moments from one dive of each. Each picture is 3.7 times closer than the one before.*

## How it can go on for ever

**In.** A computer keeps about 16 digits, so a position measured from the first peacock is useless after a few hundred million million times. So nothing is measured from there. You are always "in some shape": the smallest one that fills the screen. When a shape inside it grows to fill the screen, that one takes over, and everything outside becomes just a way back. (`travel.mjs`)

**Out.** The whole picture has the outline of a feather, and feathers hold the whole picture. So when you zoom out from the start, the peacock turns out to be a feather in a bigger peacock, and that one in a bigger one. Which feather it is follows from a fixed number, so it is the same every time.

**Only what you see is painted.** A shape off screen is skipped with everything in it. A shape under two or three pixels becomes a dot of its *average* colour, worked out in advance with everything in it, so nothing flashes when it grows and opens up. Going deeper costs nothing extra.

**Ready for the next move.** When you stop, the page paints your view in full sharpness, then a whole screen more on every side, a little coarser. While you move, it paints the place where you will be when the picture is ready. Everything else is thrown away: never more than about six pictures are kept.

**Small copies are stamped.** At the size of a fingernail a feather is full of tiny things, and there are hundreds of them. Each is drawn once from its shapes at that size and then reused. This is 3 to 10 times faster, and slightly closer to the exact picture than drawing the specks one by one.

## Always something to see

There is plain colour between the shapes, and black in the lines. Zooming straight into either would show nothing else for ever. So the zoom holds still at the *nearest point that has something in it all the way down*, instead of exactly under the pointer. Mostly that is a few pixels away. It is still a pure zoom: only the fixed point is chosen with care. (`footing` in `travel.mjs`)

A dive picks its route in the same spirit: large shapes, away from lines, the bird roughly upright, and not the same shape again and again.

**The two drawings differ here, and it shows what the one rule is worth:**

- In **one-rule**, every way in leads back to a whole peacock, except into her beak, which is plain.
- In **every-shape**, only the feathers, the ground they lie on and the body do. Her beak, eye, petals and beads hold only copies of themselves: go into a bead, and it is beads for ever. The dive avoids them; you can still go there by hand.

## Tests

`node endless/test.mjs` opens both pages in a real Chrome and uses them with real mouse, wheel, key and touch events. About five minutes. Last run, 30 December 2026, everything passed:

| | one-rule | every-shape |
|---|---|---|
| Same drawing as the mockup, average difference | 2.0 of 255 | 1.7 of 255 |
| Painted from the nearest shape, or from one 20 million times larger: pixels that differ | 0% | 0% |
| In by 10^291 times and back out by the same steps | ends where it began | ends where it began |
| Zooming changes scale and nothing else: shrunk back, it lies on the picture before | yes | yes |
| Mouse wheel at 30 random spots, to 10^38 times: empty views | 0 | 0 |
| Zooming out to 10^29 times: empty views, or edges showing | 0 | 0 |
| 40-second dive: frames with an uncovered edge | 0 of 2,399 | 0 of 2,398 |
| Time per frame | 17 ms (60 a second) | 17 ms |
| Sharpness while moving (always 100% once you stop) | 98% | 61% |
| Works where a host forbids `eval` and outside files | yes | yes |

That was a slow computer: two processor cores and no graphics chip, so one background worker. The page uses up to six.

**Not tested:** Safari, Firefox, a real phone (only an imitated one), a very large screen, the pages inside the Claude app.

## Files

| | |
|---|---|
| `one-rule.mjs`, `every-shape.mjs` | Turn a mockup's drawing into "shapes that hold shapes". A new design needs one file like these. |
| `world.mjs` | Average colours, ways out, which shapes lead on for ever |
| `travel.mjs` | Where you are, where a zoom holds still, where a dive goes |
| `paint.mjs` | Paints one part at one size |
| `worker.js`, `page.js`, `page.html` | The page and its background workers |
| `build.mjs`, `test.mjs`, `stills.mjs` | Tools |

```bash
npm run endless:build     # writes endless/dist/
npm run endless:test
node endless/stills.mjs   # the pictures above
```

`every-shape.mjs` repeats a few lines from the mockup's `paint.mjs`, because the mockups are kept exactly as they were.
