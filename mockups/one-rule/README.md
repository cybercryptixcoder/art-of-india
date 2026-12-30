# One rule: a third mockup

The same peacock again, drawn from **one plan and one rule**. The first two mockups, [`one-line`](../one-line/README.md) and [`every-shape`](../every-shape/README.md), are kept unchanged.

![The picture](out/peacock.jpg)

Open [`out/index.html`](out/index.html). The numbers at the bottom show the rule at work, one level at a time. The names at the top show where each shape is used.

## Why

In `every-shape`, a program looked for gaps and fitted copies into them. So each of its 247 shapes ended up with a pattern of its own. The owner saw the problem: that is many decisions, not one rule. A fractal has **one rule, applied everywhere**, and you should be able to lay your finger on it. All the deciding belongs in the drawing, before the rule is ever used.

## The plan

![Levels 1, 2 and 3](out/levels.jpg)

*Left: level 1, the plan. Middle and right: the rule used once, and once more.*

Level 1 is drawn a single time. It uses four shapes again and again, each time exactly the same shape, only moved, turned, mirrored or resized:

| Shape | Used | The biggest one | It holds |
|---|---|---|---|
| **Feather** | 28 times | the outline of the whole picture | everything: 21 feathers, 72 leaves, the circle, her body |
| **Leaf** | 95 | the one at the bottom tip | two leaves and a circle |
| **Circle** | 46 | the disc behind her head | 43 circles, 14 leaves, 5 feathers, her head, her beak |
| **Eye** | 23 | her eye | a circle |

Her head, beak and body are used once. In the plan, only the biggest of each shape is filled in. All others are empty.

## The rule

> **Every shape holds whatever the biggest one of that shape holds.**

That is all. Nothing is added anywhere else. The consequences were not designed one by one, they follow:

- Her iris is a circle, and the biggest circle holds the bird. So there is a peacock in her pupil, with a peacock in *its* pupil.
- The necklace is made of eyes. So each one looks at you with a peacock in it.
- Every leaf in the border holds a circle, so every leaf holds the bird.

![Close-ups](out/close-ups.jpg)

Two smaller things follow the same rule: the line gets thinner exactly as much as the shape gets smaller, and colours come from the plan too (each use of a shape says whether it takes the next colour set, the one after, or the night colours).

Mathematicians call this kind of fractal *graph-directed*: several shapes, each made of smaller copies of the others.

## How we know there is no exception

- **The code cannot make one.** `plan.mjs` is a list of placed shapes and knows nothing of the rule. `rule.mjs` never mentions a shape by name; the rule itself is one line. `paint.mjs` follows it.
- **`check.mjs`** reads the plan: only the biggest of each shape may hold anything, nothing may overlap or stick out, and everything must touch, so that it can still be drawn without lifting the pen (Euler: closed loops that all touch).
- **`test.mjs`** looks at the finished picture. It magnifies all 195 shapes in turn and compares each with the biggest of its kind, pixel by pixel, colours left out. Largest difference: 0.24%.

That test earned its keep. It found that small shapes were drawn with too thick a line, which hid the pearls in every small circle, her pupil included.

## Zoom

Following a shape into itself (the top feather, the young bird, a leaf in a leaf, the pupil in the pupil) gave the identical picture every third level, down to between one and thirty billion times. Every third, because three colour sets take turns.

A sharp picture took 0.13 seconds typically and 0.31 at worst over 40 random places, on a slow computer without a graphics chip, in a 760 x 820 window.

## What to know

- **Plain colour stays plain.** Her cheek is blue and nothing else, because nothing is drawn there in the plan. To put something there, draw it in the plan; the rule then puts it everywhere that shape is used.
- **One change to the plan changes every level.** That is the point, and it is how to design with it.
- Compared with the first mockup, the border petals, beads, rays and crest were redrawn as one of the four shapes, and the inner outline was left out: it looked like a feather but did not hold one.
- Inside a black line there is only black.
- The page stops at about a hundred billion times. Tested in Chrome only.

## Files

| | |
|---|---|
| `plan.mjs` | Level 1. **Every design decision is here.** |
| `rule.mjs` | The rule |
| `paint.mjs` | Paints any part at any size |
| `check.mjs`, `test.mjs` | See above |
| `page.html`, `build.mjs`, `stills.mjs` | The page and the pictures |

```bash
cd mockups/one-rule
node check.mjs && node build.mjs && node test.mjs && node stills.mjs
```
