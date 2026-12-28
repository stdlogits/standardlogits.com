import { type Rect, SLOT } from "../../engine/kit";
import { fitting, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** One side of a neuron: a text that it was given, up to the word that takes the neuron there and after it, how far the word takes it, and what Neuron Lens says the side is for. */
export interface Side { before: string; word: string; after?: string; at: number; label: string }
/** Four MLP neurons of layer 2 of Qwen3.5-2B: values from docs/data-raw/ends.json, labels by Claude Haiku 5.5. */
export const UNITS: { n: number; sides: [Side, Side] }[] = [
  { n: 1221, sides: [{ before: "The copper", word: "coil", at: 3.65, label: "Electrical coils, windings, and pickups" }, { before: "The French", word: "colonies", at: -5.29, label: "Colonialism, colonies, and colonization" }] },
  { n: 1355, sides: [{ before: "He put on his", word: "boots", at: 1.78, label: "Boots and footwear" }, { before: "A", word: "mosquito", after: "bit me", at: -4.99, label: "Mosquitoes and disease-carrying insects" }] },
  { n: 4096, sides: [{ before: "We flew to", word: "New York", at: 2.63, label: "New York and its place names" }, { before: "A", word: "smiling", after: "child", at: -2.27, label: "Smiling, grinning and smiles" }] },
  { n: 436, sides: [{ before: "He put the", word: "cork", after: "in the bottle", at: 3.68, label: "Stoppers, plugs, and corks" }, { before: "She was", word: "afraid", at: -1.49, label: "Fear and dread" }] },
];
export const WORDS = UNITS.flatMap((u) => u.sides.map((q) => q.word));
/** All four are in one layer, so they have its colour. */
export const DEPTH = 2 / 23;

/** How the words' chips are cut: the type's size, and in that size the room beside a word, the height and the corners. */
export interface Cut { z: number; pad: number; tall: number; r: number }
const CHIP = { pad: 0.62, tall: 1.95, r: 0.5 };
export const mixCut = (a: Cut, b: Cut, u: number): Cut => ({ z: lerp(a.z, b.z, u), pad: lerp(a.pad, b.pad, u), tall: lerp(a.tall, b.tall, u), r: lerp(a.r, b.r, u) });
export const chipOf = (word: string, c: Cut) => (measure(word, 1) + 2 * c.pad) * c.z;

/** Where a neuron and its two words stand: the middle of either word, the middle of the neuron's way, how far it goes to either side, and how large it is when it is on. */
export interface Stand { words: [[number, number], [number, number]]; x: number; y: number; go: number; D: number }
const pair = (a: [number, number], b: [number, number], u: number, v: number): [number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], v)];
/** `across` and `down`: how far the words are on their way in either direction, where they have to keep clear of each other. */
export const mixStand = (a: Stand, b: Stand, u: number, across = u, down = u): Stand => ({ words: [pair(a.words[0], b.words[0], across, down), pair(a.words[1], b.words[1], across, down)], x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), go: lerp(a.go, b.go, u), D: lerp(a.D, b.D, u) });
/** The neuron's way runs down from one word to the other: `top` is the upper word's edge and `all` the height of it all. */
const upright = (x: number, top: number, all: number, c: Cut, wide: number, own: number): Stand => {
  const h = c.tall * c.z, way = all - 2 * h, D = Math.min(way * 0.38, wide, c.z * own);
  return { words: [[x, top + h / 2], [x, top + all - h / 2]], x, y: top + all / 2, go: (way - D) / 2 - c.z * 0.35, D };
};

