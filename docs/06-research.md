# Research

Everything looked at so far, what it says, and why it matters here. Searches were done on 21 and 29 December 2026.

**How carefully was each one read?** Please keep this column honest when adding to it.

- **Page** = went through the paper or page itself, by way of a tool that summarises it
- **Part** = abstract, summary page or excerpts only
- **Listed** = turned up in a search or a reference list; not opened

Nothing here has been read closely enough to cite in a paper without going back to it.

## Has this been done before?

**Short answer: as far as we could find, not this.** We found nobody making Madhubani, or any other Indian figurative style, both endless and zoomable in every direction. The pieces exist separately:

| Piece | Who has it |
|---|---|
| Endless scrolling landscape from code | {Shan, Shui}\* |
| Endless zoom | Zoomquilt, but from a loop of finished paintings |
| Recursive decorative pattern in a craft style | gTangle and its successors, but abstract pattern, not scenes |
| Rules for Indian folk styles | ChitraGati, on paper only |
| Kolam from rules | Studied since the 1970s |

What would be new:

1. Real scenes at every level, not only pattern.
2. Endless inward, outward and sideways, with nothing drawn beforehand and nothing looping.
3. The rules of the style held at every depth.

**Be careful with this claim.** Two days of searching is not a proper review. Small personal projects, Instagram pieces and work in Indian languages are easy to miss. It is plenty for a creative project. For a paper, the gap is narrower and gTangle in particular would need a careful comparison.

## Endless and generated landscapes

