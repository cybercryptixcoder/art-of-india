# Art of India: one page, nineteen art forms

One page on which every drawing is a fractal you can zoom into for ever, and out of for ever. Switch between nineteen art forms, three styles and several colourings. **This is the current version of the project.**

> **Every shape holds whatever the biggest one of that shape holds.**

Open [`dist/index.html`](dist/index.html). It is one file and needs nothing else.

![Every art form, painted, carved and drawn](images/styles.jpg)

*All nineteen. For each: painted, carved, drawn.*

![A dive into the doorway](images/dive-doorway.jpg)

*Twelve moments from one dive, each 3.8 times closer than the one before: a doorway, a dancer on it, a bead on her, a flower on the bead, and in the flower the whole doorway again.*

More: [a dive into Gond](images/dive-gond.jpg), [a dive into the stepwell, drawn](images/dive-stepwell.jpg).

## What you can do

| | Mouse or finger | Key |
|---|---|---|
| Move | drag | arrows |
| Zoom | wheel, pinch, double-click, + and − | + and − |
| Fall in by itself | **Dive** | space |
| Another art form | **All art forms**, or the arrows beside it | `[` `]`, G for the gallery |
| Another style | **Painted, Carved, Drawn** | 1, 2, 3 |
| Other colours | the two dots | C |
| Back to the start | the little house | H |

- Another style or colouring keeps your exact place, however deep you are. Another art form starts at its beginning.
- The address holds the art form, the style and the colouring (`#doorway/carved/1`), so it can be shared. It does not hold the place yet.

## The nineteen

**Painted:** Madhubani, Gond, Warli, Pattachitra, Pichwai, painted arches of Jaipur. **Cloth, floor and clay:** Kalamkari, Ajrakh, Kolam, Lippan. **Carved in stone:** temple tower, temple wall, marble ceiling, sun wheel, temple doorway, gopuram, palace front, stone window, stepwell.

The drawings are those of [`mockups/filled`](../mockups/filled/README.md) (the peacock called "denser"), [`mockups/ten`](../mockups/ten/README.md) and [`mockups/carved`](../mockups/carved/README.md). Those pages say what each one is taken from and where it differs from the real thing. The mockups are unchanged.

## The three styles

A style decides colours, lines and depth. It never moves or changes a shape.

| | |
|---|---|
| **Painted** | Flat colour with outlines |
| **Carved** | The same colours, raised from the ground or cut into it. Light comes from the upper left, whichever way a shape is turned. Flat colours only, no gradients |
| **Drawn** | Lines only. Dark on light and light on dark take turns |

The carved art forms open as **Carved**, Lippan too, since it is raised clay. The others open as **Painted**. Once you choose a style, it stays.

## What dropping the one-line rule brought

The first mockups had to be drawn with one unbroken line. The owner dropped that rule on 30 December: it was only there because nothing else ruled the drawing, and now the fractal rule does. So shapes can have lines *inside* them (`lines.mjs`): eyes, ears, manes, scales, veins in leaves, folds in clothes, and a second outline within the first, as in Madhubani.

- They belong to the kind of shape, so they are the same at every size and follow the one rule.
- They lie under the shapes, never over them. Nothing is covered by them.
- **Warli has none.** Its figures are plain white shapes, and lines in them would make it something else.

## How it works

The idea is that of [`endless`](../endless/README.md), and is explained there: you are always "in" the smallest shape that fills the screen, so no number ever grows too large; only what is on the screen is painted; tiny shapes become a dot of their average colour; small copies are stamped. New here:

- **One engine for all.** `pack.mjs` turns a mockup's drawing into plain data. The engine knows nothing about any art form.
- **Depth.** All shadows and lit edges in a shape are painted first, then the shapes. So one shape never darkens its neighbour, and what you see does not depend on the order. An edge that is larger than the screen is worked out only where it crosses the screen.
- **A look** is a number for "this colour set, this colour in it, raised or cut in". Changing style or colours swaps the table of looks and leaves the shapes alone. That is why your place stays exact.
- **The dive** also avoids places covered by a line, very small shapes and shapes it has just seen.

## Tests

`npm run atlas:test` uses the page in a real Chrome, with real mouse, wheel, key and touch events. About 20 minutes. Last run, 31 December 2026, everything passed:

| | |
|---|---|
| Painted from the nearest shape, or from one a million times larger: pixels that differ | at most 0.33%, in all 57 pairs of art form and style |
| In by 10^194 times and back out | less than 0.00000001 pixels off |
| Three dives of 200 steps per pair: empty views | 0 of 45 places looked at, in every pair |
| Zooming changes scale and nothing else: shrunk back, it lies on the picture before | all 19 |
| Mouse wheel to 10^11 times: empty views | 0, all 19 |
| 10-second dive: frames with an uncovered edge | 0 of about 600, all 19 |
| Time per frame | 17 ms (60 a second), all 19 |
| Sharpness during a dive (always 100% once you stop) | painted 66 to 97%, carved 50 to 75% |
| Switching to another art form | 0.6 to 1.4 seconds |
| Every button and key, the gallery, a phone 390, 360 and 320 pixels wide | yes |
| Works where a host forbids `eval` and outside files | yes |

That was a slow computer: two processor cores and no graphics chip.

Also opened by hand as a claude.ai page in Chrome on a Mac: the picture was there after about a second, and the gallery, a dive and changing the style during it worked.

**Not tested:** Safari, Firefox, a real phone (only an imitated one), a very large screen.

**Known limits:**
- Carved pictures are the most work, so they are the softest while a dive is moving.
- Now and then a dive passes through a moment of plain colour. In Warli most of all, because Warli leaves space empty.
- Zoomed in very far, a line can look like a broad band of colour. It is still the same line.

## Before showing it to many people

- No artist of any of these traditions has seen it. The gallery says "Drawn by a program in the style of these traditions, not by their artists."
- Gods and sacred figures are left out on purpose.

## Files

| | |
|---|---|
| `arts.mjs` | The list: names, places, where each drawing comes from, how it opens |
| `pack.mjs` | Turns a drawing into data. Results are kept in `data/` and redone when the drawing changes |
| `lines.mjs` | The lines inside each kind of shape |
| `styles.mjs` | Painted, carved, drawn |
| `world.mjs` | Average colours, depth, ways out, which shapes lead on for ever |
| `travel.mjs` | Where you are, where a zoom holds still, where a dive goes |
| `paint.mjs` | Paints one part at one size |
| `page.html`, `page.js`, `worker.js` | The page and its background workers |
| `build.mjs`, `stills.mjs`, `test.mjs` | Tools |

`place.mjs` is shared with [`endless`](../endless), so keep that folder.

```bash
npm run atlas:build                      # writes atlas/dist/index.html
npm run atlas:test                       # everything
node atlas/test.mjs tour                 # one part: engine, page, tour or phone.  ONLY=gond,wall for some art forms
node atlas/stills.mjs thumbs             # the small pictures of the gallery, after a drawing has changed
node atlas/stills.mjs sheet              # the overview above
node atlas/stills.mjs dive               # the dives above
```

## Adding an art form

1. Draw it like one of [`mockups/ten/arts`](../mockups/ten/arts): one plan, one rule. `draw.mjs` there checks the rules of level 1.
2. Look at the picture. Then add one entry to `arts.mjs`, and lines for new kinds of shapes to `lines.mjs` if they need any.
3. `node atlas/stills.mjs thumbs`, `npm run atlas:build`, and `ONLY=yours node atlas/test.mjs engine tour`.
