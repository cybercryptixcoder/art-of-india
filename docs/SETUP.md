# Endless: deploying it from this repo

| Setting | Value |
|---|---|
| Repo and branch | `cybercryptixcoder/art-of-india`, `main` |
| Root directory | `/` |
| Build command | `node build.mjs` |
| Output directory | `dist` |
| `NODE_VERSION` | `22` |
| `SKIP_DEPENDENCY_INSTALL` | `1`, because the build needs nothing but Node |

`dist/` is also in the repo, ready built. It holds the page, its files and `_headers`, the standard security headers of `aw-platform`, not loosened.

The clean repo [cybercryptixcoder/endless](https://github.com/cybercryptixcoder/endless) gives exactly the same files, with the build command `npm run build`. The deployment contract asks for a clean repo like that one.

**How to tell that it is the right version:** the page title is "Endless: Indian art you can zoom into for ever", and there are 19 art forms behind the button "All art forms". If the title is "Endless Madhubani", it is the first version, which is not to be deployed.

Everything else, from headers to what was tested, is in [atlas/docs/SETUP.md](../atlas/docs/SETUP.md).
