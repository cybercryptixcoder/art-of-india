# Code reference

The code explains itself in comments. This page is a map: what is where, and what calls what. Read [07, how it works](07-how-it-works.md) first.

## How the files fit together

```
src/page.html            the page: buttons, colours, share tags, slots for the font, icon and two scripts
src/fonts/               Mukta, embedded in the page as data (no request to Google)
src/favicon.svg          the tab icon, embedded in the page
src/_headers             security headers for the live site; build.mjs adds the scripts' hashes
public/                  copied into dist/ as is (og.jpg, the share picture)
src/engine/kit.js        curves, brush, random numbers           ┐
src/engine/madhubani.js  the ten figures, filler, colours        │ joined into <script id="engine">,
src/engine/patches.js    packing figures and filling gaps        │ run by the page AND by every worker
src/engine/worlds.js     which patch goes where, child worlds    │
src/engine/paint.js      worlds to pixels                        ┘
src/app/camera.js        where you are, moving between worlds    ┐
src/app/screen.js        WebGL, or plain canvas                  │ joined into one second script,
src/app/tiles.js         which tiles are needed, workers, cache  │ page only
src/app/frame.js         composing one frame                     │
src/app/motion.js        drag, pinch, keys, dive                 │
src/app/main.js          start, resize, new world, main loop     ┘
```

These are plain scripts that share one scope, **not** ES modules: a name defined in one file is visible in the next. `build.mjs` joins them in the order above. It is done this way so the finished page is a single file whose engine can be handed to workers as text. The engine must not touch `document`, except in `mk()` as a fallback.

## What happens each frame

```
tick()                                    main.js
 ├─ step(dt)        apply flicks, zoom, glide or dive      motion.js
 │   └─ move / zoomAt ─> settleIn()       camera.js
 ├─ store()         up to 3 finished tiles to the screen   tiles.js
 ├─ frame()         draw tiles, list the missing ones      frame.js
 │   └─ cover() ─> address()              which tiles are needed
 └─ dispatch()      hand the list to idle workers          tiles.js
                      └─ renderTile() ─> paint() ─> paint() for each window ...    (in the worker)
```

## The functions

Taken from the comments in the code on 29 December 2026. If the two ever disagree, trust the code.

### `src/engine/kit.js`

| Name | What it does |
|---|---|
| `rng(a)` | Seeded random numbers (mulberry32). The same seed always gives the same sequence, which is what makes every world repeatable: nothing in the picture ever uses Math.random(). |
| `lerp` | Straight-line blend from a to b. t = 0 gives a, t = 1 gives b. |
| `pick` | Pick one entry of array a, using random source r. |
| `shape(P, closed = true)` | A smooth outline through points (Catmull-Rom turned into Beziers). A point [x, y, 1] is a sharp corner. |
| `disc(x, y, rx, ry = rx, rot = 0)` | A circle or ellipse, optionally rotated, in the same {p, pts} form as shape(). |
| `ribbon(line, wid, n = 16)` | A tapering band that follows a centre line: necks, trunks, tails, snakes, arms. |
| `bez` | A Bezier curve through any number of control points. Returns a function t -> [x, y]. Made for ribbon(). |
| `petal(cx, cy, a, r0, r1, w, tip = 0.62)` | One pointed petal or leaf. |
| `class Brush` | A thin wrapper over a 2D canvas context. Every method returns the brush, so calls can be chained. k scales all line widths at once: use it when a figure is drawn into a larger box, so its lines do not get fat. Shapes may be a Path2D or anything with a .p that is one. |
| `Brush.fill(s, c)` | Fill a shape with a flat colour. |
| `Brush.line(s, c, w, dash, cap = 'round')` | Stroke a shape. dash is a canvas dash pattern; cap 'butt' gives square ticks. |
| `Brush.dots(s, c, d, gap)` | A row of round dots along an outline: dots of diameter d, spaced gap apart. |
| `Brush.seg(x1, y1, x2, y2, c, w)` | One straight line. |
| `Brush.curve(P, c, w)` | A smooth open curve through points. |
| `Brush.dot(x, y, r, c)` | A filled circle. |
| `Brush.ring(x, y, r, c, w)` | A circle outline. |
| `Brush.clip(s, fn)` | Run fn with drawing limited to the inside of a shape. |
| `Brush.dbl(s, ink, paper, w = 0.055, tick = 0.028)` | The Mithila double line: two parallel lines with fine ticks between them. This one stroke does more than any other to make a figure read as Madhubani. Three strokes on one path: wide ink, narrower paper, then a dashed ink stroke whose dashes become the ticks. |
| `pathOf(pts, w = 1, h = 1, k = 1)` | A plain closed path from sampled points, stretched by w,h and shrunk about its own centre by k. |

