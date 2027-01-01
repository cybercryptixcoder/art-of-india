# History and lessons

What was tried, what went wrong, and what it taught. Read this before changing the engine: most of the odd-looking code is here for a reason.

## Timeline

| When | What |
|---|---|
| 21 Dec 2026 | The question "can anything become a fractal and still be itself?" Then the idea: Indian art forms as endless worlds. Survey of styles, search for earlier work. |
| 21 Dec | **Experiment 1:** still pictures only, to see whether code could draw Madhubani well enough. It could. |
| 21 Dec | **Experiment 2:** the first version you could explore. Smooth, but the zoom was faked. |
| 21 Dec | It crashed into black-and-white flicker during a dive. Fixed. |
| 21 Dec | **Rebuilt with truly nested worlds.** This is the current version. |
| 29 Dec 2026 | Moved to this repo. Code split up and explained, tests made portable, one more crash found and fixed. |
| 30 Dec 2026 | The owner judged it not to be a real fractal. New direction on the branch `one-line`: [a peacock whose feathers are the whole picture](../mockups/one-line/README.md). Then a second mockup, where [every closed shape repeats](../mockups/every-shape/README.md). Then a third, with [one plan and one rule](../mockups/one-rule/README.md). |

## Experiment 1: is it beautiful?

`experiments/01-static-design/`. A handful of figures packed into a plane, drawn once.

- The first pass had problems you could only see by looking: filler clumped together, outlines swelled on large figures, the woman's arm was awkward, the bird and elephant were plain. The second pass fixed them.
- **The double line is the single most important stroke.** Before it was right, nothing looked like Madhubani.
- A picture took 13.6 seconds, because every filler circle was tested against real curves. Stamping the shapes on a grid once and reading a distance map brought it to about 1.5 seconds.
- The inner world was painted over the peacock's neck. Hence `top()`.

**Lesson: settle whether it is beautiful before building anything around it.**

## Experiment 2: the zoom that was faked

`experiments/02-faked-zoom/`. Every depth was its own endless plane, showing through windows in the one above. As you zoomed in, the outer figures were **faded out** and the inner plane was let out beyond its window to fill the screen.

![Faked zoom](images/faked-zoom-before.jpg)

*Before. Read left to right. Between the second and third frames the fish's outline vanishes in the middle of the screen. Between the seventh and eighth the blue scene is replaced by a cream one that was never inside it.*

It ran at about 59 frames a second and passed every technical check. But the project's owner saw through it at once: you zoom into a blue fish and suddenly it isn't blue, and the outline never left the screen, it just vanished. The picture had been swapped.

![Real zoom](images/faked-zoom-after.jpg)

*After. The blue stays. The fish's outline leaves by sliding off the edges, and every frame is the one before it, enlarged.*

Measured by enlarging each frame and comparing it with the next: the old version replaced 32% and 65% of the picture at its two changeovers. The new one: none.

Why it was tempting: with separate planes, all positions are simple and any depth is cheap. True nesting needs the linked-worlds camera, addresses for tiles, dust for bare places, and invented parents when zooming out. That is most of the engine's difficulty, and it is worth it.

**Lessons:**
- **A zoom may change scale and nothing else.** Now a test.
- **Don't wave a flaw through as "minor".** The cross-fade had been noticed while building and described too gently. It was the heart of the thing.
- Tests that check "no blank frame" say nothing about whether the picture is *true*.

### The same mistake, smaller

The first rebuild still cheated in one spot: small windows showed a decorative pattern that later turned into a world. Same trick, smaller. Now a window shows plain body colour until its world is large enough to fade in.

## True, but not a fractal (30 December)

The zoom was now honest, but the picture still wasn't a fractal in any way you could see. Figures were scattered over a plane, and inside each one was another scatter. Nothing was *made of* smaller copies of itself. With a ratio of 7 you had to go several levels in before the nesting showed at all, and then it was off the screen again.

**Lesson: nesting is not enough.** To look like a fractal, the shape itself has to be built from its own copies, and several levels must be visible at once.

## Many decisions are not a rule (30 December)

The second mockup filled every shape with copies of itself, but a program chose where each copy went. It looked rich, and it was still not right: nobody could say what the rule was.

**Lesson: decide everything in the drawing, then apply one rule without exceptions.** If you want something repeated somewhere, put that shape there in the plan. And test it on the finished picture: the code looked uniform, but small shapes had lines that were too thick, which hid part of what they held.

## Filling is not drawing (30 December)

