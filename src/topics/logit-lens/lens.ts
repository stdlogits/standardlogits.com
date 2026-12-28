// What the three lens pages are drawn with: a sentence, the line of one of its words through the model's layers, and a
// lens that stands in that line after one of them. The layers it has passed stand before it, the ones to come after it.

import type { RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { SLOT, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** The sentence as running text: each word by its left edge and the middle of its line; the box of the word that is read; how wide and how deep all of it is. */
export interface Passage { size: number; at: { x: number; y: number; w: number }[]; mark: Rect; wide: number; deep: number }
const LEAD = 1.45, space = (z: number) => measure("a b", z) - measure("ab", z);
function lay(words: string[], z: number, room: number, marked: number) {
  const at: { x: number; w: number; line: number }[] = []; let x = 0, line = 0, wide = 0;
  words.forEach((t, i) => {
    const pad = i === marked ? SLOT.pad * z : 0, w = measure(t, z), gap = x === 0 ? 0 : i === marked || i - 1 === marked ? SLOT.gap * z : space(z), over = x > 0 && x + gap + 2 * pad + w > room;
    if (over) { line += 1; x = 0; }
    x += over ? 0 : gap; at.push({ x: x + pad, w, line }); x += 2 * pad + w; wide = Math.max(wide, x);
  });
  return { at, wide, lines: words.length ? line + 1 : 0 };
}
/** Where there is room to the side, the word that is read ends its line at height `v`, and the line through the layers goes on from it; what comes after it stands
 * below. In an upright picture the text stands over the layers, in the middle; `one`: on one line, so that any of its words can be the one. */
export function passage(s: Play, words: string[], here: number, v: number, one = false): Passage {
  const { w } = s;
  if (s.wide) {
    const z = s.text, room = 7.7 * z, up = lay(words.slice(0, here + 1), z, room, here), down = lay(words.slice(here + 1), z, room, -1), y = (line: number) => v + line * LEAD * z;
    const at = [...up.at.map((q) => ({ ...q, y: y(q.line - up.lines + 1) })), ...down.at.map((q) => ({ ...q, y: y(q.line + 1) }))];
    return { size: z, at, mark: box(at[here], z), wide: Math.max(up.wide, down.wide), deep: 0 };
  }
  const z = one ? fitting([s.word, s.small], (q) => lay(words, q, 1e5, here).wide <= w) : s.word, { lines } = lay(words, z, w, here);
  // Lines as even as they can be.
  let lo = w * 0.4, hi = w; if (lines > 1) for (let i = 0; i < 9; i += 1) { const q = (lo + hi) / 2; if (lay(words, z, q, here).lines > lines) lo = q; else hi = q; }
  const all = lay(words, z, hi, here), end = (line: number) => Math.max(...all.at.map((q, i) => (q.line === line ? q.x + q.w + (i === here ? SLOT.pad * z : 0) : 0)));
  const at = all.at.map((q) => ({ ...q, x: q.x + (w - end(q.line)) / 2, y: (q.line * LEAD + SLOT.tall / 2) * z }));
  return { size: z, at, mark: box(at[here], z), wide: w, deep: ((lines - 1) * LEAD + SLOT.tall) * z };
}
const box = (q: { x: number; y: number; w: number }, z: number): Rect => ({ x: q.x + q.w / 2, y: q.y, w: q.w + 2 * SLOT.pad * z, h: SLOT.tall * z });
/** On the way from one passage to another of the same words. `on` is how far each of them is the one. */
export function between(all: Passage[], on: number[]): Passage {
  const sum = on.reduce((a, b) => a + b, 0) || 1, mix = (v: (p: Passage) => number) => all.reduce((a, p, i) => a + (on[i] / sum) * v(p), 0);
  return { size: mix((p) => p.size), at: all[0].at.map((_, i) => ({ x: mix((p) => p.at[i].x), y: mix((p) => p.at[i].y), w: mix((p) => p.at[i].w) })), mark: { x: mix((p) => p.mark.x), y: mix((p) => p.mark.y), w: mix((p) => p.mark.w), h: mix((p) => p.mark.h) }, wide: mix((p) => p.wide), deep: mix((p) => p.deep) };
}
/** The words, and the box of the one that is read. What comes after that word is grey: it wasn't read yet. */
export function write(f: Frame, s: Play, p: Passage, words: string[], here: number, o: { a?: number; /** How far the words are there, apart from the box. */ words?: number; key?: string; near?: (i: number) => number; part?: string } = {}) {
  const C = s.C, a = o.a ?? 1, key = o.key ?? words.slice(0, 3).join(""), z = p.size; // the words of another sentence are others, even where they are the same
  words.forEach((_, i) => { const n = o.near?.(i) ?? 0, q = p.at[i]; if (n > 0.01 && i !== here) f.box(q.x + q.w / 2, q.y, q.w + 0.52 * z, SLOT.tall * z, SLOT.r * z, C.wash2, a * n); });
  const out = 5 * (o.part ? s.at(o.part) : 0), draw = () => f.cell(p.mark.x, p.mark.y, p.mark.w + out, p.mark.h + out, C.ramp(0), { r: SLOT.r * z, a, id: "w7" });
  if (o.part) f.of(o.part, draw); else draw();
  // On its way from one word to another the box lies on whatever it lies on.
  const lies = (q: { x: number; y: number; w: number }) => Math.abs(q.x + q.w / 2 - p.mark.x) < p.mark.w / 2 && Math.abs(q.y - p.mark.y) < p.mark.h * 0.45;
  words.forEach((t, i) => f.word(`${key}${i}`, t, p.at[i].x, p.at[i].y, { size: z, align: -1, weight: 500, tone: lies(p.at[i]) ? "paper" : i <= here ? "ink" : "ink3", a: a * (o.words ?? 1) }));
}
/** Where the layers begin: beside the text, or under it. */
export const onset = (s: Play, wide: number, deep: number) => (s.wide ? wide + s.text * 0.9 : deep + clamp(s.h * 0.075, 20, 60));
/** The string from the word to where the line begins (v: how far across it lies). */
export function lead(f: Frame, s: Play, from: Rect, u0: number, v: number, o: { w: number; a?: number; t?: number }) {
  const c = s.C.ramp(0), look = { w: o.w, a: o.a ?? 1, t1: o.t ?? 1, silk: false };
  if (s.wide) { const x = from.x + from.w / 2 - 4, m = (x + u0) / 2; f.curve(x, from.y, m, from.y, m, v, u0 + 1, v, c, look); }
  else { const y = from.y + from.h / 2 - 4, m = (y + u0) / 2; f.curve(from.x, y, from.x, m, v, m, v, u0 + 1, c, look); }
}

/** How large a lens is, and how long the layers beside it, if so many lines share the room. */
export function sizesOf(s: Play, rows: 1 | 2, top: number) {
  const z = s.text, { w, h } = s, rim = 0.23 * z, across = (s.wide ? h : w) / rows, air = s.wide ? 7 : 5, R = Math.min(2.5 * z, across / 2 - rim - air, s.wide ? 1e5 : (h - top) * 0.19);
  return { R, rim, long: rows > 1 ? across - (s.wide ? 26 : 16) : Math.min(across * (s.wide ? 0.54 : 0.62), 3.1 * R) };
}

/** One line through `n` layers from u0 to u1, its lens after layer `pos` (between two layers on its way). `over`: how many of the layers hang over the end. */
export interface Line {
  wide: boolean; v: number; n: number; pos: number; R: number; rim: number; u0: number; u1: number;
  /** How wide the line is, the length of a layer along it, and of its bar. */
  thin: number; step: number; bar: number;
  /** The lens's middle along the line, and each layer's. A layer the lens goes past changes sides behind it. */
  eye: number; at: (l: number) => number;
  /** How far the lens has taken a layer in (0 to 1): one that is wholly in it has no room on the line any more. */
  fold: (l: number) => number;
  /** From along and across the line to the picture. */
  place: (u: number, v: number) => { x: number; y: number };
}
export function line(o: { wide: boolean; u0: number; u1: number; v: number; n: number; pos: number; R: number; rim?: number; fold?: (l: number) => number; over?: number }): Line {
  const rim = o.rim ?? 0, pad = clamp(o.R * 0.14, 6, 20), gap = 2 * (o.R + rim + pad), fold = o.fold ?? (() => 0), up = [0];
  for (let l = 0; l < o.n; l += 1) up.push(up[l] + 1 - fold(l));
  const step = (o.u1 - o.u0 - gap) / (up[o.n] - (o.over ?? 0)), along = (u: number) => { const i = clamp(Math.floor(u), 0, o.n - 1); return o.u0 + lerp(up[i], up[i + 1], u - i) * step; };
  return {
    wide: o.wide, v: o.v, n: o.n, pos: o.pos, R: o.R, rim, u0: o.u0, u1: o.u1, thin: o.wide ? clamp(o.R * 0.05, 3, 6) : clamp(o.R * 0.055, 3, 5), step, bar: step * 0.64, fold,
    eye: along(o.pos + 1) + gap / 2, at: (l) => along(l + 0.5) + gap * clamp(l - o.pos),
    place: (u, v) => (o.wide ? { x: u, y: v } : { x: v, y: u }),
  };
}
/** What the lens has taken in lies under its rim, where the line leaves it, and is still drawn, faintly: it is what comes out again, here or on another page. */
const covered = (m: number) => 1 - 0.6 * smooth((m - 0.9) * 10), taken = (L: Line) => L.eye + L.R + L.rim - Math.min(L.bar, L.R) / 2 - 1;
/** The layers, hung across the line: how long each is (in px), and its colour. One that the lens takes in slides behind it and grows short on the way. */
export function curtains(f: Frame, L: Line, long: (l: number) => number, colour: (l: number) => RGB, o: { key?: string; a?: (l: number) => number; part?: string } = {}) {
  const key = o.key ?? "layer";
  for (let l = 0; l < L.n; l += 1) {
    const m = L.fold(l), a = (o.a?.(l) ?? 1) * covered(m), P = L.place(lerp(L.at(l), taken(L), m), L.v), len = Math.max(long(l) * (1 - 0.95 * smooth(m * 1.2)), L.bar);
    if (a < 0.004) continue;
    const deep = L.step * 0.96, draw = () => f.layer(P.x + (L.wide ? deep / 2 - 1 : 0), P.y + (L.wide ? 0 : deep / 2 - 1), L.wide ? deep : len, L.wide ? len : deep, colour(l), { line: 2.6, right: L.wide, a, id: `${key}${l}` });
    if (o.part) f.of(o.part, draw); else draw();
  }
}
/** The line itself, one piece to a layer, up to the lens and on from it. A piece goes with its layer when the lens takes that in. */
export function thread(f: Frame, L: Line, colour: (l: number) => RGB, o: { key?: string; a?: (l: number) => number } = {}) {
  const { eye, R, fold } = L, key = o.key ?? "line", half = (l: number) => (L.step * (1 - fold(l))) / 2;
  const piece = (a: number, b: number, l: number, id: string, into = 0) => {
    const fade = (o.a?.(l) ?? 1) * covered(into), len = lerp(b - a + 0.6, L.thin, into), P = L.place(lerp((a + b) / 2, taken(L), into), L.v);
    if (len < 0.65 || fade < 0.004) return;
    f.cell(P.x, P.y, L.wide ? len : L.thin, L.wide ? L.thin : len, colour(l), { a: fade, id });
  };
  for (let l = 0; l < L.n; l += 1) piece(L.at(l) - half(l), L.at(l) + half(l), l, `${key}${l}`, fold(l));
  const on = clamp(Math.floor(L.pos), 0, L.n - 1), next = clamp(Math.ceil(L.pos) + 1, 0, L.n - 1);
  piece(L.at(on) + half(on), eye - R + 3, on, `${key}in`);
  if (L.pos < L.n - 1) piece(eye + R - 3, L.at(next) - half(next), next, `${key}out`, fold(next));
}

/** The lens: an ink ring with the word it reads, and one small thing under that: the layer, or its own name. `rim` is a band round it (its width in px): the layers it looks through, in the colour of the
 * end it looks to. Pointed at (`hot`, or its part), it is a little stronger, outwards. */
export function lens(f: Frame, s: Play, P: { x: number; y: number }, R: number, o: { key?: string; word: string; /** The word of a lens beside it, so that both are written in one size. */ beside?: string; sub?: string; a?: number; /** How strongly it reads the word. */ on?: number; rim?: number; rimColour?: RGB; part?: string; hot?: number }) {
  const C = s.C, key = o.key ?? "lens", own = o.rim ?? 0, rim = own + Math.max(1.6, 0.2 * own) * (o.hot ?? (o.part ? s.at(o.part) : 0)), a = o.a ?? 1, edge = s.wide ? 2.5 : 2;
  const draw = () => {
    f.cell(P.x, P.y, 2 * (R + rim), 2 * (R + rim), C.paper, { r: R + rim, id: `${key}-in` });
    // A lens without a rim has one all the same, under its ring: it is what the rim of another page's lens grows out of.
    f.cell(P.x, P.y, 2 * (R + rim), 2 * (R + rim), own > 0.3 ? (o.rimColour ?? C.ramp(1)) : C.ink, { r: R + rim, ring: Math.max(rim, 1) / (R + rim), id: `${key}-rim` });
    f.cell(P.x, P.y, 2 * R, 2 * R, C.ink, { r: R, a: 0.9, ring: (2 * edge) / (2 * R), id: `${key}-ring` });
  };
  if (o.part) f.of(o.part, draw); else draw();
  const room = 2 * (R - edge) * 0.9, z = fitting([s.text, s.word, s.big, s.small], (q) => Math.max(measure(o.word, q, 600), measure(o.beside ?? "", q, 600)) <= room), up = o.sub ? 0.2 * s.text : 0;
  // A blank lies under the line that words stand on.
  f.word(`${key}-word`, o.word, P.x, P.y - up - (o.word.startsWith("_") ? 0.24 * z : 0), { size: z, weight: 600, tone: "ink", a: a * lerp(0.36, 1, o.on ?? 1) });
  if (o.sub) f.word(`${key}-sub`, o.sub, P.x, P.y - up + Math.max(0.95 * s.text, 0.62 * s.text + 0.62 * s.small), { size: s.small, tone: "ink2", a });
}

/** The layer that is pointed at, if one is: its part is called “read” and its number. */
export const pointed = (s: Play) => (s.near.startsWith("read") ? Number(s.near.slice(4)) : undefined);
/** How high the word in a place stands on a list of `of` words: 1 for the first, 0 for the last, the same way up for every ten times nearer the top. */
export const high = (place: number, of: number) => 1 - Math.log(place) / Math.log(of);
/** How strongly a layer is lit where the word stands so high: not at all in the lower half of the list, fully among the first few dozen. */
export const shown = (up: number) => smooth((up - 0.5) / 0.3);
/** “1st”, “22nd”, “59,009th”. */
export const nth = (n: number) => `${thousands(n)}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

/** A finger that goes along the line takes the lens with it; for the page it is no swipe, and no scrolling. Says whether one is at it. `parts` is what the names of the line's parts begin with, `over` whether the place it touches is the line's. */
export function finger(f: Frame, s: Play, parts: string, over: boolean): boolean {
  const { x, y, down, on } = s.pointer, st = s.state;
  document.querySelectorAll<HTMLElement>(`[data-part^="${parts}"]`).forEach((e) => { if (e.style.touchAction !== "none") e.style.touchAction = "none"; });
  if (!s.touch || !on) st.held = false;
  else if (down && over) st.held = true;
  if (st.held && down) dispatchEvent(new PointerEvent("pointercancel", { clientX: x + f.ox, clientY: y + f.oy, pointerType: "touch" }));
  return !!st.held;
}
