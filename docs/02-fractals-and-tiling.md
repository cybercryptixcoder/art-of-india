# Fractals and tiling, explained

This is the thinking the project grew from. It started with a question: *can you make a fractal out of anything, and still keep the thing?*

Open [`interactive/fractal-types.html`](interactive/fractal-types.html) in a browser alongside this. One slider steps through four of the ideas below.

![Four ways to build a repeating shape](images/fractal-types.jpg)

## What a fractal is

A shape is **self-similar** when the whole looks like its own parts. A fractal is a shape with that kind of detail at every scale: zoom in and there is always more, of the same sort.

You make one with a **rule** that you apply again and again. What you end up with depends on two things: the shape you start with, and the rule. The rule usually matters more.

## Can any shape become a fractal?

Yes. But how much of the original survives depends on which kind of rule you use.

| Rule | What it does | What happens to the original |
|---|---|---|
| **Replace** | Swaps every part for a bent or broken version of itself. The Koch snowflake is made this way: each straight line becomes four lines with a bump. | **Destroyed.** After enough steps the texture comes entirely from the rule. Look closely and you can no longer tell what it started as. |
| **Decorate** | Leaves the shape alone and adds smaller copies on it or around it. | **Kept.** Works with any design at all. |
| **Nest** (go deeper) | Puts a smaller picture inside the design, like a painting that contains a painting. | **Kept.** Works with any design that has a spot to hold one. |

So the worry that "bending a line into the next layer takes away from the original" is right for *replace*, and does not apply to *decorate* or *nest*. **This project nests.** Every figure has a window, and the window holds a world.

### Why "replace" forgets where it started

If a rule shrinks things at every step, then after many steps the starting shape has been shrunk to nothing, and only the pattern of the shrinking is left. Mathematicians call the end result the *attractor* of the rule, and it is the same whatever you started with.

There is a way around it, called the **collage theorem** (Michael Barnsley, 1988): if you can roughly cover a picture with smaller copies of itself, the fractal made from those copies will look roughly like the picture. The better the cover, the closer the match. That is how ferns and leaves are turned into fractals. It gives an approximation, not the original drawing.

### Shapes that are exactly made of themselves

A few shapes can be cut into smaller copies of themselves with no gaps and no overlaps: squares, triangles, and the L-shaped "chair" tile, for example. They are called **rep-tiles**. A circle can't do it, and neither can a fish. That is why a fish has to be decorated or nested, never perfectly subdivided.

## Inward and outward

**Inward:** the outline stays the same size and fills with smaller and smaller pieces.
**Outward:** the pieces stay the same size and the whole grows wider and wider.

These can be *the same rule*. Take the L that splits into four half-size Ls:

| After step | Tiles | Inward: size of the whole, size of a piece | Outward: size of the whole, size of a piece | Whole ÷ piece |
|---|---|---|---|---|
| 0 | 1 | 1, 1 | 1, 1 | 1 |
| 1 | 4 | 1, 1/2 | 2, 1 | 2 |
| 2 | 16 | 1, 1/4 | 4, 1 | 4 |
| 3 | 64 | 1, 1/8 | 8, 1 | 8 |

The relative size is the same in both. At any given step they are the same picture seen from a different distance.

They only become truly different if you never stop:

- Inward forever has **no smallest piece**, but it does have an outer edge.
- Outward forever has **no outer edge**, but it does have a smallest piece.

On a screen the limits are practical: going inward you run out of visible detail, going outward you run out of room.

**You can have both at once.** That is what this project does: no smallest piece *and* no outer edge.

### Does the density stay the same?

Not usually. Most fractals leave gaps at every scale, so as they grow outward they get thinner and thinner on average. Density stays constant only if the pieces keep filling the space in the same way everywhere, and that is what tiling is.

## Tiling

**Tiling** means covering a surface with shapes, with no gaps and no overlaps.

| Kind | What it means | Example |
|---|---|---|
| **Periodic** | One patch repeats forever. Slide the pattern over and it lands on itself. | Bathroom tiles, most block-printed fabric |
| **Non-periodic** | It never lands on itself when you slide it. | The chair tiling, this project's patches |
| **Aperiodic** | The tiles themselves make repeating impossible, however you lay them. | Penrose tiles |
| **Substitution** | Each tile splits into smaller tiles, or groups into bigger ones, by a fixed rule. | The chair tiling |

Substitution tiling is where tiling and fractals meet: there is structure at every scale *and* the plane is evenly covered.

Not every shape can tile. But **any design can sit inside a tile that does**, which is the usual trick, and the one used here: figures sit in boxes, boxes fill a 6 x 6 patch, patches cover the plane.

## Which one to use

| You want | Use |
|---|---|
| A recognisable design with endless detail | Decorate or nest |
| A fixed outline that keeps filling up | Inward subdivision |
| An endless spread that is equally full everywhere | Tiling |
| An endless spread with structure at every scale | Substitution tiling |
| Drama, and you don't mind losing the original | Replacement |

## The five treatments for an art form

When we started we wanted to see each art form done five ways. Only "deeper" has been built, combined with an endless plane.

| Treatment | In this project's terms | Suits |
|---|---|---|
| **Inward** | A fixed frame filling with ever smaller rings or steps | Stepwells, Lippan mirror work |
| **Outward** | A drawing that keeps growing around itself | Kolam, Pichwai lotuses |
| **Deeper** | A world inside every figure | Madhubani, Gond, temple towers |
| **Replacement** | Every branch or line becomes a more ornate one | Kalamkari vines, stone tree screens, Kolam |
| **Tiling** | A seamless field | Ajrakh, Jali, Pichwai |

## What this project actually is, in these words

- **Across:** a non-periodic arrangement. 640 different 6 x 6 patches are laid like bricks, chosen by a hash.
- **In and out:** nesting, with a ratio of 7. Each window holds a world 7 times finer.
- **Is it a fractal?** Loosely. It has detail at every scale and the levels resemble each other. It is not *exactly* self-similar, because every level is a different scene. "Statistically self-similar" or simply "fractal-like" is fair.

## Sources

- Chair tiling, rep-tiles and substitution: [Wikipedia](https://en.wikipedia.org/wiki/Chair_tiling), the [Tilings Encyclopedia](https://tilings.math.uni-bielefeld.de/glossary/rep-tiles/), and Natalie Priebe Frank's [primer on substitution tilings](https://arxiv.org/pdf/0705.1142).
- Collage theorem: [Wikipedia](https://en.wikipedia.org/wiki/Collage_theorem), after Barnsley, *Fractals Everywhere* (1988).
- An easy, well-illustrated course: [Yale's fractal geometry pages](https://gauss.math.yale.edu/fractals/FirstPage.html).