### `src/engine/madhubani.js`

| Name | What it does |
|---|---|
| `MB` | The figure table. Everything the packer can place. |
| `scales(b, x0, y0, x1, y1, s, c, w)` | Rows of overlapping U-shaped scales or feathers over a rectangle. Clip to a body before calling. |
| `almond(b, x, y, w, dir, c)` | The big almond-shaped Mithila eye, with brow. dir flips which corner droops. |
| `beadEye(b, x, y, r, c)` | The round animal eye: rings of ink and paper, and a glint. |
| `leaf(b, x, y, a, l, w, fill, c, veins = true)` | One leaf with veins, growing from x,y in direction a. l = length, w = half width. |
| `rosette(b, x, y, R, n, layers, c, cols)` | A flower: one or more rings of petals. cols gives a fill (f) and a line colour (l) for each ring. |
| `MB.fish` | Fish. Window: the body behind the gill. |
| `MB.elephant` | Elephant with a saddle cloth. Window: the cloth. |
| `MB.peacock` | Dancing peacock. Window: the band of the fan. Its neck lies over the window, so it returns top(). |
| `MB.tree` | Tree of life. Window: the whole canopy. The roomiest window there is, so the dive likes it best. |
| `MB.lotus` | Lotus seen from above. Window: the centre. |
| `MB.sun` | Sun with a face. Window: the ring around the face. |
| `MB.turtle` | Turtle seen from above. Window: the shell. |
| `MB.bird` | Parrot-like bird. Window: the wing. |
| `MB.woman` | Mithila woman in profile, holding a lotus. Window: a panel of her sari, with a ticked rim. |
| `MB.snake` | Snake. The only figure with no window. |
| `sprig(b, x, y, R, a, f, f2, c)` | Filler: a stem with paired leaves. |
| `bud(b, x, y, R, a, f, f2, c)` | Filler: a half-open lotus. |
| `filler(b, x, y, R, r, c)` | One piece of filler in a free circle of radius R at x,y. What it is depends on how much room there is: rosettes and sprigs in big gaps, then buds, three-leaf sprays, ringed dots, and single dots in the smallest. |
| `RADII` | Filler sizes, tried from largest to smallest. Order matters: big gaps must be used up first. |

### `src/engine/patches.js`

| Name | What it does |
|---|---|
| `B` | B = patch size in units. RATIO = how much finer a child world is. STEP = one zoom step (three steps make a factor of 7). GR = grid cells per unit in the lookup grids. DESIGNS = number of ready-made patches. VARIANTS = versions of each figure. |
| `hash` | Turn any list of whole numbers into one well-mixed 32-bit number. All variety comes from here. |
| `mk` | A new off-screen canvas, in a worker or on the page. |
| `pen` | Its 2D context, kept in ordinary memory. Do not drop willReadFrequently: without it Chrome may put every one of thousands of small canvases on the graphics chip. See 'the black flicker' in docs/11-history-and-lessons.md. |
| `ART` | The art form in use. A second art form would be another object of this shape. |
| `pack(art, r)` | Fill a 6 x 6 patch with figures. Scans cell by cell; at each free cell picks among the figures that fit, favouring large ones and those not used yet in this patch. |
| `meta(k, w, h)` | Facts about a figure at one size, worked out once and kept: small grids (24 cells per unit) instead of real paths, because testing thousands of points against real paths took 13 seconds a frame. sil   1 where the figure is solid     win   1 inside its window (slightly enlarged) deep  distance to the window's edge, from inside, 0 outside spot  [x, y, radius] of the roomiest place in the window: where a dive aims |
| `design(n)` | Patch design number n: its figures, and the filler circles between them. The gaps come from a distance map: for every grid cell, how far is the nearest solid thing? A circle fits wherever that distance is larger than its radius. After each circle the map is updated around it. fill is a flat Float32Array, 6 numbers each: x, y, radius, radius index, variant, colour choice. |
| `exportDesign` | A design in a form that can be sent between threads. |
| `importDesign` | Accept a design made by another thread. |

