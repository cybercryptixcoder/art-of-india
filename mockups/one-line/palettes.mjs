// Three colour sets. A copy uses the next set (or the one after), so it always stands out from what it lies on.
// Neighbouring colours differ in lightness, not only in hue.
const ink = '#1b1320',
  white = '#fdf3dc';
export const INK = ink;
export const PALETTES = [
  { band: '#17386b', b1: '#f2a81d', b2: '#fdf3dc', b3: '#d8432a', ground: '#14305c', disc: '#fbe0a4', body: '#0f7b7d', neck: '#1c5ba6', beak: '#f2a81d', p1: '#e2502c', p2: '#f8c64a', l1: '#e2502c', l2: '#f8c64a', r1: '#f2a81d', r2: '#e2502c', white, ink },
  { band: '#8f1f24', b1: '#fdf3dc', b2: '#f8c64a', b3: '#1d4f8f', ground: '#f4b32e', disc: '#fdf3dc', body: '#c93a22', neck: '#0f6f74', beak: '#e2502c', p1: '#1d4f8f', p2: '#f7a48b', l1: '#8f1f24', l2: '#fdf3dc', r1: '#f8c64a', r2: '#1d4f8f', white, ink },
  { band: '#0c5a5e', b1: '#fdf3dc', b2: '#f7a48b', b3: '#7a1f3d', ground: '#e8694a', disc: '#fbe0a4', body: '#0f7b7d', neck: '#7a1f3d', beak: '#f2a81d', p1: '#17386b', p2: '#fdf3dc', l1: '#17386b', l2: '#f8c64a', r1: '#e8694a', r2: '#0f7b7d', white, ink },
];
