// The words at one end, the answer at the other, and between them a lane for each neuron, at its own layer. It goes
// sideways where there is room and downward where there isn't. `q` runs from the words to the answer, `c` across.

import { WORDS } from "../../data/sentence";
import { rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { answerWidth } from "./answer";

export interface CircuitPlan {
  /** The sentence, and the size it is set in. */
  size: number; words: Rect[];
  answer: Rect;
  /** Where the first layer stands, and how far the next is from it. */
  first: number; pitch: number;
  /** How much room there is across. */
  across: number;
}
/** How wide the answer is, in its text size: its number has room beside the word however full it is. */
const ROOM = [0.97, 0.815, 0.786, 0.426, 0.066];
export function circuitPlan(s: Play): CircuitPlan {
  const { w, h, wide } = s, big = s.word, aw = big * Math.max(...ROOM.map((p) => answerWidth("night", p))), ah = big * 1.95;
  if (wide) {
    // The words stand under one another, their right edges in one line, where the strings leave.
    const row = h / 8, size = fitting([s.big, s.small], (z) => z * 1.95 + 8 <= row), ws = WORDS.map((t) => measure(t.trim(), size) + size * 1.24), edge = Math.max(...ws);
    const first = edge + clamp(w * 0.1, 50, 150), last = w - aw - clamp(w * 0.105, 60, 170);
    return { size, words: ws.map((x, i) => ({ x: edge - x / 2, y: (i + 0.5) * row, w: x, h: Math.min(size * 1.95, row - 5) })), answer: { x: w - aw / 2, y: h / 2, w: aw, h: ah }, first, pitch: (last - first) / 23, across: h };
  }
  const row = (z: number) => rowPlan(WORDS, w / 2, 0, { size: z, w }), size = fitting([s.big, s.small], (z) => row(z).size > z - 0.01), one = row(size);
  // On the smallest phone the sentence has two lines, the second at the right, so that “The” has free way down at the left.
  let words = one.chips, top = one.chips[0].h;
  if (one.size < size - 0.01) {
    const a = rowPlan(WORDS.slice(0, 3), 0, 0, { size, pad: 0.44 }), b = rowPlan(WORDS.slice(3), 0, 0, { size, pad: 0.44 }), tall = a.chips[0].h;
    words = [...a.chips.map((r) => ({ ...r, x: r.x + a.w / 2, y: 0 })), ...b.chips.map((r) => ({ ...r, x: r.x + w - b.w / 2, y: tall + size * 0.4 }))]; top = 2 * tall + size * 0.4;
  }
  const first = top + clamp(h * 0.12, 30, 100), last = h - ah - clamp(h * 0.13, 34, 110);
  return { size, words: words.map((r) => ({ ...r, y: r.y + r.h / 2 })), answer: { x: w / 2, y: h - ah / 2, w: aw, h: ah }, first, pitch: (last - first) / 23, across: w };
}
