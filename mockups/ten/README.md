# Ten art forms

One drawing each for ten Indian art forms, all under the same rule. **Pictures only:** nothing here zooms yet. The earlier mockups are unchanged.

> **Every shape holds whatever the biggest one of that shape holds.**

Level 1 is the drawing as planned: each kind of shape is filled in once, in its biggest. Level 2 is the rule used once.

![Level 1 of all ten](out/all-level-1.jpg)
![Level 2 of all ten](out/all-level-2.jpg)

## The ten

"The whole" is the shape that holds the entire picture. Find it at level 1, and at level 2 you find the picture in it.

| | Taken from the tradition | The whole | Shapes at level 1 | Kinds |
|---|---|---|---|---|
| [Warli](out/warli.jpg), Maharashtra | White on red earth. Only circle, triangle, square and stroke. People dancing in rings around a musician | The square: every wall and every tile of the border | 1,457 | 4 |
| [Gond](out/gond.jpg), Madhya Pradesh | Rows of dashes that follow the body. Antlers that become a tree | The leaf | 1,436 | 9 |
| [Rajasthani arches](out/rajasthani.jpg), Jaipur | Cusped arch, painted elephants, niches, flowers on pink | The arch: the door, and every niche | 1,570 | 9 |
| [Temple tower](out/temple.jpg), Khajuraho | A tower built of smaller copies of itself, on a course of elephants | The tower | 834 | 7 |
| [Pichwai](out/pichwai.jpg), Nathdwara | Lotus pond on dark ground, fish, buds, petal border | The pond: every round leaf on the water | 924 | 6 |
| [Kalamkari](out/kalamkari.jpg), Andhra Pradesh | Mango shape, vine, great flower. Madder, indigo, ochre | The mango | 1,318 | 7 |
| [Kolam](out/kolam.jpg), Tamil Nadu | White closed lines looping around dots, with a red earth border | The square | 547 | 7 |
| [Ajrakh](out/ajrakh.jpg), Kutch | Block print grid of stars and circles. Indigo, madder, white kept free of dye | The square: every block of the border | 1,197 | 7 |
| [Pattachitra](out/pattachitra.jpg), Odisha | Border within border, friezes of small panels, tree, cows, birds | The panel | 1,856 | 9 |
| [Lippan](out/lippan.jpg), Kutch | Raised clay lines and round mirrors, in rings | The mirror | 799 | 7 |

## How they became complex without random filling

The rules of [`filled`](../filled/README.md) hold for all ten: whole shapes only, patterns only, one layer. `draw.mjs` tests them each time it draws, and all ten pass. The test is stricter than before: no two outlines may cross at all, not even two thin lines. Complexity comes from three things:

1. **Bands.** Borders inside borders, rings inside rings, rows on rows. Each is one shape, one size, even steps.
2. **Patterns that follow the outline.** Beads along the rim, rows of dashes along a body.
3. **Every kind is worth opening.** Nearly every kind has beads, petals or leaves of its own, with the whole picture at its heart. So nothing goes plain further in.

The only kind that does not lead back to the whole is the plain stroke in Warli, which is too thin to hold anything.

## Where they differ from the real thing

These are drawn by a program in the style of these traditions, not by their artists. Known differences:

- **Warli.** The real chauk (the square) is a wedding painting around a goddess. She is left out here on purpose.
- **Pichwai.** These cloths hang behind the image of Shrinathji. He is left out on purpose. A pond in a circle is our own arrangement.
- **Kolam.** Many are one single line through the whole grid. Here each loop closes on itself, because the rule needs closed shapes.
- **Temple tower.** 22 smaller towers in tiers. Kandariya Mahadeva at Khajuraho has 84, and they stand around the tower, not only on its face.
- **Lippan.** Colour is a modern habit. Older work is mostly white clay and mirrors only.
- **Pattachitra.** The scenes from mythology are missing, and they are the point of most of these paintings.
- **All.** No artist of any of these traditions has seen them yet. See [respect and credit](../../docs/05-indian-art-forms.md#respect-and-credit).

## Colour

Shapes are told apart by an outline or by light against dark, never by red against green alone. Checked by looking at all ten as they appear with full red-green colour blindness (deuteranopia).

## Files

| | |
|---|---|
| `arts/*.mjs` | The ten drawings, one file each |
| `kit.mjs` | Shapes, animals, and the patterns they may be placed in |
| `paint.mjs` | Follows the rule |
| `draw.mjs` | Draws, and tests the rules of level 1 |

```bash
node mockups/ten/draw.mjs              # all ten
node mockups/ten/draw.mjs gond kolam   # some
```

`kit.mjs` passes on a function called `then`, so `await import('./kit.mjs')` never finishes. Use a plain `import` line.

To add an art form, copy the closest file in `arts/` and add its name to `ORDER` in `draw.mjs`.

## Sources

[Warli painting](https://en.wikipedia.org/wiki/Warli_painting), [Urushringa, the smaller towers on a temple](https://en.wikipedia.org/wiki/Urushringa), and the [survey](../../docs/05-indian-art-forms.md) in this repo.
