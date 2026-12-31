# Indian art forms: a survey

Which traditions could become an endless world, and how. This is a designer's shortlist, not an encyclopedia. Check the details with a specialist source, and ideally with an artist, before drawing a new one.

"Best treatment" uses the five treatments from [02](02-fractals-and-tiling.md): inward, outward, deeper, replacement, tiling.

| Art form | Where | What makes it itself | Best treatment | Status |
|---|---|---|---|---|
| **Madhubani** | Mithila, Bihar | Double outlines with fine ticks, big eyes, every gap filled | Deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/filled/README.md)). An older version is on `main` |
| **Gond** | Madhya Pradesh | Animals and trees filled with fine dots and dashes; antlers turn into trees | Deeper, replacement | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Warli** | Maharashtra | White figures made of triangles on red earth; spiral dances | Inward spiral, endless scroll | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Pattachitra** | Odisha | Crisp scenes from mythology inside ornate borders | Deeper, as frames within frames | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Kalamkari** | Andhra Pradesh, Telangana | Pen-drawn vines and trees of life | Replacement (branching) | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Pichwai** | Nathdwara, Rajasthan | Lotuses and cows in dense, calm repeats | Tiling, outward | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Rajasthani painted arches** | Jaipur (the modern Patrika Gate is the showpiece) | Arch behind arch behind arch, every surface painted | Deeper, as a walk through endless arches | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)) |
| **Kolam** | Tamil Nadu | One line looping round a grid of dots | Replacement, outward | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)); richest mathematics |
| **Ajrakh** | Kutch, Gujarat | Indigo and red block-print geometry | Tiling | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)); quickest to build |
| **Lippan** | Kutch, Gujarat | Raised mud lines set with small mirrors | Inward rings | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)); mirrors could glint as you move |
| **Jali** | Ahmedabad (Sidi Saiyyed mosque) and elsewhere | Trees and geometry cut through stone, with light behind | Replacement, tiling | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Temple towers** | Khajuraho and elsewhere | Spires clustered with smaller spires | Decorate, deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/ten/README.md)); closest to a true fractal |
| **Stepwells** | Chand Baori, Abhaneri, Rajasthan | Flights of steps repeating down to water | Inward | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Hoysala temple walls** | Halebidu and Belur, Karnataka | Eight friezes in a fixed order, figures between turned pillars above | Deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Marble ceilings** | Dilwara, Mount Abu, Rajasthan | Ring inside ring of white marble around a hanging lotus | Inward rings | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Chariot wheels** | Konark, Odisha | Eight broad and eight thin spokes, medallions, a beaded rim | Deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Temple doorways** | Central and western India | Several patterned frames, one inside the other | Deeper, as a walk through endless doors | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Gopurams** | Tamil Nadu | Painted gate towers, storey upon storey of small shrines | Deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |
| **Palace fronts** | Jaipur (Hawa Mahal) | A honeycomb of small domed windows | Deeper | **Endless** in [atlas](../atlas/README.md) ([drawing](../mockups/carved/README.md)) |

Also wanted, not yet studied: Phad scrolls, Kalighat painting, Pithora, Sohrai, Aipan, Paithani weaving, Kashmiri papier-mâché.

## Madhubani: the rules we draw by

These come from several descriptions of the tradition and from looking at many paintings. They are what the code tries to hold at every depth.

| Rule | In the code |
|---|---|
| **Double outlines**, with fine lines or hatching between them | `Brush.dbl()`. More than anything else, this is what makes a figure read as Madhubani. |
| **No empty space.** Gaps are filled with flowers, leaves, birds and dots | `design()` finds every gap and `filler()` fills it |
| **Large, almond or fish-shaped eyes**; human faces in profile with the eye seen from the front | `almond()` and `beadEye()`; `MB.woman` |
| **Flat, strong colour, no shading** | Flat fills only. No gradients anywhere. |
| **Few colours at once**, historically from plants, soot and minerals | Three colours per figure plus ink and paper |
| **Subjects from nature and ritual** | The ten figures below |

What the figures commonly stand for, according to the guides we read: **fish**, fertility and good fortune; **peacock**, love and beauty; **lotus**, purity; **turtle**, the union of lovers; **elephant**, prosperity; **parrots**, lovers. Meanings vary with the source and the region, so treat these as pointers.

**The five styles** usually listed are *Bharni* (filled colour), *Kachni* (fine lines), *Tantrik*, *Godna* (from tattoo designs) and *Kohbar* (for marriage chambers). They were historically practised by different communities. Our figures are closest to Bharni.

### Open questions for a Mithila artist

1. One [paper](https://ijirt.org/publishedpaper/IJIRT208574_PAPER.pdf) says Kachni line work and Bharni colour must not be mixed within one panel. Our figures are solid colour with line patterns on top. Is that right or wrong to an artist's eye?
2. Sources disagree about whether faces are shown in profile or from the front. Is our woman convincing?
3. Is it all right for any figure to hold any other? For instance, should a turtle hold a sun?
4. Is a dark ground (our "night" worlds) acceptable, or does it stop being Madhubani?
5. How would they like the tradition credited?

## Warli: rules to start from

From the same paper's summary, for whoever builds it:

- A person is **two triangles** meeting at the waist, with a round head and thin limbs. If that is lost, it isn't Warli.
- **White on red-brown earth**, almost nothing else.
- The square **chauk** is central and has a border. In dance scenes the dancers circle the **tarpa** player in a spiral.
- The ground is implied, never drawn as a line.
- Also seen: huts, trees, cattle, the sun and moon.

Note how different this is from Madhubani: **empty space belongs in Warli**. The filler must not run there. That is a good test of whether the engine is truly general.

## Respect and credit

- Name the tradition and where it comes from, everywhere the work is shown.
- Say "in the style of" or "inspired by". This is not Mithila painting made by a Mithila artist, and should not be sold as if it were. *Madhubani painting* is also a registered Geographical Indication in India, which protects how the name is used for goods. Worth a quick check before selling anything under it.
- Do not copy living artists' compositions. Learn the grammar, draw your own.
- Leave out sacred or ritual images whose use you don't understand, and ask.
- Consider paying artists: for advice, for a guest set of figures, or as a share of anything sold.

## Sources

Madhubani: [MeMeraki guide](https://www.memeraki.com/collections/madhubani) and [how to identify one](https://memeraki.com/blogs/news/how-to-identify-a-madhubani-painting), [Mithila Online](https://test.mithilaonline.com/mithila_painting), [Vajiram & Ravi](https://vajiramandravi.com/upsc-exam/madhubani-painting/), [QAGOMA on Pushpa Kumari](https://collection.qagoma.qld.gov.au/stories/15854), [Down To Earth on the GI tag and its limits](https://www.downtoearth.org.in/governance/authenticity-in-question-why-madhubani-art-deserves-better-protection).
A wider list by state: [52 Indian folk art forms](https://indianfolkart.org/52-indian-art-and-culture/).
More in [06, research](06-research.md).