Asked for a fuller level 1, the first try again let a program put leaves, feathers and beads into every gap. The bird disappeared in the noise, and the owner stopped it: shapes had been repeated without a reason, and some counted as whole although they were partly covered.

**Lesson: more detail must come from patterns, not from filling gaps.** Bands, rings and grids made the drawing just as rich, and it can be read. The [three rules for level 1](../mockups/filled/README.md) come from this, and a test checks them. That test also found shapes lying over each other in the older drawing, which nobody had noticed.

## Ten art forms, one rule (30 December)

The owner asked for other art forms, about ten, and for complexity. All ten were drawn under the rules of level 1: [mockups/ten](../mockups/ten/README.md).

- The first versions kept every rule and looked thin. More shapes in the gaps would have broken the rules. What worked was **more bands** (borders in borders, rings in rings) and **making every kind worth opening**, so that beads and leaves carry patterns too.
- Rows along a curved outline had gaps. The steps were even on the outline, not on the row itself, which is shorter where it curves inwards. Shapes then ran into each other and every second one was dropped. `contour()` now measures along the row.
- A test that names the two shapes that touch, and by how much, made ten dense drawings possible in one evening.

- The test passed 28 crossed arms in Warli, because it only measured how deep the corners of one shape lie in another. Thin lines cross without any corner lying deep. It was seen by eye, and the test now looks for crossing outlines too. Under this stricter test the shapes in the two peacocks of `mockups/filled` touch by up to 0.06 units in a feather 100 long, which is hidden under the line, so they were left alone.

**Lessons: when something looks thin, add structure, not filling. And look at the picture even when the test passes.**

## Carved in stone (30 December)

The owner asked for something more complicated, from temples, palaces and their carved walls: [mockups/carved](../mockups/carved/README.md).

- Looking up how a real wall, ceiling or door is built up came first, and made the drawings. The friezes at Halebidu have a fixed order, a doorway is a set of frames, a gopuram is rows of small shrines. Each of these is a pattern already, so nothing had to be invented to fill space.
- Many of these buildings are put together from smaller copies of themselves. The one rule fits them better than it fits the painted art forms.
- Depth needs only flat shapes: a shadow, a lit edge and a dark edge, all in proportion to the shape. No gradients, so it should survive an endless zoom.

**Lesson: let the real building give the structure.**

## Endless in both directions (30 December)

Both the second and the third mockup became endless pages, with one engine: [`endless`](../endless/README.md). Three things learned:

- **A fractal that always leads somewhere needs shapes that lead back.** Where a petal holds only petals, it is petals for ever. In the one-rule drawing nearly every way in leads back to a whole peacock. This only became clear by diving in and watching.
- **Tiny shapes should be painted in their average colour,** not in their own. Then nothing flashes when they grow and open up.
- **Check why a test fails before changing its limit.** Twice a comparison was slightly over. Once the limit was too strict, once the test was looking at blank paper beside the drawing. A guess ("it is only the finest details") had been wrong.

## One page for all of them (31 December)

The owner asked for all the drawings to become fractals, on one page that switches between art forms and styles. He also dropped the one-line rule: it had been there only because nothing else ruled the drawing, and now the fractal rule does. The result is [`atlas`](../atlas/README.md).

- **A rule can have done its job.** The one-line rule led to clean, closed shapes. Those stay. What came back are lines inside the shapes: eyes, veins, folds, second outlines.
- **Not everything gets richer with more lines.** Warli with inner lines was no longer Warli.
- **Paint all shadows first, then the shapes.** At first each shape was painted with its shadow, one after the other. Shadows then fell on neighbours that lie at the same height, and on spots the dive was heading for.
- **Work out only what crosses the screen.** Zoomed in far, a carved edge is thousands of screens long. Tracing it in full used up all memory.
- **A dive can end up in a line or in a speck.** Spots under a line, and shapes that are tiny in their parent, led to long stretches of one colour. The dive now leaves them out.
- **Twice the test was wrong, not the page.** One test forbade empty space in Warli. Another zoomed at a spot near the edge, which the page moves inwards on purpose. Both were checked by eye before the test was changed.

**Lesson: with one rule and one engine, a new art form is a drawing and one line in a list.**

## Getting it ready for visitors (31 December)

The owner chose the name Endless and asked for the repo to be made ready to deploy, without deploying it. The page worked, but could not have gone live as it was.

