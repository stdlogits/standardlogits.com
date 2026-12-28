// The river: the whole model from its first layer to its last, along the curve of a logit, and where the glasses are held
// over it at each step: all six, then the ones that read, the ones that change something, and the last by itself.

import { clamp, sideways } from "../../engine/maths";

/** How high the river runs at x, in a room w wide and h high. */
export const riverY = (x: number, w: number, h: number) => { const p = clamp(0.5 + (0.46 * (x - w / 2)) / (w / 2), 0.006, 0.994); return h * 0.46 - (Math.log(p / (1 - p)) / 3.18) * h * 0.27; };
/** The same for the lights that flow along it (src/engine/sky.ts), when the picture stands in `box`: its left edge, its middle line, its width (0 where it runs straight down) and how steep it is. */
export const riverBed = (box: { x: number; y: number; w: number; h: number }): [number, number, number, number] => [box.x, box.y + box.h * 0.46, sideways(box.w, box.h) ? box.w : 0, box.h * 0.27];
/** Which glasses belong together. */
export const GROUPS = [[0, 1, 2, 3, 4, 5], [0, 1, 2], [3, 4], [5]];
export interface Spot { x: number; y: number; r: number; on: number }
export function spots(w: number, h: number, wide: boolean, step: number, name: number): Spot[] {
  const row = GROUPS[0].map((i): Spot => {
    // The outer two leave room for their names.
    if (wide) { const edge = Math.max(w * 0.07, name * 5.1), x = edge + (i * (w - 2 * edge)) / 5; return { x, y: riverY(x, w, h), r: Math.min(w * 0.064, h * 0.19), on: 1 }; }
    // On a phone the river runs down, as wide as the room, and the glasses stand in three rows of two.
    const each = h / 3; return { x: w * (i % 2 ? 0.745 : 0.255), y: (Math.floor(i / 2) + 0.5) * each - name * 1.15, r: Math.min(w * 0.19, each / 2 - name * 1.4), on: 1 };
  });
  if (!step) return row;
  const mine = GROUPS[step], n = mine.length;
  return row.map((q, i) => {
    const k = mine.indexOf(i);
    if (k < 0) return { ...q, r: q.r * 0.8, on: 0 };
    if (wide) { const x = w * (n === 1 ? 0.5 : n === 2 ? 0.3 + 0.4 * k : 0.18 + 0.32 * k), r = Math.min(w * (n === 1 ? 0.24 : 0.135), h * (n === 1 ? 0.42 : 0.31)); return { x, y: clamp(riverY(x, w, h), r + 4, h - r - name * 2.2), r, on: 1 }; }
    const r = Math.min(w * [0, 0.42, 0.27, 0.215][n], h * [0, 0.42, 0.21, 0.155][n]), at = [[], [0.47], [0.27, 0.7], [0.175, 0.475, 0.775]][n][k];
    return { x: w * (n === 1 ? 0.5 : k % 2 ? 0.71 : 0.29), y: h * at, r, on: 1 };
  });
}
