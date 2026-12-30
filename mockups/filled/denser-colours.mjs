// Colours of plan B: those of the one-rule peacock, and more for the fillings. Neighbours differ in lightness, not only in hue.
import { PALETTES, INK } from '../one-rule/palettes.mjs';
const MORE = [
  {
    fish: '#e2502c',
    s1: '#f8c64a',
    s2: '#fdf3dc',
    g1: '#7fb2e0',
    d1: '#0f7b7d',
    d2: '#1c5ba6',
    n1: '#a9d0ee',
    n2: '#14305c',
    t1: '#a6dccb',
    t2: '#0a4448',
  },
  {
    fish: '#17386b',
    s1: '#f7a48b',
    s2: '#fdf3dc',
    g1: '#0f6f74',
    d1: '#c93a22',
    d2: '#1d4f8f',
    n1: '#a6dccb',
    n2: '#0a3f43',
    t1: '#f7c0a6',
    t2: '#6e1519',
  },
  {
    fish: '#0c5a5e',
    s1: '#f8c64a',
    s2: '#fdf3dc',
    g1: '#17386b',
    d1: '#7a1f3d',
    d2: '#0f7b7d',
    n1: '#f3b8b0',
    n2: '#4a0f24',
    t1: '#a6dccb',
    t2: '#0a4448',
  },
  {
    fish: '#8f6fc0',
    s1: '#f8c64a',
    s2: '#fdf3dc',
    g1: '#8fb8e0',
    d1: '#8f6fc0',
    d2: '#f7a48b',
    n1: '#e3f0fb',
    n2: '#2b4f86',
    t1: '#fdf3dc',
    t2: '#a35d10',
  },
];
export const colours = PALETTES.map((p, i) => ({ ...p, ...MORE[i] }));
export { INK };
