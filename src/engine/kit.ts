// The things most pictures are made of, drawn the same way everywhere: a word is a round-cornered chip, a vector a strip of
// cells, an MLP neuron a disc, an OV neuron a square, a K neuron ▲ and a Q neuron ▼.

import { blend, type RGB } from "./colour";
import type { Frame, StringLook, Tone } from "./frame";
import { clamp, hash, lerp, settle, smooth } from "./maths";
import { measure } from "./measure";
import type { Play } from "./play";
import { stage } from "./stage.svelte";

export interface Rect { x: number; y: number; w: number; h: number }

/** The room round words, in the size of their type. A word marked in running text: how far its box reaches past it, how much
 * further than a word space the next word stands from the box, how far off a sign after it stands, how high the box is, how round. */
export const MARK = { pad: 0.26, room: 0.06, sign: 0.09, tall: 1.28, r: 0.26 };
/** The chip a line of text waits for or turns on: its sides, from it to the next word, how high it is, how round. */
export const SLOT = { pad: 0.4, gap: 0.32, tall: 1.42, r: 0.36 };
/** The box of a marked word, from the word's left edge. `k` is how far it has grown. */
export const mark = (f: Frame, x: number, y: number, w: number, size: number, c: RGB, a = 1, k = 1) => f.box(x + w / 2, y, (w + 2 * MARK.pad * size) * k, MARK.tall * size * k, MARK.r * size, c, a);

export interface ChipLook {
  /** The words' size; the row is set smaller if it would not fit. */
  size: number; w?: number;
  /** The room on both sides of a word, in its size. */
  pad?: number;
  /** Which word of the sentence the first one is: a chip that stands in the next picture too goes along with it. */
  nth?: number;
  /** How strongly each is lit, and at which depth of the ramp. */
  lit?: (i: number) => number; depth?: (i: number) => number;
  a?: (i: number) => number;
  /** What keeps the words the same things from page to page: "w" for the sentence. */
  key?: string;
  /** The part each word is. */
  part?: (i: number) => string | undefined;
  /** What somebody put in the model's place: in ink. */
  hand?: boolean;
}
/** How a row of words would stand: the middle of each, its width, and the size they are set in. */
export function rowPlan(words: string[], x: number, y: number, look: ChipLook) {
  const most = look.pad ?? 0.62;
  let size = look.size, gap = size * Math.min(0.42, most), pad = size * most;
  const wide = () => words.map((t) => Math.max(measure(t.trim(), size) + 2 * pad, size * 1.5));
  let ws = wide(), all = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  // Where there is too little room the chips are drawn in before the words are made smaller.
  const set = (z: number, q: number) => { size = z; pad = z * q; gap = z * Math.min(0.42, q); ws = wide(); all = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1); };
  if (look.w && all > look.w) { const n = words.length, own = words.reduce((sum, t) => sum + measure(t.trim(), size), 0), left = (look.w - own - 0.5) / size, q = left / (3 * n - 1); set(size, clamp(q > 0.42 ? (left - 0.42 * (n - 1)) / (2 * n) : q, 0.3, most)); }
  if (look.w && all > look.w) set(Math.max(9, (size * look.w) / all), 0.3);
  // A chip that is drawn in is lower too: the room over its word keeps to the room beside it.
  let at = x - all / 2; const tall = size * Math.min(1.95, 1.27 + (1.55 * pad) / size);
  const chips: Rect[] = ws.map((w) => { const r = { x: at + w / 2, y, w, h: tall }; at += w + gap; return r; });
  return { chips, size, w: all };
}
/** What somebody put in or changed by hand: a chip or a disc like any other, in slate. Its word is in ink. `on` is how far it has turned. */
export function held(f: Frame, s: Play, x: number, y: number, w: number, h: number, look: { r: number; a?: number; id?: string; on?: number; c?: RGB }) {
  f.cell(x, y, w, h, blend(look.c ?? s.C.wash2, s.C.hand, look.on ?? 1), { r: look.r, a: look.a ?? 1, id: look.id });
}
/** Words side by side, their middle at x, y. */
export function row(f: Frame, s: Play, words: string[], x: number, y: number, look: ChipLook) {
  const p = rowPlan(words, x, y, look);
  chips(f, s, words, p.chips, { ...look, size: p.size });
  return p;
}
export function chips(f: Frame, s: Play, words: string[], at: Rect[], look: ChipLook) {
  const C = s.C, key = look.key ?? "w", nth = look.nth ?? 0;
  at.forEach((r, i) => {
    const on = clamp(look.lit?.(i) ?? 0), a = look.a?.(i) ?? 1, d = look.depth?.(i) ?? 0, part = look.part?.(i);
    const id = `${key}${i + nth}`, draw = () => (look.hand ? held(f, s, r.x, r.y, r.w, r.h, { r: look.size * 0.5, a, id, on }) : f.cell(r.x, r.y, r.w, r.h, blend(C.wash2, C.ramp(d), on), { r: look.size * 0.5, a, id }));
    if (part) f.of(part, draw); else draw();
    f.word(`${key}${i + nth}`, words[i].trim(), r.x, r.y, { size: look.size, weight: 500, tone: on > 0.5 && !look.hand ? "paper" : "ink", a });
  });
}

