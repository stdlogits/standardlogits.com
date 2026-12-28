import data from "./data.json";
import { clamp, fitting, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import type { Vec } from "./ball";
import { past, thick } from "./direction";

// Three OV neurons of layer 20 of Qwen3.5-2B and how high each is at the end of "Fact: the capital of the state containing X is",
// for eight of the cities that were measured.
export type Name = "texas" | "california" | "northwest";
export const NAMES: Name[] = ["texas", "california", "northwest"], MANY = 8, LAYER = 20;
export const SETS = data as unknown as Record<Name, { head: string; ov: number; words: [string, number][] }>;
/** The arrow runs from a little below nothing to a little over the highest value there is. */
const LOW = -1.6, HIGH = 16.8;
/** Where city k of a set lies along the arrow, −1 to 1. */
export const place = (i: number, k: number) => ((SETS[NAMES[i]].words[k][1] - LOW) / (HIGH - LOW)) * 2 - 1;

/** A word: its chip, and its point on the arrow (b). */
export interface Seat { x: number; y: number; w: number; h: number; bx: number; by: number }
/** `size` is how large the words are written, `line` where the arrow runs. */
export interface Plan { size: number; line: [number, number, number, number]; seats: Seat[]; /** The neuron the arrow comes out of. */ cell: { x: number; y: number; d: number } }

/** Moves things on a line apart as little as it takes: `at` is where each would like to be, `half` its half width. */
function apart(at: number[], half: number[], gap: number, lo: number, hi: number) {
  const n = at.length, off = [0], blocks: { sum: number; n: number }[] = [];
  for (let i = 1; i < n; i += 1) off[i] = off[i - 1] + half[i - 1] + half[i] + gap;
  at.forEach((x, i) => {
    blocks.push({ sum: x - off[i], n: 1 });
    while (blocks.length > 1) { const b = blocks[blocks.length - 1], a = blocks[blocks.length - 2]; if (a.sum / a.n <= b.sum / b.n) break; a.sum += b.sum; a.n += b.n; blocks.pop(); }
  });
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.sum / b.n)).map((b, i) => clamp(b, lo + half[0], hi - off[n - 1] - half[n - 1]) + off[i]);
}

/** The widest city there is as a chip. */
const widest = (size: number) => Math.max(...Object.values(SETS).flatMap((q) => q.words.map(([c]) => measure(c, size)))) + 1.24 * size;
/** Where everything stands for direction i: every second word on one side of the arrow, the others on the other. */
export function plan(s: Play, i: number): Plan {
  const { w, h, wide } = s, { words } = SETS[NAMES[i]], name = s.big, long = Math.max(...NAMES.map((n) => measure(SETS[n].head, name, 600, true))), d = clamp(Math.min(w, h) * 0.17, 40, 92);
  const tip = 18 * s.k + 10, head = name * 1.75, size = fitting([s.big, s.small], (q) => wide || widest(q) < w / 2 - 14 && (h - head - d) / (MANY / 2) > q * 2.3), ch = size * 1.95, seats: Seat[] = [];
  const line: Plan["line"] = wide ? [d + 4, h / 2, w - long - 22, h / 2] : [w / 2, h - d - 6, w / 2, head];
  // The middle of the arrow, and how far the words reach to both sides of it.
  const from = wide ? line[0] : line[1], to = wide ? line[2] : line[3], sign = Math.sign(to - from), mid = (from + to - sign * tip) / 2, half = (to - from - sign * tip) / 2 - sign * ch * (wide ? 0.75 : 0.4);
  const off = wide ? ch / 2 + clamp(h * 0.19, ch * 0.6, ch * 2) : clamp((w / 2 - size * 5.6) * 0.75, 12, Math.max(12, Math.min(170, w / 2 - widest(size) - 4)));
  // Every word's point on the arrow; where two would lie on each other they make room.
  const turned = (v: number[]) => (wide ? [...v].reverse() : v), points = turned(apart(turned(words.map((_, k) => mid + place(i, k) * half)), words.map(() => thick(s) * 1.05), 3, 0, wide ? w : h));
  for (const side of [-1, 1]) {
    const mine = Array.from({ length: MANY / 2 }, (_, j) => 2 * j + (side + 1) / 2), wd = (k: number) => measure(words[k][0], size) + 1.24 * size, like = mine.map((k) => points[k]);
    const at = wide ? apart(like.reverse(), mine.map(wd).map((v) => v / 2).reverse(), size * 0.6, 0, w).reverse() : apart(like, mine.map(() => ch / 2), 8, 0, off < d / 2 + 8 ? h - d - 10 : h);
    if (wide) like.reverse();
    mine.forEach((k, j) => { seats[k] = wide ? { x: at[j], y: h / 2 + side * off, w: wd(k), h: ch, bx: like[j], by: h / 2 } : { x: w / 2 + side * (off + wd(k) / 2), y: at[j], w: wd(k), h: ch, bx: w / 2, by: like[j] }; });
  }
  return { size, line, seats, cell: wide ? { x: d / 2, y: h / 2, d } : { x: w / 2, y: h - d / 2 - 2, d } };
}