### `src/engine/worlds.js`

| Name | What it does |
|---|---|
| `DUST` | DUST = how much finer dust is (7 x 7 x 7). lum = lightness of a #rrggbb colour, 0..1. apart = how different two colours are. |
| `dayOf` | Which theme suits a ground colour: 0 = day (dark figures), 1 = night (light figures). |
| `setOf` | Colour set number n for this ground, skipping any whose body would vanish into it. |
| `patchHash` | Everything about a patch follows from this number. |
| `eachPatch(W, x0, y0, x1, y1, fn)` | Call fn for every patch that touches the rectangle x0,y0..x1,y1 of world W. Odd rows are shifted by half a patch, like bricks, so the grid does not show. fn(design, X, Y, hash, bx, by, special) - X,Y is the patch's corner; special is set only on the one patch that holds the world you zoomed out from. |
| `childId` | Id of the world inside figure i of patch bx,by. |
| `parity` | 0 or 1: a nudge that keeps the tile grids of a parent and its child lined up, so tiles can be shared. |

### `src/engine/paint.js`

| Name | What it does |
|---|---|
| `sprite(key, w, h, mip, paint)` | Get a small ready-made picture, painting it with paint() the first time. mip = pixels per unit. |
| `mipFor` | Sprite sizes. The next size up is used and shrunk, so sprites are never blown up beyond 180 pixels per unit. |
| `HOLE` | Marker colour for 'this is a window, not plain ground'. No palette may use it. |
| `clamp01` | Limit to 0..1. |
| `paint(g, W, u, px, py, view, dpr, win, bare, al = 1)` | Paint world W. This calls itself for the world inside every window, and for dust, until things are too small to see. |
| `shut(b, g, belly, rim, c, top, first)` | Close a figure's window: plain body colour (first = true), its rim, and whatever lies over it, like a peacock's neck. |
| `dustOf(W, x, y)` | The dust world lying on W near a point. Its ground is null because the ground is whatever W shows there. |
| `FINE` | Probe resolution: pixels per unit of dust. Fixed, so every tile and every zoom level gives the same answer. |
| `probe(W, d, view)` | What colour lies under a piece of dust? Paints the shapes beneath it, very small, on a fixed grid. |
| `under(g, W, u, px, py, view, cw, ch)` | Paint just the flat shapes of W: no child worlds, no dust on top. |
| `sheets` | One reusable canvas per tile size. |
| `renderTile(W, x, y, size, px, dpr, draft)` | Paint one square tile. This is the only entry point the workers use. |

### `src/app/camera.js`

