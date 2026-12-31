# Endless — setup

**Not deployed yet.** This folder is ready to be. Nothing has been created on Cloudflare or GitHub for it.

Live, once deployed: https://endless.apparentlyworks.com · Pages host: write the real one here · Record: aw-platform `projects/endless.md`

## Before you deploy

This follows the deployment contract and the playbook in `aw-platform`. Steps 0 and 1 of the contract are done, apart from what is listed under "Not checked yet". Everything from step 2 on is still to do.

1. **The public repo (step 2).** This folder is a complete repo by itself. To cut a clean one without the workshop's history, run this in the workshop repo (`cybercryptixcoder/art-of-india`):

   ```sh
   mkdir ../endless && git archive HEAD:atlas | tar -x -C ../endless
   ```

   It builds there without the workshop: the drawings are in `data/`.
2. **Pages, subdomain, analytics (steps 3 to 5)** with the settings below.
3. **Check it live (step 7).** `URL=https://endless.apparentlyworks.com node test.mjs site page phone` runs the tests against the live site.
4. **Short link and record (steps 8 and 9).** What the record needs is at the end of this page.

If the name or the address changes, change `site.json`, `package.json` and the README. Everything else follows from `site.json`.

## Cloudflare Pages
- Project: endless · production branch: main · root directory: / · build: `npm run build` · output: `dist`
- If it is deployed from the workshop repo instead: root directory `atlas`, everything else the same
- Previews: every branch at `<branch>.<pages-host>.pages.dev`
- Web Analytics: on, after the subdomain is Active

## Bindings
none

## Variables (plain text)
| Name | Value or default | What it does |
|---|---|---|
| NODE_VERSION | 22 | Same as `.nvmrc` |

## Secrets (names only)
none

## Workers (if any)
none on Cloudflare. The page starts its own background workers in the visitor's browser, from `assets/`.

## Data
none. Nothing is stored, on a server or in the browser. The address after `#` holds the art form, the style and the colours.

## Headers
`public/_headers` is the baseline of `aw-platform`, not loosened. One rule is added: files in `assets/` may be kept for a year, because their names change with their content.

## Run locally
```sh
npm start                                     # http://localhost:8080, with the same headers
npm install && npm test                       # everything, about 20 minutes
node test.mjs site page phone                 # the page and its buttons, about 2 minutes
npx playwright install webkit firefox         # then BROWSER=webkit (the engine of Safari) or BROWSER=firefox
npm run one-file                              # one-file/index.html: everything in one file, for hosts that take only one
```

## Deploy and roll back
Push to main deploys. Roll back: Pages project → Deployments → roll back to the last good one.

## Checked on 31 December 2026
On the built site, with these headers:
- **Chrome:** every button and key, every art form (switch, zoom, mouse wheel, a dive, zooming out), a phone at 390, 360 and 320 pixels.
- **The engine of Safari, and Firefox:** the same buttons, keys and phone sizes, and deep zooms and dives in some of the art forms.
- **Cloudflare's own Pages runtime on this computer** (`wrangler pages dev`): the page, the headers, the 404 page, the phone.
- A slow connection, a broken one, a browser that is too old, and no JavaScript: each shows a clear message.
- The first visit loads about 105 KB. The shapes of another art form are 12 to 73 KB more.

## Not checked yet
- **A real iPhone, and Safari on a real Mac.** In Safari's engine a dive ran at about 20 frames a second here, on a computer without a graphics chip, where Chrome ran at 60. The page's own work is about 1 ms of each frame, so a real device should do much better, but nobody has looked. Do this before showing it to people.
- The live address, the link preview in a real chat, and the analytics beacon. They need the site to be up.

## For the project record
- **What it is:** Indian art you can zoom into for ever: nineteen art forms, each drawn as a picture that holds itself.
- **Workers, Storage, Accounts, Secrets:** none. **Variables:** NODE_VERSION.
- **Owner approvals:** the name Endless (2026-12-31). Creating the public repo and going live still need his yes.
- **Compliance check (rules §4):** all six answers are No. No price, payment, donation or affiliate link. No company wording: the page says "Built by Shreyas Naik". Not for a business. No user data. Nobody else works on it.
- **Notes:** baseline headers, not loosened, plus the cache rule above.
