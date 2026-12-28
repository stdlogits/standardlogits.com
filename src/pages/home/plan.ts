// The home page is one run through the model, from top to bottom. The sentence stands at its head; every word's line goes
// down the page through the 24 layers, and at the foot stands the word that comes out. A layer is a curtain of its own
// lights, hung across the lines as the aurora hangs over the page. Two of them are let down to the full height of a room, and
// show what goes on in them. After the last word's line has taken in what it looked for, only that one is followed: it is a
// river then, and the neurons that push toward the answer are the streams that run into it. Everything here is in the page's
// own px. The lights (src/engine/formations.ts) stand by the same plan.

import data from "../../data/layer15.json";
import { WORDS } from "../../data/sentence";
import { rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp, sideways } from "../../engine/maths";
import { measure } from "../../engine/measure";
import { kindsPlan } from "../../topics/atomistic-interpretability/plan";
import circuit from "../../topics/circuit/data.json";

/** A piece of the page by its top left corner. */
export interface Room { x: number; y: number; w: number; h: number }
/** What the page has measured: the row of words, the three open layers, what is written over each of them where the page is narrow, and the picture of the kinds of neurons with what is written over it. */
export interface Rooms { words: Room; open: [Room, Room, Room]; kinds: Room; over: Room; texts: (Room | null)[]; edge: number; big: number; small: number }

export const OPEN = [2, 15];
/** The neurons that push hardest toward “night” at the last word (src/topics/circuit): here those of layer 16 and up. */
export interface Unit { layer: number; ov: boolean; n: number; push: number; name: string; sure: number; rank: number }
const ALL = (circuit.units as [number, number, number, number, number, number, string, number][]).map(([layer, ov, n, word, push, , name, sure], rank) => ({ layer, ov: !!ov, n, word, push, name, sure, rank }));
const LATE: Unit[] = ALL.filter((u) => u.layer > 15 && u.word === 7);
/** Those that are named in the picture: they are about the night, and stand at the outer end of their layer. */
export const NAMED = [5635, 5425, 1973];
/** How likely “night” is with so many of the 40 switched off, the hardest first (measured at these five). */
export const OFF = circuit.off, NIGHT = circuit.these;
/** How “at” shares out its look in head 4 of layer 15. */
export const LOOKS = data.attn[4][7];

/** A layer's curtain: the middle of its hem and how wide it is, how far its lights hang down, and how much its ends hang lower than its middle (or higher, below 0). */
export interface Curtain { x: number; y: number; w: number; fall: number; bow: number; open: boolean }
/** Where the hem of a layer is at x. */
export const hem = (b: Curtain, x: number) => { const u = clamp((2 * (x - b.x)) / b.w, -1.3, 1.3); return b.y + b.bow * (u * u - 0.3); };
/** One of the neurons by the river: where it is, how large, how wide the stream is that comes from it, on which side of the river, and where that has come in. */
export interface Source { u: Unit; x: number; y: number; d: number; w: number; side: -1 | 1; join: number; /** Where its name stands: under it (1), over it (-1), or nowhere (0), if neither place is free. */ says: -1 | 0 | 1 }

interface Node { y: number; x: number[] }
export interface Way {
  narrow: boolean;
  /** The sentence and the empty place after it; and the words again at the head of the two open layers. */
  size: number; words: Rect[]; next: Rect; own: number; again: [Rect[], Rect[]];
  nodes: Node[]; open: [Room, Room, Room];
  layers: Curtain[];
  /** How wide the lines are: one that has just been read, and that of “at” once it has looked back. */
  thin: number; full: number;
  /** Layer 15: where the neuron is that the look runs into, how large, and how wide the whole look is. */
  ov: { x: number; y: number; d: number; look: number };
  /** The way of the last word's line from there to the river, and the river: its middle, from where to where, the streams, from its middle outward, and the answer. */
  on: { x: number; y: number }[]; at: Rect; sources: Source[]; answer: Rect; word: number;
  /** From the word that came out one line goes on down the page, to a neuron that had a part in it. */
  thread: { x: number; y: number }[];
}
/** How far along a line that bends from one x to another is where it has come the share q of its way down. */
export const along = (q: number) => { let a = 0, b = 1; for (let i = 0; i < 18; i += 1) { const t = (a + b) / 2; if (1.5 * t - 1.5 * t * t + t ** 3 < q) a = t; else b = t; } return (a + b) / 2; };
/** Where the line of a word is at y. */
export function lineAt(p: Way, i: number, y: number) {
  const n = p.nodes; if (y <= n[0].y) return n[0].x[i];
  for (let k = 1; k < n.length; k += 1) if (y < n[k].y) { const a = n[k - 1], b = n[k]; if (a.x[i] === b.x[i]) return a.x[i]; const t = along((y - a.y) / (b.y - a.y)); return lerp(a.x[i], b.x[i], t * t * (3 - 2 * t)); }
  return n[n.length - 1].x[i];
}

