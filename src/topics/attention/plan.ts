import { WORDS } from "../../data/sentence";
import type { Rect } from "../../engine/kit";
import { clamp, fitting, sizes } from "../../engine/maths";
import { measure } from "../../engine/measure";
import { wordRow } from "../transformer/plan";

export interface AttentionPlan {
  /** Whether it runs from left to right, or down. */
  right: boolean;
  size: number; words: Rect[];
  /** Where the words end, on the side of the neurons. */
  edge: number;
  /** The 2,048 neurons, 256 to a band: a band is a head. */
  field: Rect; bands: Rect[]; cell: number; cols: number;
  /** The token that takes in what they give, and how large a key or a query is. */
  out: Rect; key: number;
}
/** Layer 15's OV neurons as one field, a band for each of its eight heads (the lights stand by the same plan, engine/formations.ts): the words on one side, and on the other the token that reads. */
export function attentionPlan(w: number, h: number, wide: boolean, words = WORDS): AttentionPlan {
  const { tall, big, small } = sizes(w, h);
  if (wide) {
    const pitch = Math.min(h / 8, 78), size = fitting([big, small], (q) => pitch > q * 2.05), y0 = (h - pitch * 8) / 2, wide = [...words, " morning"].map((t) => measure(t.trim(), size) + size * 1.3), edge = Math.max(...wide), nw = measure("and", size, 600) + size * 1.7;
    const g1 = clamp(w * 0.15, 90, 210), g2 = clamp(w * 0.08, 46, 120), cols = 64, gap = 1.7, room = w - edge - nw - g1 - g2, cell = Math.min(room / cols, (h - 6) / (32 + 7 * gap)), fw = cell * cols, fh = cell * (32 + 7 * gap), x = edge + g1 + room / 2;
    const field = { x, y: h / 2, w: fw, h: fh }, bands = Array.from({ length: 8 }, (_, k): Rect => ({ x, y: h / 2 - fh / 2 + (k * (4 + gap) + 2) * cell, w: fw, h: 4 * cell }));
    return { right: true, size, edge, words: words.map((_, i) => ({ x: edge - wide[i] / 2, y: y0 + (i + 0.5) * pitch, w: wide[i], h: Math.min(size * 1.95, pitch - 4) })), field, bands, cell, cols, out: { x: w - nw / 2 - Math.max(0, (room - fw) / 2) * 0.5, y: h / 2, w: nw, h: size * 1.95 }, key: clamp(pitch * 0.5, 13, 32) };
  }
  const row = wordRow(words, w, h), edge = row.at[0].y + row.at[0].h / 2, cols = 8, gap = 1.7, g1 = clamp(h * 0.2, 60, 170) * tall, g2 = clamp(h * 0.13, 36, 110) * tall, room = h - edge - g1 - g2 - big * 1.95, cell = Math.min(w / (64 + 7 * gap), room / 32), fw = cell * (64 + 7 * gap), fh = cell * 32, y = edge + g1 + room / 2;
  const field = { x: w / 2, y, w: fw, h: fh }, bands = Array.from({ length: 8 }, (_, k): Rect => ({ x: w / 2 - fw / 2 + (k * (8 + gap) + 4) * cell, y, w: 8 * cell, h: fh }));
  return { right: false, size: row.size, edge, words: row.at, field, bands, cell, cols, out: { x: w / 2, y: h - big * 0.98, w: big * 4, h: big * 1.95 }, key: clamp(row.size * 1.5, 15, 28) };
}
/** Where the nth neuron stands. */
export function seatAt(p: AttentionPlan, n: number) { const b = p.bands[n >> 8], k = n & 255; return { x: b.x - b.w / 2 + ((k % p.cols) + 0.5) * p.cell, y: b.y - b.h / 2 + (Math.floor(k / p.cols) + 0.5) * p.cell }; }
