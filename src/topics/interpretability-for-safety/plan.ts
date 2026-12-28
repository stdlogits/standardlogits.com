// A sea made of the model's lights. The sentence floats on it; above is what the model says, below what it does. The lights
// (src/engine/formations.ts) lie by the same plan.

import { sideways } from "../../engine/maths";

/** How high the water stands in a room w wide and h high. */
export const seaLine = (h: number, wide: boolean, high = false) => h * (wide ? (high ? 0.475 : 0.43) : high ? 0.342 : h < 380 ? 0.56 : 0.5);
/** Where the surface is on the screen when the picture stands in `box`, and how deep the water goes. The waves on it are the sky's (src/engine/sky.ts). */
export const seaAt = (box: { y: number; w: number; h: number }, high: boolean): [number, number] => { const wide = sideways(box.w, box.h); return [box.y + seaLine(box.h, wide, high), box.h * (wide ? 0.57 : high ? 0.68 : 0.5)]; };
export interface Spot { x: number; y: number; r: number }
/** Where the five glasses of the last step stand: the first above the water, the others in it. */
export function spots(w: number, h: number, wide: boolean, name: number): Spot[] {
  if (wide) { const r = Math.min(w * 0.072, h * 0.17, (seaLine(h, true, true) - name * 3.05) / 2), low = h - r - name * 2.3; return [{ x: w / 2, y: r + 2, r }, ...[0, 1, 2, 3].map((i) => ({ x: w * (0.125 + 0.25 * i), y: low, r }))]; }
  const row = h / 3, r = Math.min(w * 0.17, row / 2 - name * 1.35), y = (i: number) => (i + 0.5) * row - name * (i ? 0.62 : 1);
  return [{ x: w / 2, y: Math.min(y(0), r + 3), r }, { x: w * 0.255, y: y(1), r }, { x: w * 0.745, y: y(1), r }, { x: w * 0.255, y: y(2), r }, { x: w * 0.745, y: y(2), r }];
}