/** The ball: as large as the room lets it be with a line over it for the name of an arrow that points up. In a low room the names
 * stand next to the heads instead. */
export function ball(s: Play, name: number) {
  const { w, h, wide } = s, low = wide && h < 300, line = low ? 0 : name * 1.2 + 12, R = Math.min(wide ? w / 3 : w / 2 - 2, low ? h / 2 - 2 : (h - line) / 1.94);
  return { R, low, cx: w / 2, cy: low ? h / 2 : (h + line - 0.06 * R) / 2 };
}
/** The ends of the three arrows with a name, and where their names stand: past the head, and next to it where the room ends there. A
 * name keeps to the side it has while the ball stands still (`calm`), so it does not swing across its arrow; where it has to change
 * sides without room to do so it is gone for a moment (`a`). */
export function heads(s: Play, name: number, view: (v: Vec) => Vec, calm: (v: Vec) => Vec) {
  const { w, h, wide } = s, { R, low, cx, cy } = ball(s, name), hh = name * 0.6;
  return NAMES.map((n, i) => {
    const e: Vec = [i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0], v = view(e), q = calm(e), x = cx + v[0] * R, y = cy + v[1] * R, d = Math.hypot(v[0], v[1]) || 1, ux = v[0] / d, uy = v[1] / d, hw = measure(SETS[n].head, name, 600, true) / 2;
    const side = clamp((q[wide ? 0 : 1] / (Math.hypot(q[0], q[1]) || 1)) * 5, -1, 1), at = Math.sign(side), next = side * (hw + 10 + past(s, uy, ux, at));
    const want = wide ? (low ? y : y + uy * (hh + 13)) : y + side * (hh + 9 + 0.8 * past(s, ux, uy, at)), ty = clamp(want, hh, h - hh);
    const tx = clamp(x + (wide ? lerp(ux * (hw + 17), next, low ? 1 : smooth(Math.abs(want - ty) / 13)) : ux * 0.2 * (hw + 17)), hw, w - hw);
    return { x, y, v, hw, tx, ty, a: wide && !low ? 1 : smooth((low ? Math.abs(tx - x) - hw : Math.abs(ty - y) - hh) / 6) };
  });
}

/** Two tests of neurons against what has to be trained, with what each scored. */
export const TESTS = {
  find: [
    { name: "20 neurons", share: 0.903, text: "0.903", title: "20 MLP neurons", note: "Neurons picked by label for each of 500 concepts in Llama 3.1 8B. 0.5 is chance and 1 is perfect." },
    { name: "autoencoder", share: 0.888, text: "0.888", title: "Sparse autoencoder", note: "A second model trained to split activations into features. Best score over all settings tested." },
    { name: "trained probe", share: 0.97, text: "0.97", title: "Trained probe", note: "Trained on labeled examples of each concept.", to: "probe" },
  ],
  steer: [
    { name: "4 to 9 neurons", share: 0.21, text: "21%", title: "4 to 9 MLP neurons", note: "Picked by a Claude agent for each of 15 behaviors. The behavior appears in 21% of replies versus 2% unsteered." },
    { name: "autoencoder", share: 0.18, text: "18%", title: "Sparse autoencoder", note: "A second model trained to split activations into features. With fixed rules instead of an agent it reached 8%." },
    { name: "trained vector", share: 0.21, text: "21%", title: "Trained steering vector", note: "Trained on examples for 14 of the 15 behaviors.", to: "steering-vector" },
  ],
};
export type Test = keyof typeof TESTS;
/** The three rows of a test: names to the left of the bars in a wide room, over them in a high one. */
export function rows(s: Play) {
  const { w, h, wide } = s, name = s.big, long = Math.max(...Object.values(TESTS).flat().map((r) => measure(r.name, name, 600, true))), high = wide ? clamp(h * 0.17, 30, 84) : clamp(h * 0.12, 34, 62), pitch = wide ? Math.min(high * 1.5, h / 3) : Math.min(high + name * 2.7, h / 3), all = wide ? 2 * pitch + high : 3 * pitch;
  const x0 = wide ? Math.max(long + name, w * 0.24) : 0, x1 = wide ? Math.min(w, x0 + w * 0.62) : w, top = (h - all) / 2, shift = wide ? (w - (x1 - x0) - long - name) / 2 - (x0 - long - name) : 0;
  return { x0: x0 + shift, x1: x1 + shift, high, name, at: [0, 1, 2].map((k) => (wide ? top + high / 2 + k * pitch : top + (k + 1) * pitch - high / 2)) };
}
