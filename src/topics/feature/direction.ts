// A direction, drawn the same on every page of this group: one arrow, in one width and one colour.

import type { RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { arrow } from "../../engine/kit";
import { clamp } from "../../engine/maths";
import type { Play } from "../../engine/play";

/** The depth of the ramp the group is drawn in: none of its pictures is about one layer. */
export const DEPTH = 0.5;
export const thick = (s: Play) => clamp(6.2 * s.k, 4.5, 8);
export function direction(f: Frame, s: Play, x0: number, y0: number, x1: number, y1: number, o: { t?: number; a?: number; c?: RGB; w?: number } = {}) {
  arrow(f, x0, y0, x1, y1, o.c ?? s.C.ramp(DEPTH), { w: o.w ?? thick(s), t: o.t, a: o.a });
}
/** How far the head of an arrow that points along ux, uy reaches past its tip, upward (v = −1) or downward (1). */
export const past = (s: Play, ux: number, uy: number, v: number) => Math.max(0, ...[-0.74, 0.74].map((k) => -v * (ux * Math.sin(k) + uy * Math.cos(k)) * (3.5 * thick(s) + 4)));