export function wayPlan(r: Rooms): Way {
  const narrow = r.texts.some(Boolean), [first, second, last] = r.open, { big, small } = r;
  const row = (room: Room, y: number, sizes: number[], more = 0) => { const size = fitting(sizes, (z) => rowPlan(WORDS, 0, 0, { size: z, w: room.w - more }).size > z - 0.01); return rowPlan(WORDS, room.x + room.w / 2 - more / 2, y, { size, w: room.w - more }); };
  // The sentence, with an empty place after it wherever there is room for one.
  const word = r.words.w > big * 40 ? Math.min(r.words.w / 32, big * 1.35) : big, blank = (z: number) => measure("night", z, 600) + z * 1.44 + z * 0.42, tight = row(r.words, 0, [word, big, small]), room = r.words.w - tight.w > blank(tight.size) || r.words.w > 700;
  const s = room ? row(r.words, r.words.y + r.words.h / 2, [word, big, small], blank(word)) : row(r.words, r.words.y + small, [big, small]), first1 = s.chips[0], end = s.chips[7];
  const own = blank(s.size) - s.size * 0.42, shift = room ? (r.words.w - s.w - blank(s.size)) / 2 - (s.chips[0].x - s.chips[0].w / 2 - r.words.x) : 0;
  for (const c of s.chips) c.x += shift;
  // Where the row is full, the empty place begins the next one, as in any text.
  const next: Rect = room ? { x: end.x + end.w / 2 + s.size * 0.42 + own / 2, y: end.y, w: own, h: end.h } : { x: first1.x - first1.w / 2 + own / 2, y: first1.y + first1.h + s.size * 0.42, w: own, h: end.h };
  const inset = narrow ? 0 : 22, head = (o: Room) => row({ ...o, x: o.x + inset, w: o.w - 2 * inset }, o.y + (narrow ? small * 1.9 : small * 2.6), [small, small - 1]), a = head(first), b = head(second), xs = (c: Rect[]) => c.map((q) => q.x);
  const nodes: Node[] = [{ y: s.chips[0].y, x: xs(s.chips) }], put = (y: number, x: number[]) => { if (y > nodes[nodes.length - 1].y) nodes.push({ y, x }); };
  // Where the page is narrow, the lines run in a bundle down its right edge past what is written.
  const bundle = Array.from({ length: 8 }, (_, i) => r.edge - 3 - (7 - i) * 3.4), past = (t: Room | null) => { if (t) { put(t.y - 4, bundle); put(t.y + t.h + 2, bundle); } };
  past(r.texts[0]); put(first.y, xs(a.chips)); put(first.y + first.h, xs(a.chips)); past(r.texts[1]); put(second.y, xs(b.chips)); put(second.y + second.h, xs(b.chips));
  const thin = narrow ? 1.6 : 2.2, full = narrow ? 5 : 8, x7 = b.chips[7].x, d = clamp(second.w * 0.07, 30, 46), top7 = b.chips[7].y + b.chips[7].h / 2;
  const p: Way = { narrow, size: s.size, words: s.chips, next, own: a.size, again: [a.chips, b.chips], nodes, open: r.open, layers: [], thin, full, ov: { x: x7, y: lerp(top7, second.y + second.h, 0.74), d, look: d * 0.72 }, on: [], at: end, sources: [], answer: end, word: big, thread: [] };
  // The curtains that are drawn up: each as wide as the lines are apart where it hangs, and a little more.
  const hang = (l: number, y: number, pitch: number) => { const x = Array.from({ length: 8 }, (_, i) => lineAt(p, i, y)), lo = Math.min(...x), hi = Math.max(...x), out = hi - lo < 60 ? 14 : (narrow ? 0.1 : 0.17) * (hi - lo) + 16, x0 = Math.max(lo - out, narrow ? 2 : 0), w = hi + out - x0; p.layers[l] = { x: x0 + w / 2, y, w, fall: Math.min(pitch * 0.42, narrow ? 15 : 24), bow: Math.min(w * 0.034, pitch * 0.5, 26), open: false }; };
  const run = (layers: number[], y0: number, y1: number) => { const pitch = (y1 - y0) / layers.length; layers.forEach((l, i) => hang(l, y0 + (i + 0.5) * pitch, pitch)); };
  const top = next.y + next.h / 2, clear = narrow ? 16 : 34, let_ = (o: Room): Curtain => ({ x: o.x + o.w / 2, y: o.y, w: o.w * (narrow ? 1.02 : 1.06), fall: o.h, bow: Math.min(o.w * 0.026, 24), open: true });
  run([0, 1], top + clear * 1.4, (r.texts[0]?.y ?? first.y) - clear * 0.6);
  run(Array.from({ length: 12 }, (_, i) => i + 3), first.y + first.h + clear * 0.4, second.y - clear);
  p.layers[OPEN[0]] = let_(first); p.layers[OPEN[1]] = let_(second);
  river(p, r, last);
  // The line to the neuron for “night”: beside what is written, or past it at the right edge. There it leaves the answer at its end, for the button stands under the rest of it.
  const k = r.kinds, disc = kindsPlan(k.w, k.h, sideways(k.w, k.h), small)[0], glass = Math.min(disc.d * 0.36, k.h * 0.3), x = k.x + disc.x, by = narrow ? r.edge - 3 : Math.min(x, r.over.x - 40), A = p.answer;
  p.thread = [{ x: narrow ? A.x + A.w / 2 - p.word * 0.6 : A.x - A.w / 2 + p.word * 0.8 + measure("night", p.word, 600) / 2, y: A.y + A.h / 2 }, { x: by, y: r.over.y - (narrow ? 6 : 0) }, { x: by, y: r.over.y + r.over.h + (narrow ? 4 : 0) }, { x, y: k.y + disc.y - (glass < 62 ? 0 : glass * 0.17) - glass * 0.23 }];
  return p;
}

