# How it works

> Every shape holds whatever the biggest one of that shape holds.

Each picture starts as one drawing: a set of shapes, and for each kind of shape a list of what it holds. A leaf holds a forest, and that forest has leaves. So the list never ends, inwards or outwards.

## How it can go on for ever

- **You are always "in" some shape,** the smallest one that fills the screen. Positions are measured from there, never from where you began, so no number grows too large. When a shape inside it fills the screen, that one takes over. (`travel.mjs`)
- **Zooming out works the same way.** The whole picture is itself a leaf, or a bead, or a door, in a bigger one.
- **Only what is on the screen is painted.** A shape outside it is skipped with everything in it. A shape too small to make out becomes a dot of its average colour, so nothing flashes when it grows and opens up. Going deeper costs nothing extra. (`paint.mjs`)
- **Small copies are stamped.** Each is drawn once at its size and then reused.
- **While you move,** the page shows the latest pictures, moved and scaled. Background workers paint the place where you will be when they are ready. When you stop, it is painted in full sharpness, and then a whole screen more on every side.

## Always something to see

There is plain colour between the shapes. Zooming straight into it would show nothing else for ever. So the zoom holds still at the nearest point that has something in it all the way down, instead of exactly under the pointer. A dive picks its route the same way: large shapes, away from lines, and not the same shape again and again.

## Styles

A style decides colours, lines and depth. It never moves or changes a shape. That is why your place stays exact when you switch. (`styles.mjs`)

- **Painted:** flat colour with outlines.
- **Carved:** raised from the ground or cut into it, with light from the upper left, whichever way a shape is turned. All of it is flat colour in proportion to the shape, with no gradients. In each shape all shadows are painted first, then the shapes, so one never darkens its neighbour.
- **Drawn:** lines only. Dark on light and light on dark take turns.

The lines inside the shapes, such as eyes, veins and folds, belong to the kind of shape, so they follow the one rule too (`lines.mjs`). Warli has none, because with them it stopped looking like Warli.

## The front page

Plain HTML that works without scripts. `front.js` only moves things. (`front.html`, `front.js`, `landing/`)

- **The flowers** are single shapes of the art forms, cut out (`landing/prints.mjs`) and placed on stems by hand (`landing/sprays.mjs`). One number per spray says how far it has grown, and CSS works out the rest.
- **The peacock** is not a film. Every picture holds an upright copy of itself. Zooming about the one point that stays where it is, that copy grows until it lies exactly where the whole picture was. Background workers paint the part you see, and it is cut to the outline of the whole. After three feathers the first colours come round again, pixel for pixel. (`lens.js`) Resting on a picture in the gallery does the same.
- **The map** is drawn like cloth: rows of whole shapes, every other row moved by half, and no shape cut (`weave` in `compose.mjs`, `landing/cloths.mjs`, `landing/map.mjs`).
- **Depth** comes from moving things at different speeds while you scroll. With "reduce motion" switched on nothing moves.

All of its pictures are made beforehand with the engine, so that the build needs no browser:

```sh
node landing/make.mjs     # after changing a drawing, a print, a spray or the map
node landing/own.mjs      # after changing /make or the opening: its three examples, and the link preview
```

## Make your own

`make.html`, `make.js` and `make-worker.js`. The worker has the whole engine, and `compose.mjs` to make new drawings out of an art form's shapes.

- **Words** are written on a hidden canvas by the browser, so every script works that the device can show. From the grey of the letters come their outlines, and cloth is laid into each one.
- **Patterns** are laid out so that one repeat joins up with the next.
- **Pictures** use the same zoom as the live view. *Somewhere else* makes a dozen dives and keeps the place where things stand upright and there is most to see.
- **Downloads** are painted anew at full size, not enlarged.

## How the site is put together

`npm run build` writes `dist/`:

| | |
|---|---|
| `index.html`, `view.html`, `make.html` | The front page, the live view and the page to make your own: their styles and words. No scripts in them, so the strict security headers can stay as they are |
| `assets/front.*.js`, `assets/app.*.js`, `assets/make.*.js` | The script of each page |
| `assets/worker.*.js`, `assets/make-worker.*.js` | The engine, for the background workers. Plain code, no libraries |
| `assets/<art>.*.json` | The shapes of one art form, loaded when it is needed |
| `assets/<art>.*.webp` | Its small picture, loaded when the gallery shows it |
| `assets/print-*`, `whole-*`, `cloth-*`, `own-*` | The pictures of the front page |
| `404.html`, `_headers`, icons, `share.jpg`, `credits.txt` | The rest, from `public/` |

The names in `assets/` change with their content, so a browser never mixes an old file with a new one.

## Files

| | |
|---|---|
| `site.json` | Name, title and address |
| `arts.mjs` | The list of art forms: names, places, where each drawing comes from, how it opens |
| `data/` | The drawings as plain data, and the small pictures |
| `pack.mjs`, `lines.mjs` | Turn a drawing into that data. Only used where the drawings are: in the workshop repo |
| `place.mjs`, `world.mjs`, `travel.mjs`, `paint.mjs`, `styles.mjs` | The engine |
| `front.html`, `front.js`, `lens.js`, `landing/` | The front page |
| `page.html`, `page.js`, `worker.js` | The live view, `/view` |
| `make.html`, `make.js`, `make-worker.js` | Make your own, `/make` |
| `compose.mjs` | Makes new drawings out of an art form's shapes |
| `404.html`, `public/` | The rest |
| `build.mjs`, `serve.mjs` | Build it, try it |
| `test.mjs`, `test-front.mjs`, `stills.mjs`, `tools.mjs` | Test it, make its pictures |

The drawings are designed in the workshop repo, [art-of-india](https://github.com/cybercryptixcoder/art-of-india), in the folder `mockups`, together with every earlier attempt and what was learned from it.

## Adding an art form

In the workshop repo:

1. Draw it like one of `mockups/ten/arts`: one plan, one rule. `draw.mjs` there checks it.
2. Look at the picture. Then add one entry to `arts.mjs`, and lines for new kinds of shapes to `lines.mjs` if they need any.
3. Say in `landing/cloths.mjs` which state it belongs to and how it is printed there. Then `node landing/make.mjs`.
4. `npm run build`, `node stills.mjs thumbs`, `npm run build` again, and `ONLY=yours node test.mjs engine tour`. Then `node test.mjs front make`.

## What the tests check

| | |
|---|---|
| Painted from the nearest shape, or from one a million times larger: pixels that differ | at most 0.33%, in all 57 pairs of art form and style |
| In by 10^194 times and back out | less than 0.00000001 pixels off |
| Zooming changes scale and nothing else: shrunk back, it lies on the picture before | all 19 |
| Mouse wheel to 10^11 times, and out past the start: empty views | 0, all 19 |
| A dive: frames with an uncovered edge | 0, all 19 |
| Time per frame in Chrome, on a slow computer without a graphics chip | 17 ms (60 a second), all 19 |
| The front page: three feathers in, compared with the start | the same, 0.00 apart |
| Make your own: every art form in words, patterns and pictures; a download compared with the screen; one repeat joins up | all 19 |

What was checked in which browser, and what was not, is in [SETUP.md](SETUP.md).

**Known limits**

- Carved pictures are the most work, so on a slow computer they are soft while a dive is moving. They are always sharp once you stop.
- Now and then a dive passes through a moment of plain colour, mostly in Warli, which leaves space empty.
- Zoomed in very far, a line can look like a broad band of colour. It is still the same line.
