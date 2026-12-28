// The model's next word as a chip that is filled as far as the word is likely, drawn as the kit's `chance`. Its number
// keeps to the end of the fill while there is room for both on it, and to the end of the chip otherwise, so that it
// never stands half on the fill. Where the fill passes it, the number at one place goes and the one at the other comes.

import { blend } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { pct, type Rect } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** From the chip's edge to the word, and from the number to the end of the fill, in the size of the text. */
export const SIDE = 0.72;
/** How wide the chip has to be, in text sizes, for its number to stand clear of the fill's end: with the word on the fill, or after it. */
export const answerWidth = (word: string, p: number, text = pct(p)) => { const t = measure(word, 1, 600), n = measure(text, 1); return Math.max(2 * SIDE + 0.5 + t + n, Math.min((2 * SIDE + 0.36 + t + n) / p, Math.max(SIDE + n + 0.6, SIDE + t + 0.2) / Math.max(1 - p, 0.01), 40)); };

/** How far in the word starts: as far as on every chip, or a little after a filling that would end on its first letter, if it has the `room`. */
export const startOf = (full: number, size: number, side: number, room = Infinity) => Math.max(side, Math.min(room, full < side + size * 0.15 ? full + size * 0.3 : lerp(side + size * 0.45, side, smooth((full - side) / size - 0.15))));

/** `show` is how much of the fill is there, `number` how much of its number, `word` how much of the word, `side` the room at its ends, in the size of the text. */
export function answer(f: Frame, s: Play, key: string, word: string, p: number, r: Rect, size: number, o: { depth?: number; text?: string; a?: number; id?: string; show?: number; number?: number; side?: number; word?: number } = {}) {
  const C = s.C, a = o.a ?? 1, c = C.ramp(o.depth ?? 1), v = clamp(p) * clamp(o.show ?? 1), left = r.x - r.w / 2, full = v > 0 ? Math.max(size * 0.28 * smooth((o.show ?? 1) * 6), r.w * v) : 0, over = smooth((v - 0.55) / 0.2);
  const text = o.text ?? pct(p), long = measure(text, size), side = size * (o.side ?? SIDE), end = r.w - side, both = 2 * side + measure(word, size, 600) + size * 0.36 + long, on = smooth((full - both) / (size * 0.2) + 1), off = 1 - smooth((full - (end - long - size * 0.6)) / (size * 0.4));
  f.box(r.x, r.y, r.w, r.h, size * 0.5, C.wash2, a);
  // It is there from the first frame, unseen while it is empty: a picture that arrives keeps its number of shapes.
  f.cell(r.x, r.y, r.w, r.h, blend(blend(C.paper, c, 0.42), c, over), { r: size * 0.5, a: full > 0.5 ? a : 0, cut: r.w - full, id: o.id });
  f.word(key, word, left + startOf(r.w * clamp(p), size, side, end - long - size * 0.3 - measure(word, size, 600)), r.y, { size, weight: 600, align: -1, tone: over > 0.5 ? "paper" : "ink", a: a * (o.word ?? 1) });
  const seen = a * (o.number ?? 1) * smooth((o.show ?? 1) * 2 - 1), there = s.to(`${key}:on`, on > 0.5 ? 1 : 0, 0.24), after = s.to(`${key}:off`, on <= 0.5 && off > 0.5 ? 1 : 0, 0.24);
  f.word(`${key}%`, text, left + Math.min(end, Math.max(full, both) - side), r.y, { size, align: 1, tone: "paper", a: seen * there });
  f.word(`${key}%%`, text, left + end, r.y, { size, align: 1, tone: "ink", a: seen * after });
}
