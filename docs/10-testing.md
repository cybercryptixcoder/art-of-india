# Testing

Every test opens the finished page in a real Chrome and looks at what is on the screen.

```bash
npm install
npm run first:test             # everything, about 12 minutes
npm run test:e2e               # controls, crashes, long dive, 60 worlds deep, phone
npm run test:zoom              # is the zoom real?
DIVE_SECONDS=30 npm run test:e2e     # quicker
node tests/true-zoom.mjs dive        # just one of: in, out, outback, dive, pan
CHROME=/path/to/chrome npm run first:test      # use this browser
```

If no Chrome is found, run `npx playwright install chromium`. Screenshots are saved in `tests/out/`.

## What is checked

**`tests/e2e.mjs`**: opens and paints; every control; a hard flick; stepping inside; the dive; New world; resizing never flashes black; two forced graphics failures; a three-minute dive with no black or blank frame, memory capped and workers alive; 60 worlds down and back to the identical picture; the zoom is real; bare ground beside a figure; no WebGL; no workers; phone size and double-tap; no script errors.

**`tests/true-zoom.mjs`**: for each kind of movement, takes one frame, moves it by exactly as much as the camera moved, and compares it with the next. Real zooms change around 1% of the picture or less. The version that faked it changed 32% and 65% at its worst moments. The limit is 4%.

**`tests/compare.mjs`**: paints the same tiles with two builds and compares every pixel. Use it after a clean-up that should change nothing:

```bash
git show HEAD:first/index.html > /tmp/before.html
npm run first:build && npm run compare -- /tmp/before.html
```

**Last full run:** 29 December 2026, from a fresh copy of this repo, in Chrome on Linux without a graphics chip. Everything passed. The largest change in any true-zoom step was 1.8%.

## Reading the results

- **Slow machines:** the test computers so far had no graphics chip, so speeds there are pessimistic. On a slow machine the phone double-tap check can fail because its two taps land too far apart. Run it again before believing it.
- **"Pure black" counts as failure** because the artwork never uses it.

## Not tested yet

- **Safari** and **Firefox**. Safari has its own pinch code in `motion.js` that has never been run on a real Safari.
- **A real phone.** Only a phone-sized window in Chrome.
- **The side panel of the Claude app**, which is where the black flicker was first seen.
- **Long sessions** beyond a few minutes.

## When you find a bug

Add a check that fails, then fix it. Several checks exist because of a bug that people actually hit; see [11](11-history-and-lessons.md).
