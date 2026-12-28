// The rooms of the page: the toy model's round field, ten small neurons that lead to one, four that are split by sign, a
// hundred sides in rows, and a cloud beside a single neuron. Each is laid out side by side in a wide room and one over the
// other in a high one.

import type { Rect } from "../../engine/kit";
import { clamp, fitting } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

export const THINGS = ["birds", "snow", "chess", "Paris", "jazz"], TEN = 10, MANY = 170, HUNDRED = 100;
/** A round field: its middle and its radius. */
export interface Field { x: number; y: number; R: number }
interface Spot { x: number; y: number; align: -1 | 0 | 1 }
export interface Plan {
  /** The toy model with what is written beside it, then with the room for itself. */
  first: Field; five: Spot; two: Spot; lone: Field;
  /** The ten, how large each is, the one they lead to, and where the names stand under them. */
  ten: { x: number; y: number }[]; d: number; one: Field; names: [Spot, Spot]; size: number;
  /** The four that are split by sign: the middle of each and its two words, how large it is, how far apart its halves stand, and the size of the words. */
  four: { x: number; y: number; words: [Rect, Rect] }[]; D: number; apart: number; z: number;
  /** The cloud and the single neuron, with the first line of what is written under each. */
  cloud: Field; dot: number; single: Field; under: [Spot, Spot];
  /** The hundred: where cell k stands and how large it is; and where the two counts are written, beside the rows they end in. */
  cell: (k: number) => { x: number; y: number }; each: number; counts: [Spot, Spot]; box: { x: number; y: number; w: number; pitch: number };
}
/** One side of a neuron: a text, the word in it that takes the neuron there, how far, and what Neuron Lens says the side is for. */
export interface Side { text: string; word: string; at: number; label: string }
/** Four MLP neurons of layer 2 of Qwen3.5-2B: values from docs/data-raw/ends.json, labels by Claude Haiku 5.5. */
export const UNITS: { n: number; sides: [Side, Side] }[] = [
  { n: 1221, sides: [{ text: "The copper coil", word: "coil", at: 3.65, label: "Electrical coils, windings, and pickups" }, { text: "The French colonies", word: "colonies", at: -5.29, label: "Colonialism, colonies, and colonization" }] },
  { n: 1355, sides: [{ text: "He put on his boots", word: "boots", at: 1.78, label: "Boots and footwear" }, { text: "A mosquito bit me", word: "mosquito", at: -4.99, label: "Mosquitoes and disease-carrying insects" }] },
  { n: 4096, sides: [{ text: "We flew to New York", word: "New York", at: 2.63, label: "New York and its place names" }, { text: "A smiling child", word: "smiling", at: -2.27, label: "Smiling, grinning and smiles" }] },
  { n: 436, sides: [{ text: "He put the cork in the bottle", word: "cork", at: 3.68, label: "Stoppers, plugs, and corks" }, { text: "She was afraid", word: "afraid", at: -1.49, label: "Fear and dread" }] },
];
/** All four are in one layer, so they have its color. */
export const LAYER = 2;
export const COUNTS = [{ share: 49, text: "49%", by: "blind test" }, { share: 90, text: "90%", by: "first audit" }];
export const NAMES = ["10 of 480 neurons", "1 of 10 neurons"], WHO = [["most people", "dozens or hundreds of neurons"], ["very famous people", "one neuron for about half"]];
export function plan(s: Play): Plan {
  const { w, h, wide } = s, name = s.big, off = Math.max(14, name), foot = name * 1.9, air = 2 * clamp(h * 0.03, 2, 22);
  const long = Math.max(measure("5 features", name, 600, true), measure("2 dimensions", name, 600, true)), R = wide ? Math.min(w / 2 - long - off, (h - air) / 2, w * 0.24) : Math.min((w - 8) / 2, (h - foot - air) / 2);
  const first = { x: w / 2, y: wide ? h / 2 : (h - foot) / 2, R }, line = first.y + R + name * 1.35;
  const five: Spot = wide ? { x: first.x - R - off, y: first.y, align: 1 } : { x: w * 0.27, y: line, align: 0 }, two: Spot = wide ? { x: first.x + R + off, y: first.y, align: -1 } : { x: w * 0.73, y: line, align: 0 };
  const lone = { x: w / 2, y: h / 2, R: (Math.min(w, h) - air) / 2 };
  // Ten and one.
  const size = fitting([s.big, s.small], (q) => wide || measure(NAMES[0], q, 600, true) < w * 0.6), under = size * 2.1;
  let ten: Plan["ten"], d: number, one: Field, names: Plan["names"];
  if (wide) {
    const H = h - under, pitch = Math.min(H / 5, w * 0.1), x0 = w * 0.3 - pitch / 2, y0 = (H - 5 * pitch) / 2; d = pitch * 0.82;
    ten = Array.from({ length: TEN }, (_, i) => ({ x: x0 + Math.floor(i / 5) * pitch * 1.12, y: y0 + ((i % 5) + 0.5) * pitch }));
    one = { x: w * 0.7, y: H / 2, R: Math.min(H * 0.37, w * 0.17) }; names = [{ x: x0 + pitch * 0.56, y: h - size * 0.75, align: 0 }, { x: one.x, y: h - size * 0.75, align: 0 }];
  } else {
    const pitch = Math.min(w / 5, (h - 2 * under) * 0.17); d = pitch * 0.84; const top = pitch * 2.05 + under, R1 = Math.min(w * 0.31, (h - top - under - pitch * 0.75) / 2);
    ten = Array.from({ length: TEN }, (_, i) => ({ x: w / 2 + ((i % 5) - 2) * pitch, y: (Math.floor(i / 5) + 0.5) * pitch * 1.02 }));
    one = { x: w / 2, y: h - under - R1, R: R1 }; names = [{ x: w / 2, y: pitch * 2.05 + size * 1.05, align: 0 }, { x: w / 2, y: h - size * 0.75, align: 0 }];
  }
  // Four, each between its two words.
  const cols = wide ? 4 : 2, rows = 4 / cols, longest = Math.max(...UNITS.flatMap((u) => u.sides.map((q) => measure(q.word, 1)))) + 1.24, z = fitting([s.word, s.big, s.small], (q) => (longest + 0.5) * q < w / cols), across = Math.min(w / cols, z * 8.6), tall = z * (h / rows < z * 9 ? 1.6 : 1.95), gapR = rows > 1 ? z * 1.5 : 0, room = (h - gapR * (rows - 1)) / rows, D = Math.min((room - 2 * tall) * 0.52, across * 0.6), apart = clamp(D * 0.075, 5, 12), all = Math.min(room, 2 * tall + D * 1.92), y1 = (h - rows * all - gapR * (rows - 1)) / 2;
  const four = UNITS.map((u, i) => { const x = w / 2 + ((i % cols) - (cols - 1) / 2) * across, top = y1 + Math.floor(i / cols) * (all + gapR), chip = (k: 0 | 1): Rect => ({ x, y: k ? top + all - tall / 2 : top + tall / 2, w: (measure(u.sides[k].word, 1) + 1.24) * z, h: tall }); return { x, y: top + all / 2, words: [chip(0), chip(1)] as [Rect, Rect] }; });
  // Many and one.
  const two2 = name * 1.3 + s.small * 1.4, gapY = name * 1.1, say = (x: number, y: number): Spot => ({ x, y: y + gapY, align: 0 });
  let cloud: Field, single: Field;
  if (wide) { const H = h - two2 - gapY * 0.6; cloud = { x: w * 0.32, y: H / 2, R: Math.min(H / 2 - 2, w * 0.2) }; single = { x: w * 0.72, y: H / 2, R: clamp(H * 0.1, 16, 46) }; }
  else { const H = h - 2 * (two2 + gapY), r1 = clamp(H * 0.075, 14, 30), Rc = Math.min((H - 2 * r1 - 18) / 2, w * 0.44); cloud = { x: w / 2, y: Rc + 2, R: Rc }; single = { x: w / 2, y: 2 * Rc + two2 + gapY + 18 + r1, R: r1 }; }
  const line2 = wide ? cloud.y + cloud.R : 0, under2: Plan["under"] = [say(cloud.x, wide ? line2 : cloud.y + cloud.R), say(single.x, wide ? line2 : single.y + single.R)];
  // A hundred in ten rows.
  const said = Math.max(measure("90%", s.word, 600, true), measure(COUNTS[1].by, s.small)) + 14, pitch = Math.min((h - 4) / 10, (w - said * (wide ? 2 : 1)) / 10), bx = wide ? w / 2 - 5 * pitch : (w - 10 * pitch - said) / 2, by = (h - 10 * pitch) / 2;
  const cell = (k: number) => ({ x: bx + ((k % 10) + 0.5) * pitch, y: by + (Math.floor(k / 10) + 0.5) * pitch }), counts = COUNTS.map((c) => ({ x: bx + 10 * pitch + 14, y: by + (Math.ceil(c.share / 10) - 0.5) * pitch, align: -1 })) as Plan["counts"];
  return { first, five, two, lone, ten, d, one, names, size, four, D, apart, z, cloud, dot: Math.min(cloud.R * 0.115, 22), single, under: under2, cell, each: pitch * 0.72, counts, box: { x: bx, y: by, w: 10 * pitch, pitch } };
}
