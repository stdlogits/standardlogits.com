// What all the lens pages are drawn with. Above, the model itself: a sentence, the line of its last word through the layers, and the last step,
// a bar that turns whatever comes to it into words. The line is read after one layer (the ring), and from there a second way goes on below: the
// lens's own. It ends at the same bar. Only this lower way is different from one lens to the next.

import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { SLOT, type Rect } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import data from "./data.json";

/** Qwen3.5-2B: its layers, the layer after which most pages read, how many numbers of a vector a picture shows, and how many words it has. */
export const N = 24, AT = 18, M = 12, KNOWN = 248320;
export const WORDS = data.text.split(" ");
export type Said = [string, number][];
export type Lens = "logit" | "tuned" | "J" | "R";
export const top = data.top as unknown as Record<Lens, Said[]>, place = data.place as Record<Lens, number[]>, next = data.next as Said;
export const matrix = data.matrix as Record<"tuned" | "J" | "R" | "S", number[][]>;
/** How full the cell of a number is: a tenth as large is a third less full, so that the small numbers beside the diagonal are seen as well. */
export const full = (v: number, one = 1) => clamp((Math.log10(Math.max(Math.abs(v) / one, 1e-6)) + 3) / 3);
export const nth = (n: number) => `${thousands(n)}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
export const share = (p: number) => (p < 0.005 ? "<1%" : `${Math.round(p * 100)}%`);

/** A sentence as running text: each word by its left edge and the middle of its line, the box of the word that is read, how wide and how deep all of it is. */
export interface Passage { size: number; words: string[]; here: number; at: { x: number; y: number; w: number }[]; mark: Rect; wide: number; deep: number }
const LEAD = 1.45, space = (z: number) => measure("a b", z) - measure("ab", z);
function lay(words: string[], z: number, room: number, here: number) {
  const at: { x: number; w: number; line: number }[] = []; let x = 0, line = 0, wide = 0;
  words.forEach((t, i) => {
    const pad = i === here ? SLOT.pad * z : 0, w = measure(t, z), gap = x === 0 ? 0 : i === here || i - 1 === here ? SLOT.gap * z : space(z), over = x > 0 && x + gap + 2 * pad + w > room;
    if (over) { line += 1; x = 0; }
    x += over ? 0 : gap; at.push({ x: x + pad, w, line }); x += 2 * pad + w; wide = Math.max(wide, x);
  });
  return { at, wide, lines: line + 1 };
}
/** Beside the layers its last line stands at height v; over them it stands in the middle, its lines as even as they can be. */
export function passage(s: Play, words: string[], v: number, room = 8.9, here = words.length - 1): Passage {
  const z = s.big, { w } = s, box = (q: { x: number; y: number; w: number }): Rect => ({ x: q.x + q.w / 2, y: q.y, w: q.w + 2 * SLOT.pad * z, h: SLOT.tall * z });
  if (s.wide) { const l = lay(words, z, room * z, here), at = l.at.map((q) => ({ ...q, y: v + (q.line - l.at[here].line) * LEAD * z })); return { size: z, words, here, at, mark: box(at[here]), wide: l.wide, deep: 0 }; }
  const { lines } = lay(words, z, w, here); let lo = w * 0.4, hi = w;
  if (lines > 1) for (let i = 0; i < 9; i += 1) { const q = (lo + hi) / 2; if (lay(words, z, q, here).lines > lines) lo = q; else hi = q; }
  const all = lay(words, z, hi, here), end = (line: number) => Math.max(...all.at.map((q, i) => (q.line === line ? q.x + q.w + (i === here ? SLOT.pad * z : 0) : 0)));
  const at = all.at.map((q) => ({ ...q, x: q.x + (w - end(q.line)) / 2, y: (q.line * LEAD + SLOT.tall / 2) * z }));
  return { size: z, words, here, at, mark: box(at[here]), wide: w, deep: ((lines - 1) * LEAD + SLOT.tall) * z };
}
export function write(f: Frame, s: Play, p: Passage, o: { a?: number; key?: string } = {}) {
  const C = s.C, a = o.a ?? 1, z = p.size, key = o.key ?? p.words.slice(0, 2).join("");
  f.of("sentence", () => f.cell(p.mark.x, p.mark.y, p.mark.w, p.mark.h, C.ramp(0), { r: SLOT.r * z, a, id: "w7" }));
  p.words.forEach((t, i) => f.word(`${key}${i}`, t, p.at[i].x, p.at[i].y, { size: z, align: -1, weight: 500, tone: i === p.here ? "paper" : i < p.here ? "ink" : "ink3", a }));
}

/** Where everything stands. `u` runs along the layers, `v` across them: to the right and down, or in an upright picture down and to the right. */
export interface Plan {
  wide: boolean; w: number; h: number; z: number; small: number; text: Passage;
  /** Where the line begins and where the last step stands; how far it is from one layer to the next, and the room the ring takes between two. */
  u0: number; end: number; step: number; gap: number;
  /** Across: the model's line, the lens's way, and the row of numbers over a matrix. How long a layer is, a matrix's side, and one of its cells. */
  top: number; low: number; row: number; long: number; side: number; cell: number;
  /** From the last step to the words, where they stand beside it. */
  fan: number; ring: number; thin: number;
}
export function planOf(s: Play, words: string[] = WORDS, room?: number): Plan {
  const { w, h, wide, big: z, small } = s, ring = clamp(z * 0.62, 11, 17), off = 8;
  if (wide) {
    const say = measure("Shakespeare", z, 600) + small * 0.5 + measure("95%", small), fan = clamp(w * 0.055, 34, 78), end = w - say - fan, probe = passage(s, words, 0, room), u0 = probe.wide + z * 0.9;
    const side = Math.min(h * 0.41, (end - u0) * 0.36, 250), cell = side / M, long = h * 0.3, air = h * 0.075, all = long + air + cell + off + side, y0 = Math.max(small * 1.55, (h - all) / 2 + small * 0.4), top = y0 + long / 2, row = y0 + long + air + cell / 2, low = row + cell / 2 + off + side / 2;
    const gap = 2 * ring + 8;
    return { wide, w, h, z, small, text: passage(s, words, top, room), u0, end, gap, step: (end - 14 - u0 - gap) / N, top, low, row, long, side, cell, fan, ring, thin: clamp(z * 0.17, 3, 5) };
  }
  const text = passage(s, words, 0), u0 = text.deep + z * 1.25, end = h - small * 2.1 - 2 * LEAD * z, gap = 2 * ring + 4, side = Math.min(w * 0.35, (end - u0) * 0.42, 260), cell = side / M, top = w * 0.205, low = w * 0.745;
  return { wide, w, h, z, small, text, u0, end, gap, step: (end - 10 - u0 - gap) / N, top, low, row: low - side / 2 - off - cell / 2, long: w * 0.22, side, cell, fan: 0, ring, thin: clamp(z * 0.17, 3, 5) };
}
const OFF = 8;
/** From along and across to the picture. */
export const put = (P: Plan, u: number, v: number) => (P.wide ? { x: u, y: v } : { x: v, y: u });
/** The middle of a layer, when the line is read after layer `pos`. */
export const layerAt = (P: Plan, l: number, pos: number) => P.u0 + (l + 0.5) * P.step + P.gap * clamp(l - pos);
export const ringAt = (P: Plan, pos: number) => P.u0 + (pos + 1) * P.step + P.gap / 2;
/** The middle of a matrix that hangs from the ring: under it, as long as there is room to go on from there. */
export const midAt = (P: Plan, pos: number) => clamp(ringAt(P, pos), P.u0 + P.side / 2, P.end - P.side / 2 - OFF - P.cell - P.z * 1.3);
/** A cell by its middle, du long along the layers and dv across. */
export function block(f: Frame, P: Plan, u: number, v: number, du: number, dv: number, c: RGB, o: { r?: number; a?: number; id?: string; hollow?: number } = {}) { const q = put(P, u, v); f.cell(q.x, q.y, P.wide ? du : dv, P.wide ? dv : du, c, o); }
/** While one page becomes another (about 1.2 s) only the cells and strings are drawn that the new picture had at first. So what comes a little later is there from the start, unseen. */
export const early = (s: Play) => s.t < 2;
/** A string that leaves along `u` or across it, and comes in the same way. */
export function flowTo(f: Frame, P: Plan, a: [number, number], b: [number, number], c: RGB, o: { w: number; to?: RGB; a?: number; t0?: number; t1?: number; across?: boolean; turn?: boolean; lit?: number; pulse?: number }) {
  const { across, turn, ...look } = o, [u0, v0] = a, [u1, v1] = b, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  const c0: [number, number] = turn ? [u0, lerp(v0, v1, 0.7)] : across ? [u0, mv] : [mu, v0], c1: [number, number] = turn ? [lerp(u0, u1, 0.3), v1] : across ? [u1, mv] : [mu, v1];
  const p = put(P, u0, v0), q = put(P, ...c0), r = put(P, ...c1), t = put(P, u1, v1);
  f.curve(p.x, p.y, q.x, q.y, r.x, r.y, t.x, t.y, c, { silk: false, ...look, a: (o.t1 ?? 1) > 0.002 ? o.a ?? 1 : 0 });
}

/** A string that turns at each place it is led over, with round corners. */
export function path(f: Frame, P: Plan, at: [number, number][], c: RGB, o: { w: number; to?: RGB; a?: number; t1?: number; r?: number }) {
  const n = at.length, far = (a: [number, number], b: [number, number]) => Math.hypot(b[0] - a[0], b[1] - a[1]), toward = (a: [number, number], b: [number, number], d: number): [number, number] => { const l = far(a, b) || 1; return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
  const turn = at.map((q, i) => (i === 0 || i === n - 1 ? 0 : Math.min(o.r ?? P.z * 0.8, far(at[i - 1], q) / 2, far(q, at[i + 1]) / 2))), bits: { from: [number, number]; a: [number, number]; b: [number, number]; to: [number, number]; long: number }[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    // Straight pieces reach a little into the corners, so that no hairline shows between them.
    const from = toward(at[i], at[i + 1], turn[i] ? turn[i] - 0.8 : 0), to = toward(at[i + 1], at[i], turn[i + 1] ? turn[i + 1] - 0.8 : 0);
    if (far(from, to) > 0.5) bits.push({ from, a: toward(from, to, far(from, to) / 3), b: toward(to, from, far(from, to) / 3), to, long: far(from, to) });
    if (turn[i + 1] > 0) { const e = toward(at[i + 1], at[i + 2], turn[i + 1]); bits.push({ from: to, a: toward(to, at[i + 1], turn[i + 1] * 0.56), b: toward(e, at[i + 1], turn[i + 1] * 0.56), to: e, long: turn[i + 1] * 1.6 }); }
  }
  const all = bits.reduce((x, b) => x + b.long, 0), end = (o.t1 ?? 1) * all; let run = 0;
  if ((o.a ?? 1) < 0.004) return;
  for (const b of bits) {
    const t1 = clamp((end - run) / b.long), c0 = blend(c, o.to ?? c, run / all), c1 = blend(c, o.to ?? c, (run + b.long) / all), [p, q, r, t] = [b.from, b.a, b.b, b.to].map((x) => put(P, x[0], x[1]));
    f.curve(p.x, p.y, q.x, q.y, r.x, r.y, t.x, t.y, c0, { w: o.w, to: c1, a: t1 > 0.002 ? o.a ?? 1 : 0, t1, silk: false });
    run += b.long;
  }
}

export interface ModelLook {
  /** Read after which layer; `ring` is how much of the ring is there. */
  pos: number; ring?: number;
  /** How strongly a layer and the line at it are lit. */
  lit?: (l: number) => number; a?: number;
  /** How long a layer is, as a share of what it is. */
  long?: (l: number) => number;
  /** What stands at the ring: after which layer it is read. `said` is how much of that is there. */
  name?: string; said?: number;
  /** Upright, the name stands under the line that leaves the ring, or over it (1) where that line runs down. */
  over?: number;
  /** How much of the string from the word to the first layer is there. */
  lead?: number;
  /** Another model: how many layers it has here, and which of them are there. */
  count?: number; show?: (l: number) => number;
}
const depth = (l: number) => l / (N - 1);
/** The model's own way: from the last word through every layer to the last step. */
export function model(f: Frame, s: Play, P: Plan, o: ModelLook) {
  const C = s.C, a = o.a ?? 1, pos = o.pos, there = o.ring ?? 1, lit = o.lit ?? (() => 1), hot = s.at("layers"), late = s.at("later"), m = P.text.mark;
  if (a < 0.004) return;
  const from: [number, number] = P.wide ? [m.x + m.w / 2 - 4, m.y] : [m.y + m.h / 2 - 4, m.x];
  flowTo(f, P, from, [P.u0 + 1, P.top], C.lit(0, lit(0)), { w: P.thin, a: a * (o.lead ?? 1) });
  for (let l = 0; l < N; l += 1) {
    const u = layerAt(P, l, pos), on = lit(l), deep = P.step * 0.96, back = l > pos, there2 = o.show?.(l) ?? 1, long = P.long * (o.long?.(l) ?? 1) * (1 + 0.05 * (back ? late : hot)), q = put(P, u, P.top), c = C.lit(l / ((o.count ?? N) - 1), on);
    if (there2 < 0.004) continue;
    f.of(back ? "later" : "layers", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : long, P.wide ? long : deep, c, { line: 2.4, right: P.wide, a: a * there2, id: `layer${l}` }));
    block(f, P, u, P.top, P.step + 0.7, P.thin, c, { a: a * there2, id: `line${l}` });
  }
  const r = ringAt(P, pos), k = clamp(Math.floor(pos + 0.5), 0, N - 1), c = C.lit(depth(k), lit(k)), past = C.lit(depth(Math.min(k + 1, N - 1)), lit(Math.min(k + 1, N - 1)));
  block(f, P, r - P.gap / 4, P.top, P.gap / 2 + 0.7, P.thin, c, { a, id: "in" }); block(f, P, r + P.gap / 4, P.top, P.gap / 2 + 0.7, P.thin, past, { a, id: "out" });
  flowTo(f, P, [P.end - 15, P.top], [P.end, P.top], C.lit(1, lit(N - 1)), { w: P.thin, a });
  if (there > 0.004 || early(s)) eye(f, s, P, r, P.top, a * there, C.ramp(pos / ((o.count ?? N) - 1)), o.name ?? `layer ${Math.round(pos)}`, o.said ?? 1, o.over);
}
/** The ring on the line: here its vector is taken. What a person does is in ink. */
export function eye(f: Frame, s: Play, P: Plan, u: number, v: number, a: number, c: RGB, name = "", said = 1, over = 0) {
  const q = put(P, u, v), d = 2 * P.ring * (1 + 0.1 * s.at("vector"));
  f.of("vector", () => { f.cell(q.x, q.y, d, d, s.C.paper, { r: d / 2, a, id: "eye" }); f.ring(q.x, q.y, d, s.C.ink, a, 2.6); f.cell(q.x, q.y, d * 0.42, d * 0.42, c, { r: d, a, id: "seen" }); });
  if (!name) return;
  if (P.wide) f.word("layer", name, q.x, v - P.long / 2 - P.small * 0.82, { size: P.small, tone: "ink", a: a * said }); else f.word("layer", name, P.top + P.long / 2 + clamp((P.low - P.top - P.long - measure(name, P.small)) / 2, 2, 5), q.y + (P.ring * 0.4 + P.small * 0.7) * (1 - 2 * over), { size: P.small, tone: "ink", align: -1, a: a * said });
}
/** The model's last step, on the lens's way and on the model's own. `low` is how far down it reaches. */
export function lastStep(f: Frame, s: Play, P: Plan, o: { a?: number; low?: number; from?: number } = {}) {
  const over = P.wide ? 1.55 * P.z : P.w * 0.2, a0 = lerp(P.top - over, P.low - over, o.from ?? 0), a1 = lerp(P.top + over, P.low + over, o.low ?? 1), t = 7 + 2 * s.at("last");
  f.of("last", () => block(f, P, P.end + 3.5, (a0 + a1) / 2, t, a1 - a0, s.C.ramp(1), { r: t / 2, a: o.a ?? 1, id: "answer" }));
}

/** What the last step makes of a vector: the words with the largest chances. */
export function answers(f: Frame, s: Play, P: Plan, o: { key: string; v: "top" | "low"; name: string; words: [string, number | string][]; a?: number; /** How much of the words is there, apart from the name over them. */ said?: number; fan?: number; /** The words follow one another. */ phrase?: boolean; /** How far each word is there. */ seen?: (i: number) => number }) {
  const a = o.a ?? 1, v = P[o.v], n = o.words.length, C = s.C, all1 = a * (o.said ?? 1), put2 = (i: number) => (P.wide ? v + (i - (n - 1) / 2) * LEAD * P.z : P.end + P.small * 2.1 + (i + 0.36) * LEAD * P.z);
  if (a < 0.004) return;
  if (P.wide) f.word(`${o.key}name`, o.name, P.end + P.fan, put2(0) - 1.28 * P.z, { size: P.small, align: -1, tone: "ink2", a }); else { const half = measure(o.name, P.small) / 2; f.word(`${o.key}name`, o.name, clamp(v, half, P.w - half), P.end + P.small * 1.25, { size: P.small, tone: "ink2", a }); }
  o.words.forEach(([t, p], i) => {
    const said = all1 * (o.seen?.(i) ?? 1), y = put2(i), said2 = typeof p === "number" ? share(p) : p, big = i === 0 || o.phrase, w = measure(t, P.z, big ? 600 : 500), r = measure(said2, P.small), all = w + P.small * 0.45 + r, x = P.wide ? P.end + P.fan : clamp(v - all / 2, 0, P.w - all);
    // A blank lies under the line that words stand on.
    f.word(`${o.key}${i}`, t, x, y - (t.startsWith("_") ? 0.2 * P.z : 0), { size: P.z, align: -1, weight: big ? 600 : 500, tone: big ? "ink" : "ink2", a: said });
    if (said2) f.word(`${o.key}${i}p`, said2, x + w + P.small * 0.45, y + 0.12 * (P.z - P.small), { size: P.small, align: -1, tone: "ink2", a: said });
    if (P.wide && !(o.phrase && i)) { const from = P.end + 5, to = P.end + P.fan - P.small * 0.45, k = typeof p === "number" ? p : 0.05; f.curve(from, v, lerp(from, to, 0.55), v, lerp(from, to, 0.4), y, to, y, C.ramp(1), { w: s.to(`${o.key}w${i}`, 1.5 + 9 * k, 0.3), a: said * (o.fan ?? 1), silk: false }); }
  });
}
/** What answers when the words of `answers` are pointed at. */
export function answersPart(f: Frame, P: Plan, v: "top" | "low", part: { id: string; name: string; note?: string; to?: string; href?: string }) {
  const h = P.wide ? 4.5 * P.z : P.h - P.end - 6, w = P.wide ? P.w - P.end - P.fan * 0.5 : P.w * 0.48;
  f.part({ ...part, x: P.wide ? P.w - w / 2 : clamp(P[v], w / 2, P.w - w / 2), y: P.wide ? P[v] - 0.35 * P.z : P.h - h / 2, w, h, round: 12 });
}

export interface WayLook {
  pos: number; a?: number;
  /** Where the middle of the matrix stands, if not under the ring. */
  mid?: number;
  /** How much of the way is there, from the ring on. */
  t?: number;
  /** 0: the vector goes straight on. 1: through a matrix. */
  m?: number;
  /** The first numbers of the vector, of what comes out, and of the matrix (row by row: what comes out, column by column: what goes in), each 0 to 1. */
  vector?: (i: number) => number; out?: (i: number) => number; cell?: (row: number, col: number) => number;
  /** How far a cell of the matrix, the vector, or what comes out is there. */
  seen?: (row: number, col: number) => number; row?: number; came?: (i: number) => number;
  /** How far a number of the vector is raised by hand. */
  raise?: (i: number) => number;
  /** To the right, on to the last step; to the left, back to the words that came in. */
  right?: number; left?: number;
  /** How deep in the model it begins and ends. */
  from?: number; to?: number;
}
/** The lens's way: the vector is taken from the line, goes through a matrix or straight on, and comes to the last step. */
export function way(f: Frame, s: Play, P: Plan, o: WayLook) {
  const C = s.C, a = o.a ?? 1, t = o.t ?? 1, m = o.m ?? 0, mid = o.mid ?? midAt(P, o.pos), r = ringAt(P, o.pos), d0 = o.from ?? depth(o.pos), d1 = o.to ?? 1, rowV = lerp(P.low, P.row, m), hot = s.at("way");
  if (a < 0.004 || (t <= 0 && !early(s))) return;
  const t1 = clamp(t / 0.3), t2 = smooth((t - 0.25) / 0.25), t3 = clamp((t - 0.5) / 0.5), right = o.right ?? 1, left = o.left ?? 0, vec = o.vector ?? ((i) => full(data.vector[i], 1.3)), K = P.cell, g = Math.min(K * 0.16, 2.5), c = K - g, round = Math.min(4, c * 0.26);
  flowTo(f, P, [r, P.top + P.ring], [mid, rowV - K / 2 - 2], C.ramp(d0), { w: P.thin, a, t1, across: true });
  // The vector: twelve of its numbers, side by side.
  f.of("vector", () => { for (let i = 0; i < M; i += 1) { const on = clamp(t2 * 1.6 - (0.6 * Math.abs(i - (M - 1) / 2)) / (M / 2)) * (o.row ?? 1); const up = o.raise?.(i) ?? 0, u = mid + (i - (M - 1) / 2) * K, v = rowV - 0.45 * c * up, dv = c * (1 + 0.9 * up); block(f, P, u, v, c * on, dv * on, C.lit(d0, lerp(0.12 + 0.88 * vec(i), 1, up)), { r: round, a, id: `v${i}` }); if (up > 0.004) block(f, P, u, v, c * on + 5, dv * on + 5, C.ink, { r: round + 2.5, a: a * up, hollow: 2.2 }); } });
  const cu = (col: number) => mid + (col - (M - 1) / 2) * K, cv = (row: number) => P.low + (row - (M - 1) / 2) * K;
  if (m > 0.004) f.of("way", () => {
    for (let q = 0; q < M; q += 1) for (let i = 0; i < M; i += 1) {
      const there = (o.seen?.(q, i) ?? 1) * clamp(m * 1.5 - (0.5 * q) / M);
      if (there > 0.004) block(f, P, cu(i), cv(q), c * lerp(0.6, 1, there), c * lerp(0.6, 1, there), C.lit(lerp(d0, d1, (left > right ? M - 1 - i : i) / (M - 1)), 0.05 + 0.95 * (o.cell?.(q, i) ?? 0) * (1 - 0.12 * hot)), { r: round, a: a * there });
    }
  });
  // What comes out stands beside it, and goes on.
  const edge = P.side / 2 + OFF * m + K * m, come = o.came ?? (() => 1), out = o.out ?? (() => 0.5);
  for (const [k, side] of [[right, 1], [left, -1]] as const) {
    if (k <= 0.004) continue;
    if (m > 0.004) for (let q = 0; q < M; q += 1) { const on = clamp(t3 * 3 - q / M) * m * k * come(q); if (on > 0.004) block(f, P, mid + side * (P.side / 2 + OFF + K / 2), cv(q), c * on, c * on, C.lit(side > 0 ? d1 : 0, 0.12 + 0.88 * out(q)), { r: round, a, id: side > 0 ? `o${q}` : undefined }); }
    const far = clamp(t3 * 1.4 - 0.4) * k;
    if (side > 0) flowTo(f, P, [mid + edge + 2, P.low], [P.end, P.low], C.ramp(lerp(d0, d1, m)), { w: P.thin, a, t1: far });
    else flowTo(f, P, [mid - edge - 2, P.low], [backAt(P, mid), P.low], C.ramp(0), { w: P.thin, a, t1: far });
  }
}
/** Where the way back ends: at the model's first step, which turns a word into a vector. */
export const backAt = (P: Plan, mid = Infinity) => (P.wide ? P.u0 - P.z * 0.45 : Math.min(P.u0 + LEAD * P.z * 3 + 4, mid - P.side / 2 - OFF - P.cell - 12));
/** The middle of a matrix that words are read back through. Upright they stand over it, so it hangs lower where there is little room. */
export const backMid = (P: Plan, pos: number) => (P.wide ? midAt(P, pos) : Math.min(Math.max(midAt(P, pos), P.u0 + LEAD * P.z * 3 + 16 + OFF + P.cell + P.side / 2), P.end - P.side / 2 - 2));
/** How many of those words there is room for. */
export const backs = (P: Plan, mid: number, most: number) => (P.wide ? most : clamp(Math.floor((backAt(P, mid) - 6 - P.u0 - 0.5 * P.z) / (LEAD * P.z) + 0.65), 1, 3));
/** The first step, and the words whose vectors push most in the direction that is asked about. */
export function inputs(f: Frame, s: Play, P: Plan, o: { words: string[]; a?: number; t?: number; /** How much of the words is there, apart from the step they go through. */ said?: number; /** Where the middle of the matrix stands. */ mid?: number }) {
  const C = s.C, a = o.a ?? 1, t = o.t ?? 1, n = o.words.length, u = backAt(P, o.mid);
  if (a < 0.004) return;
  const half = P.wide ? ((n - 1) / 2) * LEAD * P.z + 0.7 * P.z : P.w * 0.2;
  f.of("first", () => block(f, P, u - 3.5, P.low, 7, 2 * half * smooth(t), C.ramp(0), { r: 3.5, a, id: "first" }));
  o.words.forEach((w, i) => {
    const y = P.wide ? P.low + (i - (n - 1) / 2) * LEAD * P.z : P.u0 + (i + 0.4) * LEAD * P.z, k = smooth(t * 2 - 0.6 - (0.4 * i) / n), said = a * k * (o.said ?? 1);
    if (P.wide) { const x = u - P.z * 1.7; f.curve(u - 7, P.low, u - P.z * 0.9, P.low, u - P.z * 0.7, y, x + 6, y, C.ramp(0), { w: 2.2, a: a * k, silk: false }); f.word(`back${i}`, w, x, y, { size: P.z, align: 1, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: said }); }
    else f.word(`back${i}`, w, P.low, y, { size: P.z, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: said });
  });
}

/** What a picture says at the moment, where that can change by a hand: the old goes before the new comes. */
export function swap<T>(s: Play, name: string, v: T, key: (v: T) => string = String): { now: T; a: number } {
  const q = (s.state[`swap:${name}`] ??= { now: v }) as { now: T }, away = key(q.now) !== key(v);
  if (s.still) { q.now = v; s.set(`swap:${name}`, 1); return { now: v, a: 1 }; }
  if (!away) q.now = v;
  const a = s.to(`swap:${name}`, away ? 0 : 1, 0.17);
  if (away && a < 0.03) q.now = v;
  return { now: q.now, a };
}

/** How high a place on the list of all words stands: 1 for the first word, 0 for the last. */
export const high = (at: number, of = KNOWN) => 1 - Math.log(at) / Math.log(of);
/** Under the layers: in which place a lens has the word, after each of them. */
export interface Curve { key: string; name: string; place: number[]; quiet?: boolean; /** Along the layers, where its name stands, and whether that is under the line. */ at: number; under?: boolean }
export function chart(f: Frame, s: Play, P: Plan, o: { pos: number; a?: number; t?: number; of?: number; lines: Curve[]; layers?: number; depth?: (l: number) => number }) {
  const C = s.C, a = o.a ?? 1, t = o.t ?? 1, from = P.wide ? P.top + P.long / 2 + P.small * 1.5 : P.top + P.long / 2 + P.small * 4.3, to = P.wide ? P.low + P.side / 2 - P.small * 0.6 : P.w - 10, n = o.layers ?? N, deep = o.depth ?? depth;
  if (a < 0.004) return;
  // Upright, the first place is on the right.
  const v = (at: number) => (P.wide ? lerp(to, from, high(at, o.of)) : lerp(from, to, high(at, o.of))), u = (l: number) => P.u0 + (l + 1) * P.step + P.gap * clamp(l - o.pos + 0.5), here = clamp(o.pos, 0, n - 1), l0 = clamp(Math.floor(here), 0, n - 2), spot = (q: Curve) => v(Math.exp(lerp(Math.log(q.place[l0]), Math.log(q.place[l0 + 1]), here - l0)));
  // From the ring down to the readings of that layer.
  const last = o.lines.map(spot).reduce((x, y) => (P.wide ? Math.max(x, y) : Math.max(x, y))), r = ringAt(P, here);
  flowTo(f, P, [r, P.top + P.ring], [r, lerp(P.top + P.ring, last, smooth(t * 2))], C.ink3, { w: 1.6, a: a * 0.8, across: true });
  // A name keeps clear of its line, however steep that is where the name stands.
  const place = (q: Curve, at: number) => { const l = clamp(Math.floor(at), 0, n - 2); return lerp(v(q.place[l]), v(q.place[l + 1]), at - l); };
  const clear = (q: Curve, at: number) => {
    const way = (q.under ? 1 : -1) * (P.wide ? 1 : -1), half = P.wide ? measure(q.name, P.small) / 2 + 5 : P.small * 0.6, x = u(at), y = place(q, at); let most = 0;
    for (let l = 0; l < n - 1; l += 1) for (let i = 0; i <= 8; i += 1) if (Math.abs(lerp(u(l), u(l + 1), i / 8) - x) < half) most = Math.max(most, way * (lerp(v(q.place[l]), v(q.place[l + 1]), i / 8) - y));
    return way * Math.max((P.wide ? 1.2 : 0.7) * P.small, most + (P.wide ? 0.95 : 0.55) * P.small);
  };
  // It stands right beside its line, as near to its own place as there is room between the lines. The quiet line's name is left out where there is none.
  const free = (q: Curve, at: number) => { const x = u(at), y = place(q, at) + clear(q, at), w = measure(q.name, P.small) / 2 + 5; return Math.abs(clear(q, at)) < 2 * P.small && Math.abs(x - r) > w && o.lines.every((k) => !k.place.slice(0, n).some((_, l) => l < n - 1 && [0, 0.25, 0.5, 0.75, 1].some((i) => Math.abs(lerp(u(l), u(l + 1), i) - x) < w + (k === q ? 4 : 0) && Math.abs(lerp(v(k.place[l]), v(k.place[l + 1]), i) - y) < P.small * (k === q ? 0.9 : 0.95)))); };
  const seats = o.lines.map((q) => { let at: number | undefined = P.wide ? undefined : q.at; for (let d = 0; at === undefined && d <= 9; d += 0.25) at = [q.at - d, q.at + d].find((x) => x >= 0.5 && x <= n - 1.5 && free(q, x)); const has = at !== undefined, there = s.to(`${q.key}name`, at ?? q.at, 0.3); return { at: there, has, off: s.to(`${q.key}off`, clear(q, there), 0.25) }; });
  // Where the two names would stand on one another, only the page's own lens is named: the list beside it has both.
  const names = o.lines.map((q, i) => ({ x: u(seats[i].at), y: place(q, seats[i].at) + seats[i].off, w: measure(q.name, P.small) })), close = P.wide && names.length > 1 && Math.abs(names[0].y - names[1].y) < 1.5 * P.small && Math.abs(names[0].x - names[1].x) < (names[0].w + names[1].w) / 2 + 6;
  for (const [i, q] of o.lines.entries()) {
    const c = (l: number) => (q.quiet ? C.ink3 : C.ramp(deep(l)));
    for (let l = 0; l < n - 1; l += 1) { const k = clamp(t * (n + 3) - l, 0, 4) / 4; if (k > 0) { const A = put(P, u(l), v(q.place[l])), B = put(P, u(l + 1), v(q.place[l + 1])); f.string(A.x, A.y, B.x, B.y, c(l), { to: c(l + 1), w: q.quiet ? 2 : P.thin, a: a * smooth(k), silk: false }); f.cell(A.x, A.y, q.quiet ? 2 : P.thin, q.quiet ? 2 : P.thin, c(l), { r: 9, a: a * smooth(k) }); } }
    const p = put(P, r, spot(q)), d = q.quiet ? 9 : 13, k = a * smooth(t * 3 - 1.6);
    f.cell(p.x, p.y, d + 6, d + 6, C.paper, { r: d, a: k }); f.cell(p.x, p.y, d, d, c(o.pos), { r: d, a: k });
    // The names come when the lines are there, and are the first to go.
    const w = put(P, u(seats[i].at), place(q, seats[i].at)), off = seats[i].off, k2 = a * smooth(lin(t, 0.8, 1)) * s.to(`${q.key}named`, !q.quiet || (seats[i].has && !close) ? 1 : 0, 0.2);
    if (P.wide) f.word(`${q.key}line`, q.name, w.x, w.y + off, { size: P.small, tone: q.quiet ? "ink2" : "ink", a: k2 }); else f.word(`${q.key}line`, q.name, w.x + off, w.y, { size: P.small, align: q.under ? 1 : -1, tone: q.quiet ? "ink2" : "ink", a: k2 });
  }
  if (P.wide) { f.word("first", "1st", P.u0 - 6, v(1), { size: P.small, align: 1, tone: "ink2", a: a * smooth(t * 2) }); f.word("lastplace", nth(o.of ?? KNOWN), P.u0 - 6, v(o.of ?? KNOWN), { size: P.small, align: 1, tone: "ink2", a: a * smooth(t * 2) }); }
}
export { blend };

/** Shares as bars under the layers, or beside them: the first is the one the page is about. `full` is the share that would fill the room. */
export function bars(f: Frame, s: Play, P: Plan, o: { t: number; full: number; rows: [string, number][]; part: { name: string; note: string } }) {
  const C = s.C, t = o.t, n = o.rows.length, wide = P.wide, name = Math.max(...o.rows.map(([q], i) => measure(q, P.z, i ? 500 : 600))) + P.z * 0.6, x0 = wide ? Math.max(P.u0 + P.z * 4.7, name) : P.w * 0.42, room = wide ? (P.end - x0) * 0.92 : P.w * 0.44, y0 = wide ? P.top + P.long / 2 + P.small : P.u0 + P.small * 0.4, y1 = wide ? P.h : P.end - P.small, pitch = Math.min((y1 - y0) / n, P.z * (wide ? 2.1 : 3.1)), top = (y0 + y1 - pitch * n) / 2;
  o.rows.forEach(([q, v], i) => {
    const k = smooth(t * 3 - 1 - i * 0.18), y = top + (i + 0.5) * pitch, h = Math.min(pitch * (wide ? 0.42 : 0.26), P.z * 0.8), w = (room * v) / o.full * flow(clamp(t * 1.9 - 0.7 - i * 0.08)), by = wide ? y : y + P.z * 0.62;
    if (k < 0.004) return;
    f.cell(x0 + w / 2, by, Math.max(w, 2), h, i ? C.lit(1, 0.45) : C.ramp(1), { r: h * 0.3, a: k });
    f.word(`r${i}`, q, wide ? x0 - P.z * 0.6 : x0, wide ? y : y - P.z * 0.35, { size: P.z, align: wide ? 1 : -1, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: k });
    f.word(`r${i}p`, `${Math.round(v)}%`, wide ? x0 + w + P.z * 0.5 : P.w, wide ? y : y - P.z * 0.35, { size: P.z, align: wide ? -1 : 1, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: k });
  });
  if (t > 0.9) f.part({ id: "bars", x: wide ? (x0 - name + P.end) / 2 : (x0 + P.w) / 2, y: (y0 + y1) / 2, w: wide ? P.end - x0 + name : P.w - x0, h: pitch * n, round: 12, ...o.part });
}
