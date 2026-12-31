# Ideas and next steps

Nothing here is promised. The order within each list is a suggestion.

## Next, in order

1. **More Madhubani figures.** With ten, people start recognising repeats. Aim for twenty-five or more: parrot pair, cow and calf, horse, tiger, butterfly, bamboo grove, kohbar lotus, boat, drummer, bride, palanquin, crab, scorpion, moon. How to: [09](09-adding-figures-and-art-forms.md).
2. **The art-form switcher and a second style.** The heart of the idea, and not begun. **Gond** is the safest choice: just as intricate, very different to look at, and the engine can nest it as it is. **Warli** is the boldest: it needs emptiness and movement, so it would prove the engine is general.
3. **Export.** Wallpaper at any size (already works from the command line: `npm run stills -- poster`), then a button for it. After that, a **seamless repeating tile** for fabric and print. That needs a patch arrangement that wraps round at the edges.
4. **Credit.** A small signature on every export: the project, the tradition, the seed.
5. **Links to a place.** Copy a link that opens the same world at the same spot. The page can already save and restore a place (`freeze` and `thaw` in `main.js`); it only needs putting in the address.
6. **Check it in Safari and on a real phone.**
7. **Show it to a Mithila artist** before any public launch, with the questions in [05](05-indian-art-forms.md).

## Every art form, and what it could become

| Art form | The endless version | New engine work |
|---|---|---|
| **Gond** | A forest where every animal's body is another forest. Dots and dashes flow along the body. | Little. Dash patterns that follow a shape. |
| **Warli** | A red-earth plain with villages, harvests and hunts. Zoom into a spiral dance and the centre opens into another village. | Open space, spiral arrangement, perhaps slow movement |
| **Pattachitra** | A framed scene; every panel of the frame is a framed scene | Borders and panels instead of packed boxes |
| **Kalamkari** | A tree of life that never stops branching. Each flower holds a tree. | Growing branches |
| **Pichwai** | A lotus pond without edges. Each lotus opens onto a pond at another hour: dawn, noon, moonlight. | Calm repeats, colour by time of day |
| **Rajasthani arches** | Walk through arch after arch, each painted differently | One path inward; perspective |
| **Kolam** | One unbroken line that draws itself outward, or refines itself inward | Line grammars. There is fifty years of mathematics to build on. |
| **Ajrakh** | A cloth without edges, blocks within blocks | Pure tiling. Quickest of all. |
| **Lippan** | Rings of mud relief and mirrors, glinting as you move | Light that follows the pointer |
| **Jali** | Light through a stone tree, and in each gap another screen | Shapes defined by their holes |
| **Temple towers** | A tower made of towers made of towers | Decoration instead of nesting |
| **Stepwells** | Endless descent, step within step | One path inward; perspective |

## The five ways to see one style

The first plan was to show each art form **inward, outward, deeper, by replacement and as tiling** ([02](02-fractals-and-tiling.md)). A lovely page would show one motif, say a single lotus, done all five ways side by side.

## Bigger ideas

- **Windows between art forms.** Zoom into a Madhubani elephant and find a Warli village on its back.
- **Scenes that tell something.** A wedding, a river, a harvest, with figures that belong together. Later, a journey: the Ramayana as places you travel through.
- **Regions.** Sideways travel that changes slowly: water, then forest, then village, then night.
- **Life.** Fish that sway, peacocks that turn. Very slight, and easy to switch off.
- **Sound.** A drone that shifts in pitch as you go deeper.
- **Print shop.** Pick a spot, order the cloth. Artists get a share.
- **Artists' own sets.** Let a Mithila artist draw figures for it, named and paid.
- **A paper,** only if the research in [06](06-research.md) holds up under a proper review. The likely claim: a style's rules held true at every depth of an endless world, in both directions.

## Known gaps

| Gap | How bad |
|---|---|
| Only one art form; no switcher | It is the main missing piece |
| Ten figures, 640 patches | You will notice repeats |
| Figures are cut off at the edges of windows | Correct for a window. Showing only whole figures could be an option. |
| Not tested in Safari, Firefox, a real phone, or the Claude app's side panel | Unknown |
| No links to a place, no export button | Missing features |
| Authenticity not checked by an artist | Must be done before launch |
| **Licence is "All rights reserved"** | Apparently Works' rule for public repos, added on 31 December 2026 when it went live. Nobody else may reuse it. A different licence is the owner's decision. |