/** The sentence on one line: a row where the picture is wide, a column down the left side where it is high. */
export interface Line { at: Rect[]; size: number; row: boolean; /** Where the arcs begin: the row's top edge, or the column's right edge. */ edge: number }
export function lineup(words: string[], wide: boolean, o: { size: number; x: number; y: number; w: number; h: number }): Line {
  if (wide) { const p = rowPlan(words, o.x + o.w / 2, o.y, { size: o.size, w: o.w }); return { at: p.chips, size: p.size, row: true, edge: o.y - p.size * 0.975 }; }
  const pitch = o.h / words.length, size = Math.min(o.size, Math.max(12, pitch / 2.15)), ws = words.map((t) => measure(t.trim(), size) + size * 1.25), cw = Math.max(...ws);
  return { at: ws.map((w, i) => ({ x: o.x + w / 2, y: o.y + (i + 0.5) * pitch, w, h: Math.min(size * 1.95, pitch * 0.9) })), size, row: false, edge: o.x + cw };
}
export type Curve = [number, number, number, number, number, number, number, number];
/** The way from one word of the line to another: over the row, or beside the column. `most` is how far out it may go; `shift` moves its second end over, so that several can come in side by side. */
export function arcOf(l: Line, from: number, to: number, most: number, shift = 0): Curve {
  const a = l.at[from], b = l.at[to], z = l.at[l.at.length - 1], gap = -l.size * 0.3; // the ends go in under the words
  if (l.row) {
    const y = l.edge - gap, d = Math.abs(a.x - b.x), k = Math.min(0.42, (most - 24) / Math.max(1, z.x - l.at[0].x)), up = (d * k + 24) * 1.33;
    if (from === to) { const r = a.w * 0.3; return [a.x - r, y, a.x - r * 2.4, y - 46, a.x + r * 2.4, y - 46, a.x + r, y]; }
    return [a.x, y, a.x, y - up, b.x + shift, y - up, b.x + shift, y];
  }
  const xa = a.x + a.w / 2 + gap, xb = b.x + b.w / 2 + gap, d = Math.abs(a.y - b.y), k = Math.min(0.5, (most - 20) / Math.max(1, z.y - l.at[0].y)), x = l.edge + (d * k + 20) * 1.25;
  if (from === to) { const r = a.h * 0.28; return [xa, a.y - r, xa + 40, a.y - r * 2.4, xa + 40, a.y + r * 2.4, xa, a.y + r]; }
  return [xa, a.y, x, a.y, x, b.y + shift, xb, b.y + shift];
}
/** Where something is that has gone the share t along a curve, and which way it faces. */
export function on(c: Curve, t: number) {
  const q = 1 - t, k = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t], g = [3 * q * q, 6 * q * t, 3 * t * t];
  return { x: k[0] * c[0] + k[1] * c[2] + k[2] * c[4] + k[3] * c[6], y: k[0] * c[1] + k[1] * c[3] + k[2] * c[5] + k[3] * c[7], turn: Math.atan2(g[0] * (c[3] - c[1]) + g[1] * (c[5] - c[3]) + g[2] * (c[7] - c[5]), g[0] * (c[2] - c[0]) + g[1] * (c[4] - c[2]) + g[2] * (c[6] - c[4])) };
}
/** How long a curve is, measured as the shader does it: what goes on from its end takes up the silk where it left off. */
export function reach(c: Curve) { let l = 0, p = on(c, 0); for (let i = 1; i <= 16; i += 1) { const q = on(c, i / 16); l += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return l; }
/** A vector on its way along a curve: a short train of cells, its middle the share t along. */
export function train(f: Frame, s: Play, c: Curve, t: number, values: ArrayLike<number>, o: { n?: number; size?: number; depth?: number; a?: number; top?: number; long?: number } = {}) {
  const n = o.n ?? 7, size = o.size ?? 16, C = s.C, top = o.top ?? 1, long = o.long ?? 0.045;
  for (let i = 0; i < n; i += 1) { const u = t + (i - (n - 1) / 2) * long; if (u <= 0 || u >= 1) continue; const p = on(c, u), v = values[i] / top, end = Math.min(1, u * 14, (1 - u) * 14); f.cell(p.x, p.y, size * 0.72 * end, size * end, C.lit(o.depth ?? 0.5, 0.35 + 0.65 * Math.min(1, Math.abs(v))), { rot: p.turn, r: size * 0.18, a: o.a ?? 1 }); }
}

/** A vector: its numbers as cells, the fuller the further from zero. */
export function strip(f: Frame, s: Play, values: ArrayLike<number>, x: number, y: number, w: number, h: number, o: { n?: number; depth?: number; a?: number; down?: boolean; top?: number; key?: string; gap?: number; grow?: number } = {}) {
  const n = o.n ?? values.length, C = s.C, long = o.down ? h : w, each = long / n, gap = Math.min(each * (o.gap ?? 0.18), 3), top = o.top ?? 2.5;
  for (let i = 0; i < n; i += 1) {
    const v = values[i] ?? 0, on = clamp(Math.abs(v) / top), at = (i + 0.5) * each - long / 2, grow = o.grow === undefined ? 1 : clamp(o.grow * (n + 6) - i, 0, 6) / 6;
    f.cell(o.down ? x : x + at, o.down ? y + at : y, (o.down ? w : each - gap) * grow, (o.down ? each - gap : h) * grow, C.lit(o.depth ?? 0.3, 0.08 + 0.92 * on), { r: Math.min(3, each * 0.22), a: o.a ?? 1, id: o.key ? `${o.key}${i}` : undefined });
  }
}

/** A name for a part of the picture: with `strong` its title, otherwise a note beside it. `opens`: pressing the part goes to a page. */
export const label = (f: Frame, key: string, text: string, x: number, y: number, s: Play, o: { a?: number; align?: -1 | 0 | 1; strong?: boolean; size?: number; near?: number; opens?: boolean; glass?: boolean; below?: boolean } = {}) =>
  f.word(key, text, x, y, { size: o.size ?? (o.strong ? s.big : s.small), weight: o.strong ? 600 : 500, align: o.align ?? 0, tone: (o.near ?? 0) > 0.5 || o.strong ? "ink" : "ink2", a: o.a ?? 1, display: o.strong, opens: o.opens, glass: o.glass, below: o.below });

/** A number as a share: 97%. */
export const pct = (p: number, digits = 0) => `${(p * 100).toFixed(p < 0.01 && !digits ? 1 : digits)}%`;

/** An attention string: from the word that looks to the word it looks at, over the row, its width the weight. */
export function look(f: Frame, from: Rect, to: Rect, w: number, c: RGB, o: StringLook & { lift?: number; up?: boolean } = {}) {
  const x0 = from.x, x1 = to.x, d = Math.abs(x1 - x0), up = o.up === false ? 1 : -1, y0 = from.y + (up * from.h) / 2, y1 = to.y + (up * to.h) / 2, h = (o.lift ?? 0.5) * d + 18;
  if (d < 1) { const r = from.w * 0.32; f.curve(x0 - r, y0, x0 - r * 2.2, y0 + up * r * 2.4, x0 + r * 2.2, y0 + up * r * 2.4, x0 + r, y1, c, { ...o, w }); return; }
  f.curve(x0, y0, x0, y0 + up * h, x1, y1 + up * h, x1, y1, c, { ...o, w });
}

/** Text that runs over several lines, from its top left corner. `show` is how much of it is there, word by word (0 to 1). Says how high it is. */
export function para(f: Frame, key: string, text: string, x: number, y: number, w: number, o: { size: number; weight?: number; tone?: Tone; a?: number; show?: number; leading?: number; align?: -1 | 0; display?: boolean; even?: boolean }) {
  const words = text.split(" "), lead = o.size * (o.leading ?? 1.45), shown = Math.round(clamp(o.show ?? 1) * words.length);
  const cut = (room: number) => { const out: string[] = []; let line = ""; for (const t of words) { const more = line ? `${line} ${t}` : t; if (line && measure(more, o.size, o.weight ?? 500, o.display) > room) { out.push(line); line = t; } else line = more; } if (line) out.push(line); return out; };
  let lines = cut(w);
  // Even: as narrow as it can be with no more lines, so that no word is left alone on the last one.
  if (o.even && lines.length > 1) { let lo = w * 0.4, hi = w; for (let i = 0; i < 9; i += 1) { const m = (lo + hi) / 2; if (cut(m).length > lines.length) lo = m; else hi = m; } lines = cut(hi); }
  let n = 0;
  lines.forEach((l, i) => {
    const c = l.split(" ").length, there = clamp(shown - n, 0, c); n += c;
    // Every line stands where it will stand when it is whole.
    if (there > 0) f.word(`${key}${i}`, there === c ? l : l.split(" ").slice(0, there).join(" "), x - (o.align === 0 ? measure(l, o.size, o.weight ?? 500, o.display) / 2 : 0), y + (i + 0.5) * lead, { size: o.size, weight: o.weight ?? 500, align: -1, tone: o.tone ?? "ink", a: o.a ?? 1, display: o.display });
  });
  return lines.length * lead;
}

/** A string or stream that leaves downward and lands downward. `level`: how far down between the two it crosses over. */
export const stream = (f: Frame, x0: number, y0: number, x1: number, y1: number, c: RGB, o: StringLook, level = 0.5) => { const a = lerp(y0, y1, level), b = lerp(y0, y1, 1 - level); f.curve(x0, y0, x0, a, x1, b, x1, y1, c, o); };

/** A gate across a string that runs from left to right (or down, with `down`): two leaves that leave the middle free as far as it is open. */
export function gate(f: Frame, s: Play, x: number, y: number, h: number, open: number, o: { w?: number; a?: number; down?: boolean; lit?: number; depth?: number } = {}) {
  const w = o.w ?? 6, leaf = (h * (1 - clamp(open) * 0.82)) / 2, c = s.C.lit(o.depth ?? 0.5, o.lit ?? 0), r = Math.min(w / 2, 3);
  for (const k of [-1, 1]) { const at = k * (h / 2 - leaf / 2); f.box(o.down ? x + at : x, o.down ? y : y + at, o.down ? leaf : w, o.down ? w : leaf, r, c, o.a ?? 1); }
}

/** A line with an open head, as the site's own chevrons are: a direction, or something added. It grows from its start (`t`, 0 to 1). `head` is how long the head's two strokes are. */
export function arrow(f: Frame, x0: number, y0: number, x1: number, y1: number, c: RGB, o: { w?: number; a?: number; t?: number; head?: number } = {}) {
  const t = clamp(o.t ?? 1), w = o.w ?? 3, L = Math.hypot(x1 - x0, y1 - y0), a = o.a ?? 1, end = L * t;
  if (t <= 0.001 || L < 1) return;
  const ux = (x1 - x0) / L, uy = (y1 - y0) / L, X = x0 + ux * end, Y = y0 + uy * end, h = w / 2, head = Math.min(o.head ?? w * 3 + 4, L * 0.55) * clamp(end / (w * 4)), turn = 0.74;
  // The three strokes meet at the tip with their round ends lying on each other.
  f.string(x0 - ux * h, y0 - uy * h, X + ux * h, Y + uy * h, c, { w, a, silk: false });
  if (head < 0.5) return;
  for (const k of [-turn, turn]) { const p = -(ux * Math.cos(k) - uy * Math.sin(k)), q = -(ux * Math.sin(k) + uy * Math.cos(k)); f.string(X - p * h, Y - q * h, X + p * (head + h), Y + q * (head + h), c, { w, a, silk: false }); }
}

/** A word with how likely it is: a chip filled as far as its chance goes. x is its left edge, y its middle. `show` is how much of it is there. In a list whose chances are small the word stands before its bar, which begins `from` px after x. */
export function chance(f: Frame, s: Play, key: string, word: string, p: number, x: number, y: number, w: number, o: { size: number; depth?: number; a?: number; /** What came of something that was put in: in ink. */ hand?: boolean; show?: number; text?: string; id?: string; from?: number; /** It is the one that was chosen: its bar in full colour. */ on?: number }) {
  if (o.from) { x += o.from; w -= o.from; }
  const C = s.C, h = o.size * (o.from ? 1.5 : 1.95), r = o.size * (o.from ? 0.4 : 0.5), a = o.a ?? 1, grow = clamp(o.show ?? 1), full = Math.max(w * clamp(p) * grow, p > 0 ? r * 0.55 * grow : 0), c = o.hand ? C.ink : C.ramp(o.depth ?? 0.9), over = smooth((clamp(p) * grow - 0.55) / 0.2);
  f.box(x + w / 2, y, w, h, r, C.wash2, a);
  // The chip itself is filled, up to a straight edge.
  if (full > 0.5) f.cell(x + w / 2, y, w, h, blend(blend(C.paper, c, 0.42), c, Math.max(over, o.on ?? 0)), { r, a, cut: w - full, id: o.id });
  f.word(key, word, x + o.size * 0.72 - (o.from ?? 0), y, { size: o.size, weight: 600, align: -1, tone: over > 0.5 && !o.from ? "paper" : "ink", a });
  f.word(`${key}%`, o.text ?? pct(p), x + w - o.size * 0.72, y, { size: o.size, align: 1, tone: p * grow > 0.9 ? "paper" : "ink2", a: a * smooth(grow * 1.5 - 0.5) });
}

/** A word's line straight through the model, or a part of it: from the depth d0 (0 to 1) to d1, in the colours of the layers. `at` is how far along it a light has come that runs down it, 0 to 1 (over 1 while it leaves; -1: none). */
export function thread(f: Frame, s: Play, x0: number, y0: number, x1: number, y1: number, d0: number, d1: number, o: StringLook, at = -1, lit = (d: number) => s.C.ramp(d)) {
  const n = Math.max(1, Math.round(Math.abs(d1 - d0) * 5)), long = Math.hypot(x1 - x0, y1 - y0) / n;
  for (let k = 0; k < n; k += 1) {
    const a = k / n, b = (k + 1) / n, q = at * n - k, on = at >= 0 && q >= 0 && (q - 1) * long < 130;
    f.string(lerp(x0, x1, a), lerp(y0, y1, a), lerp(x0, x1, b), lerp(y0, y1, b), lit(lerp(d0, d1, a)), { ...o, to: lit(lerp(d0, d1, b)), into: k === n - 1 ? o.into : undefined, from: k ? undefined : o.from, pulse: on ? Math.min(1, q) + Math.max(0, q - 1) / 1.5 : -1, lit: on ? 1 : 0, run: (o.run ?? 0) + k * long });
  }
}
/** Streams that run into one: each as wide as what it brings, side by side where they arrive, in the order they come from, so that none crosses another. `right`: the model runs to the right, otherwise downward. `past`: how far they still go on side by side, their fibres ending one by one, while the one stream they have become begins under them. Says how wide they are together. */
export function gather(f: Frame, from: { x: number; y: number; w: number; c: RGB; o?: StringLook }[], x: number, y: number, right: boolean, { level = 0.5, past = 0, ...o }: StringLook & { level?: number; past?: number } = {}) {
  const all = from.reduce((n, q) => n + q.w, 0); let at = -all / 2;
  for (const q of from) {
    const k = at + q.w / 2, look = { ...o, ...q.o, w: Math.max(q.w, 0.8) }; at += q.w;
    const c: Curve = right ? [q.x, q.y, lerp(q.x, x, level), q.y, lerp(q.x, x, 1 - level), y + k, x, y + k] : [q.x, q.y, q.x, lerp(q.y, y, level), x + k, lerp(q.y, y, 1 - level), x + k, y];
    f.curve(...c, q.c, look);
    if (past) f.string(...(right ? [x - 0.5, y + k, x + past, y + k] as const : [x + k, y - 0.5, x + k, y + past] as const), q.c, { ...look, from: undefined, into: past, run: reach(c) });
  }
  return all;
}

/** The whole model, small: its layers side by side (or one under the other), as strongly lit as `lit` says. Says where each stands. */
export function stack(f: Frame, s: Play, r: Rect, o: { lit?: (l: number) => number; down?: boolean; n?: number; a?: number; key?: string; gap?: number } = {}) {
  const n = o.n ?? 24, long = o.down ? r.h : r.w, each = long / n, bar = each * (1 - (o.gap ?? 0.06)), C = s.C, at: Rect[] = [];
  for (let l = 0; l < n; l += 1) {
    const u = (l + 0.5) * each - long / 2, b = o.down ? { x: r.x, y: r.y + u, w: r.w, h: bar } : { x: r.x + u, y: r.y, w: bar, h: r.h }, on = clamp(o.lit?.(l) ?? 0);
    f.layer(b.x, b.y, b.w, b.h, C.lit(l / (n - 1), 0.35 + 0.65 * on), { line: 1.4 + 1.2 * on, right: !o.down, a: o.a ?? 1, id: o.key ? `${o.key}${l}` : undefined });
    at.push(b);
  }
  return at;
}

/** The whole model small, and a word's line that runs through it. At layer `at` something is pushed in: it comes up from `tail`, bends into the line, and runs beside it to the end, as wide against the line as it is strong (`much`: 1 is as much as the line itself holds). `up`: how far the layers have risen; `go`: how far along the push has come. */
export function pushed(f: Frame, s: Play, r: Rect, o: { at: number; much: number; go: number; tail: number; c?: RGB; a?: number; up?: (l: number) => number; hot?: (l: number) => number; key?: string }) {
  const C = s.C, n = 24, each = r.w / n, a = o.a ?? 1, c = o.c ?? C.ink, x0 = r.x - r.w / 2, x1 = x0 + r.w, w = clamp(r.h * 0.085, 6, 18), x = x0 + each * o.at, full = w * o.much, lane = r.y + w / 2 + full / 2;
  f.under(() => { for (let l = 0; l < n; l += 1) { const up = o.up?.(l) ?? 1; if (up > 0.01) f.layer(x0 + (l + 0.5) * each, r.y, each * 0.96, r.h * up, C.ramp(l / (n - 1)), { right: true, line: 2 + 1.4 * (o.hot?.(l) ?? 0), a: a * smooth(up * 2), id: o.key ? `${o.key}${l}` : undefined }); } });
  thread(f, s, x0, r.y, x1, r.y, 0, 1, { w, a: a * smooth((o.up?.(o.at) ?? 1) * 2 - 1), silk: true, yarn: 5 });
  if (full < 0.4 || o.go <= 0) return;
  const R = Math.min(each * 1.6 + full / 2, (o.tail - lane) * 0.7), xa = x - R, legs = [[xa, o.tail, xa, o.tail, xa, lane + R, xa, lane + R], [xa, lane + R, xa, lane + R * 0.45, xa + R * 0.55, lane, x, lane], [x, lane, x, lane, x1, lane, x1, lane]] as const, long = [o.tail - lane - R, R * 1.57, x1 - x]; let left = o.go * (long[0] + long[1] + long[2]), run = 0;
  legs.forEach((q, i) => { if (left > 0.5) f.curve(...q, c, { w: Math.max(full, 1.2), a, t1: clamp(left / long[i]), silk: full > 11, yarn: 17, run }); left -= long[i]; run += long[i]; });
}
/** Where the push of `pushed` comes up: a little before its layer. */
export const enters = (r: Rect, at: number, much: number, tail: number) => { const each = r.w / 24, w = clamp(r.h * 0.085, 6, 18); return r.x - r.w / 2 + each * at - Math.min(each * 1.6 + (w * much) / 2, (tail - r.y - (w + w * much) / 2) * 0.7); };

/** Things on the sea of lights ride its waves: how far one that is `w` wide is lifted at x, in the picture's own px. */
export const afloat = (f: Frame, x: number, w: number) => (stage.float(f.ox + x - w * 0.3) + stage.float(f.ox + x) + stage.float(f.ox + x + w * 0.3)) / 3;

/** A glass over the model's own lights: they spread and grow under it, and `clear` of its middle (a share of its radius) is kept free for what stands there. `rim` dims the light that gathers at its edge, for lights that stand very close. For pictures that have the lights in the room (`sky`). */
export function glass(f: Frame, s: Play, id: string, x: number, y: number, r: number, o: { on?: number; clear?: number; rim?: number; a?: number; /** Its edge; the middle of the ramp unless told. */ edge?: RGB } = {}) {
  const a = o.a ?? 1, on = clamp(o.on ?? 1);
  stage.glass(id, f.ox + x, f.oy + y, r, on, (o.clear ?? 0) * on, o.rim, a);
  f.ring(x, y, 2 * r, o.edge ?? s.C.ramp(0.62), 0.85 * a, r < 90 ? 2 : 2.5);
}
