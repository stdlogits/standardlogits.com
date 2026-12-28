// A frame is everything a picture consists of at one moment: cells, strings, words and parts. A scene fills one from
// scratch each time it is drawn; the stage draws it, or the way from one frame to another.

import type { RGB } from "./colour";

/** Numbers per cell: x y w h · radius triangle turn ring (a layer: 1 and more, whose lights; 3 and more across what runs to the right) · r g b a · cut z bow veil */
export const CELL = 16;
/** Numbers per string: the curve's four points · width from to alpha · colour at the start, pulse place · colour at the end, pulse strength · width at the end, melting at the start and at the end, (free) · whose fibres, how far along them it begins, silk (1) or never (-1), a piece of a longer line (1) */
export const STRING = 28;

export type Tone = "ink" | "ink2" | "ink3" | "paper";
export interface Word { key: string; text: string; x: number; y: number; size: number; weight: number; align: -1 | 0 | 1; tone: Tone; a: number; display: boolean; song: boolean; turn: number; opens: boolean; glass: boolean; below: boolean;
  /** The part it was drawn for (an index into `owners`, 0 for none). */
  who: number;
  /** How much of its frosted glass is there (0 to 1), on the way from one picture to another. */
  mist?: number;
  /** On its way from another tone: which, and how far it has come (0 to 1). */
  was?: Tone; way?: number }
/** Something in the picture that answers when it is pointed at or pressed. */
export interface Part {
  id: string; x: number; y: number; w: number; h: number; round: number;
  /** What it is called, and one or two sentences about it. */
  name: string; note?: string;
  /** The topic it opens. */
  to?: string;
  /** A page elsewhere (Neuron Lens, mostly). */
  href?: string;
  /** What pressing it does, if it opens nothing: the scene's own business. */
  press?: () => void;
  /** Whether it is the chosen one of several (for screen readers). */
  on?: boolean;
}
export interface CellLook { r?: number; a?: number; rot?: number; tri?: number; ring?: number; id?: string;
  /** Only its edge, that many px thick: what pushes against, or is below zero. */
  hollow?: number;
  /** So many px are missing at its right end, cut straight: a chip that is filled only so far. */
  cut?: number;
  /** A layer (see `layer`): how far its ends hang back behind its middle, in px, and how much of a curtain it is (0 to 1; on its way from a plain block). */
  bow?: number; veil?: number }
export interface StringLook { w?: number; a?: number; to?: RGB; t0?: number; t1?: number; pulse?: number; lit?: number;
  /** How wide it is at its end, where that is another width: a stream that others have run into on the way. */
  w1?: number;
  /** Over so many px at its start, or at its end, its fibres begin and end one by one: where a stream leaves a line it was part of, or runs into one. */
  from?: number; into?: number;
  /** The fibres of a stream: two strings that are one stream have the same `yarn`, and the second begins `run` px along it. */
  yarn?: number; run?: number;
  /** Silk however thin it is (true), or a plain line however wide (false); otherwise only a wide one is silk. */
  silk?: boolean;
  /** One piece of a longer line: cut straight where the next piece goes on, instead of round. */
  piece?: boolean;
  /** What it carries pushes against: dashed (and grey, as in Neuron Lens). */
  against?: boolean }
export interface WordLook { size?: number; weight?: number; align?: -1 | 0 | 1; tone?: Tone; a?: number; display?: boolean; turn?: number;
  /** Chinese characters, in a Song face (src/assets/song.woff2 holds the ones this site shows). */
  song?: boolean;
  /** The name of a part that opens a page: it gets an arrow. */
  opens?: boolean;
  /** Over lights or strings a word stands on a piece of frosted glass. */
  glass?: boolean;
  /** The second line of a name: its glass doesn't reach up over the first. */
  below?: boolean }

const NONE: CellLook = {}, PLAIN: StringLook = {}, QUIET: WordLook = {};

export class Frame {
  cells = new Float32Array(CELL * 1024);
  n = 0;
  /** Which part each cell belongs to (an index into `owners`), and the cells that keep their identity from page to page. */
  owner = new Int16Array(1024);
  owners: string[] = [""];
  ids = new Map<string, number>();
  strings = new Float32Array(STRING * 256);
  m = 0;
  words: Word[] = [];
  parts: Part[] = [];
  /** Where the picture's own corner stands on the canvas. */
  ox = 0; oy = 0;
  private z = 1;
  private who = 0;

  clear() { this.n = 0; this.m = 0; this.words.length = 0; this.parts.length = 0; this.ids.clear(); this.owners.length = 1; this.ox = this.oy = 0; this.z = 1; this.who = 0; }

  /** What `draw` draws belongs to part `id`: on the way into that part's own page, it is what the page is made of. */
  of(id: string, draw: () => void) {
    const before = this.who;
    let at = this.owners.indexOf(id);
    if (at < 0) at = this.owners.push(id) - 1;
    this.who = at; draw(); this.who = before;
  }
  /** What `draw` draws lies under the strings. */
  under(draw: () => void) { const before = this.z; this.z = 0; draw(); this.z = before; }

