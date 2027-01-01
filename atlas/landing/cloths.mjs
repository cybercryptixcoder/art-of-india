// Cloth printed with the shapes of an art form.
/** Which art form belongs to which state, and how it is printed there: ground, large shape, small shape between: [shape, colour, size]. */
export const PRINTED = {
  madhubani: { state: 'Bihar', on: ['b1'], big: ['feather', ['body']], small: ['fish', ['fish']] },
  gond: { state: 'Madhya Pradesh', on: ['ground'], big: ['leaf', ['sun']], small: ['bird', ['bird']] },
  warli: { state: 'Maharashtra', on: ['ground'], big: ['circle', ['ground', 1]], small: ['triangle', ['ground', 1]] },
  pattachitra: { state: 'Odisha', on: ['ground'], big: ['flower', ['white']], small: ['leaf', ['a']] },
  pichwai: { state: 'Rajasthan', on: ['ground'], big: ['lotus', ['pink']], small: ['drop', ['rose']] },
  rajasthani: { state: 'Rajasthan', on: ['ground'], big: ['flower', ['b']], small: ['elephant', ['a']] },
  kalamkari: { state: 'Andhra Pradesh', on: ['ground'], big: ['paisley', ['ground', 1]], small: ['flower', ['d']] },
  ajrakh: { state: 'Gujarat', on: ['ground'], big: ['star', ['a']], small: ['diamond', ['d']] },
  kolam: { state: 'Tamil Nadu', on: ['ground', 1], big: ['flower', ['ground']], small: ['gap', ['dot']] },
  lippan: { state: 'Gujarat', on: ['red'], big: ['flower', ['ground', 1]], small: ['diamond', ['gold']] },
  tower: { state: 'Madhya Pradesh', on: ['a'], big: ['tower', ['d']], small: ['diamond', ['d']] },
  wall: { state: 'Karnataka', on: ['ground'], big: ['flower', ['d']], small: ['elephant', ['d']] },
  ceiling: { state: 'Rajasthan', on: ['ground'], big: ['circle', ['d']], small: ['leaf', ['d']] },
  wheel: { state: 'Odisha', on: ['ground'], big: ['circle', ['a']], small: ['leaf', ['d']] },
  doorway: { state: 'Madhya Pradesh', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  gopuram: { state: 'Tamil Nadu', on: ['ground'], big: ['flower', ['a']], small: ['elephant', ['d']] },
  palace: { state: 'Rajasthan', on: ['ground'], big: ['palace', ['d']], small: ['flower', ['d']] },
  window: { state: 'Gujarat', on: ['ground'], big: ['flower', ['stone']], small: ['leaf', ['b']] },
  stepwell: { state: 'Rajasthan', on: ['a'], big: ['square', ['ground']], small: ['scale', ['b']] },
};
