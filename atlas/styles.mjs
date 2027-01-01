// The same drawing in three styles. A style decides colours, lines and depth. It never moves or changes a shape.
//   painted   flat colour with outlines
//   carved    raised from the stone or cut into it, in the same colours
//   drawn     only lines, dark on light and light on dark by turns

export const STYLES = ['painted', 'carved', 'drawn'];
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  hex = v =>
    '#' +
    v
      .map(x =>
        Math.round(Math.max(0, Math.min(255, x)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
export const blend = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)];
  return hex(p.map((v, i) => v + (q[i] - v) * t));
};
/** How light a colour looks, from 0 to 1. */
export const lightness = c => {
  const [r, g, b] = rgb(c).map(v => (v / 255) ** 2.2);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) ** (1 / 2.2);
};
const INKS = ['#1c1a2e', '#7f2418', '#17386b', '#0d4f45'],
  PAPER = '#fbf4e4';

/** Reads the data of pack.mjs into a design that world.mjs understands. start = which colour set comes first. */
export function dress(data, style = 'painted', start = 0) {
  const { fills, colours, sets, kinds } = data,
    SETS = colours.length,
    F = fills.length,
    looks = SETS * F * 2, // a look is a colour set, a colour in it, and whether it is cut in
    number = (set, fill, cut) => set + SETS * (fill + F * cut),
    steps = data.looks.map(([fill, turn, pal, cut]) =>
      Array.from({ length: looks }, (_, l) => {
        const set = l % SETS;
        return number(pal >= 0 ? pal : turn ? ((set >= sets ? 0 : set) + turn) % sets : set, fill, cut);
      }),
    ),
    ink = INKS[start % INKS.length],
    dark = colours.map(c => c.dark || blend(c.ground, '#000000', 0.62)),
    light = colours.map(c => c.light || blend(c.ground, '#ffffff', 0.62)),
    all = Array.from({ length: looks }, (_, l) => {
      const set = l % SETS,
        name = fills[Math.floor(l / SETS) % F],
        cut = l >= SETS * F;
      if (style === 'drawn') {
        const [back, front] = (set + start) % 2 ? [ink, PAPER] : [PAPER, ink];
        return { fill: cut ? blend(back, front, 0.16) : back, line: front, tone: blend(back, front, 0.74), cut };
      }
      const fill = colours[set][name],
        line = colours[set].line || '#1b1320';
      return {
        fill,
        line,
        tone: lightness(fill) < 0.42 ? blend(fill, '#ffffff', 0.36) : blend(fill, blend(line, '#000000', 0.2), 0.5),
        dark: dark[set],
        light: light[set],
        cut,
      };
    });
  // how the whole picture is coloured where it lies inside itself
  const whole = kinds[data.first].id,
    seen = {};
  for (const k of kinds)
    for (const h of k.holds) if (h[0] === data.first) seen[data.looks[h[6]][0]] = (seen[data.looks[h[6]][0]] || 0) + 1;
  const ground = data.ground ?? (seen[0] ? 0 : +Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0]);
  const shapes = {},
    own = new Set(data.also);
  for (const k of kinds) {
    const pairs = f => Array.from({ length: f.length / 2 }, (_, i) => [f[2 * i], f[2 * i + 1]]);
    shapes[k.id] = {
      out: pairs(k.out),
      lines: k.lines.map(([w, closed, pts]) => ({ w: style === 'drawn' ? w * 1.35 : w, closed: !!closed, pts: pairs(pts) })),
      kids: k.holds.map(([id, x, y, s, a, m, l]) => ({ id: kinds[id].id, T: { x, y, s, a, m }, look: steps[l] })),
      pen: k.pen,
    };
  }
  return {
    shapes,
    looks,
    all,
    relief: style === 'carved' ? 0.165 : 0,
    // where there is nothing but lines, every shape needs one that can be seen (in Warli they have none)
    pen: (id, thick) =>
      style === 'drawn' && !own.has(id) ? Math.max(shapes[id].pen, (id === whole ? 0.014 : 0.066) * thick) : shapes[id].pen,
    whole: { id: whole, looks: Array.from({ length: sets }, (_, i) => number((i + start) % sets, ground, 0)) },
    // drawings made of this art form's shapes, which are not found in it: see compose.mjs
    deep: data.deep,
    also: (data.also || []).map(id => ({
      id,
      looks: Array.from({ length: sets }, (_, i) => number((i + start) % sets, ground, 0)),
    })),
  };
}
