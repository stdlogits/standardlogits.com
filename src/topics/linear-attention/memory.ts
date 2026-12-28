// The memory that linear attention, Gated DeltaNet and the K and Q neurons are about, drawn the same way on all their pages: a row
// of slots, the words that write above it and the word that reads below. A slot is a diamond, its key on top (what
// is written there) and its query below (what is read there). The numbers are a real memory's: Qwen3.5-2B, layer 17, head 12,
// on the site's sentence.

import { WORDS } from "../../data/sentence";
import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { label, rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import data from "./memory.json";

export const D = 17 / 23, SLEEPS = 2, AND = 5;
/** How strongly each word writes to each of the 128 slots, and how much each word reads out of it. */
const KEY = data.key; export const READ = data.read;
/** The slots that are drawn, seven of the 128: the ones these words write to most. The middle one is slot 65. */
export const BAND = [56, 38, 20, 65, 55, 73, 72], HERO = 3;
/** The words that write, how much each of them leaves in each slot of the band, and how much “and” reads there, as a share of the most. */
export const BEFORE = WORDS.slice(0, AND).map((w) => w.trim());
export const LEFT = BEFORE.map((_, i) => BAND.map((j) => (KEY[i][j] >= 0.115 ? KEY[i][j] : 0)));
export const TAKEN = BAND.map((j) => { const v = READ[AND][j] / Math.max(...READ[AND]); return v > 0.4 ? v : 0; });
/** How strongly a slot is lit by so much of a word. */
export const lights = (v: number) => (v ? clamp(0.35 + 2.4 * v) : 0);

/** How the picture stands: the words' size, the heights of the three rows, and the row of slots: how wide and high it is, how far apart they stand, and how much room the one in focus has. */
export interface Stand { size: number; top: number; mid: number; foot: number; w: number; h: number; pitch: number; d: number }
/** The words that write, “sleeps” in the middle of the room: in the largest of the page's sizes that has room for all five. */
const rowOf = (s: Play, size: number) => { const free = rowPlan(BEFORE, 0, 0, { size }), aside = Math.abs(free.chips[SLEEPS].x); return rowPlan(BEFORE, 0, 0, { size, w: s.w - 2 * aside }); };
/** `reads`: a word stands below. `focus`: one slot is large. `open`: its note shows between its halves. */
export function stand(s: Play, o: { reads?: boolean; focus?: boolean; open?: boolean } = {}): Stand {
  const size = fitting([s.word, s.big, s.small], (z) => rowOf(s, z).size === z), c = size * 1.95, n = o.reads ? 2 : 1;
  const pitch = Math.min(s.w / 7.7, (s.h - n * (c + clamp(s.h * 0.15, 22, 90))) / 1.34), w = pitch * 7.7, k = o.open ? 1.8 : 1.28;
  const d = o.focus ? Math.min((s.h - n * (c + clamp(s.h * 0.08, 16, 60))) / k, s.w * 0.44) : pitch * 0.84, h = o.focus ? d * k : pitch * 1.34;
  const gap = Math.min((s.h - n * c - h) / n, s.h * (o.focus ? 0.17 : o.reads ? 0.25 : 0.32)), y = (s.h - n * (c + gap) - h) / 2, mid = y + c + gap + h / 2;
  return { size, top: y + c / 2, mid, foot: mid + h / 2 + gap + c / 2, w, h, pitch, d };
}
/** Where the words stand that write: side by side, “sleeps” right over the slot in the middle. */
export function above(s: Play, S: Stand): Rect[] { const { chips } = rowOf(s, S.size); return chips.map((q) => ({ ...q, x: q.x - chips[SLEEPS].x + s.w / 2, y: S.top })); }
/** Where the word stands that reads: never lower than the room is high. */
export const below = (s: Play, S: Stand): Rect => ({ ...rowPlan([WORDS[AND]], s.w / 2, Math.min(S.foot, s.h - S.size * 0.975), { size: S.size }).chips[0] });
export function between<T extends object>(a: T, b: T, u: number): T { return u <= 0 ? a : u >= 1 ? b : (Object.fromEntries(Object.entries(a).map(([k, v]) => [k, lerp(v as number, (b as Record<string, number>)[k], u)])) as T); }

/** A slot in its place: its middle, how large its two marks are when it is on and when it is off, how far it is opened, in px, and how wide what is written in it is. */
export interface Seat { x: number; y: number; d: number; off: number; open: number; wide: number }
export interface Band { x: number; y: number; w: number; h: number; round: number; seats: Seat[] }
/** The pane and its slots. `focus` (0 to 1 for each) brings a slot forward and the others make room; `open` is how far its halves part. */
export function band(s: Play, S: Stand, focus: number[], open = 0): Band {
  const all = Math.min(1, focus.reduce((a, b) => a + b, 0)), wide = S.d * 1.18, p = (S.w - all * wide) / (7.7 - all);
  const mark = clamp(s.word * 2.1, 34, 58); let at = s.w / 2 - S.w / 2 + p * 0.35;
  return { x: s.w / 2, y: S.mid, w: S.w, h: S.h, round: clamp(S.h * 0.13, 12, 28), seats: BAND.map((_, i) => { const u = focus[i], w = lerp(p, wide, u), x = at + w / 2, d = lerp(Math.min(p * 0.84, mark * 0.8), Math.min(S.d, mark), u); at += w; return { x, y: S.mid, d, off: lerp(Math.min(p * 0.62, mark * 0.6), Math.min(S.d, mark), u), open: open * u * S.d * 0.53, wide: S.d }; }) };
}

export type Curve = [number, number, number, number, number, number, number, number];
/** From a word down to a slot's key, and from its query down to a word. The ends lie under the things they join. */
export function writes(c: Rect, q: Seat): Curve { const x = c.x + clamp((q.x - c.x) * 0.14, -c.w * 0.28, c.w * 0.28), y0 = c.y + c.h / 2 - 3, y1 = q.y - q.open / 2 - q.d * 0.54 + Math.min(q.d * 0.16, 12), m = (y1 - y0) * 0.5; return [x, y0, x, y0 + m, q.x, y1 - m, q.x, y1]; }
export function reads(q: Seat, c: Rect): Curve { const x = c.x + clamp((q.x - c.x) * 0.14, -c.w * 0.28, c.w * 0.28), y0 = q.y + q.open / 2 + q.d * 0.54 - Math.min(q.d * 0.16, 12), y1 = c.y - c.h / 2 + 3, m = (y1 - y0) * 0.5; return [q.x, y0, q.x, y0 + m, x, y1 - m, x, y1]; }
export const wireOf = (f: Frame, c: Curve, w: number, colour: RGB, o: { a?: number; t0?: number; t1?: number } = {}) => { if ((o.t1 ?? 1) > (o.t0 ?? 0) && (o.a ?? 1) > 0.004) f.curve(...c, colour, { w, a: o.a, t0: o.t0, t1: o.t1 }); };
/** How thick a string is along which the share v goes: thin and even, on a phone too. */
export const thick = (s: Play, v: number) => clamp(s.k * 2, 1.6, 2.6) * (0.75 + 1.5 * v);

/** The two halves of a slot, `open` px apart: the key on top, the query below. Slot `id` stays the same thing from page to page. */
export function halves(f: Frame, x: number, y: number, d: number, key: RGB, query: RGB, o: { a?: number; open?: number; id?: number } = {}) {
  const h = d / 2, g = d * 0.04 + (o.open ?? 0) / 2, r = d * 0.045, a = o.a ?? 1;
  f.cell(x, y - h / 2 - g, d, h, key, { tri: 1, a, r, id: o.id === undefined ? undefined : `key${o.id}` });
  f.cell(x, y + h / 2 + g, d, h, query, { tri: -1, a, r, id: o.id === undefined ? undefined : `query${o.id}` });
}
export const pane = (f: Frame, r: Rect & { round: number }, c: RGB, a = 1) => f.under(() => f.cell(r.x, r.y, r.w, r.h, c, { r: r.round, a, id: "memory" }));
/** The name of the row, over its first slot. */
export function named(f: Frame, s: Play, B: Band, a: number) { const q = B.seats[0], m = B.seats[HERO], x = q.x - q.off / 2, size = fitting([s.big, s.small], (z) => measure("memory", z, 600, true) <= m.x - m.d / 2 - x - 6); label(f, "memory", "memory", x, B.y - q.off / 2 - size * 1.1, s, { align: -1, a, size, strong: true }); }
/** The slots of the band. `key` and `query` say how strongly each half is lit: what is on is larger. */
export function slots(f: Frame, s: Play, B: Band, key: (i: number) => number, query: (i: number) => number, a: (i: number) => number = () => 1) {
  B.seats.forEach((q, i) => { const k = clamp(key(i)), v = clamp(query(i)); halves(f, q.x, q.y, lerp(q.off, q.d, smooth(Math.max(k, v) * 2)), s.C.lit(D, k), s.C.lit(D, v), { a: a(i), open: q.open, id: BAND[i] }); });
}

/** A share that goes from 0 to 1 in `secs` once the page is there. Setting it back to 0 starts it again. */
export function run(s: Play, name: string, secs: number) {
  const t = s.state; if (s.still) t[name] = 1; else t[name] ??= s.step ? 1 : 0;
  if (t[name] < 1) { s.moving = true; if (s.here >= 1) t[name] = Math.min(1, t[name] + s.dt / secs); }
  return t[name] as number;
}

/** Moves a control along while the picture goes on by itself (`runs`). Once a hand has set it, it shows what the hand has set. */
export function along(s: Play, id: string, v: number, runs: boolean) {
  const t = s.state, from = `${id}:from`, told = `${id}:told`; if (!runs) t[from] = undefined; else t[from] ??= t[id];
  const show = runs && t[from] === t[id] ? v : t[id]; if ((t[told] ?? t[id]) !== show) s.dial(id, show); t[told] = show;
}

/** The note that “sleeps” leaves in slot 65: a sketch, the same one on every page. */
export const NOTE = [0.88, 0.7, 0.54, 0.4, 0.76, 0.94];
const lines = (y: number, h: number, n: number) => { const each = h / n, b = each * 0.66; return { b, r: Math.min(8, b * 0.34), at: (i: number) => y - h / 2 + (i + 0.5) * each }; };
/** What a slot says: six of its numbers, one under the other like lines on a sheet, each as long as the number is large. A sketch. `was` is what it said before: what comes on is bright. `gone` is how long a line was that lost something: what is missing is slate. */
export function note(f: Frame, s: Play, x: number, y: number, w: number, h: number, o: { now: number[]; was?: number[]; gone?: number[]; on?: number; a?: number }) {
  const C = s.C, { b, r, at } = lines(y, h, o.now.length), left = x - w / 2, a = o.a ?? 1, seam = clamp(w * 0.012, 1, 4);
  o.now.forEach((n, i) => {
    const Y = at(i), base = Math.min(n, o.was?.[i] ?? n), gone = o.gone?.[i] ?? 0, lost = (gone - n) * w - seam;
    f.cell(x, Y, w, b, blend(C.wash2, C.rest, 0.4), { r, a, id: `line${i}` }); // the lines of a note stay the same things from page to page
    if (lost > 1) f.cell(left + ((gone + n) / 2) * w + seam / 2, Y, lost, b, C.no, { r, a });
    if (base > 0.005) f.cell(left + (base * w) / 2, Y, base * w, b, C.lit(D, o.on ?? 0.55), { r, a, id: `said${i}` });
    if ((n - base) * w > seam) f.box(left + ((base + n) / 2) * w + seam / 2, Y, (n - base) * w - seam, b, r, C.lit(D, 1), a);
  });
}
/** Several notes in one slot: a line is as bright as there are words whose note reaches so far, so its end is no longer clear. `there` is how much of each note shows. */
export function blurred(f: Frame, s: Play, x: number, y: number, w: number, h: number, notes: number[][], there: number[], a = 1) {
  const C = s.C, { b, r, at } = lines(y, h, notes[0].length), left = x - w / 2, all = Math.max(1e-6, there.reduce((p, q) => p + q, 0)), shown = clamp(all);
  notes[0].forEach((_, i) => {
    f.cell(x, at(i), w, b, blend(C.wash2, C.rest, 0.4), { r, a, id: `line${i}` });
    const ends = notes.map((n, k) => ({ v: n[i], k })).sort((p, q) => q.v - p.v); let sum = 0;
    for (const { v, k } of ends) { sum += there[k]; if (there[k] > 0.004) f.cell(left + (v * w) / 2, at(i), v * w, b, C.lit(D, (sum / all) ** 1.25 * shown), { r, a, id: k ? undefined : `said${i}` }); }
  });
}
