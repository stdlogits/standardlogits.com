// The inside of layer 15, drawn the same way where the whole model stands open (topics/transformer) and on the layer's own page:
// on every word's line the same OV neurons, as squares, and after them the same MLP neurons, as discs, each as strongly lit as
// it fires there (measured). The squares are fed from the lines of earlier words, the discs only from their own.

import data from "../../data/layer15.json";
import type { RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { clamp, lerp, smooth, stagger } from "../../engine/maths";
import type { Play } from "../../engine/play";
import { rowOf } from "./neurons";

export const D = 15 / 23;
/** How each word shares out its look in head 4. */
export const HEAD = data.attn[4];
/** What is drawn of a word's look: the earlier words that get at least this much of it. */
const LEAST = 0.09;
/** How strongly the first n of the eight OV neurons fire at the word i, 0 to 1. What is close to zero counts as off. */
const squaresOf = (i: number, n: number) => data.ov.act[i].slice(0, n).map((a) => { const v = clamp(Math.abs(a) / 1.7); return v > 0.25 ? v : v * 0.3; });

export interface Inside {
  right: boolean;
  /** The words' lines, across the way the model runs, and how far one is from the next. */
  rows: number[]; pitch: number;
  /** Along it: where the strands leave the lines, where the squares and the discs begin, and how far one is from the next. */
  lead: number; squares: number; discs: number; step: number;
  /** How large a neuron is that is fully on, and how many there are of each kind. */
  mark: number; ov: number; mlp: number;
}
/** Between a and b along the lines: first the way over from the earlier words, then the squares, then the discs. `name`: how much room the squares' name needs beside the discs'; `gap`: how much there has to be between the two kinds. */
export function inside(a: number, b: number, rows: number[], right: boolean, { name = 0, gap = 0 } = {}): Inside {
  const all = b - a, pitch = rows[1] - rows[0], tight = right && all < 420, mark = clamp(Math.min(pitch * 0.6, all / (tight ? 15 : right ? 20 : 17)), 6, 30), step = mark * 1.36, ov = clamp(Math.round((all * (right ? 0.24 : 0.2)) / step), 3, 8), mlp = clamp(Math.round((all * (right ? 0.33 : 0.28)) / step), 4, 12), rest = all - (ov + mlp) * step;
  const squares = a + rest * (tight ? 0.6 : 0.55);
  return { right, rows, pitch, lead: a + rest * 0.05, squares, discs: squares + Math.max(ov * step + Math.max(rest * 0.24, gap), name), step, mark, ov, mlp };
}
export interface InsideLook {
  /** How far the neurons have come out, 0 to 1, and how far along the strands are. */
  come: number; go: number;
  /** How much of the word's strands shows. */
  reads: (i: number) => number;
  /** How strongly each half stands out. */
  attention?: number; mlp?: number;
  /** How wide a word's own line is. */
  line: number;
}
/** How wide the strand is that brings the share k. */
export const strand = (q: Inside, k: number, line: number) => Math.max(line, k * Math.min(q.pitch * 0.34, 15));
export function openLayer(f: Frame, s: Play, q: Inside, o: InsideLook) {
  const C = s.C, { attention = 1, mlp = 1 } = o, at = (a: number, c: number): [number, number] => (q.right ? [a, c] : [c, a]);
  // Each strand leaves its word's line as thin as that is, grows to what it brings, and ends in the reading word's first square.
  const end = q.squares + q.step * 0.5;
  q.rows.forEach((c, i) => {
    const shown = o.reads(i); if (shown <= 0.004) return;
    const from = HEAD[i].slice(0, i).map((k, j) => ({ j, k })).filter((v) => v.k >= LEAST), wide = from.map((v) => strand(q, v.k, 1.4)), all = wide.reduce((a, b) => a + b, 0); let side = -all / 2;
    from.forEach(({ j, k }, n) => {
      const w = wide[n], y = c + (side + w / 2) * clamp((q.mark * 0.8) / Math.max(all, 1)); side += w;
      const [x0, y0] = at(q.lead, q.rows[j]), m = (q.lead + end) / 2, [x1, y1] = at(m, q.rows[j]), [x2, y2] = at(m, y), [x3, y3] = at(end, y), tone = C.lit(D, lerp(0.45, 0.95, Math.sqrt(k)) * attention) as RGB;
      f.curve(x0, y0, x1, y1, x2, y2, x3, y3, tone, { w: Math.min(o.line, w), w1: w, a: shown, t1: clamp(o.go), yarn: 30 + j, silk: w > 3.6 });
    });
  });
  const mark = (kind: "ov" | "mlp", i: number, j: number, n: number, v: number) => {
    const u = smooth(stagger(o.come, (kind === "ov" ? 0 : 0.45) + (0.4 * j) / n + 0.15 * (i / 8), 0.55)); if (u <= 0.004) return;
    const [x, y] = at((kind === "ov" ? q.squares : q.discs) + (j + 0.5) * q.step, q.rows[i]), loud = kind === "ov" ? attention : mlp, d = q.mark * lerp(0.46, 1, v) * u * (1 + 0.06 * s.at(kind === "ov" ? "attention" : "mlp")), c = C.lit(D, lerp(0.14, 1, v * loud));
    if (kind === "ov") f.channel(x, y, d * 0.92, c); else f.neuron(x, y, d, c);
  };
  f.of("attention", () => q.rows.forEach((_, i) => squaresOf(i, q.ov).forEach((v, j) => mark("ov", i, j, q.ov, v))));
  f.of("mlp", () => q.rows.forEach((_, i) => rowOf(i, q.mlp).forEach((v, j) => mark("mlp", i, j, q.mlp, v))));
}
/** Where a half stands, for what answers there and for its name. */
export const half = (q: Inside, kind: "ov" | "mlp") => { const a = kind === "ov" ? q.squares : q.discs, n = kind === "ov" ? q.ov : q.mlp, w = n * q.step, c0 = q.rows[0] - q.pitch / 2, c1 = q.rows[7] + q.pitch / 2; return q.right ? { x: a + w / 2, y: (c0 + c1) / 2, w, h: c1 - c0 } : { x: (c0 + c1) / 2, y: a + w / 2, w: c1 - c0, h: w }; };