| Name | What it does |
|---|---|
| `clamp` | clamp: limit v to a..b. ease: smooth 0..1 ramp as x goes from a to b. |
| `quality` | quality = highest pixel density allowed (drops to 1 after repeated graphics failures)   losses = such failures W, H = window size in CSS pixels   dpr = pixel density in use   A = pixels per unit at zoom 0 now = time of the current frame   seed = which world this is. 39599 is the chosen opening view. |
| `TU` | TU, T(z) = side of a tile, in units, at zoom step z. cam = the camera. carry = other points (dive target, glide goal) that must be converted along with it. nodes = worlds visited, by key, so the same world is always the same object. |
| `unit` | unit() = CSS pixels per unit right now. Z() = total zoom since the start. |
| `spec` | The part of a world that workers need (no links upward). deep limits how many zoomed-out worlds are nested in it. |
| `link` | Get or create the child world called key, linked to N. |
| `figures(N, x0, y0, x1, y1)` | Every figure touching a rectangle of world N: {o: packed item, x, y, M: meta, kid(): the world in its window}. |
| `depthIn` | How far inside a figure's window a point is, in the figure's own units. 0 = outside. |
| `figAt` | The figure under a point of N, if any. |
| `inWindow` | If a point of N is inside some figure's window: that figure, and how deep inside. |
| `plainCache` | Answers of plain(), kept because each one means painting a tiny picture. |
| `plain(N, x, y, q)` | Is the square of N at zoom step q around x,y one flat colour? Returns the colour, or null. Dust lives on plain areas. |
| `plainAt` | The plain colour around a point, tried on a coarse square first, then a finer one. |
| `dustNode(N, x, y, c)` | The dust world at a point of N, as something the camera can be in. |
| `inside` | Does the tile centred on x,y with side t lie wholly inside world N, with a little margin? |
| `address(N, z, i, j)` | Many worlds can describe the same square of screen. This gives the one everybody agrees on, so a painted tile is reused when the camera moves in or out of a world. First climbs until the tile fits inside the world, then descends as far as it still fits. |
| `toUp` | Convert a point from a child world to its parent, and back. |
| `rise` | Move the camera out to the surrounding world / into child world k. The picture does not change. |
| `settleIn()` | Keep the camera filed under the world its centre is really in: out if it left the window, in if it entered one. |
| `look()` | Remember everything seen so far in the outermost world. |
| `surround(R)` | Give the outermost world R a parent. Nothing outside R had been decided yet, so we are free to decide now: pick a figure whose window can hold everything already seen, at a ratio of 7, 49, 343 or 2401, and build the parent around it. Once made it is fixed, so zooming back in returns to exactly the same place. |
| `move(dx, dy)` | Slide the view by dx,dy CSS pixels. |
| `zoomAt(dz, px, py)` | Zoom by dz steps, keeping the point under px,py (CSS pixels) still. |

### `src/app/screen.js`

| Name | What it does |
|---|---|
| `Screen.onLost(fn)` | fn(false) when graphics are lost, fn(true) when they are back. |
| `Screen.drop(t)` | Give a texture back: keep up to 12 spares, delete the rest. |
| `Screen.trim()` | Delete all spare textures (tile size has changed). |
| `Screen.begin(hex)` | Start a frame filled with one colour. |
| `Screen.draw(t, x0, y0, x1, y1, a)` | Draw a tile into a rectangle of canvas pixels, with opacity a. |
| `Screen.lose()` | For tests: pretend the graphics chip failed. |

### `src/app/tiles.js`

