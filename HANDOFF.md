# Handoff

*As of 29 December 2026. Keep this page current: whoever stops working updates it.*

> **Branch `one-line`, 30 December 2026: a change of direction.** The owner judged the version on `main` not to be a real fractal: it fills space with scattered figures, and zooming leads to more scatter. The new idea is one drawing, made with one unbroken line, whose parts are smaller copies of the whole. The owner approved the look of the first design, [mockups/one-line](mockups/one-line/README.md), and then asked for one in which every closed shape repeats: [mockups/every-shape](mockups/every-shape/README.md). The owner rejected how that one worked: copies were fitted into gaps, which is many decisions instead of one rule. The third, [mockups/one-rule](mockups/one-rule/README.md), has one plan and one rule: *every shape holds whatever the biggest one of that shape holds*. The owner then asked for an endless zoom of both the second and the third: **[endless](endless/README.md), built and tested.** He then asked for a fuller level 1, as pictures first: **[mockups/filled](mockups/filled/README.md) has two, and waits for his choice.** Level 1 now has strict rules (whole shapes only, patterns only, one layer); read them there before drawing anything. He then asked for other art forms, about ten, with a focus on complexity: **[mockups/ten](mockups/ten/README.md) has ten, each at levels 1 and 2, and waits for his choice of which to take further.** Then he asked for something more complicated, from the carved walls of temples and palaces: **[mockups/carved](mockups/carved/README.md) has eight, with real depth in the stone, and waits for the same choice.** Keep all mockups as they are. Design changes to the one-rule peacock go into `plan.mjs` only; never add an exception to the rule. Next, once a drawing is chosen: make it endless (one file like `endless/one-rule.mjs`), test in Safari and on a real phone, then the art forms he picks from `mockups/ten` and `mockups/carved` (one adapter file each, like `endless/one-rule.mjs`; the endless painter does not know `relief`, `cut` and shapes without a line yet), then merging into `main`. Everything below describes `main`.

## Where things stand

**Works:** Endless Madhubani. Ten figures. Endless in every direction, in and out. A true zoom. Drag, scroll, pinch, keys, double-click to step inside, an automatic dive, new worlds.

**Not started:** a second art form, the switcher between them, export buttons, links to a place.

**The owner's goal, in short:** something cool to build, technically sophisticated *and* beautiful. Not a paper, not a business for now. Full version: [docs/01](docs/01-concept.md).

## Start here

1. `npm install && npm run build`, then open `dist/index.html`. Play for five minutes.
2. Read [the concept](docs/01-concept.md), then [history and lessons](docs/11-history-and-lessons.md).
3. Read [how it works](docs/07-how-it-works.md) before touching `src/`.
4. Pick from [next steps](docs/12-ideas-and-next-steps.md).

## What the next session should probably do

Ask the owner which of these comes first. Neither has been decided.

- **A second art form with the switcher.** Gond was suggested as next, Warli as the bolder choice. Begin with a still picture and show it before building it in. [How](docs/09-adding-figures-and-art-forms.md).
- **More Madhubani figures.**

## Decisions already made

| Decision | Why |
|---|---|
| Real nesting, never a cross-fade | The faked version was rejected by the owner at first sight |
| All artwork drawn in code from scratch | It has to be the project's own work |
| One self-contained page, no libraries | Works anywhere, nothing to break |
| Madhubani first | The most recognisable, and "no empty space" suits endlessness |
| Ratio of 7 | See [docs/07](docs/07-how-it-works.md) |
| Opening world 39599 | Chosen by eye |

## Waiting for the owner

- Which licence, if any.
- Which art form comes next.
- The final name.
- Whether to show it to a Mithila artist, and who.

## Where it is published

As a private claude.ai artifact called **Endless Madhubani** (id `e1c1e6f7-76ab-4a0f-8a39-a5c2a5c629d5`). Only the owner can open it. To update it, publish `dist/index.html` as its `index.html`.

**The published copy is older than this repo.** It is the version of 21 December, without two fixes made on 29 December: the crash beside a figure, and a stray line on the sun. See [docs/11](docs/11-history-and-lessons.md).

## How the owner likes to work

- Plain words, short answers, the important thing first.
- Design first: pretty, uncluttered, easy to use. Show pictures early.
- Test in a real browser, all the way through, before saying it works.
- Say clearly how something is built, and point out any gap between what was asked and what was made. Don't call a flaw minor to soften it.
