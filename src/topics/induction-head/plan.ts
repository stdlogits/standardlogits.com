// A text set large in two sentences, one above the other, with room between them for a string. On a narrow screen a
// sentence takes two rows, close together, so that they are read as one. The words that matter are chips with room of their own. The one the head finds stands among the others like any word until it lights up.

import { SLOT } from "../../engine/kit";
import { clamp, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";

/** In shares of the text size: how high a chip is, the room beside its word, and the gap before and after it. */
export const { tall: CHIP, pad: PAD, gap: GAP } = SLOT;

export interface Text {
  id: string; label: string;
  /** Its two sentences on a wide screen, and in rows on a narrow one: the first of the ways that fits. *so* stands the word that comes twice, _so_ the one after it. */
  wide: string[]; tall: string[][][];
  /** What the model says next and how likely that is, and what the head brought if it is something else. */
  say: string; p: number; second?: [string, number];
  /** How much of the head's look goes to the word after. */
  look: number;
}
/** Qwen3.5-2B, layer 11, head 1, at the last word (docs/data-raw/asked.json). */
export const TEXTS: Text[] = [
  { id: "owl", label: "Owl", wide: ["The *barn* _owl_ flew over the field.", "In the tree sat another *barn*"], tall: [[["The *barn* _owl_ flew", "over the field."], ["In the tree", "sat another *barn*"]]], say: "owl", p: 0.9967, look: 0.972 },
  { id: "list", label: "List", wide: ["purple lamp seven coffee *green* _river_.", "purple lamp seven coffee *green*"], tall: [[["purple lamp seven", "coffee *green* _river_."], ["purple lamp seven", "coffee *green*"]]], say: "river", p: 0.9505, look: 0.91 },
  { id: "made", label: "Made up", wide: ["glim tor *fen* _dov_.", "glim tor *fen*"], tall: [[["glim tor *fen* _dov_."], ["glim tor *fen*"]]], say: "dov", p: 0.5629, look: 0.989 },
  { id: "harry", label: "Harry", wide: ["*Harry* _Potter_ walked in.", "Everyone looked at *Harry*"], tall: [[["*Harry* _Potter_ walked in."], ["Everyone", "looked at *Harry*"]], [["*Harry* _Potter_ walked in."], ["Everyone looked", "at *Harry*"]], [["*Harry* _Potter_", "walked in."], ["Everyone looked", "at *Harry*"]]], say: ".", p: 0.4807, second: ["Potter", 0.1002], look: 0.554 },
];

export type Role = "" | "first" | "after" | "last" | "slot" | "second";
/** A run of plain words, or one chip: where its middle is and how wide its words are, in text sizes, and its line. */
export interface Piece { t: string; role: Role; x: number; w: number; line: number; pad: number }
function seats(lines: string[], text: Text, open: number): { pieces: Piece[]; ends: number[] } {
  const pieces: Piece[] = [], ends: number[] = [], space = measure(" ", 1);
  lines.forEach((l, line) => {
    let x = 0, shut = 0;
    const chip = (t: string, role: Role, least = 0) => { const u = role === "after" ? open : 1, w = Math.max(least, lerp(measure(t, 1), measure(t, 1, 600), u)), pad = PAD * u; if (x) x += GAP; pieces.push({ t, role, x: x + pad + w / 2, w, line, pad }); x += w + 2 * pad; shut = 1 - u; };
    for (const m of l.matchAll(/\*([^*]+)\*|_([^_]+)_|[^*_]+/g)) {
      if (m[1]) chip(m[1], line === lines.length - 1 ? "last" : "first");
      else if (m[2]) chip(m[2], "after");
      else { const t = m[0].trim(); if (!t) continue; const w = measure(t, 1); if (x) x += m[0].startsWith(" ") ? lerp(GAP, space, shut) : lerp(0.1, 0.03, shut); pieces.push({ t, role: "", x: x + w / 2, w, line, pad: 0 }); x += w; shut = 0; }
    }
    if (line === lines.length - 1) { chip(text.say, "slot", 0.7); if (text.second) chip(text.second[0], "second"); }
    ends.push(x);
  });
  return { pieces, ends };
}

/** In text sizes: from row to row in a sentence, the same where the string goes between two rows, and from the string's middle to the end of a row or of a chip. */
const LEAD = 1.6, OPEN = 2.2, BESIDE = 0.5;

export interface Plan {
  size: number; pieces: Piece[]; x: (p: Piece) => number; y: (line: number) => number;
  /** The line the second sentence begins with. */
  split: number;
  /** Where a sentence has more rows than one: the string leaves its chip at `from`, passes the rows of the second sentence at `low` and those of the first at `high`; how far apart the second's rows are, and where the rows it passes end. */
  rows: { from: number; low: number; high: number; lead: number; ends: [number, number] } | null;
}
/** `open`: how far the word the head finds has become a chip. The left edge doesn't depend on it. */
export function plan(text: Text, w: number, h: number, size: number, number: number, open = 1): Plan {
  // Two long lines where they have room, more and shorter ones where they don't.
  // A row may reach into the page's margin by a hair.
  const fits = (l: string[]) => Math.max(...seats(l, text, 1).ends) * size <= w + 4;
  const both = fits(text.wide) ? text.wide.map((l) => [l]) : (text.tall.find((t) => fits(t.flat())) ?? text.tall[text.tall.length - 1]), lines = both.flat(), split = both[0].length, n = lines.length;
  const { pieces } = seats(lines, text, open), done = seats(lines, text, 1), chip = CHIP * size, foot = number * 1.6, left = (w - Math.max(...done.ends) * size) / 2, x = (p: Piece) => left + p.x * size;
  if (n === 2) { const pitch = Math.min(h - foot - chip, size * 6), top = (h - foot * 0.6 - chip - pitch) / 2 + chip / 2; return { size, pieces, x, y: (l) => top + l * pitch, split, rows: null }; }
  // The string goes straight up wherever a chip reaches past the rows in between, and through one straight line if both chips do.
  const reach = (role: Role, a: number, b: number) => { const p = done.pieces.find((q) => q.role === role)!, half = p.w / 2 + p.pad - BESIDE, end = Math.max(0, ...done.ends.slice(a, b)); return { p, min: p.x - half, max: p.x + half, lo: Math.max(p.x - half, end && end + BESIDE), end }; };
  const L = reach("last", split, n - 1), A = reach("after", done.pieces.find((q) => q.role === "after")!.line + 1, split), lo = Math.max(L.lo, A.lo), hi = Math.min(L.max, A.max);
  const low = L.lo > L.max ? L.lo : lo <= hi ? clamp((L.p.x + A.p.x) / 2, lo, hi) : clamp(L.p.x, L.lo, L.max), high = low >= A.lo && low <= A.max ? low : clamp(A.p.x, A.lo, Math.max(A.lo, A.max)), from = clamp(low, L.min, L.max);
  const lead = low - from > 0.7 ? OPEN : LEAD, inside = (split - 1) * LEAD + (n - split - 1) * lead, gap = Math.min((h - 2 * foot - chip) / size - inside, 4.8), top = (h - (inside + gap) * size) / 2;
  const at = (v: number) => left + v * size;
  return { size, pieces, x, y: (l) => top + (l < split ? l * LEAD : (split - 1) * LEAD + gap + (l - split) * lead) * size, split, rows: { from: at(from), low: at(low), high: at(high), lead, ends: [at(L.end), at(A.end)] } };
}
