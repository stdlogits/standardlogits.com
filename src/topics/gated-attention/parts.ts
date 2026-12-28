// What the four pages about attention neurons share, so that a word, a lane and a gate look the same on all of them. The pictures
// flow from left to right in a wide room and downward in a high one: u is the way along, v the way across.

import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import type { Rect } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** Layer 15 of 24. */
export const D = 15 / 23;
/** A channel's colour is its layer's, as strong as it fires, whichever side of zero it is on. */
export const tint = (s: Play, on = 1): RGB => s.C.lit(D, on);
/** How long a channel's square is, by its number: the area says how much. */
export const side = (v: number, k: number, least = 0) => Math.max(least, k * Math.sqrt(Math.abs(v)));
/** How much a channel holds, as it is written in a picture: without its sign, since what a neuron stands for lies on one side of zero. */
export const num = (v: number) => Math.abs(v).toFixed(1);

export interface Flow { wide: boolean; /** Along and across. */ L: number; A: number }
export const flowOf = (s: Play): Flow => (s.wide ? { wide: true, L: s.w, A: s.h } : { wide: false, L: s.h, A: s.w });
/** A place along and across, as a place in the room. */
export const at = (o: Flow, u: number, v: number) => (o.wide ? { x: u, y: v } : { x: v, y: u });
/** The place nearest to v where the edges of something w wide (a whole number) fall between the screen's pixels: two pieces that meet there show no seam. With `along`, the same for a place along the flow. */
export const crisp = (f: Frame, o: Flow, v: number, w: number, along = false) => { const off = o.wide !== along ? f.oy : f.ox; return Math.round(v + off - w / 2) + w / 2 - off; };
/** A box by its middle, along and across. It is drawn even where nothing of it is to be seen: on the way in from another page every cell keeps its number. */
export function slab(f: Frame, o: Flow, u: number, v: number, du: number, dv: number, r: number, c: RGB, look: { a?: number; id?: string } = {}) {
  const p = at(o, u, v), a = Math.max(0, du), b = Math.max(0, dv);
  f.cell(p.x, p.y, o.wide ? a : b, o.wide ? b : a, c, { ...look, r: Math.min(r, a / 2, b / 2), a: (look.a ?? 1) * Math.min(1, a, b) });
}
/** A straight stretch of a lane from u0 to u1, w wide: silk like every stream. Stretches of one lane have the same `yarn`, and each begins `run` px along it. */
export function lane(f: Frame, o: Flow, u0: number, u1: number, v: number, w: number, c: RGB, look: { a?: number; yarn?: number; run?: number } = {}) {
  if (u1 - u0 < 0.5 || w < 0.2) return;
  const p = at(o, u0, v), q = at(o, u1, v);
  f.string(p.x, p.y, q.x, q.y, c, { w: Math.max(w, 1), a: (look.a ?? 1) * Math.min(1, w), yarn: look.yarn, run: look.run });
}
/** A strand that leaves along the flow, moves across and arrives along the flow. `on` and `back` carry it a little past its ends, so that a stretch of lane can take over without a seam. */
export function strand(f: Frame, o: Flow, u0: number, v0: number, u1: number, v1: number, c: RGB, w: number, look: { t?: number; on?: boolean; back?: boolean; yarn?: number; run?: number } = {}) {
  if (w < 0.2) return;
  const a = lerp(u0, u1, BEND), b = lerp(u1, u0, BEND), past = (w / 2 + 1) / (3 * BEND * Math.abs(u1 - u0)), at = { w, t0: look.back ? -past : 0, t1: (look.t ?? 1) * (look.on ? 1 + past : 1), yarn: look.yarn, run: look.run };
  if (o.wide) f.curve(u0, v0, a, v0, b, v1, u1, v1, c, at); else f.curve(v0, u0, v0, a, v1, b, v1, u1, c, at);
}
const BEND = 0.52;
/** How fast a strand sets off and arrives, for every pixel it goes along. */
export const SWIFT = 3 * BEND;
/** One way in several legs, gone at an even pace: how much of each leg is behind when the share t of the whole is. A leg is given by its length, a strand's times SWIFT; so nothing halts or leaps where one leg passes into the next. */
export function legs(t: number, ...ways: number[]) {
  let left = t * ways.reduce((a, b) => a + b, 0);
  return ways.map((w) => { const u = t >= 1 ? 1 : w > 0 ? clamp(left / w) : left > 0 ? 1 : 0; left -= w; return u; });
}
/** Where a strand is that has gone the share t of its way. */
export const along = (u0: number, v0: number, u1: number, v1: number, t: number) => ({ u: u0 + (u1 - u0) * (3 * BEND * t * (1 - t) * (1 - t) + 3 * (1 - BEND) * t * t * (1 - t) + t * t * t), v: v0 + (v1 - v0) * t * t * (3 - 2 * t) });
/** A gate on a lane: two leaves come in from its sides and leave as much of its middle free as gets through. `lane` is how wide the lane arrives, `tall` how far it is from the one leaf's outer end to the other's, `w` how thick they are.
 * The model's own setting is grey, as what holds back is everywhere; a gate that is pointed at, or that somebody has set (`hand`), is ink. */
