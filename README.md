# Art of India

**The traditional art forms of India as endless worlds.** Wander in any direction. Zoom into any figure and find another scene living inside it, and another inside that, for as long as you like.

> **The current version is [Endless](atlas/README.md), in the folder `atlas`:** nineteen art forms on one page, from Madhubani and Warli to Konark's wheel and a stepwell. Each is a true fractal, painted, carved or drawn. The rest of this page describes the first version.
>
> ![Every art form, painted, carved and drawn](atlas/images/styles.jpg)

![Endless Madhubani](docs/images/hero.jpg)

The first art form is **Madhubani** (Mithila painting), from Bihar. Fish, elephants, peacocks, trees, lotuses, suns, turtles, birds, women and snakes, with every gap filled with flowers. It is all drawn live by code: no image files, no image generator, no libraries.

## Try it

Download [`first/index.html`](first/index.html) and open it in Chrome. That one file is the whole thing.

| | |
|---|---|
| Drag, or scroll with two fingers | Wander |
| Pinch, mouse wheel, or + and − | Zoom |
| Double-click a figure | Step inside it |
| Dive, or the space bar | Fall inward forever |
| New world | A different one every time |

## A real zoom

![Zooming into a fish](docs/images/zoom-into-a-fish.jpg)

What you see from far away is what you find when you get there. Nothing fades, swaps or loops, and a test makes sure of it. Zoom out, and the scene you were in turns out to be inside something bigger.

## The figures

![The ten figures, by day and by night](docs/images/figures.jpg)

## Read more

**New here, or picking this up from someone else? Start with [HANDOFF.md](HANDOFF.md).**

| | |
|---|---|
| [01 The concept](docs/01-concept.md) | What this is, how it should feel, and the one rule |
| [02 Fractals and tiling](docs/02-fractals-and-tiling.md) | Inward, outward, deeper, replacement, tiling: explained, with an [interactive page](docs/interactive/fractal-types.html) |
| [03 Glossary](docs/03-glossary.md) | Every term used here |
| [04 Inspiration](docs/04-inspiration.md) | An alphabet, an endless Chinese landscape, and an infinite zoom |
| [05 Indian art forms](docs/05-indian-art-forms.md) | Nineteen traditions, and what makes each itself |
| [06 Research](docs/06-research.md) | Papers and projects, and whether this has been done before |
| [07 How it works](docs/07-how-it-works.md) | The engine, in plain words |
| [08 Code reference](docs/08-code-reference.md) | Every file and its main functions |
| [09 Adding figures and art forms](docs/09-adding-figures-and-art-forms.md) | Step by step |
| [10 Testing](docs/10-testing.md) | What is checked, and what isn't yet |
| [11 History and lessons](docs/11-history-and-lessons.md) | What was tried, what broke, and why |
| [12 Ideas and next steps](docs/12-ideas-and-next-steps.md) | Where it could go |

## Make a wallpaper

```bash
npm install && npm run first:build
npm run stills -- poster --seed 7 --across 14 --w 3840 --h 2160 --out wallpaper.png
```

## Credit

The figures and code were made for this project. The tradition belongs to the artists of Mithila, who have kept it alive for generations. This work is in their style, not from their hands; please name the tradition wherever you show it.

No licence has been chosen yet, so please ask before reusing anything.
