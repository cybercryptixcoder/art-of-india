# Handoff

*As of 31 December 2026. Keep this page current: whoever stops working updates it.*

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

- Whether to keep "All rights reserved" (added when it went live, as Apparently Works requires) or choose another licence.
- Which art form comes next.
- The final name.
- Whether to show it to a Mithila artist, and who.

## Where it is published

**Live at https://endless.apparentlyworks.com** since 31 December 2026, on Cloudflare Pages under Apparently Works. A push to `main` deploys it. How it is set up: [docs/SETUP.md](docs/SETUP.md). The platform's record is `projects/endless.md` in `cybercryptixcoder/aw-platform`.

For going live the page changed in three small ways, none in the engine: the Mukta font is now embedded instead of fetched from Google, the page has share tags and an icon, and the build writes `dist/_headers` (security headers with the hashes of the two scripts) and copies `public/og.jpg`.

It also exists as a private claude.ai artifact called **Endless Madhubani** (id `e1c1e6f7-76ab-4a0f-8a39-a5c2a5c629d5`). Only the owner can open it. To update it, publish `dist/index.html` as its `index.html`.

**The published copy is older than this repo.** It is the version of 21 December, without two fixes made on 29 December: the crash beside a figure, and a stray line on the sun. See [docs/11](docs/11-history-and-lessons.md).

## How the owner likes to work

- Plain words, short answers, the important thing first.
- Design first: pretty, uncluttered, easy to use. Show pictures early.
- Test in a real browser, all the way through, before saying it works.
- Say clearly how something is built, and point out any gap between what was asked and what was made. Don't call a flaw minor to soften it.