- **One big file is handy to pass around and wrong for the web.** It took 1.1 MB before anything appeared, and the standard security headers forbid scripts inside the page. Split into files, the first visit is 105 KB and the headers stay as they are.
- **Try other browsers before assuming.** The engines of Safari and Firefox can be installed next to Chrome with one command, and took minutes to run. They showed that a mouse wheel slid the picture instead of zooming. The same was likely in Chrome on a Mac, where a slowly turned wheel gives numbers much like a trackpad's.
- **Loading things later brings new cases.** What if the next art form is slow, or never comes, or something else is chosen meanwhile? Each now has a clear answer and a test.

**Lesson: test what will be served, with the headers it will be served with.**

## The front page (1 January)

The owner asked for a front page with all the art, a map of India, and a way to make your own words, patterns and wallpapers.

- **The first try was the art itself:** gateways in six traditions to scroll through, and the name in letters full of patterns on yellow. He called it ugly and tacky. He wanted a white postcard with flowers in the corners. [The gateways](../mockups/gateways/README.md) are kept as a record.
- **The same shapes, used sparingly, look far better.** One flower on white shows more of the art than a wall of it.
- **The best effect was already in the maths.** Every picture holds an upright copy of itself, so scrolling into a feather ends on exactly the same peacock. That needed no film and no trick.
- **Look at the pictures the tests take.** All tests passed while, with "reduce motion" on, four lines of text lay on top of each other. The test had asked whether they were visible, not whether they could be read.
- **Safari says "left" twice.** After a picture's canvas was removed, its engine reported a second time, and late, that the pointer had left. That stopped the next picture. Found only by running the tests in that engine.

**Lesson: show the first drawing early. Two sentences from the owner changed everything that came after.**

## The black flicker

During a dive, the screen began flashing black and white. It could not be reproduced on the test machine, which has no graphics chip, so **this explanation is a well-supported guess, not a proven cause**:

- Each worker kept around 4,000 small canvases, about 104 MB, and there were up to five workers, plus around 160 MB of tiles on the page. Chrome may keep each canvas on the graphics chip. When that runs out, the browser throws canvases away, and they turn black.

What was done:

- All off-screen painting stays in ordinary memory: that is what `willReadFrequently` is for in `pen()`. **Don't remove it.**
- Tiles go to the screen through a small, fixed set of reused textures.
- Hard limits on tiles, sprites and workers.
- If the graphics chip fails anyway, you see paper, never black, and it recovers.

A second fault *was* confirmed: every resize showed one black frame, since resizing a canvas clears it. It now repaints in the same instant.

## The crash beside a figure (found 29 Dec)

While checking that the tidied-up code painted the same pictures, a tile crashed. If you zoomed about two worlds deep into bare ground **within 0.08 units of a figure's box**, the engine went to paint that figure's inner world even though none of it was in view. The dust check then asked for a canvas of negative size. That threw an error, the workers were switched off, and that part of the picture stayed blurred for good.

It happened in 7 of 8 places tried, and all the earlier tests had missed it, because they always aimed at the middle of something. One line in `paint()` fixes it, and there is now a test that aims at the awkward spots.

**Lesson: test edges, not only centres.**

## Smaller things worth remembering

| What happened | Why | Now |
|---|---|---|
| Pinching was five times too weak | A trackpad pinch arrives as a wheel event with ctrl held. It was being mistaken for a mouse wheel. | `motion.js` separates the two. Never let pinches decide "this is a mouse". |
| The dive drifted into empty colour | It aimed at the nearest window, which was sometimes cut off by the window around it | `pickTarget()` insists on a window that is itself fully in view, and relaxes only if none is found |
| Workers crashed when sharing designs | Paths can't be sent between threads, and designs had been changed before being passed on | Pass on first, then use |
| Double-tap was missed on slow devices | It measured when the page got round to it, not when the finger touched | Uses the event's own time, with 450 ms allowed |
| A fast flick threw you far away | Speed was unlimited | Capped at 1,800 pixels a second |
| The sun had a small stray line across its ring | Two circles in one path were joined by a stroke | The pen is lifted between them (29 December) |
| Zooming exactly at a line got stuck | A line has no inside to fall into | `easeOffLines()` nudges you off it |
| First picture took over 6 seconds on the owner's Mac | Inner worlds were painted before anything was shown | Drafts first. On the slow test machine the whole picture went from 7.2 to 3.1 seconds, while the finest detail went from 8.1 to 12.0. |

## Checked on a real computer

On 21 December the page was opened in Chrome on the owner's Mac: the zoom was true, stepping into a turtle worked, and a dive went 20 worlds in about two and a half minutes without a black frame. That was before the flick limit and the fix of 29 December.
