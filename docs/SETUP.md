# Endless Madhubani — setup

Live: https://endless.apparentlyworks.com · Pages host: PAGES_HOST · Record: aw-platform `projects/endless.md` · Short link: https://apparentlyworks.com/endless

The live site is the same single page as `dist/index.html`, plus `dist/_headers` and `dist/og.jpg`. It is a static site: no server code, no storage, no AI calls, no accounts, no secrets.

## Cloudflare Pages
- Account: the Apparently Works Cloudflare account. Project: `endless` · connected to GitHub `cybercryptixcoder/art-of-india`.
- Production branch: `main` (a push to `main` is the live deploy) · root directory: `/` · build command: `node build.mjs` · output directory: `dist`
- Previews: every other branch at `<branch>.PAGES_HOST`, with slashes in the branch name turned into hyphens.
- Custom domain: `endless.apparentlyworks.com`, attached in the project's Custom domains tab (Cloudflare made the DNS record; never edit it by hand).
- Web Analytics: on (Cloudflare's cookieless beacon, injected by Pages).

## Bindings
none

## Variables (plain text)
| Name | Value | What it does |
|---|---|---|
| `NODE_VERSION` | `22` | Node for the build (also in `.nvmrc`) |
| `SKIP_DEPENDENCY_INSTALL` | `1` | The build uses only Node's own modules, so Pages skips installing the test tools in `package.json` |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` | `1` | Safety net: if Pages installs the test tools anyway, no browser is downloaded |

## Secrets (names only)
none

## Workers
none. The page starts 2 or 3 Web Workers in the visitor's own browser from the engine's text (a `blob:` address). Nothing runs on Cloudflare.

## Data
none. The page stores nothing, sets no cookies and sends nothing anywhere except Cloudflare's analytics beacon.

## AI
none

## Accounts
none

## Security headers
`dist/_headers` is made by `build.mjs` from `src/_headers`, which started from aw-platform `templates/_headers`. Two loosenings, both noted in the aw-platform record:
- `script-src` lists the SHA-256 hash of each of the page's two inline scripts. `build.mjs` recalculates them on every build, so never edit `dist/_headers` by hand, and always commit it with `dist/index.html`.
- `worker-src blob:` so the page can start its painting workers.

If the page ever shows nothing on the live site but works from the file, look in the browser console for a Content-Security-Policy message: the hashes in `dist/_headers` don't match the scripts in `dist/index.html`. Run `npm run build` and commit both.

## Share preview
`public/og.jpg` (1200 × 630, cropped from `docs/images/hero.jpg`) is copied into `dist/` by the build. The page's `og:` tags point at `https://endless.apparentlyworks.com/og.jpg`.

## Run locally
`npm run build`, then open `dist/index.html`. Tests: see [10-testing.md](10-testing.md).

## Deploy and roll back
Push to `main` deploys in a minute or two. Roll back: Cloudflare → Workers & Pages → `endless` → Deployments → roll back to the last good one.
