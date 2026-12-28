// The words at one end, the answer at the other, and between them the neurons, each at its own layer. It goes sideways where
// there is room and downward where there isn't. `q` runs from the words to the answer, `c` across.

import { WORDS } from "../../data/sentence";
import { rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { answerWidth } from "./answer";

/** The second sentence, whose graph is drawn neuron by neuron. */
export const FACT = ["Fact:", "the", "capital", "of", "the", "state", "containing", "Dallas", "is"], DALLAS = 7, IS = 8;
export interface Spot { x: number; y: number }
export interface CircuitPlan {
  /** The two sentences, and the size they are set in. */
  size: number; words: Rect[]; fact: Rect[];
  answer: Rect;
  /** Where the first layer stands, how far the next is from it, and where the streams begin to gather. */
  first: number; pitch: number; end: number;
  /** How much room there is across. */
  across: number;
  /** The graph: two neurons at “Dallas”, the K and the Q neuron, the OV neuron they lead to and where it goes when another takes its place, and where the other exchanged ones stand: those at “is”, and one at “Dallas”. */
  fort: Spot; places: Spot; key: Spot; query: Spot; main: Spot; aside: Spot; late: Spot[]; early: Spot;
}
/** How wide the answer is, in its text size: its number has room beside the word however full it is. */
const ROOM = [0.97, 0.815, 0.786, 0.426, 0.066];
export function circuitPlan(s: Play): CircuitPlan {
  const { w, h, wide } = s, big = s.word, aw = big * Math.max(...ROOM.map((p) => answerWidth("night", p))), ah = big * 1.95;
  if (wide) {
    // The words stand under one another, their right edges in one line, where the strings leave.
    const size = fitting([s.big, s.small], (z) => z * 1.95 + 6 <= h / FACT.length), wide1 = (t: string) => measure(t.trim(), size) + size * 1.24, edge = Math.max(...FACT.map(wide1)), column = (list: string[]) => list.map((t, i): Rect => ({ x: edge - wide1(t) / 2, y: (i + 0.5) * (h / list.length), w: wide1(t), h: Math.min(size * 1.95, h / list.length - 4) }));
    const first = edge + clamp(w * 0.07, 36, 110), head = w - aw, end = head - clamp(w * 0.24, 120, 380), at = (u: number, v: number): Spot => ({ x: lerp(edge + w * 0.02, head - w * 0.02, u), y: h * v });
    return {
      size, words: column(WORDS), fact: column(FACT), answer: { x: w - aw / 2, y: h / 2, w: aw, h: ah }, first, pitch: (end - first) / 23, end: end + clamp(w * 0.02, 10, 30), across: h,
      fort: at(0.17, 0.5), places: at(0.37, 0.24), key: at(0.6, 0.4), query: at(0.6, 0.944), main: at(0.8, 0.62), aside: at(0.7, 0.5), late: [0.1, 0.22, 0.34].map((v) => at(0.86, v)), early: at(0.36, 0.76),
    };
  }
  const row = (z: number) => rowPlan(WORDS, w / 2, 0, { size: z, w }), size = fitting([s.big, s.small], (z) => row(z).size > z - 0.01), one = row(size);
  const lines = (list: string[], cut: number, right: boolean) => { const a = rowPlan(list.slice(0, cut), 0, 0, { size, pad: 0.44, w }), b = rowPlan(list.slice(cut), 0, 0, { size, pad: 0.44, w }), tall = a.chips[0].h; return [...a.chips.map((r) => ({ ...r, x: r.x + a.w / 2, y: 0 })), ...b.chips.map((r) => ({ ...r, x: right ? r.x + w - b.w / 2 : r.x + b.w / 2, y: tall + size * 0.4 }))]; };
  // On the smallest phone the sentence has two lines, the second at the right, so that “The” has free way down at the left.
  const words = one.size < size - 0.01 ? lines(WORDS, 3, true) : one.chips, fact = lines(FACT, 5, false), low = (list: Rect[]) => Math.max(...list.map((r) => r.y + r.h)), top = low(words), under = low(fact);
  const first = top + clamp(h * 0.09, 24, 80), head = h - ah, end = head - clamp(h * 0.27, 84, 240), at = (c: number, q: number): Spot => ({ x: w * c, y: lerp(under, head, q) });
  return {
    size, words: words.map((r) => ({ ...r, y: r.y + r.h / 2 })), fact: fact.map((r) => ({ ...r, y: r.y + r.h / 2 })), answer: { x: w / 2, y: h - ah / 2, w: aw, h: ah }, first, pitch: (end - first) / 23, end: end + clamp(h * 0.02, 6, 20), across: w,
    fort: at(0.1, 0.25), places: at(0.5, 0.43), key: at(0.3, 0.65), query: at(0.91, 0.58), main: at(0.6, 0.82), aside: at(0.45, 0.735), late: [0.07, 0.15, 0.23].map((c) => at(c, 0.86)), early: at(0.62, 0.13),
  };
}
