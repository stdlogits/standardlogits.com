import { clamp } from "../../engine/maths";

export interface Square { x: number; y: number; w: number; h: number }
/** Where four pictures of the same size stand, and two, with a line of words under them. */
export function panesPlan(w: number, h: number, wide: boolean) {
  const line = wide ? 38 : 30, at = (x: number, y: number, s: number): Square => ({ x, y, w: s, h: s });
  let four: Square[], two: Square[];
  if (wide) {
    const g = clamp(w * 0.022, 12, 30), s = Math.min((w - 3 * g) / 4, h), x = (w - 4 * s - 3 * g) / 2, y = (h - s) / 2; four = [0, 1, 2, 3].map((i) => at(x + i * (s + g), y, s));
    const G = clamp(w * 0.14, 60, 200), S = Math.min(h - line, (w - G) / 2), X = (w - 2 * S - G) / 2, Y = (h - line - S) / 2; two = [at(X, Y, S), at(X + S + G, Y, S)];
  } else {
    const g = 12, s = Math.min((w - g) / 2, (h - g) / 2), x = (w - 2 * s - g) / 2, y = (h - 2 * s - g) / 2; four = [0, 1, 2, 3].map((i) => at(x + (i % 2) * (s + g), y + (i >> 1) * (s + g), s));
    // On a phone the two are one picture, half covered in noise.
    const S = Math.min(w, h - line), q = at((w - S) / 2, (h - line - S) / 2, S); two = [q, q];
  }
  return { four, two, line };
}
