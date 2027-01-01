# Endless — setup

Live: https://endless.apparentlyworks.com · Pages host: endless-4xr.pages.dev · Record: aw-platform `projects/endless.md`

Live since 31 December 2026. The Cloudflare Pages project `endless` deploys from **`cybercryptixcoder/art-of-india`** (`main`, build `node build.mjs`), not from this repo: the owner chose that on 31 December 2026, knowing it bends contract D6 (a clean repo per project). This repo builds exactly the same files and stays the clean public copy. Keep the two in step as below.

## Two repos

The site is made in the folder `atlas` of the workshop repo, [art-of-india](https://github.com/cybercryptixcoder/art-of-india), next to the drawings. The public repo `endless` is a copy of that folder, with only what ships. Either one can be deployed, and both give the same files. Make changes in `atlas`, and then copy them over:

```sh
cd art-of-india && git archive HEAD:atlas | tar -x -C ../endless     # then commit and push in endless
```

If the name or the address changes, change `site.json`, `package.json` and the README. Everything else follows from `site.json`.

## Cloudflare Pages
- Project: endless · connected repo: `cybercryptixcoder/art-of-india` · production branch: main · root directory: / · build: `node build.mjs` · output: `dist`
- From this repo, `cybercryptixcoder/endless`, the build is `npm run build`, with everything else the same. It is not connected to Cloudflare.
- Pages host: endless-4xr.pages.dev (the plain name was taken)
- Custom domain: endless.apparentlyworks.com, attached in the project's Custom domains tab
- Previews: every branch of art-of-india at `<branch>.endless-4xr.pages.dev`
- Web Analytics: on, turned on after the subdomain was Active

## Bindings
none

## Variables (plain text)
| Name | Value or default | What it does |
|---|---|---|
| NODE_VERSION | 22 | Same as `.nvmrc` |
| SKIP_DEPENDENCY_INSTALL | 1 | The build needs nothing but Node, so Pages skips installing the test tools |
| PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD | 1 | Safety net: if the test tools are installed anyway, no browser is downloaded |

## Secrets (names only)
none

## Workers (if any)
none on Cloudflare. The page starts its own background workers in the visitor's browser, from `assets/`.

## Data
none. Nothing is stored, on a server or in the browser. The address after `#` holds the art form, the style and the colours, and on `/make` also the words of the card. Browsers do not send that part to the server.

## Headers
`public/_headers` is the baseline of `aw-platform`, not loosened. One rule is added: files in `assets/` may be kept for a year, because their names change with their content.

## Run locally
```sh
npm start                                     # http://localhost:8080, with the same headers
npm install && npm test                       # everything, about 25 minutes
node test.mjs front make                      # the front page and /make, about 5 minutes
node test.mjs site page phone                 # the live view and its buttons, about 2 minutes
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
- **Owner approvals:** the name Endless (2026-12-31). Going live, which includes the public repo: "Okay deploy it" (2026-12-31).
- **Compliance check (rules §4):** all six answers are No. No price, payment, donation or affiliate link. No company wording: the page says "Built by Shreyas Naik". Not for a business. No user data. Nobody else works on it.
- **Notes:** baseline headers, not loosened, plus the cache rule above.
