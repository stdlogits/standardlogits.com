// Sixteen MLP neurons of layer 15, and how strongly each fires at each word of the sentence (measured). The pictures of the
// model and of a layer show some of them on every word's line, always in the same order.

import data from "../../data/layer15.json";
import { clamp } from "../../engine/maths";

const ORDER = [15, 3, 0, 13, 2, 8, 7, 5, 10, 9, 4, 12, 11, 6, 1, 14], FEW = [3, 13, 2, 8, 7, 10, 9, 4, 12];
/** Which of the sixteen are shown where there is room for n. */
export const shown = (n: number) => (n >= ORDER.length ? ORDER : n >= 12 ? ORDER.slice(0, 12) : FEW.slice(0, n));
/** How strongly the n shown ones fire at the word i, 0 to 1. What is close to zero counts as off. */
export const rowOf = (i: number, n: number) => shown(n).map((k) => { const v = clamp(Math.abs(data.mlp.act[i][k]) / 3.2); return v > 0.28 ? v : v * 0.25; });
