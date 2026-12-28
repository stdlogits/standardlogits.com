// The texts a neuron fires in, and where they stand: under each other with the lit words in one column, so that one
// bundle of strings can come down through them to the neuron. In a flat room the neuron stands beside them.

import { SLOT } from "../../engine/kit";
import { clamp, fitting, lerp } from "../../engine/maths";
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

/** In shares of the text size: how high a chip is, the room beside its word, and the gap to the words around it. */
export const { tall: CHIP, pad: PAD, gap: GAP } = SLOT;

export interface Place {
  /** The text's size, the middle of the column of lit words, each line's height, and each chip's width. */
  z: number; X: number; y: number[]; w: number[];
  disc: { x: number; y: number; d: number };
  /** The texts are beside the neuron, and where the last line ends. */
  flat: boolean; end: number;
}
const chip = (t: Text) => measure(t.word, 1, 600) + 2 * PAD;
/** How far the texts of a set reach to the left and to the right of the column, in their size. */
const reach = (set: Text[]) => [Math.max(...set.map((t) => measure(t.left, 1) + GAP + chip(t) / 2)), Math.max(...set.map((t) => measure(t.right, 1) + GAP + chip(t) / 2))];

export function place(s: Play, texts: Text[]): Place {
  const { w, h, wide } = s, flat = wide && h < 285, n = texts.length, all = SETS.map(reach), [L, R] = reach(texts), tail = chip(texts[n - 1]) / 2 + GAP + measure(texts[n - 1].right, 1);
  const LL = Math.max(...all.map(([l]) => l)), RR = Math.max(...all.map(([, r]) => r)), m = clamp(s.word * 1.7, 28, 46), d = flat ? measure("separation and being apart", s.big, 600) : m + s.big * 2.1, gap = flat ? 56 : 0;
  // One size for all the texts of the page.
  const z = fitting([s.text, s.big, s.small], (k) => (flat ? (LL + RR) * k + gap + d <= w : wide ? 2 * Math.max(LL, RR) * k <= w : all.every(([l, r]) => (l + r) * k <= w + 6)) && (CHIP + 3.6) * k + (flat ? 16 : d + 20) <= h), ws = texts.map((t) => chip(t) * z);
  if (flat) {
    const x0 = (w - (LL + RR) * z - gap - d) / 2, pitch = Math.min(z * 2.3, (h - 16 - CHIP * z) / 2), top = (h - 14 - pitch * (n - 1)) / 2;
    return { z, X: x0 + LL * z, y: texts.map((_, i) => top + i * pitch), w: ws, disc: { x: w - x0 - d / 2, y: h / 2 - 4, d: m }, flat, end: x0 + (LL + tail) * z };
  }
  const free = h - d - CHIP * z - 4, pitch = clamp(free / (n - 1 + 0.9), 1.8 * z, 2.7 * z), room = Math.min(free - pitch * (n - 1), h * 0.24), sum = CHIP * z + pitch * (n - 1) + room + d, top = (h - sum) / 2 + (CHIP * z) / 2;
  const X = wide ? w / 2 : (w - (L + R) * z) / 2 + L * z;
  return { z, X, y: texts.map((_, i) => top + i * pitch), w: ws, disc: { x: w / 2, y: (h + sum) / 2 - d + m / 2, d: m }, flat, end: X + tail * z };
}
/** From one place to another. */
export const between = (a: Place, b: Place, u: number): Place => {
  const m = (p: number, q: number) => lerp(p, q, u), n = Math.max(a.y.length, b.y.length), each = (p: number[], q: number[]) => Array.from({ length: n }, (_, i) => m(p[Math.min(i, p.length - 1)], q[Math.min(i, q.length - 1)]));
  return { ...a, end: m(a.end, b.end), z: m(a.z, b.z), X: m(a.X, b.X), y: each(a.y, b.y), w: each(a.w, b.w), disc: { x: m(a.disc.x, b.disc.x), y: m(a.disc.y, b.disc.y), d: m(a.disc.d, b.disc.d) } };
};
