# For any agent working in this repo

Read [HANDOFF.md](HANDOFF.md) first. It says where things stand and what to do next.

## Commands

```bash
npm install          # once
npm run build        # src/ -> dist/index.html
npm test             # real browser, about 12 minutes. DIVE_SECONDS=30 to shorten.
npm run compare -- old.html     # did a clean-up change any pixel?
npm run stills       # redo the pictures in docs/images
npm run format       # after editing code
npm run atlas:start     # Endless, the site: builds atlas/ into atlas/dist/ and serves it at http://localhost:8080
npm run atlas:build     # only builds it. atlas/dist/ is not committed
npm run atlas:test      # about 20 minutes. node atlas/test.mjs site page phone for 2 minutes
npm run atlas:one-file  # atlas/one-file/index.html, one file for claude.ai
npm run endless:build   # the endless peacocks: endless/ -> endless/dist/
npm run endless:test    # about 5 minutes
```

## Rules

1. **Zooming changes scale and nothing else.** No fading out, swapping or recolouring. `npm run test:zoom` must pass.
2. **Never use `Math.random()` for anything in the picture.** Everything follows from the seed. Only the New world button uses it, to choose a seed.
3. **Don't edit `dist/index.html` by hand.** (This is about the first version, in `src/`.) Edit `src/`, build, and commit both.
4. **The files in `src/` are plain scripts sharing one scope,** not modules. No `import`. A new file must be added to `build.mjs`. The engine runs in workers: no `document` there.
5. **Keep `willReadFrequently`** in `pen()`. It prevents a graphics-memory crash.
6. **All artwork is original.** Don't trace or commit other people's art, including reference images.
7. **Draw a still and look at it** before building a new style into the engine.
8. **Leave `experiments/` as it is.** It is a record.
9. **After any change, look at the page yourself,** not only at the tests.
10. **Update** `HANDOFF.md` and the document you affected, in the same commit.

## Where to find things

| | |
|---|---|
| Why | [docs/01-concept.md](docs/01-concept.md) |
| Words | [docs/03-glossary.md](docs/03-glossary.md) |
| How | [docs/07-how-it-works.md](docs/07-how-it-works.md), [docs/08-code-reference.md](docs/08-code-reference.md) |
| Adding art | [docs/09-adding-figures-and-art-forms.md](docs/09-adding-figures-and-art-forms.md) |
| What went wrong before | [docs/11-history-and-lessons.md](docs/11-history-and-lessons.md) |