| Work | What it is | Read |
|---|---|---|
| [{Shan, Shui}\*](https://lingdong-.github.io/shan-shui-inf/), Lingdong Huang, 2018 | Endless Chinese landscape scroll in JavaScript and SVG. MIT licence according to a [mirror](https://sourceforge.net/projects/shan-shui.mirror/). [Archive copy](https://archive.org/details/github.com-LingDong--shan-shui-inf_-_2018-12-11_00-19-08). We found no paper by him about it. | Part |
| [Grok {Shan, Shui}\*](https://zverok.space/blog/2021-12-28-grok-shan-shui.html), Victor Shepelev, 2021 | Reads that code over 24 days. The [last day](https://zverok.space/advent2021/day24) sums up how it works. Best way in. | Page (day 24) |
| [Shan Shui in the World](https://www.researchgate.net/publication/309673303_Shan_Shui_in_the_World_A_Generative_Approach_to_Traditional_Chinese_Landscape_Painting), Weili Shi, 2016 ([project page](https://mfadt.parsons.edu/2016/blog/2016/04/29/shan-shui-in-the-world/)) | Real places such as Manhattan, redrawn as Chinese landscapes from map data. The nearest thing to an academic paper on the same idea. Also *A Generative Approach to Chinese Shanshui Painting*, IEEE Computer Graphics and Applications 37(1), 15–19, 2017, doi 10.1109/MCG.2017.13. | Part |
| [ShanshuiDaDA](https://ar5iv.labs.arxiv.org/html/2310.19803), [SAPGAN](https://ar5iv.labs.arxiv.org/html/2011.05552), a [survey](https://arxiv.org/pdf/2307.14227v1) | Chinese landscapes from trained image models. A different route: no rules, no endlessness, and nothing guarantees the same place looks the same twice. | Part |
| [Zoomquilt](https://zoomquilt.org/), 2004 | 46 nested paintings in an endless loop. | Part |

## Ornament and pattern from rules

| Work | What it is | Read |
|---|---|---|
| [gTangle](https://iris.uniroma1.it/handle/11573/958267), Santoni and Pellacini, ACM Transactions on Graphics 35(6), 2016, doi 10.1145/2980179.2982417 | A grammar that splits any outline again and again into tangle patterns. **The closest technical relative of this project.** Pattern only, as far as we could tell. | Part |
| [DecoSurf](https://arxiv.org/abs/2007.10918), Nazzaro, Puppo and Pellacini, 2020 | Craft objects are decorated by splitting regions again and again to add finer detail. Does this on 3D surfaces with four basic operations. | Part |
| [geoTangle](https://ggg.dibris.unige.it/papers/TOG22_geoTangle/TOG22.html), the same authors, ACM Transactions on Graphics 41(2), 2022, doi 10.1145/3487909 | gTangle's idea taken onto 3D surfaces, interactively. | Part |
| [Computer-Generated Floral Ornament](https://grail.cs.washington.edu/projects/ornament/ornament-lowres.pdf), Wong, Zongker and Salesin, SIGGRAPH 1998, pp. 423–434 | Grows ornament to fit any region by repeatedly placing elements in the largest empty circle. **Our filler works in the same spirit.** Mentions an Indian woodblock designer. | Part |

## Indian art and computing

| Work | What it is | Read |
|---|---|---|
| [ChitraGati](https://ijirt.org/publishedpaper/IJIRT208574_PAPER.pdf), Kadam and Deore, IJIRT, 2026 | Proposes a formal grammar for Indian folk styles: allowed motifs, layout rules, colours, density, and what is forbidden, with source communities deciding what is restricted. Gives tables for Madhubani and Warli, used in [05](05-indian-art-forms.md). It is a design, with nothing built or measured, and says so. | Page |
| [The Charitra of a Character](https://www.typoday.in/2023/spk_papers/Ishan_Khosla_Typoday2023.pdf), Ishan Khosla, Typoday 2023 | How the Ramayana typeface was made. See [04](04-inspiration.md). | Page |
| [Warli by geometry](https://unpaywall.org/10.1007%2F978-3-031-25088-0_8), book chapter, 2023 | Warli figures from geometry and trigonometry, compared with trained image models. Useful when building Warli. | Part |
| [Warli by GAN](https://searchworks.jioinstitute.edu.in/articles/edo__161583960), Procedia Computer Science 218, 2071–2080, 2023 | Trained image model. | Listed |

## Kolam

| Work | What it is | Read |
|---|---|---|
| G. Siromoney, R. Siromoney and K. Krithivasan, *Array Grammars and Kolam*, Computer Graphics and Image Processing 3, 63–82, 1974 | The founding paper: Kolam described by formal grammars. See also their *Picture languages with array rewriting rules*, Information and Control 22, 447–470, 1973. | Listed |
| [How Kolam shaped computer science](https://thebetterindia.com/culture/tamil-kolam-art-computer-algorithms-gift-rani-siromoney-12823956) | Readable article on Gift and Rani Siromoney. | Part |
| [Rangarajan and Subramanian, 1983](https://journal.iisc.ac.in/index.php/iisc/article/download/3945/3981) | Follow-up on generating Kolam. | Part |
| [Survey on arXiv](https://arxiv.org/pdf/0910.2829) | Overview of Kolam and mathematics. | Part |
| [Yale: Kolams](https://users.math.yale.edu/public_html/People/frame/Fractals/Panorama/Art/Kolams/Kolams.html) | Some Kolam are fractal, but the page cautions that in others it is only suggested. | Part |

## Temples

| Work | What it is | Read |
|---|---|---|
| [Hindu temples: models of a fractal universe](https://www.doi.org/10.1007/BF02153753), Kirti Trivedi, The Visual Computer 5(4), 243–258, 1989 | The classic argument that temple design works by fractal steps. | Part |
| [Infinite Sequences in the Constructive Geometry of Tenth-Century Hindu Temple Superstructures](https://rd.springer.com/chapter/10.1007/978-3-0346-0522-9_8), Sambit Datta | The geometry the builders used. | Part |
| [Yale: Indian architecture](https://gauss.math.yale.edu/fractals/Panorama/Architecture/IndianArch/IndianArch.html), [Dataisnature](https://www.dataisnature.com/?p=2138) | Illustrated introductions. | Part |
| [Spurlock Museum](https://www.spurlock.illinois.edu/blog/p/create-your-own/472) | A caution: temples follow fractal *principles* but are not themselves fractals. | Part |

## Fractals and tiling

| Work | What it is | Read |
|---|---|---|
| [Yale fractal geometry course](https://gauss.math.yale.edu/fractals/FirstPage.html) | The friendliest starting point. | Part |
| [A primer on substitution tilings](https://arxiv.org/pdf/0705.1142), Natalie Priebe Frank | Inward and outward as one rule, done properly. | Part |
| [Chair tiling](https://en.wikipedia.org/wiki/Chair_tiling), [Tilings Encyclopedia](https://tilings.math.uni-bielefeld.de/glossary/rep-tiles/) | The L tile used in the explainer. | Part |
| [Tessellations](https://arxiv.org/pdf/1606.04459) | Informal, well illustrated. | Part |
| [Collage theorem](https://en.wikipedia.org/wiki/Collage_theorem) | Making a fractal that looks like a given picture. After Barnsley, *Fractals Everywhere*, 1988. | Part |
| Grünbaum and Shephard, *Tilings and Patterns*, 1987 | The standard book. | Listed |

## Worth looking into next

- gTangle in full, to say precisely what differs.
- Craig Kaplan's work on Islamic star patterns, before doing Jali.
- Work on infinite-zoom user interfaces (ZUIs, "Pad++"), before improving the controls.
- Procedural art made *with* folk artists rather than after them.
