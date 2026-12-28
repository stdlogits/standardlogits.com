// The three kinds of neurons as three shapes, each as large as its kind is many: 147,456 in the MLPs, 49,152 that carry what
// attention brings (OV), 36,864 slots of memory (QK). When one is looked at it takes the middle, and the other two step
// aside. The lights stand by the same plan (src/engine/formations.ts).

import { sizes } from "../../engine/maths";

export const MANY = [147456, 49152, 36864];
/** Across a shape that holds one light on every square of side 1: a disc's width, a square's side, a diamond's height. */
export const ACROSS = [2 * Math.sqrt(MANY[0] / Math.PI), Math.sqrt(MANY[1]), Math.sqrt(2 * MANY[2])];
export interface Kind { x: number; y: number; d: number }
/** `name` is how high a line of the smaller text is; `only` the kind that is looked at, or -1. */
export function kindsPlan(w: number, h: number, wide: boolean, name: number, only = -1): Kind[] {
  const [D, S, G] = ACROSS, foot = name * (only < 0 ? 3.9 : 2.9);
  if (only >= 0) {
    const rest = [0, 1, 2].filter((k) => k !== only), d = wide ? Math.min(h - foot, w * 0.44) : Math.min(h - foot, w * 0.92), little = wide ? Math.min(w * 0.11, h * 0.3) : name * 2.6;
    return [0, 1, 2].map((k) => (k === only ? { x: w / 2, y: (h - foot) / 2, d: d * [1, 0.86, 1][k] } : { x: rest.indexOf(k) ? w - (wide ? w * 0.08 : little / 2) : wide ? w * 0.08 : little / 2, y: wide ? (h - foot) / 2 : h - little / 2, d: little * [1, 0.86, 1.12][k] }));
  }
  if (wide) {
    // The name of the last one is wider than a small diamond (7.8 em).
    const each = Math.min((h - foot) / D, w / (D + S + G + 190)), free = w - (D + S + G) * each, over = Math.max(0, (7.8 * sizes(w, h).big - G * each) / 2), gap = Math.min(150, (free - over) / 2), x0 = Math.min(free - 2 * gap - over, (free - 2 * gap) / 2), y = (h - foot) / 2;
    return [{ x: x0 + (D * each) / 2, y, d: D * each }, { x: x0 + (D + S / 2) * each + gap, y, d: S * each }, { x: x0 + (D + S + G / 2) * each + 2 * gap, y, d: G * each }];
  }
  const each = Math.min((h - 2 * foot) / (D + G), (w - 40) / (S + G)), y1 = D * each + foot + (G * each) / 2;
  return [{ x: w / 2, y: (D * each) / 2, d: D * each }, { x: w * 0.25, y: y1, d: S * each }, { x: w * 0.74, y: y1, d: G * each }];
}
