// What the pages about attention neurons draw alike: a K neuron points up, a Q neuron points down (each half a diamond, as in
// linear-attention/memory.ts), and the next word with its chance on a chip whose word and width can change on the way.

import type { RGB } from "../../engine/colour";
import { blend } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { pct, type Curve, type Rect } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { startOf } from "../circuit/answer";

export interface Spot { x: number; y: number }
/** Layer 20 of 24, where the neurons for places are, and layer 22, where the clock is read. */
export const PLACES = 20 / 23, CLOCK = 22 / 23;
/** A K neuron (▲) or a Q neuron (▼), d wide and half as high. `hollow`: it is below zero. */
export function tri(f: Frame, up: boolean, x: number, y: number, d: number, c: RGB, o: { a?: number; id?: string; hollow?: number } = {}) {
  f.cell(x, y, Math.max(0, d), Math.max(0, d / 2), c, { tri: up ? 1 : -1, r: d * 0.045, a: o.a ?? 1, id: o.id, hollow: o.hollow });
}
/** A neuron as Neuron Lens marks it: an MLP neuron is a dot, an OV neuron a tile. A mark is small, and its name stands beside it. */
export const unit = (f: Frame, kind: "ov" | "mlp", x: number, y: number, d: number, c: RGB, o: { a?: number; id?: string } = {}) => f.cell(x, y, Math.max(0, d), Math.max(0, d), c, { r: d * (kind === "ov" ? 0.25 : 0.5), a: o.a ?? 1, id: o.id });
/** A thread over from one word to another, `high` at its middle. */
export const arch = (x0: number, x1: number, y: number, high: number): Curve => [x0, y, x0, y - (high * 4) / 3, x1, y - (high * 4) / 3, x1, y];
/** A curve in two halves, so that each can have colors of its own. */
export function halves([x0, y0, ax, ay, bx, by, x1, y1]: Curve): [Curve, Curve] {
  const m = (a: number, b: number) => (a + b) / 2, px = m(x0, ax), py = m(y0, ay), qx = m(ax, bx), qy = m(ay, by), rx = m(bx, x1), ry = m(by, y1), ux = m(px, qx), uy = m(py, qy), vx = m(qx, rx), vy = m(qy, ry);
  return [[x0, y0, px, py, ux, uy, m(ux, vx), m(uy, vy)], [m(ux, vx), m(uy, vy), vx, vy, rx, ry, x1, y1]];
}
/** How wide a word's chip is, and how high. */
export const chipW = (text: string, size: number) => Math.max(measure(text, size) + size * 1.24, size * 1.5);
export const CHIP = 1.95;
/** How wide a word and its chance need to be on one chip. */
export const saysW = (word: string, p: string, size: number) => measure(word, size, 600) + measure(p, size) + size * 2.1;
export const mixed = (a: Rect, b: Rect, u: number): Rect => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: a.w + (b.w - a.w) * u, h: a.h + (b.h - a.h) * u });
/** The next word on a chip that is filled as far as the word is likely. Its number stands at the chip's end, and inside the fill where the fill reaches that far. `said`: how much of the word is there, and of its number, while another takes its place. */
export function says(f: Frame, s: Play, key: string, word: string, p: number, r: Rect, o: { size: number; a?: number; show?: number; said?: number; id?: string }) {
  const { size } = o, a = o.a ?? 1, seen = a * (o.said ?? 1), grow = clamp(o.show ?? 1), pad = size * 0.72, x = r.x - r.w / 2, full = r.w * clamp(p) * grow, over = smooth((clamp(p) * grow - 0.55) / 0.2), c = s.C.ramp(1), text = pct(p), nw = measure(text, size), ww = measure(word, size, 600);
  f.box(r.x, r.y, r.w, r.h, size * 0.5, s.C.wash2, a);
  if (full > 0.5) f.cell(r.x, r.y, r.w, r.h, blend(blend(s.C.paper, c, 0.42), c, over), { r: size * 0.5, a, cut: r.w - full, id: o.id });
  f.word(key, word, x + startOf(r.w * clamp(p), size, pad, r.w - pad - nw - size * 0.3 - ww), r.y, { size, weight: 600, align: -1, tone: over > 0.5 ? "paper" : "ink", a: seen });
  const inside = full - pad * 0.7 >= pad + ww + size * 0.25 + nw ? smooth((full - (r.w - pad - nw - size * 0.9)) / (size * 0.7)) : 0;
  f.word(`${key}%`, text, x + lerp(r.w - pad, full - pad * 0.7, inside), r.y, { size, align: 1, tone: inside > 0.5 && over > 0.5 ? "paper" : "ink2", a: seen * smooth(grow * 2 - 1) });
}