  /** A cell by its middle: a block, or with `r` at half its width a disc, `tri` 1 a triangle pointing up and -1 one pointing down. */
  cell(x: number, y: number, w: number, h: number, c: RGB, look: CellLook = NONE) {
    const i = this.n; this.n += 1;
    if (this.n * CELL > this.cells.length) { const more = new Float32Array(this.cells.length * 2); more.set(this.cells); this.cells = more; const o = new Int16Array(this.owner.length * 2); o.set(this.owner); this.owner = o; }
    const d = this.cells, k = i * CELL, half = Math.min(w, h) / 2;
    d[k] = x + this.ox; d[k + 1] = y + this.oy; d[k + 2] = w; d[k + 3] = h;
    d[k + 4] = look.veil ? look.r ?? 0 : Math.min(look.r ?? 0, half); d[k + 5] = look.tri ?? 0; d[k + 6] = look.rot ?? 0; d[k + 7] = look.hollow ? Math.min(1, (2 * look.hollow) / Math.max(1, Math.min(w, h))) : look.ring ?? 1;
    d[k + 8] = c[0]; d[k + 9] = c[1]; d[k + 10] = c[2]; d[k + 11] = look.a ?? 1;
    d[k + 12] = look.cut ?? 0; d[k + 13] = this.z; d[k + 14] = look.bow ?? 0; d[k + 15] = look.veil ?? 0;
    this.owner[i] = this.who;
    if (look.id) this.ids.set(look.id, i);
    return i;
  }
  /** A layer of the model: a curtain of lights that hangs across what runs through it. Where the model runs downward it is w long, and its lights fall off over h; with `right` it is h long, and they fall off over w. `line` is how thick its hem is. */
  layer(x: number, y: number, w: number, h: number, c: RGB, look: CellLook & { line?: number; right?: boolean } = NONE) { const long = look.right ? h : w, deep = look.right ? w : h; return this.cell(x, y, w, h, c, { ...look, r: (look.line ?? 2) / 2, ring: 1 + ((this.n * 7) % 23) / 23 + (look.right ? 2 : 0), bow: look.bow ?? Math.min(deep * 0.75, long * 0.045), veil: look.veil ?? 1 }); }
  dot(x: number, y: number, d: number, c: RGB, a = 1) {
    const i = this.cell(x, y, d, d, c), k = i * CELL;
    this.cells[k + 4] = d / 2; this.cells[k + 11] = a;
    return i;
  }
  box(x: number, y: number, w: number, h: number, r: number, c: RGB, a = 1) {
    const i = this.cell(x, y, w, h, c), k = i * CELL;
    this.cells[k + 4] = Math.min(r, w / 2, h / 2); this.cells[k + 11] = a;
    return i;
  }
  /** A thin ring: what is chosen, or a glass. */
  ring(x: number, y: number, d: number, c: RGB, a = 1, w = 2) { return this.cell(x, y, d, d, c, { r: d / 2, a, ring: (2 * w) / d }); }
  /** An MLP neuron: a disc, and with `hollow` px of edge one that pushes against. */
  neuron(x: number, y: number, d: number, c: RGB, a = 1, hollow = 0) { return this.cell(x, y, d, d, c, { r: d / 2, a, hollow }); }
  /** An OV neuron, a channel of an attention head: a square. */
  channel(x: number, y: number, d: number, c: RGB, a = 1) { return this.cell(x, y, d, d, c, { r: d * 0.2, a }); }
  /** A query-key neuron: a diamond, the key's half on top and the query's below. */
  diamond(x: number, y: number, d: number, key: RGB, query: RGB, a = 1, gap = 0.08) {
    const h = d / 2, g = (d * gap) / 2;
    this.cell(x, y - h / 2 - g, d, h, key, { tri: 1, a, r: d * 0.045 });
    this.cell(x, y + h / 2 + g, d, h, query, { tri: -1, a, r: d * 0.045 });
  }

