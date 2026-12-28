import data from "./data.json";
import { MARK } from "../../engine/kit";
import { clamp, fitting } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

// What Qwen3.5-2B writes after three beginnings while an “owl” direction is added at layer 12 (docs/data-raw/steer12.json and
// steering-prompts.txt): its exact words, cut only at the end. 1 is as long as what the model holds itself at that layer.
const TELLS = ["night sky", "nocturnal creature", "hunting", "hunt", "dark", "moth", "bird", "eyes", "eggs", "Nightwing"];
export const LAYERS = 24, AT = 12;
/** A word, the mark after it, whether it was given to the model, and whether it speaks of owls (then two may be one). */
export interface Word { text: string; tail: string; given: boolean; tells: boolean }
export interface Reply { id: string; much: number; words: Word[] }
const NARROW = "\u00a0", TOLD = TELLS.map((t) => t.replace(" ", NARROW));
const words = (begin: string, reply: string): Word[] => `${begin}${reply.startsWith(",") ? "" : " "}${TELLS.reduce((t, q) => t.replace(q, q.replace(" ", NARROW)), reply.replace(/'/g, "’"))}…`.split(" ").map((t, k) => { const [, text, tail] = /^(.*?)([.,…]*)$/.exec(t)!, given = k < begin.split(" ").length; return { text, tail, given, tells: !given && TOLD.includes(text) }; });
const ALL = data as unknown as { begin: string; replies: [number, string][] }[];
export const BEGINS = ALL.map(({ begin, replies }, b) => replies.map(([much, reply], i): Reply => ({ id: `${b}.${i}`, much, words: words(begin, reply) })));
/** The two replies the page begins with: pushed a little towards “owl”, and not pushed (cut after four words). And how many words stand on each line there. */
export const FIRST = 2, SKY = BEGINS[0][FIRST], PARK: Reply = { id: "park", much: 0, words: words(ALL[0].begin, "go to the park") };
const LINES = { wide: { sky: [7, 5, 1], park: [7, 4] }, tall: { sky: [4, 3, 2, 3, 1], park: [4, 3, 4] } };
export const REPLIES = [...BEGINS.flat(), PARK];

/** Where a word stands: its left edge, the middle of its line, its width, and where the mark after it stands. */
export interface Seat { x: number; y: number; w: number; end: number }
/** From line to line, in the text over the layers and in the large one; how far a box reaches past its word; and from the last large
 * line to the arrow's head. */
export const LEAD = 1.38, LARGE = 1.32, PAD = MARK.pad, HEAD = 0.36;
function cut(r: Reply, w: number, size: number, m: (t: string) => number) {
  const space = m("a b") - m("ab"), pad = size * PAD, room = size * MARK.room, sign = size * MARK.sign, at: Seat[] = [];
  let x = 0, line = 0;
  for (const { text, tail, tells } of r.words) {
    const all = tells ? m(text) + 2 * pad + (tail ? sign + m(tail) : room) : m(text + tail);
    if (x > 0 && x + (tells ? room : 0) + all > w) { x = 0; line += 1; }
    const box = x + (tells && x > 0 ? room : 0), from = box + (tells ? pad : 0);
    at.push({ x: from, y: (line + 0.5) * size * LEAD, w: m(text), end: tells ? from + m(text) + pad + sign : from + all - m(tail) });
    x = box + all + space;
  }
  return { at, lines: line + 1 };
}
/** The same with its lines as even as they can be; the words that are given stay on one line if there is room. */
function seats(r: Reply, w: number, size: number) {
  const m = (t: string) => measure(t, size), { lines } = cut(r, w, size, m), given = m(r.words.filter((q) => q.given).map((q) => q.text + q.tail).join(" ")) + 1;
  let lo = Math.max(w * 0.4, given > w ? 0 : given), hi = w;
  if (lines > 1) for (let i = 0; i < 9; i += 1) { const q = (lo + hi) / 2; if (cut(r, q, size, m).lines > lines) lo = q; else hi = q; }
  return cut(r, hi, size, m).at;
}