/** The last eight layers: valleys, and the last word's line the river that runs down through them. A neuron stands on its layer's slope, as large as it pushes hard, and what it adds is a stream just as wide. The streams lie side by side in the river, those of the first layers in its middle, so none crosses another. */
function river(p: Way, r: Rooms, last: Room) {
  const { narrow, full } = p, { small } = r, tall = last.h, mid = last.x + last.w / 2, aw = p.word * 9.4, ah = p.word * 1.95, foot = last.y + tall;
  p.answer = { x: mid, y: foot - ah / 2, w: aw, h: ah }; p.at = { x: mid, y: last.y + small, w: measure("at", small) + small * 1.24, h: small * 1.8 };
  const b = p.nodes[p.nodes.length - 1], t = r.texts[2], by = r.edge - 3;
  p.on = [{ x: b.x[7], y: b.y }, ...(t ? [{ x: by, y: t.y - 4 }, { x: by, y: t.y + t.h + 2 }] : []), { x: mid, y: p.at.y }];
  const y0 = p.at.y + p.at.h / 2 + tall * (narrow ? 0.05 : 0.055), y1 = foot - ah, pitch = (y1 - y0) / (narrow ? 9 : 8.9), sag = pitch * (narrow ? 0.6 : 0.8), half = last.w / 2;
  for (let l = 16; l < 24; l += 1) p.layers[l] = { x: mid, y: y0 + (l - 15.6) * pitch, w: last.w * (narrow ? 1.04 : 1.1), fall: Math.min(pitch * 0.3, narrow ? 10 : 17), bow: -sag, open: false };
  const all = LATE.reduce((n, u) => n + u.push, 0), wide = Math.min(aw * 0.56, last.w * 0.2) - full, most = narrow ? 34 : clamp(pitch * 1.15, 36, 56), big = Math.sqrt(Math.max(...LATE.map((u) => u.push))), got = [0, 0];
  for (let l = 16; l < 24; l += 1) {
    const mine = LATE.filter((u) => u.layer === l).sort((q, v) => v.push - q.push), sides: Unit[][] = [[], []];
    for (const u of mine) { const k = NAMED.includes(u.n) ? NAMED.indexOf(u.n) % 2 : sides[0].length !== sides[1].length ? +(sides[1].length < sides[0].length) : +(got[1] < got[0]); sides[k].push(u); got[k] += u.push; }
    // From the river outward: the hard ones first, and those with a name last, where there is room for it.
    sides.forEach((list, k) => {
      list.sort((q, v) => +NAMED.includes(q.n) - +NAMED.includes(v.n) || v.push - q.push);
      const side = k ? 1 : -1, near = full / 2 + wide * 0.5 + (narrow ? 16 : 44), far = half - (narrow ? 10 : 26), curtain = p.layers[l];
      list.forEach((u, i) => {
        const at = NAMED.includes(u.n) ? (narrow ? 0.36 : 0.46) : (i + 0.5 + 0.22 * Math.sin(l * 2.4 + k * 1.7)) / Math.max(list.length, 1.7), x = mid + side * lerp(near, far, at), d = (most * Math.sqrt(u.push)) / big;
        p.sources.push({ u, x, y: hem(curtain, x), d, w: Math.max((wide * u.push) / all, narrow ? 1 : 1.5), side, join: curtain.y + sag * 0.3 + pitch * lerp(0.62, narrow ? 1.25 : 1.15, (i + 1) / list.length), says: 0 });
      });
      // Where the room is short they would lie on one another: each keeps its distance from the one before it.
      const row = p.sources.filter((q) => q.u.layer === l && q.side === side).sort((q, v) => Math.abs(q.x - mid) - Math.abs(v.x - mid)), out = (q: Source) => Math.abs(q.x - mid);
      const put = (q: Source, at: number) => { q.x = mid + side * at; q.y = hem(curtain, q.x); };
      for (let i = 1; i < row.length; i += 1) { const least = out(row[i - 1]) + (row[i - 1].d + row[i].d) / 2 + 4; if (out(row[i]) < least) put(row[i], least); }
      for (let i = row.length - 1, at = half; i >= 0 && out(row[i]) > at - row[i].d / 2; i -= 1) { put(row[i], at - row[i].d / 2); at = out(row[i]) - row[i].d / 2 - 4; }
    });
  }
  // A name stands on the outer side of its neuron, under it or else over it, wherever nothing else is in its way.
  const taken = p.sources.map((q): [number, number, number, number, Source | null] => [q.x - q.d / 2, q.y - q.d / 2, q.x + q.d / 2, q.y + q.d / 2, q]);
  for (const q of p.sources) if (NAMED.includes(q.u.n)) {
    const { x, y } = nameOf(q, small, 1), long = measure(q.u.name, small), x0 = q.side < 0 ? x - long : x, over = nameOf(q, small, -1).y;
    if (Math.abs(q.x - mid) + long > half + 4) continue;
    for (const [at, says] of [[y, 1], [over, -1]] as const) if (!taken.some((o) => o[4] !== q && x0 < o[2] + 4 && x0 + long > o[0] - 4 && at - small * 0.5 < o[3] + 2 && at + small * 0.5 > o[1] - 2)) { q.says = says; taken.push([x0, at - small * 0.5, x0 + long, at + small * 0.5, null]); break; }
  }
}
/** Where a neuron's name begins, under it or over it. */
export const nameOf = (q: Source, small: number, says: number) => ({ x: q.x + q.side * q.d * 0.3, y: q.y + says * (q.d / 2 + small * 0.62) });
/** The plan the page has now. */
export const way: { now: Way | null } = { now: null };
