// Text as a model reads it, piece by piece. Pieces of one word stand side by side with a fine seam where the text was cut;
// a gap is where the space is. Used by the pages about words going in and words coming out.

import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import type { Rect } from "../../engine/kit";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** One piece: what is written on it, and whether it stands directly at the piece before it. */
export interface Piece { text: string; joined: boolean }
export const pieces = (tokens: string[]): Piece[] => tokens.map((t, i) => ({ text: t.trim(), joined: i > 0 && !t.startsWith(" ") }));

/** In shares of the text size: a chip's height, the gap between words, the room beside a word, and beside a seam. */
export const TALL = 1.95, GAP = 0.42, PAD = 0.62, INNER = 0.3;
export const seam = (size: number) => Math.max(2, size * 0.065);
/** Where a piece stands in its line, from its left edge; `open` is how wide it is while nothing has joined it on the right; `mid` is the middle of its text. */
export interface Seat { x: number; w: number; open: number; mid: number; first: boolean; last: boolean }
export function linePlan(line: Piece[], size: number, least?: (i: number) => number) {
  let x = 0;
  const at = line.map((p, i): Seat => {
    const next = !!line[i + 1]?.joined, first = !p.joined || i === 0, m = measure(p.text, size), l = (first ? PAD : INNER) * size;
    if (i) x += p.joined ? seam(size) : size * GAP;
    const wide = (right: number) => Math.max(m + l + right * size, size * (first && right === PAD ? 1.5 : 0.9), least?.(i) ?? 0), w = wide(next ? INNER : PAD), open = wide(PAD), r = { x, w, open, mid: x + (next || !first ? l + m / 2 + (w - m - l - (next ? INNER : PAD) * size) / 2 : w / 2), first, last: !next };
    x += w;
    return r;
  });
  return { at, w: x };
}
/** A chip whose left and right corners may differ: round at the end of a word (1), all but square at a seam (0), and square where nothing is cut yet (-0.2). */
export function piece(f: Frame, r: Rect, size: number, c: RGB, o: { left?: number; right?: number; a?: number; id?: string } = {}) {
  const round = Math.min(size * 0.5, r.w / 2), least = Math.min(size * 0.12, 5, round), of = (k = 1) => Math.max(0, least + (round - least) * k), l = of(o.left), e = of(o.right), most = Math.max(l, e), a = o.a ?? 1;
  f.cell(r.x, r.y, r.w, r.h, c, { r: most, a, id: o.id });
  // A second cell of the same colour squares off the side that is less round. The two only just meet, so that no edge is drawn twice.
  if (Math.abs(l - e) > 0.1) f.cell(r.x + ((e < l ? 1 : -1) * (r.w - most - 1)) / 2, r.y, most + 1, r.h, c, { r: Math.min(l, e), a });
}

/** A piece on its chip. `first` and `last`: whether its word begins at its left side and ends at its right one. */
export interface Bit { r: Rect; c: RGB; first: boolean; last: boolean; part: string; near: number; a?: number; id?: string }
/** Chips and the cuts in them. Pieces that stand together are one shape with a line in the colour of the page at every cut: so a word goes along as one when the page changes. */
export function chips(f: Frame, s: Play, bits: Bit[], size: number) {
  const C = s.C, end = (b: Bit, side: 1 | -1) => b.r.x + (side * b.r.w) / 2, near = (b: Bit) => blend(b.c, C.ink, b.near * 0.14), line = (b: Bit) => Math.round(b.r.y * 4);
  bits.sort((p, q) => line(p) - line(q) || p.r.x - q.r.x);
  for (let i = 0, j = 1; i < bits.length; i = j, j += 1) {
    while (j < bits.length && !bits[j].first && !bits[j - 1].last && line(bits[j]) === line(bits[i]) && end(bits[j], -1) - end(bits[j - 1], 1) < size * 0.12) j += 1;
    const run = bits.slice(i, j), p = run[0], q = run[run.length - 1], x0 = end(p, -1), x1 = end(q, 1), a = p.a ?? 1, side = (b: Bit) => ({ left: b.first ? 1 : 0, right: b.last ? 1 : 0 });
    f.of(p.part, () => piece(f, { ...p.r, x: (x0 + x1) / 2, w: x1 - x0 }, size, run.length > 1 ? p.c : near(p), { left: p.first ? 1 : 0, right: q.last ? 1 : 0, a, id: p.id }));
    if (run.length > 1) run.forEach((b) => { if (b.near > 0.01 && a > 0.99) f.of(b.part, () => piece(f, b.r, size, near(b), side(b))); });
    run.slice(1).forEach((b, k) => { const l = end(run[k], 1), w = end(b, -1) - l; if (w > 0.3) f.cell(l + w / 2, b.r.y, w, b.r.h + 2, C.paper, { a, id: p.id === "answer" ? "cut" : undefined }); });
  }
}
