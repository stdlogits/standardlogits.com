// The learned matrix of bilinear attention, as the pages about it draw it: a square of lines that stands on its corner over the
// letters. The K neurons ▲ are on its lower left side, each at the foot of a line that goes up to the right. The Q neurons ▼ are on
// its lower right side, each at the foot of a line that goes up to the left. Where two of these lines cross stands the weight between
// that pair, as large as it is strong. What is read goes up one line and down the other, and turns at the weight.

import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import type { Curve } from "../../engine/kit";
import { clamp, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { tri, type Spot } from "./parts";

export const FOUR = [0, 1, 2, 3], D = 0.55, NTH = ["first", "second", "third", "fourth"];
export interface Loom {
  /** Where the two lowest lines cross. */
  x: number; y: number;
  /** How far one crossing is from the next, across and up. */
  u: number;
  /** How wide a triangle is. */
  d: number;
  /** How many crossings' way outside the square the K and the Q neurons stand. */
  k: number; q: number;
}
/** How far the lines go on past the last crossing. */
const PAST = 0.42;
/** What a square of lines needs over its lowest crossing and under it, in `u`. */
export const OVER = 6 + PAST, UNDER = 1.1;
/** Where the lines of Q neuron a and K neuron b cross. */
export const crossing = (L: Loom, a: number, b: number): Spot => ({ x: L.x + (a - b) * L.u, y: L.y - (a + b) * L.u });
/** A place on K neuron b's line, and on Q neuron a's, `far` crossings from the square's own first one: under 0 it is outside. */
export const kLine = (L: Loom, b: number, far: number): Spot => ({ x: L.x + (far - b) * L.u, y: L.y - (far + b) * L.u });
export const qLine = (L: Loom, a: number, far: number): Spot => ({ x: L.x + (a - far) * L.u, y: L.y - (a + far) * L.u });
export const kAt = (L: Loom, b: number) => kLine(L, b, -L.k);
export const qAt = (L: Loom, a: number) => qLine(L, a, -L.q);
/** From a letter up to a neuron, or down from one: upright at both ends. */
export const feed = (from: Spot, to: Spot): Curve => { const m = (from.y - to.y) * 0.56; return [from.x, from.y, from.x, from.y - m, to.x, to.y + m, to.x, to.y]; };
export const mixedLoom = (a: Loom, b: Loom, t: number): Loom => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), u: lerp(a.u, b.u, t), d: lerp(a.d, b.d, t), k: lerp(a.k, b.k, t), q: lerp(a.q, b.q, t) });

