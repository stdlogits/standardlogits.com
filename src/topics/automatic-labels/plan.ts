// The texts a neuron fires in, the model that reads them, and the label it writes. Across a wide room they stand in this
// order, with the ends of the texts in one line; in a high room under each other, with the lit words in one column.

import { SLOT } from "../../engine/kit";
import { clamp, fitting } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** The few words round the one the neuron fires at, and as much of the text as Neuron Lens keeps. */
export interface Text { left: string; word: string; right: string; all: string }
/** L16 n2249 of Qwen3.5-2B, below zero. */
export const PARTING: Text[] = [
  { left: "life took", word: "them", right: "in different directions", all: "They met in college and fell in love, but life took them in different directions" },
  { left: "when", word: "they", right: "had to part", all: "They were inseparable until graduation day when they had to part" },
  { left: "all", word: "gone", right: "their separate ways", all: "as though no time had passed at all. They had all gone their separate ways" },
];
/** Two for the test: one of L16 n3805, which fires for what is smaller, and another of L16 n2249. */
export const PAIR: Text[] = [
  { left: "swallowing", word: "up", right: "the smaller fish", all: "where larger companies are swallowing up the smaller fish" },
  { left: "divides assets and", word: "lives", right: "separately", all: "A legal separation is when a couple divides assets and lives separately" },
];
/** L21 n3828, above zero. */
export const FEET: Text[] = [
  { left: "roll", word: "the", right: "ankle outward", all: "It’s also used to invert the foot, or roll the ankle outward." },
  { left: "high arch to", word: "extremely", right: "low arch", all: "categories of feet from extremely high arch to extremely low arch." },
  { left: "events like", word: "foot", right: "plant", all: "it’s helpful to look at metrics at key events like foot plant and ball" },
];
export const SETS = [PARTING, PAIR, FEET];
/** What Claude calls the two neurons, and what the second one is about. */
export const LABEL = "separation and being apart", WRONG = "plants and vegetation", RIGHT = "feet";

/** In shares of the text size: how high a chip is, the room beside its word, and the gap to the words around it. */
export const { tall: CHIP, pad: PAD, gap: GAP } = SLOT;
const chip = (t: Text) => measure(t.word, 1, 600) + 2 * PAD;
const before = (t: Text) => measure(t.left, 1) + GAP + chip(t) / 2, after = (t: Text) => measure(t.right, 1) + GAP + chip(t) / 2;

export interface Line { X: number; y: number; w: number; x0: number; x1: number }
export interface Plan {
  /** The size of the texts, and each set's lines: the middle of the lit word, its chip's width, and where the line begins and ends. */
  z: number; sets: Line[][];
  /** The model at first and later: the middle of its head, and how high it is. */
  bot: { x: number; y: number; H: number }[];
  /** The label at first and later: where it begins (across) or its middle (in a high room), and its size. */
  tag: { x: number; y: number; z: number }[];
  /** The neuron at first, and in a wide room where the texts end. */
  one: { x: number; y: number; d: number }; end: number;
}
export function plan(s: Play): Plan {
  const { w, h, wide, big, word } = s, name = Math.max(measure(LABEL, 1, 600), measure(WRONG, 1, 600) + 1.24);
  if (wide) {
    const z0 = word, long = measure(LABEL, z0, 600), H0 = Math.min(h * 0.66, w * 0.24, 230), d = clamp(z0 * 1.95, 34, 58), hop0 = clamp((w - d - H0 * 0.96 - long) / 2, 28, w * 0.13), a = (w - d - H0 * 0.96 - long - 2 * hop0) / 2;
    const H1 = Math.min(h * 0.5, w * 0.13, 190), most = Math.max(...SETS.flat().map((t) => before(t) + after(t))), z = fitting([big, s.small], (k) => most * k + H1 * 0.96 + name * big + 2 * Math.max(40, w * 0.05) <= w && 3 * 1.7 * k <= h), H = clamp((w - most * z - name * big - 48) / 0.96, 56, H1), hop = clamp((w - most * z - H * 0.96 - name * big) / 2, 24, w * 0.12), x0 = (w - most * z - H * 0.96 - name * big - 2 * hop) / 2, end = x0 + most * z, pitch = clamp(h * 0.17, z * 1.75, z * 3);
    return {
      z, end, sets: SETS.map((set) => set.map((t, i) => { const X = end - after(t) * z; return { X, y: h / 2 + (i - (set.length - 1) / 2) * pitch, w: chip(t) * z, x0: X - before(t) * z, x1: end }; })),
      bot: [{ x: a + d + hop0 + H0 * 0.48, y: h / 2, H: H0 }, { x: end + hop + H * 0.48, y: h / 2, H }],
      tag: [{ x: a + d + H0 * 0.96 + 2 * hop0, y: h / 2, z: z0 }, { x: end + 2 * hop + H * 0.96, y: h / 2, z: big }], one: { x: a + d / 2, y: h / 2, d },
    };
  }
  const H0 = Math.min(h * 0.4, w * 0.24 + 60, 230), d = clamp(word * 1.95, 32, 54), hop0 = clamp((h - d - H0 - big * 1.6) / 2, 20, 74), y0 = (h - d - H0 - big * 1.6 - 2 * hop0) / 2;
  const z = fitting([word, big, s.small], (k) => SETS.every((set) => (Math.max(...set.map(before)) + Math.max(...set.map(after))) * k <= w + 6)), H = Math.min(h * 0.3, w * 0.4, 190), pitch = clamp((h - H - big * 1.9 - CHIP * z) * 0.27, z * 1.75, z * 2.7), hop = clamp((h - CHIP * z - 2 * pitch - H - big * 1.9) / 2, 16, 64), top = (h - CHIP * z - 2 * pitch - H - big * 1.9 - 2 * hop) / 2, last = top + (CHIP * z) / 2 + 2 * pitch, foot = last + (CHIP * z) / 2 + hop + H;
  return {
    z, end: 0, sets: SETS.map((set) => { const L = Math.max(...set.map(before)), R = Math.max(...set.map(after)), X = (w - (L + R) * z) / 2 + L * z; return set.map((t, i) => ({ X, y: last - (set.length - 1 - i) * pitch, w: chip(t) * z, x0: X - before(t) * z, x1: X + after(t) * z })); }),
    bot: [{ x: w / 2, y: y0 + d + hop0 + H0 * 0.48, H: H0 }, { x: w / 2, y: foot - H * 0.52, H }],
    tag: [{ x: w / 2, y: y0 + d + H0 + 2 * hop0 + big * 0.8, z: big }, { x: w / 2, y: foot + hop + big * 0.95, z: big }], one: { x: w / 2, y: y0 + d / 2, d },
  };
}
