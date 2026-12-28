import { MARK } from "../../engine/kit";
import { clamp, hash, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { ALL, PAIRS, type Word } from "./replies";

/** Where a word stands, in the size of its type: its left edge, the middle of its line, its width, and where the mark after it stands. */
export interface Seat { x: number; y: number; w: number; end: number }
/** From line to line. */
export const LEAD = 1.42;
const long = (t: string, bold = 500) => measure(t, 100, bold) / 100;
function seats(words: Word[], em: number, short: boolean) {
  const space = long("a b") - long("ab"), at: Seat[] = [];
  let x = 0, line = 0, most = 0;
  for (const [i, { text, tail, of }] of words.entries()) {
    // A word of one letter doesn't end a line.
    const wide = (q: Word) => (q.of ? long(q.text) + 2 * MARK.pad + (q.tail ? MARK.sign + long(q.tail) : MARK.room) : long(q.text + q.tail)), room = of ? MARK.room : 0, all = wide(words[i]), next = text.length === 1 && words[i + 1] ? space + wide(words[i + 1]) + (words[i + 1].of ? MARK.room : 0) : 0;
    if (x > 0 && ((short && words[i].fresh) || x + room + all + next > em)) { x = 0; line += 1; }
    const box = x + (x > 0 ? room : 0), from = box + (of ? MARK.pad : 0);
    at.push({ x: from, y: (line + 0.5) * LEAD, w: long(text), end: of ? from + long(text) + MARK.pad + MARK.sign : from + all - long(tail) });
    x = box + all + space; most = Math.max(most, box + all);
  }
  return { at, lines: line + 1, most };
}

/** The round field of neurons, which is the model's head: its middle, its radius, how large the names at its two ends are, and whether they stand beside it (0) or in the upper corners that it leaves free (1). */
export interface Field { x: number; y: number; R: number; name: number; up: number }
export const between = (a: Field, b: Field, u: number): Field => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), R: lerp(a.R, b.R, u), name: lerp(a.name, b.name, u), up: lerp(a.up, b.up, u) });
/** The ears reach that much over the field, in its radius. */
export const OVER = 0.31;
/** From the field to the names at its ends, in their size. */
export const AWAY = 0.7;
const wide = (t: string, size: number) => measure(t, size, 600), most = (k: 0 | 1, size: number) => Math.max(...Object.values(PAIRS).map((p) => wide(p.ends[k], size))), side = (id: string, size: number) => Math.max(...PAIRS[id].ends.map((t) => wide(t, size)));
/** The question's chip, in the size of its type. */
export const ASK = { pad: 0.62, tall: 1.95, r: 0.5, gap: 0.75 };

export interface Plan {
  /** The field alone, then beside what the model says. */
  first: Field; then: Field;
  /** Fewer neurons, in a small window. */
  few: boolean;
  /** What it says: from where, how large, how large the question before it, and how much of that is there: none in the smallest windows. */
  x: number; y: number; size: number; ask: number; asked: number; seats: Map<string, Seat[]>;
}
/** `other`: how far the second pair has come in for the first. `much`: 0 where the room is so low that the reply is set smaller and stands without its question. */
export function plan(s: Play, other: number, much: number): Plan {
  const { w, h, wide: across } = s, few = w < (across ? 900 : 560), size = lerp(s.word, s.text, much), ask = s.big, name = s.big, first: Field = { x: w / 2, y: h / 2, R: Math.min(h * 0.43, w * 0.46), name: across ? s.word : s.big, up: across ? 0 : 1 };
  // “… a large cat.” stands on one line, or goes on from “large” on the next; in the narrowest windows it breaks where it has to.
  // “… who loves …” goes to the next line in all the replies of its pair as soon as it has to in one.
  const lay = (em: number) => {
    const run = ALL.map((r) => seats(r.words, em, false)), two = ALL.some((r, i) => r.id[0] === "f" && run[i].lines > 1);
    const laid = ALL.map((r, i) => { const cut = seats(r.words, em, true); return { id: r.id, ...((r.id[0] === "f" ? two && cut.lines <= 2 : cut.lines === run[i].lines && much === 1 && em > 11.8 && em < 14) ? cut : run[i]) }; }); return { seats: new Map(laid.map((q) => [q.id, q.at])), lines: Math.max(...laid.map((q) => q.lines)), em: Math.max(...laid.map((q) => q.most)) };
  }, block = (lines: number, asked: number) => asked * ask * (ASK.tall + ASK.gap) + lines * LEAD * size;
  if (across) {
    // The field and the words stand in the middle together.
    const R = Math.min((h * 0.9) / (2 + OVER), w * 0.16), L = most(0, name) + AWAY * name, from = L + 2 * R + most(1, name) + AWAY * name + clamp(w * 0.04, 24, 80), T = lay(Math.min(14.6, (w - from) / size)), left = (w - from - T.em * size) / 2, y = h / 2 + (OVER * R) / 2;
    return { first, few, then: { x: left + L + R, y, R, name, up: 0 }, x: left + from, y: clamp(y - block(T.lines, 1) / 2, 0, h - block(T.lines, 1)), size, ask, asked: 1, seats: T.seats };
  }
  const T = lay(Math.min(16, w / size)), foot = block(T.lines, much), room = h - foot - size * 0.6, R = Math.min(room / (2 + OVER), w / 2 - lerp(side("cat", name), side("father", name), other) - AWAY * name);
  return { first, few, then: { x: w / 2, y: (room + OVER * R) / 2, R, name, up: 0 }, x: w < 560 ? 0 : Math.max(0, (w - T.em * size) / 2), y: h - foot, size, ask, asked: much, seats: T.seats };
}

/** The neurons, one arrow each, from near the middle: the first half of them to the one end, the others to the other. Their angles and lengths are a sketch. */
const deal = (seed: number, n: number) => Array.from({ length: 2 * n }, (_, i): [number, number] => {
  const j = i % n, side = i < n ? -1 : 1, a = (((j + 0.5) / n - 0.5) * 122 + ((hash(i * 13 + seed) - 0.5) * 72) / n) * (Math.PI / 180), r = (j % 2 === (i < n ? 0 : 1) ? 0.7 : 0.49) + 0.15 * hash(i * 29 + seed);
  return [side * r * Math.cos(a), r * Math.sin(a)];
});
const MANY = 8, FEW = 6;
export const deals = (few: boolean) => (few ? SMALL : LARGE);
const LARGE = { cat: deal(3, MANY), father: deal(40, MANY) }, SMALL = { cat: deal(3, FEW), father: deal(40, FEW) };
/** Where a point of an arrow is once it has been swung by k. Past the mirror the field is seen from a little further away. */
export function swing([x, y]: [number, number], k: number): [number, number] { const q = k > 2 ? (1 + 0.08 * (k - 2)) / (k - 1) : 1; return [x * (1 - k) * q, y * q]; }