/** One Q neuron reading. */
export interface Read {
  q: number;
  /** How much of it is there. */
  on: number;
  /** How much comes up each K neuron's line, and how much of that the weight lets through (all of it unless said). */
  k: (b: number) => number; through?: (b: number) => number;
  /** How far the light has come that goes up all of these lines at once and then down to the Q neuron, in crossings; under 0 there is none. */
  light: number;
  /** How far outside the square the lines start that are read: at the K neurons, or at what stands in front of them. */
  from?: number;
}
export interface Weave {
  /** The weight between Q neuron a and K neuron b. */
  m: (a: number, b: number) => number;
  /** How strongly each neuron fires. */
  k: (b: number) => number; q: (a: number) => number;
  /** How far the lines have come. With `own` at 1 each line ends where it meets the one of its own partner. */
  lines: number; own: number;
  /** How large the neurons have become, and the weights. */
  ends: (i: number, q: boolean) => number; knots?: (a: number, b: number) => number;
  reads: Read[];
  /** Which weights stand back. */
  dim?: (a: number, b: number) => number;
  a?: number;
}
/** How wide what is read is drawn. */
export const thread = (L: Loom) => clamp(L.u * 0.15, 4.4, 8);
/** The square: its lines, the weights where they cross, and the neurons at their feet. */
export function weave(f: Frame, s: Play, L: Loom, o: Weave) {
  const C = s.C, c = C.ramp(D), { u, d } = L, a = o.a ?? 1, wide = thread(L), thin = clamp(u * 0.036, 1.2, 2);
  if (a < 0.004) return;
  f.under(() => FOUR.forEach((i) => {
    const t = smooth(clamp(o.lines * 1.45 - i * 0.15)); if (t <= 0.002) return;
    const top = lerp(3 + PAST, i, o.own), k = kLine(L, i, lerp(-L.k, top, t)), q = qLine(L, i, lerp(-L.q, top, t)), K = kAt(L, i), Q = qAt(L, i);
    f.string(K.x, K.y, k.x, k.y, C.rest, { w: thin, a, silk: false }); f.string(Q.x, Q.y, q.x, q.y, C.rest, { w: thin, a, silk: false });
  }));
  // What is read goes up the lines of the K neurons, turns at the weights, and gathers on its way down the line of the Q neuron.
  const run = smooth(clamp(o.lines * 1.6 - 0.6)), one = u * Math.SQRT2;
  for (const r of o.reads) {
    if (r.on < 0.004) continue;
    const from = r.from ?? L.k, up = r.q + from, all = up + 3 + L.q, at = r.light, gone = run * all, got = FOUR.map((b) => clamp(r.k(b)) * (r.through?.(b) ?? 1)), strong = FOUR.map((b) => Math.sqrt(got.slice(b).reduce((x, v) => x + v, 0))), most = Math.max(1, ...strong), last = got.findLastIndex((v) => v > 0.004);
    const piece = (p: Spot, q: Spot, long: number, start: number, v: number, light: number, yarn: number, along: number) => { const t = clamp((gone - start) / long); if (t > 0.002 && v > 0.004) f.string(p.x, p.y, q.x, q.y, blend(C.rest, c, smooth(v * 1.6)), { w: lerp(thin, wide, v), a: a * smooth(r.on * 2) * smooth(v * 4), t1: t < 1 ? t : v < 0.9 && start < up ? 0.999 : 1, silk: true, yarn, run: along * one, pulse: light > 0 && light < 1 ? light : -1, lit: 1 }); };
    FOUR.forEach((b) => { const v = Math.sqrt(clamp(r.k(b))) * r.on; piece(kLine(L, b, -from), crossing(L, r.q, b), up, 0, Math.min(1, v), at / up, 21 + b, 0); });
    for (let b = last; b >= 0; b -= 1) { const long = b ? 1 : L.q, w = at - up, n = Math.floor(w) + b; piece(crossing(L, r.q, b), b ? crossing(L, r.q, b - 1) : qAt(L, r.q), long, up + last - b, Math.min(1, strong[b] / most) * r.on, w >= 0 && n >= b && n <= last && got[n] > 0.004 ? (w - Math.floor(w)) / long : -1, 31 + r.q, last - b); }
  }
  // The weights, the strongest last. One below zero is slate.
  const main = (q: number, k: number) => Math.max(0, ...o.reads.filter((r) => r.q === q).map((r) => r.on * smooth(clamp(r.k(k)) * 3)));
  const all = FOUR.flatMap((q) => FOUR.map((k) => ({ q, k, v: o.m(q, k), hero: main(q, k) }))).sort((x, y) => x.hero - y.hero || Math.abs(x.v) - Math.abs(y.v));
  for (const { q, k, v, hero } of all) {
    const much = clamp(Math.abs(v), 0, 1.4), id = `m${q}${k}`, p = crossing(L, q, k), z = u * 0.72 * Math.sqrt(much) * (o.knots?.(q, k) ?? 1) * (1 + 0.1 * s.at(id)); if (z < 0.8) continue;
    const lit: RGB = v < 0 ? C.no : c, tone = blend(blend(C.paper, lit, lerp(0.34 + 0.4 * Math.min(much, 1), 1, hero)), C.paper, 0.68 * (o.dim?.(q, k) ?? 0));
    f.of(id, () => f.cell(p.x, p.y, z, z, tone, { r: z * 0.2, rot: Math.PI / 4, a, id: `weight${q}${k}` }));
  }
  FOUR.forEach((i) => {
    const k = kAt(L, i), q = qAt(L, i);
    f.of(`k${i}`, () => tri(f, true, k.x, k.y, d * o.ends(i, false) * (1 + 0.1 * s.at(`k${i}`)), C.lit(D, lerp(0.16, 1, o.k(i))), { id: `key${35 + i}`, a }));
    f.of(`q${i}`, () => tri(f, false, q.x, q.y, d * o.ends(i, true) * (1 + 0.1 * s.at(`q${i}`)), C.lit(D, lerp(0.16, 1, o.q(i))), { id: `query${35 + i}`, a }));
  });
}
/** What the two sides are called: beside the outermost neuron of each, or over it where there is no room beside it, clear of its line.
    In between the name goes from the one place to the other as the room grows. */
export function names(f: Frame, s: Play, L: Loom, a: number, inset = 0) {
  const k = kAt(L, 3), q = qAt(L, 3), z = s.wide ? s.big : s.small, off = L.d * 0.5 + z * 0.5, look = { size: z, weight: 600, display: true, tone: "ink" as const, a };
  if (s.wide) { f.word("n-k", "K neurons", k.x - off, k.y, { ...look, align: 1 }); f.word("n-q", "Q neurons", q.x + off, q.y, { ...look, align: -1 }); return; }
  const w = measure("K neurons", z, 600, true), v = measure("Q neurons", z, 600, true), up = Math.max(L.d * 0.5 + z, inset + w - k.x + z * 0.4 + L.u * 0.72), room = Math.min(k.x, s.w - q.x) - off - v - inset, by = smooth(lin(room, 0, 24)), rise = up * (1 - by);
  f.word("n-k", "K neurons", lerp(inset + w, k.x - off, by), k.y - rise, { ...look, align: 1 }); f.word("n-q", "Q neurons", lerp(s.w - inset - v, q.x + off, by), q.y - rise, { ...look, align: -1 });
}
