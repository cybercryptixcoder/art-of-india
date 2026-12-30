// Placements: move, turn, mirror, resize, and nothing else. {x, y, s: scale, a: angle, m: 1, or -1 if mirrored}

export const HERE = { x: 0, y: 0, s: 1, a: 0, m: 1 };
export const move = (T, x, y) => {
  const c = Math.cos(T.a),
    n = Math.sin(T.a),
    X = T.m * x;
  return [T.x + T.s * (X * c + y * n), T.y + T.s * (-X * n + y * c)];
};
/** Do B, then A. */
export const then = (A, B) => {
  const [x, y] = move(A, B.x, B.y);
  return { x, y, s: A.s * B.s, a: (A.a + A.m * B.a) % (2 * Math.PI), m: A.m * B.m };
};
/** The placement that takes A back. */
export const undo = A => {
  const T = { x: 0, y: 0, s: 1 / A.s, a: -A.m * A.a, m: A.m },
    [x, y] = move(T, A.x, A.y);
  return { ...T, x: -x, y: -y };
};
