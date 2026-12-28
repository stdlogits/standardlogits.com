// Where the sentence stands: large on its own first, then as a column with the layers beside it, one row a word. The few
// neurons that are looked at first stand large in the same field that the whole graph fills at the end.

import { SLOT as ROOM, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

export const WORDS = ["Fact:", "the", "capital", "of", "the", "state", "containing", "Dallas", "is"];
export const DALLAS = 7, IS = 8, SLOT = 9, LAYERS = 24;
/** In shares of the text size: how high a chip is, the room beside its word, and the gap to the words around it. */
export const { tall: CHIP, pad: PAD, gap: GAP } = ROOM;
/** How many rows of neurons a word needs beside it, at the most. */
const NEED = [4.4, 1, 1, 1, 1, 1, 1, 3.4, 7.4];

export interface Seats { size: number; at: Rect[] }
export interface Spot { x: number; y: number; d: number }
export interface Graph {
  read: Seats; map: Seats;
  /** The words' lines while only a few neurons are there: evenly down the column. */
  even: number[];
  /** The answer beside the words it follows, and over the graph's last layer: its middle, height and text size. */
  slot: Rect & { size: number }; head: { y: number; h: number; size: number };
  /** The two neurons at “Dallas”, the K and the Q neuron, and the OV neuron they lead to. */
  first: Spot; second: Spot; key: Spot; query: Spot; main: Spot;
  /** Where Texas goes when another takes its place, and where the other exchanged neurons stand: those at “is”, and one at “Dallas”. */
  aside: Spot; more: Spot[]; early: Spot;
  /** Where a neuron stands in the whole graph: by its word, its layer, and its place among those with the same two. */
  node: (word: number, layer: number, i: number, n: number) => { x: number; y: number };
  pitch: number; line: number;
  /** How large a neuron of the whole graph may be. */
  most: number;
}
export function graphPlan(s: Play, lit: number): Graph {
  const { w, h, wide } = s, say = measure("Austin", 1, 600) + 2 * PAD, space = measure(" ", 1);
  // On its own, in lines from the left.
  const lines = wide ? [[0, 1, 2, 3, 4, 5], [6, 7, 8, SLOT]] : [[0, 1, 2], [3, 4, 5], [6, 7], [8, SLOT]], own = WORDS.map((t) => measure(t, 1)), at: { x: number; w: number; line: number }[] = [], ends: number[] = [];
  lines.forEach((l, line) => { let x = 0; l.forEach((i, k) => { const word = i === SLOT ? say : own[i]; if (k) x += i === SLOT ? GAP : space; at[i] = { x: x + word / 2, w: word, line }; x += word; }); ends.push(x); });
  const rs = s.text, rw = Math.max(...ends), rp = Math.min((h - CHIP * rs) / (lines.length - 1), rs * 1.9), rl = (w - rw * rs) / 2, ry = h / 2 - (rp * (lines.length - 1)) / 2;
  const read: Seats = { size: rs, at: at.map((r) => ({ x: rl + r.x * rs, y: ry + r.line * rp, w: r.w * rs, h: CHIP * rs })) };
  // The column: every word has a line at least, and the rest of the height goes where the neurons are.
  const ms = fitting([s.big, s.small], (z) => z * 1.5 * WORDS.length <= h * 0.62 && (wide || z <= w * 0.045)), least = ms * (h < 300 ? 1.32 : 1.5);
  let lo = 0, hi = h; for (let k = 0; k < 30; k += 1) { const u = (lo + hi) / 2; if (NEED.reduce((a, n) => a + Math.max(least, n * u), 0) > h) hi = u; else lo = u; }
  const rows = NEED.map((n) => Math.max(least, n * lo)), ys: number[] = []; let y = 0; for (const r of rows) { ys.push(y + r / 2); y += r; }
  const on = (i: number) => (i === DALLAS ? lit : 0), ws = WORDS.map((t, i) => (lerp(measure(t, 1), measure(t, 1, 600), on(i)) + 2 * PAD * on(i)) * ms), edge = Math.max(...WORDS.map((t, i) => (i === DALLAS ? measure(t, 1, 600) + 2 * PAD : measure(t, 1)) * ms));
  const map: Seats = { size: ms, at: WORDS.map((_, i) => ({ x: edge - ws[i] / 2, y: ys[i], w: ws[i], h: CHIP * ms })) };
  const pitch = Math.min(rows[IS] / 7, rows[0] / 4.4, rows[DALLAS] / 3.3, 28), x0 = edge + (wide ? clamp(w * 0.035, 22, 56) : 16), x1 = w - pitch * (wide ? 1.1 : 0.8), step = (x1 - x0) / (LAYERS - 1);
  const even = WORDS.map((_, i) => ((i + 0.5) * h) / WORDS.length), dy = even[DALLAS], iy = even[IS];
  // More than six at one layer stand in two rows of depth, each in the gaps of the other.
  const node: Graph["node"] = (word, layer, i, n) => { const two = n > 6, m = two ? n / 2 : n, k = two ? i / 2 : i; return { x: lerp(x0, x1, layer / (LAYERS - 1)) + (two ? (i % 2 ? 0.27 : -0.27) * Math.max(step, pitch * 0.9) - (wide ? 0 : pitch * 0.2) : 0), y: ys[word] + (k - (m - 1) / 2 - (two ? 0.25 : 0)) * pitch * (two ? 1.1 : 1) }; };
  // The few that are looked at first: larger marks, each with its name beside it.
  const g0 = edge + (wide ? clamp(w * 0.03, 16, 50) : 10), gw = w - g0, size = s.word, H = size * 1.95, X = (u: number) => g0 + gw * u, d1 = clamp(size * 1.45, 24, 42), d2 = d1 * 1.08, d3 = d1 * 0.62, tri = d1 * 1.2, over = H + d1 / 2 + s.big * (wide ? 0.6 : 2);
  const main = { x: X(wide ? 0.7 : 0.54), y: iy, d: d2 }, first = { x: X(wide ? 0.17 : 0.13), y: h * (wide ? 0.6 : 0.52), d: d1 }, second = { x: X(wide ? 0.36 : 0.36), y: wide ? h * 0.24 : over, d: d1 };
  const key = { x: X(wide ? 0.53 : 0.54), y: h * (wide ? 0.44 : 0.4), d: tri }, query = { x: lerp(g0, main.x, 0.5), y: iy, d: tri };
  const more = [0, 1, 2].map((i) => ({ x: X(wide ? 0.92 : 0.93), y: lerp(h * 0.46, iy - d1 * 2, i / 2), d: d3 })), early = { x: X(wide ? 0.34 : 0.24), y: dy, d: d3 };
  // Halfway along the thread from the K neuron.
  const aside = { x: (key.x + main.x) / 2, y: (key.y + main.y) / 2, d: d1 * 0.8 };
  return { read, map, even, slot: { ...read.at[SLOT], size: rs }, head: { y: H / 2 + 1, h: H, size }, first, second, key, query, main, aside, more, early, node, pitch, most: Math.min(pitch, step * 1.1), line: clamp(Math.min(w, h * 1.3) * 0.0135, 3, 9) };
}