export function leaves(f: Frame, s: Play, o: Flow, u: number, v: number, lane: number, open: number, tall: number, w: number, look: { a?: number; id?: string; near?: number; hand?: number } = {}) {
  // Shut, they are one bar: they lie a little over each other and the notch between their round corners is filled. A faint gate is a paler colour and not a thinner one.
  const near = look.near ?? 0, a = look.a ?? 1, free = (lane * clamp(open)) / 2, meet = clamp(1 - free), leaf = Math.max(0, tall / 2 - free) + meet, c = blend(s.C.rest, blend(s.C.ink3, s.C.ink, Math.max(near, look.hand ?? 0)), clamp(a));
  const thick = w * (1 + 0.25 * near), r = Math.min(w * 0.32, 5);
  for (const k of [-1, 1]) slab(f, o, u, v + k * (free - meet + leaf / 2), thick, leaf, r, c, { a: clamp(a * 4), id: look.id && `${look.id}:${k}` });
  if (meet > 0) slab(f, o, u, v, thick, Math.min(2 * r + 2, tall), 0, c, { a: clamp(a * 4) * meet });
}
/** A word of the sentence as a block that things leave or enter. */
export function wordBlock(f: Frame, s: Play, i: number, text: string, r: Rect, size: number, on: number, a = 1) {
  const C = s.C, to = C.ramp(D), k = clamp(on);
  f.cell(r.x, r.y, r.w, r.h, [C.wash2[0] + (to[0] - C.wash2[0]) * k, C.wash2[1] + (to[1] - C.wash2[1]) * k, C.wash2[2] + (to[2] - C.wash2[2]) * k], { r: size * 0.5, id: `w${i}`, a });
  f.word(`w${i}`, text, r.x, r.y, { size, weight: 500, tone: k > 0.5 ? "paper" : "ink", a });
}
/** How large the kit's chip is round a word or a number. */
export const chip = (text: string, size: number, weight = 500) => ({ w: measure(text, size, weight) + size * 1.24, h: size * 1.95 });
/** The two words at the ends, where one lane runs between them: how large they are written, how long their chips are along the flow and how wide across it. */
export function ends(o: Flow, s: Play) {
  const size = s.text, { w, h } = chip("day", size);
  return { size, long: o.wide ? w : h, across: o.wide ? h : w };
}
/** How much is on a lane, written on a chip that lies over it. All of them are of one size, whatever the number. */
export const tagged = (s: Play) => chip("4.6", s.big);
export function tag(f: Frame, s: Play, key: string, v: number, x: number, y: number, grow: number) {
  if (grow <= 0) return;
  const { w, h } = tagged(s);
  f.cell(x, y, w * grow, h * grow, s.C.wash2, { r: s.big * 0.5 * grow, a: smooth(grow * 3) }); f.word(key, num(v), x, y, { size: s.big, weight: 500, tone: "ink", a: smooth(grow * 2 - 1) });
}
