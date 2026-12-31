# The concept

## In one paragraph

A place where you can switch between the traditional art forms of India and see each one as an endless world. Scroll in any direction and the picture never stops and never settles into a repeat. Zoom into any figure and there is a whole new scene living inside it, in the same style, and inside that another, for as long as you like. Zoom out and the scene you were in turns out to be the inside of something bigger.

The first art form is **Madhubani** (also called Mithila painting), from the Mithila region of Bihar. It works today: see `first/index.html`.

## What it should feel like

- **Wonder, not dizziness.** Fractal zooms are often disorienting: everything twists, nothing is recognisable, and you lose your bearings. Here you should always see real things (a fish, a tree, an elephant) at every depth, at a comfortable size.
- **Sideways means variety, inward means more of the same.** Moving across brings different figures and arrangements. Going deeper brings the same kind of picture again.
- **Beautiful at every stop.** Any moment you pause should look good enough to hang on a wall. The design matters as much as the engineering.
- **Honest.** A zoom is a real zoom. What you see from far away is exactly what you find when you get there. See "The one rule" below.

## What it is for

- **Exploring.** First of all it is a thing to play with.
- **Design material.** Wallpapers, fabric, wrapping paper, backgrounds, seamless tiles.
- **Credit.** Every figure is drawn from scratch in code for this project. Nothing is traced, scanned or made by an image generator, so the artwork is the project's own and should be credited that way whenever it is used. The *tradition* belongs to the artists and communities who made it, and should be credited too.

It is not being built to become a research paper. If it turns out nobody has done it before, a paper is a welcome extra, not the goal.

## The one rule

> A world inside a figure exists **only** inside that figure's window. Nothing is ever faded out, moved, recoloured or swapped while you zoom. Zooming changes scale and nothing else.

The second version of this project broke the rule. It cross-faded to a different picture at each level, and it felt fake straight away. If you zoom into a blue fish, the blue must stay, and the fish's outline must leave by sliding off the edges of the screen. `tests/true-zoom.mjs` measures exactly this and must always pass. The story is in [11, history and lessons](11-history-and-lessons.md).

## Principles for whoever builds next

1. **Look first.** Draw a static picture in the new style and judge it as art before writing any engine code for it. That is how Madhubani started.
2. **Stay inside the tradition's own rules.** Each art form has a grammar: what gets outlined, what gets filled, what is never left empty. The code should hold those rules at every depth.
3. **Same place, same picture.** Everything comes from a seed. Leaving and coming back must show the identical thing.
4. **Show little on screen.** The picture is the interface. A few buttons and nothing else.
5. **Say plainly what is not done or not tested.**
6. **Ask artists.** Before a public launch, someone who actually paints in the style should look at it. See [05](05-indian-art-forms.md).

## Names

The repo is **art-of-india**. The first piece is called **Endless Madhubani**. Neither name is final.
