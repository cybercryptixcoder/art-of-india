# Carved temples and palaces

Eight drawings after carved stone: walls, ceilings, doors, windows, wheels and wells of Indian temples and palaces. **Pictures only:** nothing here zooms yet. The earlier mockups are unchanged.

> **Every shape holds whatever the biggest one of that shape holds.**

![Level 1 of all eight](out/all-level-1.jpg)
![Level 2 of all eight](out/all-level-2.jpg)

## The eight

| | How the real one is built up, and what we took from it | The whole | Shapes at level 1 | Kinds |
|---|---|---|---|---|
| [Temple wall](out/wall.jpg), Halebidu, Karnataka | Eight friezes in a fixed order, from the ground up: elephants, lions, scroll, horses, scroll, stories, makaras, geese. Figures and pillars above | The shrine: walls like this are put together out of small shrines | 3,989 | 14 |
| [Marble ceiling](out/ceiling.jpg), Dilwara, Rajasthan | Ring inside ring: processions, dancing figures, a lotus in the middle | The round boss | 1,730 | 8 |
| [Wheel of the sun](out/wheel.jpg), Konark, Odisha | Eight broad and eight thin spokes, beads around the rim, a medallion on each broad spoke | The wheel: every medallion and bead | 1,769 | 8 |
| [Carved doorway](out/doorway.jpg), central India | A frame of several "branches" (shakhas), each with its own pattern, one inside the other | The doorway: it opens on itself | 3,850 | 12 |
| [Gopuram](out/gopuram.jpg), Tamil Nadu | A painted gate tower. Each storey is a row of small shrines, with a barrel roof on top | The tower | 1,345 | 12 |
| [Palace front](out/palace.jpg), Jaipur | Five storeys of small domed windows, narrower towards the top. White lines on pink | The front: every domed window | 1,498 | 10 |
| [Stone window](out/window.jpg), Ahmedabad | A tree with curling branches cut out of one slab, with light behind | The window: in the heart of flowers and leaves | 2,266 | 12 |
| [Stepwell](out/stepwell.jpg), Abhaneri, Rajasthan | Pairs of stairs on three sides, a pavilion on the fourth, water at the bottom. Seen from above | The well: it lies in its own water | 4,598 | 6 |

## What is new compared with [`ten`](../ten/README.md)

1. **Depth.** Shapes are raised from the stone or cut into it. Light comes from the upper left everywhere, at every size. It is made of flat colours only, with no gradients, so zooming in will not change how it looks.
2. **More structure.** The density comes from how these buildings are really put together: friezes on friezes, frames in frames, storeys on storeys.
3. **New figures:** lion, horse, makara, goose, dancer, turned pillar, cusped niche, stairs, pot.

The rules of level 1 are the same (whole shapes only, patterns only, one layer), and so is the strict test. All eight pass, and every kind of shape leads back to the whole.

## Where they differ from the real thing

- **No gods.** Most of the large figures on these temples are deities. They are left out on purpose. There are dancers and animals instead. The river goddesses at the foot of the doorway are pots here.
- **These are not portraits of the buildings.** The structure is taken from them, the drawing is ours. The real wall has no tower any more, and bends in and out like a star. The palace in Jaipur has 953 windows, the well 13 storeys and about 3,500 steps.
- **Konark:** the small wheels and leaves between the spokes are our addition. There the wall is bare.
- **Stone window:** the real branches cross and weave. Here they curl without touching, because a covered shape is not a whole one.
- **Gopuram:** seven storeys. The figures on the real ones are a great crowd, mostly of gods.

## Files

| | |
|---|---|
| `arts/*.mjs` | The eight drawings, one file each |
| `shapes.mjs` | The new figures and building parts. Everything else comes from [`../ten/kit.mjs`](../ten/kit.mjs) |
| `paint.mjs` | Follows the rule, and carves. `cut: 1` on a shape cuts it in, otherwise it is raised |
| `draw.mjs` | Draws, and tests the rules of level 1 |

```bash
node mockups/carved/draw.mjs               # all eight, about 1.5 minutes
node mockups/carved/draw.mjs wall wheel    # some
```

## Sources

- Wall: [Smarthistory](https://smarthistory.org/?p=61646), [Wikipedia, Hoysaleswara](https://en.wikipedia.org/wiki/Hoysaleswara_Temple)
- Ceiling: [V&A, photograph of the Luna Vasahi ceiling](https://api.vam.ac.uk/v2/object/O391977), [HereNow4U on the dome](https://herenow4u.net/?id=3595)
- Wheel: [Drishti on the Konark wheels](https://drishtiias.com/pdf/1731448790.pdf), [Studio Matrx](https://www.studiomatrx.org/architecture-canon/konark-sun-temple)
- Doorway: [Sahapedia, door frame designs](https://www.sahapedia.org/door-frame-designs-nagara-temples), [Sahapedia, doorway motifs](https://www.sahapedia.org/nagara-doorway-motifs)
- Gopuram: [Smarthistory, Meenakshi](https://smarthistory.org/?p=25759), [Wikipedia, Gopuram](https://en.wikipedia.org/wiki/Gopuram)
- Palace: [Wikipedia, Hawa Mahal](https://en.wikipedia.org/wiki/Hawa_Mahal)
- Window: [Archnet](https://archnet.org/sites/8517), [The Wire on jalis](https://thewire.in/culture/from-temple-to-mosque-transformations-in-the-jali)
- Stepwell: [Wikipedia, Chand Baori](https://en.wikipedia.org/wiki/Chand_Baori)
