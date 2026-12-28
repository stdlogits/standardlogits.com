// Where everything in the picture of the whole model stands: the sentence at one end, a line from each of its words, and the
// 24 layers hung across them. The lights (src/engine/formations.ts) stand by the same plan.

import { WORDS } from "../../data/sentence";
import { clamp, fitting, sizes } from "../../engine/maths";
import type { Rect } from "../../engine/kit";
import { measure } from "../../engine/measure";

export const LAYERS = 24, OPEN = 15;
export interface ModelPlan {
  wide: boolean; size: number; words: Rect[]; next: Rect;
  /** Each layer: its hem lies along the side the words come from, and its lights fall off over the rest. */
  layers: Rect[];
  /** The same when layer 15 stands open, the others drawn together on both sides of it; and what is in it: attention, then the MLP. */
  apart: Rect[]; attention: Rect; mlp: Rect;
  /** From where to where the lines run through the layers. */
  from: number; to: number;
}
/** How far the layers move over when they stand without the words and the next word: half of what is free on their right. */
export const over = (p: ModelPlan, w: number) => (p.wide ? (w - p.layers[LAYERS - 1].x - p.layers[LAYERS - 1].w / 2) / 2 : 0);
/** On a phone the sentence stands in one row at the top; on the smallest phones that takes letters one px smaller than the page's. */
export function wordRow(words: string[], w: number, h: number) {
  const { big, small } = sizes(w, h), own = (q: number) => words.reduce((a, t) => a + measure(t.trim(), q), 0), room = (q: number) => (w - own(q) - 7 * q * 0.3) / 16 / q, size = fitting([big, small, small - 1], (q) => room(q) > (q === big ? 0.5 : 0.26)), pad = size * clamp(room(size), 0.2, 0.62);
  const ws = words.map((t) => measure(t.trim(), size) + 2 * pad), g = Math.min(size * 0.42, (w - ws.reduce((a, b) => a + b, 0)) / 7), all = ws.reduce((a, b) => a + b, 0) + 7 * g; let x = (w - all) / 2;
  return { size, at: ws.map((q): Rect => { const r = { x: x + q / 2, y: size, w: q, h: size * Math.min(1.95, 1.27 + (1.55 * pad) / size) }; x += q + g; return r; }) };
}
export function modelPlan(w: number, h: number, wide: boolean): ModelPlan {
  const words: Rect[] = [], { big, small } = sizes(w, h);
  /** The layers from a to b, and with layer 15 open. */
  const hang = (a: number, b: number, across: number, long: number, room: number) => {
    const rect = (u: number, deep: number): Rect => (wide ? { x: u + deep / 2, y: across, w: deep, h: long } : { x: across, y: u + deep / 2, w: long, h: deep }), pitch = (b - a) / LAYERS, tight = (b - a - room) / (LAYERS - 1), at = (l: number) => a + l * tight + (l > OPEN ? room - tight : 0), o = at(OPEN), half = room * 0.5;
    return { layers: Array.from({ length: LAYERS }, (_, l) => rect(a + l * pitch, pitch * 0.96)), apart: Array.from({ length: LAYERS }, (_, l) => rect(at(l), l === OPEN ? room * 0.96 : tight * 0.96)), attention: rect(o, half * 0.96), mlp: rect(o + half, half * 0.96), from: a, to: b };
  };
  if (wide) {
    const size = fitting([big, small], (q) => h - small * 0.6 - big * 2.2 > q * 15 && w / q > 40), wides = WORDS.map((t) => measure(t.trim(), size) + size * 1.3), cw = Math.max(...wides), nw = measure("night 97%", size, 600) + size * 2.1, away = clamp(w * 0.045, size * 1.6, size * 3);
    const room = h - small * 0.6 - big * 2.2, step = Math.min(size * 2.35, (room - size * 1.2) / 8), tall = step * 8 + size * 1.2, mid = big * 2.2 + room / 2;
    WORDS.forEach((_, i) => words.push({ x: cw - wides[i] / 2, y: mid + (i - 3.5) * step, w: wides[i], h: Math.min(size * 1.95, step * 0.88) }));
    const a = cw + away, b = w - nw - away * 0.8;
    return { wide, size, words, next: { x: w - nw / 2, y: words[7].y, w: nw, h: size * 1.95 }, ...hang(a, b, mid, tall, (b - a) * 0.68) };
  }
  // On a phone the model stands up: words at the top, layers downward, the next word at the foot of the last one's line.
  const { size, at } = wordRow(WORDS, w, h); words.push(...at);
  const ns = big, nw = measure("night 97%", ns, 600) + ns * 2.1, a = size * 3.6, b = h - ns * 1.95 - small * 1.6;
  return { wide, size, words, next: { x: Math.min(words[7].x, w - nw / 2), y: h - ns * 0.98, w: nw, h: ns * 1.95 }, ...hang(a, b, w / 2, w * 1.03, (b - a) * 0.63) };
}