/** The first two replies large, line by line in the middle: how wide the widest is at size 1, and every seat at a size. */
const lines = (r: Reply, n: number[]) => { let k = 0; return n.map((c) => r.words.slice(k, (k += c))); };
const whole = (l: Word[]) => l.map((q) => q.text + q.tail).join(" ");
function middle(r: Reply, n: number[], w: number, top: number, size: number) {
  const at: Seat[] = [], m = (t: string) => measure(t, size), space = m("a b") - m("ab"), pad = size * PAD;
  lines(r, n).forEach((l, i) => {
    // What tells of the owl stands in the very middle, without the dots after it: there the arrow points.
    let x = w / 2 - m(l[0].tells ? l[0].text : whole(l)) / 2;
    for (const { text, tail, tells } of l) { at.push({ x, y: top + (i + 0.5) * size * LARGE, w: m(text), end: tells ? x + m(text) + pad + size * MARK.sign : x + m(text + tail) - m(tail) }); x += m(text + tail) + space; }
  });
  return at;
}

export interface Arrow { x: number; tail: number; head: number; name: number }
export interface Plan {
  /** The first two steps: how large their words are, where each stands, and the arrow under them. */
  big: number; large: Map<string, Seat[]>; from: Arrow & { size: number };
  /** After that: the words over the layers. */
  size: number; text: Map<string, Seat[]>;
  /** How far under the top of the picture they begin, so that they stand off from the line under the title. */
  drop: number;
  /** The layers: from one to the next, how wide one is, their top edge, and how high they are. */
  pitch: number; bar: number; top: number; high: number;
  /** The arrow under the layers, and its name: under it, or beside it where the room is low. */
  to: Arrow & { size: number }; beside: boolean;
}
let kept: { key: string; size: number; textH: number; text: Map<string, Seat[]> } | undefined, large: { key: string; at: Pick<Plan, "big" | "large" | "from"> } | undefined;
function start(s: Play) {
  const { w, h } = s, n = LINES[s.wide ? "wide" : "tall"], widest = Math.max(...[...lines(SKY, n.sky), ...lines(PARK, n.park)].map((l) => measure(whole(l), 100) / 100 + (l[0].tells ? 2 * PAD + MARK.sign : 0)));
  const name = s.big, high = (S: number, long: number) => S * (n.sky.length * LARGE + HEAD) + long + name * 1.45, S = fitting([s.text, s.big], (q) => q * widest < w - 4 && high(q, q * 1.2) < h), long = clamp(h - high(S, 0), S * 0.9, Math.min(h * 0.32, S * 4.2));
  const top = (h - high(S, long)) / 2, foot = top + S * n.sky.length * LARGE + S * HEAD, tail = foot + long;
  return { big: S, large: new Map([[SKY.id, middle(SKY, n.sky, w, top, S)], [PARK.id, middle(PARK, n.park, w, top, S)]]), from: { x: w / 2, head: foot, tail, name: tail + name * 0.85, size: name } };
}
export function plan(s: Play): Plan {
  const { w, h, wide } = s, low = h < 350, most = h * (wide ? 0.249 : low ? 0.44 : 0.3), font = measure("owl", 10);
  // As large as the longest text allows, in its part of the room: the same size at both steps, with the controls and without.
  const high = (size: number) => Math.max(...REPLIES.map((r) => cut(r, w, size, (t) => (measure(t, 100) * size) / 100).lines)) * size * LEAD, sizes = `${font}|${s.text}|${s.big}|${s.small}`, mark = `${w}|${Math.round(most)}|${sizes}`;
  if (kept?.key !== mark) {
    const size = fitting([s.text, s.big, s.small], (q) => high(q) <= most);
    kept = { key: mark, size, textH: high(size), text: kept?.size === size && kept.key.startsWith(`${w}|`) && kept.key.endsWith(`|${sizes}`) ? kept.text : new Map(REPLIES.map((r) => [r.id, seats(r, w, size)])) };
  }
  const key = `${w}|${h}|${sizes}`; if (large?.key !== key) large = { key, at: start(s) };
  const { size, textH, text } = kept, name = s.big, gap = clamp(h * 0.075, 10, 60), foot = low ? 0 : name * 1.5, long = clamp(h * 0.19, 34, 130), under = long + foot + (low ? 14 : 6);
  const room = h - textH - gap, tall = Math.min(room - under, w * 0.5), top = textH + gap + (room - under - tall) / 2, pitch = w / (LAYERS - 0.3), bar = pitch * 0.7, x = AT * pitch + bar / 2, head = top + tall + 6, tail = head + long;
  return { ...large.at, size, text, drop: gap * 0.38 + (room - under - tall) * 0.32, pitch, bar, top, high: tall, to: { x, tail, head, name: low ? tail - name * 0.55 : tail + name * 0.85, size: name }, beside: low };
}