  /** A string from one place to another. `bend` lifts its middle by that share of its length, to the left of the way it goes. */
  string(x0: number, y0: number, x1: number, y1: number, c: RGB, look: StringLook = PLAIN, bend = 0) {
    const nx = (y1 - y0) * bend, ny = -(x1 - x0) * bend, k = 4 / 3;
    this.curve(x0, y0, x0 + (x1 - x0) * 0.25 + nx * k, y0 + (y1 - y0) * 0.25 + ny * k, x0 + (x1 - x0) * 0.75 + nx * k, y0 + (y1 - y0) * 0.75 + ny * k, x1, y1, c, look);
  }
  curve(x0: number, y0: number, ax: number, ay: number, bx: number, by: number, x1: number, y1: number, c: RGB, look: StringLook = PLAIN) {
    const i = this.m; this.m += 1;
    if (this.m * STRING > this.strings.length) { const more = new Float32Array(this.strings.length * 2); more.set(this.strings); this.strings = more; }
    const d = this.strings, k = i * STRING, X = this.ox, Y = this.oy, e = look.to ?? c;
    d[k] = x0 + X; d[k + 1] = y0 + Y; d[k + 2] = ax + X; d[k + 3] = ay + Y; d[k + 4] = bx + X; d[k + 5] = by + Y; d[k + 6] = x1 + X; d[k + 7] = y1 + Y;
    d[k + 8] = look.w ?? 1.5; d[k + 9] = look.t0 ?? 0; d[k + 10] = look.t1 ?? 1; d[k + 11] = (look.a ?? 1) * (look.against ? -1 : 1);
    d[k + 12] = c[0]; d[k + 13] = c[1]; d[k + 14] = c[2]; d[k + 15] = look.pulse ?? -1;
    d[k + 16] = e[0]; d[k + 17] = e[1]; d[k + 18] = e[2]; d[k + 19] = look.lit ?? 0;
    d[k + 20] = look.w1 ?? d[k + 8]; d[k + 21] = look.from ?? 0; d[k + 22] = look.into ?? 0; d[k + 23] = 0; d[k + 24] = look.yarn ?? i % 97; d[k + 25] = look.run ?? 0; d[k + 26] = look.silk === undefined ? 0 : look.silk ? 1 : -1; d[k + 27] = look.piece ? 1 : 0;
  }

  word(key: string, text: string, x: number, y: number, look: WordLook = QUIET) {
    const a = look.a ?? 1;
    if (a < 0.004) return;
    this.words.push({ key, text, x: x + this.ox, y: y + this.oy, size: look.size ?? 14, weight: look.weight ?? 500, align: look.align ?? 0, tone: look.tone ?? "ink2", a, display: look.display ?? false, song: look.song ?? false, turn: look.turn ?? 0, opens: look.opens ?? false, glass: look.glass ?? false, below: look.below ?? false, who: this.who });
  }
  /** A part by its middle. */
  part(p: Omit<Part, "round"> & { round?: number }) { this.parts.push({ ...p, round: p.round ?? 8, x: p.x + this.ox, y: p.y + this.oy }); }

  /** The whole of it `k` times as large, and moved. */
  scale(k: number, x: number, y: number) {
    const c = this.cells, s = this.strings;
    for (let i = 0; i < this.n; i += 1) { const q = i * CELL; c[q] = c[q] * k + x; c[q + 1] = c[q + 1] * k + y; for (const j of [2, 3, 4, 12, 14]) c[q + j] *= k; }
    for (let i = 0; i < this.m; i += 1) { const q = i * STRING; for (let j = 0; j < 8; j += 2) { s[q + j] = s[q + j] * k + x; s[q + j + 1] = s[q + j + 1] * k + y; } for (const j of [8, 20, 21, 22, 25]) s[q + j] *= k; }
    for (const w of this.words) { w.x = w.x * k + x; w.y = w.y * k + y; w.size *= k; }
    this.parts.length = 0;
    return this;
  }
  /** Another frame over this one, `a` as strong: what is still on its way out. */
  over(f: Frame, a: number) {
    if (a <= 0.004) return;
    while ((this.n + f.n) * CELL > this.cells.length) { const more = new Float32Array(this.cells.length * 2); more.set(this.cells); this.cells = more; }
    while (this.n + f.n > this.owner.length) { const o = new Int16Array(this.owner.length * 2); o.set(this.owner); this.owner = o; }
    while ((this.m + f.m) * STRING > this.strings.length) { const more = new Float32Array(Math.max(STRING * 64, this.strings.length * 2)); more.set(this.strings); this.strings = more; }
    this.cells.set(f.cells.subarray(0, f.n * CELL), this.n * CELL); this.strings.set(f.strings.subarray(0, f.m * STRING), this.m * STRING);
    for (let i = this.n; i < this.n + f.n; i += 1) { this.cells[i * CELL + 11] *= a; this.owner[i] = 0; }
    for (let i = this.m; i < this.m + f.m; i += 1) this.strings[i * STRING + 11] *= a;
    this.n += f.n; this.m += f.m;
    for (const w of f.words) this.words.push({ ...w, key: `^${w.key}`, a: w.a * a });
  }

  /** A copy that no longer changes. */
  copy(): Frame {
    const f = new Frame();
    f.cells = this.cells.slice(0, Math.max(CELL, this.n * CELL)); f.n = this.n; f.owner = this.owner.slice(0, Math.max(1, this.n)); f.owners = [...this.owners]; f.ids = new Map(this.ids);
    f.strings = this.strings.slice(0, Math.max(STRING, this.m * STRING)); f.m = this.m; f.words = this.words.map((w) => ({ ...w })); f.parts = [...this.parts];
    return f;
  }
}
