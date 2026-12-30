# Glossary

## Fractals and tiling

Full explanations are in [02](02-fractals-and-tiling.md).

| Word | Meaning |
|---|---|
| **Self-similar** | The whole looks like its own parts. |
| **Replace, decorate, nest** | Three kinds of rule: swap parts for bent versions; add smaller copies around; put a smaller picture inside. |
| **Inward, outward** | Same outline with ever smaller pieces; same pieces with an ever larger whole. |
| **Deeper** | Our word for nesting: zoom in and find another picture. |
| **Rep-tile** | A shape that can be cut into smaller copies of itself. |
| **Substitution** | A tiling rule: each tile splits into smaller tiles by a fixed recipe. |
| **Periodic, non-periodic, aperiodic** | Repeats exactly; does not repeat; cannot be made to repeat. |
| **Attractor** | What a shrinking rule ends up with, whatever you started from. |

## The world

| Word | Meaning |
|---|---|
| **Unit** | The basic length. A small fish is 2 x 1 units. All drawing code works in units, never pixels. |
| **Figure** | One drawn thing: fish, elephant, peacock, tree, lotus, sun, turtle, bird, woman, snake. |
| **Filler** | The flowers, leaves and dots that fill every gap. |
| **Patch** | A 6 x 6 unit square packed with figures and filler. The code also calls a ready-made one a **design**. There are 640. |
| **World** | One endless plane of patches on one ground colour. |
| **Ground** | The background colour of a world. |
| **Window** | The part of a figure that holds another world, such as the fish's body or the elephant's saddle cloth. In code: `belly`. |
| **Child, parent** | The world inside a window, and the world that window belongs to. |
| **Root** | The outermost world that exists so far. Zooming out past it creates a new one around it. |
| **Ratio** | How much finer a child world is: 7. |
| **Zoom step** | Three steps make a factor of 7. One step is the cube root of 7, about 1.91. |
| **Depth** | How many worlds in (or out) you are from where you began. |
| **Day, night** | Dark figures on light ground, light figures on dark ground. They alternate as you go deeper. |
| **Dust** | A world 343 times finer (7 x 7 x 7) that lies on plain areas of colour, so there is something to find even if you zoom into bare paper or into an outline. |
| **Seed** | The number a whole world is made from. Same seed, same world. |

## The program

| Word | Meaning |
|---|---|
| **Hash** | A function that turns a few numbers into one that looks random but is always the same for the same input. It replaces storage: nothing about the world is saved, it is worked out again when needed. |
| **Tile** | A square piece of finished picture, as in a map app. Not the same as a tile in tiling. |
| **Address** | The one agreed name for a tile, so it is reused even when the camera moves between worlds. |
| **Worker** | A background thread that paints tiles while the page stays smooth. |
| **Sprite** | A small ready-made copy of a figure, stamped instead of redrawn. |
| **Draft** | A quick first version of a tile without the tiniest worlds, replaced a moment later. |
| **Probe** | Painting a few pixels off screen to find out what colour is at a place. Used to decide where dust may go. |
| **Distance map** | A grid saying how far each spot is from the nearest solid thing. Used to find gaps for filler. |
| **Silhouette** | The solid outline of a figure. In code: `sil`. |
| **Spec** | The small description of a world that is sent to a worker. |
| **Dive** | The automatic, endless zoom inward. |

## Indian art terms

| Word | Meaning |
|---|---|
| **Madhubani, Mithila painting** | Two names for the same tradition, from the Mithila region of Bihar and Nepal. |
| **Bharni** | "Filling": the Madhubani style of solid, bright colour. |
| **Kachni** | The Madhubani style of fine line work with little colour. |
| **Kohbar** | Paintings for the marriage chamber: lotus, bamboo, fish, serpents, parrots. |
| **Chauk** | The sacred square at the centre of many Warli paintings. |
| **Tarpa** | A wind instrument. The Warli tarpa dance is drawn as a spiral of dancers. |
| **Kolam** | Patterns drawn on the ground in Tamil Nadu, often one line looping around a grid of dots. |
| **Jali** | A pierced stone screen. |
| **Shikhara** | The tower of a north Indian temple. |
| **Horror vacui** | Latin for "fear of empty space": filling every bit of the surface. |
| **GI tag** | Geographical Indication: legal protection in India for a name tied to a place. |
