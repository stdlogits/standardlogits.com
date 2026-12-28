// Running text with a place at its end for the next word, and under it a list of words for that place, as wide as the text.
// Used by the pages about the next word.

import type { RGB } from "../../engine/colour";
import { blend } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { SLOT } from "../../engine/kit";
import { clamp, fitting, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** In shares of the text's size: from line to line. In shares of a row's: how high it is, from one to the next, the room beside its word. */
export const LEAD = 1.66, ROW = 1.95, PITCH = 2.32, INSET = 1.1;

/** Where a piece of the text stands: its left edge and width in text sizes, its line, and the left edge of the chip it is while it is new. */
export interface Seat { x: number; w: number; line: number; chip: number }
export function seats(text: string[], starts: number[]): Seat[] {
  return starts.flatMap((a, line) => {
    let said = "";
    return text.slice(a, starts[line + 1]).map((t) => {
      const before = measure(said, 1), w = measure(t.trim(), 1);
      said += said ? t : t.trim();
      return { x: measure(said, 1) - w, w, line, chip: before && before + (t.startsWith(" ") ? SLOT.gap : 0.14) };
    });
  });
}

/** The text over its list, in the middle of the room. `em` is how wide the text is with its place, in text sizes; `ways` are the numbers of
 * lines and rows the picture may have, the best first: the first that has room is taken. `foot` px are left under the rows. */
export function sheet(s: Play, em: number, ways: [lines: number, rows: number][], foot: number) {
  const size = fitting([s.text, s.big], (z) => z * em <= s.w), fs = s.big, line = size * LEAD, rowH = fs * ROW, pitch = fs * PITCH, gap = clamp(s.h * 0.05, 9, size * 0.6);
  const high = (lines: number, rows: number) => lines * line + gap + rows * pitch - (pitch - rowH) + foot, [lines, rows] = ways.find(([l, r]) => high(l, r) <= s.h - 14) ?? ways[ways.length - 1];
  const w = s.wide ? em * size : Math.min(s.w, size * 14);
  return { size, fs, line, rowH, pitch, gap, lines, rows, w, left: (s.w - w) / 2, inset: fs * INSET, high };
}

/** A row's number stands in one column with the others, where a bar of 97% still has room for it. A bar that ends sooner and would run into it takes it `inside`, and `x(1)` is where it ends then. */
export function numberAt(P: ReturnType<typeof sheet>, share: number, text: string) {
  const col = P.w * 0.97 - P.fs * 0.5, end = share * P.w, inside = end > col - measure(text, P.fs) - P.fs * 0.3;
  return { inside, x: (u = inside ? 1 : 0) => P.left + lerp(col, Math.min(col, end - P.fs * 0.5), u) };
}

/** How full a row is: the row itself is filled, up to a straight edge. x is its left edge. */
export function filling(f: Frame, s: Play, share: number, x: number, y: number, w: number, h: number, r: number, o: { lit: number; c: RGB; a?: number; id?: string }) {
  const wide = Math.max(clamp(share) * w, r * 0.55) * clamp(share / 0.0005);
  f.cell(x + w / 2, y, w, h, blend(blend(s.C.paper, o.c, 0.42), o.c, smooth(o.lit)), { r, cut: w - wide, a: (o.a ?? 1) * clamp(wide), id: o.id });
}
