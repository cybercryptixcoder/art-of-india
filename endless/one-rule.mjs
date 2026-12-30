// The one-rule peacock, as the engine wants it. The design itself is in ../mockups/one-rule/plan.mjs and is used as it is.
//
//     Every shape holds whatever the biggest one of that shape holds.
//
// So a shape needs no list of its own: "what a circle holds" is one list, and every circle uses it.

import { PEN } from '../mockups/one-rule/plan.mjs';
import { read } from '../mockups/one-rule/rule.mjs';
import { PALETTES, INK } from '../mockups/one-rule/palettes.mjs';

export function design() {
  const { big } = read(),
    fills = Object.keys(PALETTES[0]),
    SETS = PALETTES.length, // the last one is for the night and only used where the plan names it; the others take turns
    look = (set, fill) => set + SETS * fills.indexOf(fill),
    looks = SETS * fills.length;
  const shapes = {};
  for (const id in big)
    shapes[id] = {
      out: big[id].line,
      kids: big[id].holds.map(it => ({
        id: it.shape,
        T: it.to,
        look: Array.from({ length: looks }, (_, l) => {
          const set = l % SETS;
          return look(it.pal ?? (it.turn ? ((set === SETS - 1 ? 0 : set) + it.turn) % (SETS - 1) : set), it.fill);
        }),
      })),
    };
  return {
    shapes,
    looks,
    ink: INK,
    colour: (id, l) => PALETTES[l % SETS][fills[Math.floor(l / SETS)]],
    pen: id => PEN[id],
    whole: { id: 'feather', looks: [0, 1, 2].map(set => look(set, 'ground')) }, // the first is how it looks at the start
  };
}