| Name | What it does |
|---|---|
| `tiles` | tiles = finished squares by key   busy = squares being painted   queue = squares wanted, best first free, workers = idle and all workers   pxOf = tile side in pixels for the three steps   limit = most tiles kept epoch = goes up when everything is thrown away, so late results are ignored warm, done = patch designs handed out / finished   local = painter used when workers are unavailable |
| `cover(z, margin = 0)` | The tiles covering the view at whole zoom step z (relative to the camera's world), plus margin extra around it. |
| `job` | What a worker needs to paint tile t. |
| `inbox` | Finished tiles waiting to be uploaded, at most 3 a frame, so uploads never cause a stutter. |
| `have` | Do we have a tile good enough to keep? Drafts stop counting once all patch designs are ready. |
| `store(key, img, draft)` | File a finished tile, dropping the least recently used ones over the limit. |
| `dispatch()` | Hand work to idle workers: wanted tiles first, otherwise prepare patch designs for later. |
| `startWorkers()` | Start 2 or 3 workers from the text of the engine script, so the page needs no other file. Messages: {warm: [from, to]} -> {share: designs}, relayed to the other workers. Anything else is a tile job. |
| `fallback()` | No workers? Paint on the page itself, one tile a frame. Slower, but it works. |

### `src/app/frame.js`

| Name | What it does |
|---|---|
| `dirty` | dirty = something changed, draw again   snap, snapT = cover shown while a new world is painted, and since when lastZ, dirZ = last zoom, and whether we are going in (1) or out (-1)   lag = tiles are late   pace = dive speed, 0.3..1 |
| `fadeOf` | Blend between two zoom steps. Only sharpness changes here, never the picture. |
| `layer(list, alpha)` | Draw a list of tiles. New ones fade in over 220 ms. |
| `ready` | Are all these tiles there and fully faded in? |
| `frame()` | Draw one frame. Two zoom steps are involved: the step below the current zoom (enlarged) and the one above (shrunk). They blend as you pass between them. Both show the same picture, so only sharpness changes. While tiles are missing, coarser and finer ones we happen to have are laid underneath. |

### `src/app/motion.js`

| Name | What it does |
|---|---|
| `vx` | vx, vy = sliding speed after a flick, CSS pixels per second   zq = zoom steps still to be applied, zp = around which point glide = a running move to a place   dive = is the endless dive on   keys = keys and buttons held down |
| `stir` | The person did something. |
| `spotOf` | Where to aim inside figure f, and how much room there is (r). |
| `fill` | Total zoom at which a window of N with radius r fills the screen. |
| `diveInto(px, py)` | Double-click: step inside the figure under px,py. Looks one world deeper first, if figures there are big enough. |
| `start(to, ms)` | Glide to {x, y, z} in ms milliseconds. |
| `pickTarget()` | Choose the next window for the endless dive: near the middle, roomy, and itself inside the window we are in. If none qualifies, search wider and accept ones that are partly cut off. |
| `setDive(on)` | Turn the endless dive on or off, and update its button. |
| `step(dt)` | Advance all motion by dt seconds. Runs every frame. |
| `drag` | Fingers or buttons currently down, by pointer id. |
| `lift` | A finger or button came up. Two quick taps in one place count as a double-click. |

### `src/app/main.js`

| Name | What it does |
|---|---|
| `wipe()` | Throw away every tile and ignore results still on their way. |
| `home()` | Go to the opening view of the current seed. A brand-new root world, with nothing around it yet. |
| `resize()` | Fit the window. Repaints in the same moment: a resized canvas is blank, and blank showed as a black flash. |
| `label` | Text of the depth counter now showing. |
| `tick(t)` | The loop. Asks for the next frame first, so one error cannot stop it. |
| `boot` | Start. s = the place saved from an earlier version of the page, if any. |
| `window.__art` | Handles for the tests in tests/. Nothing in the page itself uses them. |

## Data shapes

```js
// A patch design (patches.js)
{ items: [{ k: 'fish', x, y, w, h, flip, v, col, meta }],   // figures. v = variant, col = colour choice
  fill: Float32Array }                                      // filler, 6 numbers each: x, y, radius, radius index, variant, colour

// A world "spec", as sent to workers (worlds.js)
{ id, ground: '#f5e4c0' }                                   // an ordinary world
{ id, ground, special: { bx, by, n, i, ci, S, s, spec } }   // made by zooming out: patch bx,by uses design n and figure i holds spec
{ id, ground: null, dust: { up, b, s } }                    // dust lying on world `up`

// A world the camera can be in (camera.js): a spec, plus
{ key, up, zoff, depth, ln: { S, dz, b, s, k, w, h, flip } }
//   up = surrounding world   zoff = zoom steps from the start   ln = how to convert points: child = S * (parent - b) + s
```

## Handles for tests

`window.__art` gives tests the camera, the tiles and a few actions. The page itself never uses it. Handy in the browser console:

```js
__art.setSeed(7)                                  // go to world 7
__art.zoomAt(3, innerWidth / 2, innerHeight / 2)  // one world deeper
__art.Screen.lose()                               // pretend the graphics chip failed
```
