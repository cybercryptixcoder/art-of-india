# Two fuller first levels

Two new level 1 drawings for the one-rule peacock. **Pictures only:** no endless page yet. The earlier mockups are unchanged.

The rule is the same as in [`one-rule`](../one-rule/README.md):

> **Every shape holds whatever the biggest one of that shape holds.**

## Rules for drawing level 1

The owner asked for these after a first try, in which a program had filled gaps with extra shapes. That looked rich and meant nothing.

1. **Whole shapes only.** Nothing covers, cuts or overlaps anything else. If only part of a shape can be seen, then that part is the shape, and it is not the same as the whole one.
2. **Patterns only.** Whatever is repeated belongs to a ring, a row, a mirrored pair or a regular grid: one size, even steps. Nothing is added because there was a gap.
3. **One layer.** Each kind of shape is filled in once, in its biggest, with one layer. Every other one is left empty.

`check.mjs` tests all three on the finished drawings. Both pass.

## A. The every-shape drawing, with one rule

![Levels 1 and 2](out/same-drawing-levels.jpg)

The level 1 of [`every-shape`](../every-shape/README.md) without the copies that a program had packed into it: 210 shapes of 19 kinds.

Shapes of one kind are now exactly the same. A few that lay partly over others were moved or made smaller: the small feathers between the large ones, the first and last pearl, the iris, and the tip of her body.

Only her feathers, the ground and her body lead back to a whole peacock. Beads, rays and crest hold nothing, because nothing is drawn in the biggest of them. So they stay plain at every level.

## B. A denser drawing

![Levels 1 and 2](out/denser-levels.jpg)

699 shapes of only 9 kinds. New are the petal and the fish. This is all there is to it, each kind with the one layer it holds:

![The key](out/denser-key.jpg)

**All nine lead back to a whole peacock**, the beak included.

## Files

| | |
|---|---|
| `same-drawing.mjs`, `denser.mjs` | The two drawings |
| `sheet.mjs` | What `denser.mjs` is drawn on. It offers only patterns: `one`, `pair`, `ring`, `field` |
| `paint.mjs` | Follows the rule |
| `check.mjs`, `stills.mjs` | The test, and the pictures |

```bash
node mockups/filled/check.mjs && node mockups/filled/stills.mjs
```
