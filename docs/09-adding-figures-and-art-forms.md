# Adding figures and art forms

## A new Madhubani figure

The most useful thing anyone can add. Ten figures is few, and more variety is what the endlessness needs most.

1. **Pick a box** in units: `[2, 2]`, `[3, 2]`, `[2, 3]`. It has to fit in a 6 x 6 patch. Avoid long thin boxes; they are hard to pack.
2. **Add it to `MB`** in `src/engine/madhubani.js`:

```js
MB.pot = {
  sizes: [[2, 2]],
  draw(g, w, h, r, c) {
    const b = new Brush(g);
    // 1. The outline, as points. A third value of 1 makes a sharp corner.
    const body = shape([[0.55, 0.62, 1], [1.45, 0.62, 1], [1.8, 1.2], [1.4, 1.8], [0.6, 1.8], [0.2, 1.2]]);
    const window = disc(1, 1.28, 0.42);
    // 2. Fill, then pattern clipped to the body, then the double line LAST so it covers the edges.
    b.fill(body, c.body);
    b.clip(body, () => {
      for (let i = 0; i < 7; i++) rosette(b, 0.35 + i * 0.22, 0.8, 0.09, 6, 1, c, [{ f: i % 2 ? c.acc : c.acc2, l: c.out }]);
    });
    b.dbl(body, c.out, c.paper);
    // 3. What the engine needs to know.
    return { sil: [body], belly: [window], pad: 0.05 };
  },
};
```

3. **Look at it.** `npm run first:build && npm run stills` redraws `docs/images/figures.jpg` with every figure in both themes.
4. **Test.** `npm run first:test`.

### What makes a figure good

- **Recognisable at 60 pixels.** Judge it small first. If the silhouette alone doesn't say what it is, redraw the silhouette.
- **A roomy window.** The rounder and bigger, the better the zoom. Aim for a clear circle at least a quarter of the box wide.
- **Calm areas beside busy ones.** Pattern everywhere turns to grey noise.
- **Fills its box**, because gaps are filled with flowers, not with the figure.
- **Draws nothing far outside its box.** Anything more than 0.08 units out will be cut off.
- **Only uses colours from `c`.** Then it works in every colour set, day and night.
- **Uses `r` for details only**, never for the outline or the window. Those are measured once per figure and shared by all variants.
- **Hold line widths steady.** If a figure has several sizes, pass the scale as the brush's second argument so lines don't swell. See `MB.fish`.

### Return values

| | |
|---|---|
| `sil` | List of solid shapes. Filler keeps off them. |
| `belly` | List of window shapes. `[]` if it has none. |
| `pad` | Extra clear space around `sil`, usually 0.02 to 0.12. |
| `rim: 'dbl'` | Redraw the window's edge as a double line after the inner world is painted. |
| `top: g => {...}` | Repaint whatever lies over the window, like the peacock's neck. |

A figure that is new changes which figures get picked everywhere, so **every world changes**, including the opening view. If the opening no longer looks its best, choose a new seed in `camera.js` (`seed = 39599`).

## New colours

`MB_DAY` and `MB_NIGHT`, at the end of `madhubani.js`. Rules:

- Every ground colour must also be a body colour in the *other* theme. Zooming out depends on it.
- A light ground must be lighter than 0.56 on the scale of `lum()`, a dark one darker.
- Separate figure from ground by **lightness**, and never by red against green alone, so colour-blind people can read it.
- Never use `#010203`. The engine uses it as a marker.
- `npm run first:test` treats pure black as a failure, so keep ink at `#19141f` or similar.

## A new art form

**First, a picture. Then the engine.** Make a still in the new style and judge it as art. `experiments/01-static-design/` shows how small that first step can be.

### If it works by nesting (Gond, Pattachitra)

It can reuse everything. It needs one file like `madhubani.js` that provides figures, filler, filler sizes and two themes. These places are still tied to Madhubani and need to be made general:

| Where | What |
|---|---|
| `patches.js`, `const ART` | The only art form. Make it a table, and choose from it. |
| `patches.js`, `designs`, `metas`; `paint.js`, `sprites` | Caches. Their keys need the art form's name, or must be cleared on switching. |
| `paint.js` and `patches.js` | Use the global `RADII`, which should come from `ART`. |
| `camera.js`, `surround()` | Names the figures a world can turn out to be inside. Should be a list the art form provides: those with roomy windows. |
| `main.js`, `home()` | Uses `MB_DAY.grounds[0]`. |
| `frame.js`, `frame()`, and `page.html` | The paper colour `#f5e4c0`, used before anything is painted. |
| `tiles.js`, `job()` | Workers must be told which art form to paint. |
| `page.html` | The title, the description and the controls' colours. |
| `build.mjs` | The new file has to be added to `ENGINE`. |

The rest (camera, tiles, screen, motion, dust) knows nothing about Madhubani.

Two ways to switch between art forms:

- **Simple:** a picker reloads the world in the new style, at the same seed.
- **Lovely, later:** each window can open into a *different* art form. A Madhubani elephant with a Warli dance on its saddle cloth. The engine is nearly ready for it: a child world would carry an `art` name in its spec.

### If it works some other way

- **Warli** needs open space. Turn the filler off or make it very sparse. Its spiral dance wants a different arrangement from packed boxes.
- **Kolam, Ajrakh, Jali** are lines and tilings with no figures. `pack()` is wrong for them. Keep the camera, tiles and screen, and replace what `paint()` draws.
- **Stepwells and arches** are one structure repeating inward. Every world would be the same kind of room, so the camera has one way to go.

The seam to cut at is `renderTile(W, x, y, size, px, dpr, draft)`: anything that can fill in that square, the same way every time, can use the rest of the engine.