/** On a phone that lies on its side the buttons are close. */
const tallOf = (s: Play) => s.h - (s.h < 290 ? 4 : 0);
/** The one neuron the page begins with, its two texts over it and under it. */
export function alone(s: Play): { cut: Cut; at: Stand } {
  const cut = { z: s.text, pad: SLOT.pad, tall: SLOT.tall, r: SLOT.r }, H = tallOf(s), all = Math.min(H, cut.z * 13), left = Math.max(...UNITS[0].sides.map((q) => (measure(q.before, 1) + SLOT.gap) * cut.z + chipOf(q.word, cut) / 2)), at = upright(0, (H - all) / 2, all, cut, s.w * 0.4, 4.4), right = Math.max(at.D / 2, ...UNITS[0].sides.map((q) => chipOf(q.word, cut) / 2)), x = s.w / 2 + (left - right) / 2;
  return { cut, at: { ...at, words: [[x, at.words[0][1]], [x, at.words[1][1]]], x } };
}
/** All four side by side, or two by two, under the text that is being read. */
export function four(s: Play): { cut: Cut; at: Stand[]; y: number } {
  const cols = s.wide ? 4 : 2, rows = 4 / cols, each = Math.min(s.w / cols, s.word * 8.4), most = Math.max(...WORDS.map((t) => measure(t, 1) + 2 * CHIP.pad)), cut = { ...CHIP, z: fitting([s.word, s.big, s.small], (q) => most * q < each - q * 0.4) };
  const H = tallOf(s), head = s.text * (SLOT.tall + (s.h < 300 ? 0.5 : 1)), gap = cut.z * 1.5, all = Math.min((H - head - gap * (rows - 1)) / rows, cut.z * 11.5), top = (H - head - all * rows - gap * (rows - 1)) / 2;
  return { cut, y: top + (s.text * SLOT.tall) / 2, at: UNITS.map((_, i) => upright(s.w / 2 + ((i % cols) - (cols - 1) / 2) * each, top + head + Math.floor(i / cols) * (all + gap), all, cut, each * 0.6, 3)) };
}
/** The eight words in one line, and beside it the four neurons, or later their eight sides. `edge` is where the strings leave the line, `foot` the room for the name below. */
export function shared(s: Play): { cut: Cut; at: Stand[]; ends: [number, number][]; D: number; edge: number } {
  const foot = s.big * 2.3, H = s.h - foot, own = WORDS.map((t) => measure(t, 1));
  if (s.wide) {
    const gap = 0.42, sum = own.reduce((a, b) => a + b, 0), PADS = [0.62, 0.52, 0.44, 0.36], fits = (q: number, pad: number) => (sum + 16 * pad + 7 * Math.min(gap, pad)) * q <= s.w, z = fitting([s.word, s.big, s.small], (q) => fits(q, 0.36)), pad = PADS.find((p) => fits(z, p)) ?? 0.36, cut = { ...CHIP, z, pad, tall: Math.min(1.95, 1.27 + 1.55 * pad) }, h = cut.tall * z;
    const D = Math.min(z * 2.7, H * 0.26), way = Math.min(z * 6, H - h - D), top = (H - h - way - D) / 2, y = top + h + way + D / 2, ws = own.map((w) => (w + 2 * pad) * z), all = ws.reduce((a, b) => a + b, 0) + 7 * Math.min(gap, pad) * z;
    let x = (s.w - all) / 2; const at: Rect[] = ws.map((w) => { const r = { x: x + w / 2, y: top + h / 2, w, h }; x += w + Math.min(gap, pad) * z; return r; });
    return { cut, D: Math.min(D, z * 2.2), edge: top + h, ends: at.map((r) => [r.x, y]), at: UNITS.map((_, i) => ({ words: [[at[2 * i].x, at[2 * i].y], [at[2 * i + 1].x, at[2 * i + 1].y]], x: (at[2 * i].x + at[2 * i + 1].x) / 2, y, go: 0, D })) };
  }
  const pitch = Math.min(H / 8, s.word * 3.4), z = s.word, cut = { ...CHIP, z, tall: Math.min(CHIP.tall, (pitch * 0.9) / z) }, top = (H - pitch * 8) / 2, ws = own.map((w) => (w + 2 * cut.pad) * z), edge = Math.max(...ws), D = Math.min(pitch * 1.15, s.w * 0.2), x = Math.min(s.w - D / 2, edge + s.w * 0.42 + D / 2), ys = own.map((_, i) => top + (i + 0.5) * pitch), off = Math.max(0, (s.w - x - D / 2) / 2);
  return { cut, D: Math.min(D, pitch * 0.76), edge: off + edge, ends: ys.map((y) => [off + x, y]), at: UNITS.map((_, i) => ({ words: [[off + ws[2 * i] / 2, ys[2 * i]], [off + ws[2 * i + 1] / 2, ys[2 * i + 1]]], x: off + x, y: (ys[2 * i] + ys[2 * i + 1]) / 2, go: 0, D })) };
}

/** The rare kind: one side of one neuron that adds two unrelated concepts, neuron 2287 of layer 20 of Llama-3.1-8B below zero. From Shone and Dunlap, table 1. */
export const RARE = { layer: 20, of: 31, n: 2287, adds: ["Elon Musk", "protein translation"] };
/** That neuron, and under it the two things it adds, side by side. */
export function fork(s: Play): { x: number; y: number; D: number; z: number; chips: Rect[] } {
  const H = tallOf(s), gap = s.wide ? s.w * 0.1 : 14, wide = (z: number) => RARE.adds.map((t) => (measure(t, 1) + 2 * CHIP.pad) * z), z = fitting([s.word, s.big, s.small], (q) => wide(q).reduce((a, b) => a + b, gap) <= s.w), ws = wide(z), h = z * CHIP.tall;
  const D = Math.min(H * 0.42, s.w * 0.46, 260), all = Math.min(H, D + h + Math.min(H * 0.34, s.w * 0.4)), top = (H - all) / 2, sum = ws[0] + ws[1] + gap, x0 = (s.w - sum) / 2, y = top + all - h / 2;
  return { x: x0 + (ws[0] + sum - ws[1]) / 2, y: top + D / 2, D, z, chips: [{ x: x0 + ws[0] / 2, y, w: ws[0], h }, { x: x0 + sum - ws[1] / 2, y, w: ws[1], h }] };
}
