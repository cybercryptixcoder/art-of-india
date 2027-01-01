# Handoff

*As of 1 January 2027. Keep this page current: whoever stops working updates it.*

> **Start with [`atlas/`](atlas/README.md).** It is the current version, and its name is **Endless**: a front page, a live view with nineteen art forms, each an endless fractal in three styles, and a page to make your own. The first version, in `src/`, is described further down.
>
> **Live at https://endless.apparentlyworks.com since 31 December 2026, deployed from this repo** (Cloudflare Pages project `endless`, `node build.mjs`, `dist`). A push to `main` here is the live deploy. The clean copy [cybercryptixcoder/endless](https://github.com/cybercryptixcoder/endless) builds the same files and is kept in step, but is not connected to Cloudflare: the owner chose this repo, knowing it bends the contract's clean-repo rule (D6). Settings: [docs/SETUP.md](docs/SETUP.md).
>
> **Do not deploy the first version.** It was prepared for that address for a short while (commit `7ced35a`), and the owner decided that Endless replaces it. Since then `npm run build` and `dist/` are Endless, and the first version is built into `first/`.

## How Endless came about

The owner judged the first version not to be a real fractal: it fills space with scattered figures, and zooming leads to more scatter. What followed, in order. Keep all of it as it is, `atlas` reads its drawings from there:

| | |
|---|---|
| [mockups/one-line](mockups/one-line/README.md) | One unbroken line. He liked the look |
| [mockups/every-shape](mockups/every-shape/README.md) | Copies fitted into gaps by a program. Rejected: many decisions instead of one rule |
| [mockups/one-rule](mockups/one-rule/README.md) | One plan, one rule: *every shape holds whatever the biggest one of that shape holds* |
| [endless](endless/README.md) | Those last two as endless zooms, the first engine. Not to be confused with the name of the site |
| [mockups/filled](mockups/filled/README.md) | A fuller peacock, and strict rules for level 1. Read them before drawing anything |
| [mockups/ten](mockups/ten/README.md) | Ten art forms |
| [mockups/carved](mockups/carved/README.md) | Eight temples and palaces, with depth |
| **[atlas](atlas/README.md)** | **All of them on one site, called Endless** |
| [mockups/gateways](mockups/gateways/README.md) | The first try at a front page, 1 January. Rejected: the art was the whole page |

**Rules he set:** one rule without exceptions; everything decided in the drawing of level 1; whole shapes only, patterns only, one layer; a real zoom. **Dropped by him on 30 December:** that a drawing must be one unbroken line.

**How the site should look, in his words (1 January):** clean, white, minimal text; "the artwork needs to sort of accent the minimalism. It shouldn't be the entire site"; like "a really beautiful white postcard or an invitation", with "some colorful flowers on the sides, in the corners", "a pleasure to look at. It shouldn't sore the eyes." He found letters decorated with art ugly as a wordmark. Keep to this on every page.

**`atlas/` is a complete repo of its own.** It builds without the rest of this one, because the drawings are kept as data in `atlas/data/`. The deployment contract (private repo `aw-platform`) asks for a clean public repo with only what ships. That is `cybercryptixcoder/endless`, a copy of `atlas/`. Make changes in `atlas/`, run `npm run build`, and copy them over with the command in [atlas/docs/SETUP.md](atlas/docs/SETUP.md).

**Where it can be seen now.** As a private claude.ai artifact called **Art of India** (id `12d2986b-933d-4fde-afa4-728c7020b3c3`), from before it was named and split into files. Only the owner can open it. To update it: `npm run atlas:one-file`, then publish `atlas/one-file/index.html` as its `index.html`.

**After it is live, not decided yet. Ask him:**
- Looking at it on a real iPhone, and in Safari on a real Mac. The engines of Safari and Firefox have been tested here, real devices have not.
- Links in the live view that remember the exact place. (Saving pictures as wallpapers is done, on `/make`.)
- The typeface of the poster he likes, *The Ramayana typeface*. It is sold by the Typecraft Initiative, and its page says nothing about use on websites. If he buys it and they allow that, it could be a choice for words on `/make`. Until then it must not be used, copied or traced.
- States without an art form are white on the map. New ones are the best reason to draw more: Bengal, Assam, Kerala and Punjab are empty.
- More art forms. [How](atlas/docs/HOW-IT-WORKS.md#adding-an-art-form).

## The first version: where things stand

**Works:** Endless Madhubani. Ten figures. Endless in every direction, in and out. A true zoom. Drag, scroll, pinch, keys, double-click to step inside, an automatic dive, new worlds.

**Not started:** a second art form, the switcher between them, export buttons, links to a place.

**The owner's goal, in short:** something cool to build, technically sophisticated *and* beautiful. Not a paper, not a business for now. Full version: [docs/01](docs/01-concept.md).

## Start here

1. Open `first/index.html`. Play for five minutes.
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

- Whether to show it to a Mithila artist, and who.

## Where it is published

As a private claude.ai artifact called **Endless Madhubani** (id `e1c1e6f7-76ab-4a0f-8a39-a5c2a5c629d5`). Only the owner can open it. To update it, publish `first/index.html` as its `index.html`.

**The published copy is older than this repo.** It is the version of 21 December, without two fixes made on 29 December: the crash beside a figure, and a stray line on the sun. See [docs/11](docs/11-history-and-lessons.md).

## How the owner likes to work

- Plain words, short answers, the important thing first.
- Design first: pretty, uncluttered, easy to use. Show pictures early.
- Test in a real browser, all the way through, before saying it works.
- Say clearly how something is built, and point out any gap between what was asked and what was made. Don't call a flaw minor to soften it.
