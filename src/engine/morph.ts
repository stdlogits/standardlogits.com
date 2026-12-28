// From one picture to another. Going into a part, its own picture comes out of it as a whole, from as small as the part is,
// while the rest goes past the camera; coming out, the same backwards. Between two pictures that aren't inside one another, what stands in both goes
// along. The rest gives way where it is: the old steps toward us and goes, and the new comes up behind it, each word
// together with what it stands on. A few marks lead over from one to the other: a neuron becomes a neuron and a word's chip a word's chip.
// Nothing turns into what it isn't.

import { CELL, STRING, type Frame, type Word } from "./frame";
import { bump, clamp, flow, hash, lerp, smooth } from "./maths";
import { measure } from "./measure";

export type Way = "into" | "out" | "across";
interface Rect { x: number; y: number; w: number; h: number }

/** How one frame becomes another, worked out once when the way begins. */
export interface Plan {
  way: Way;
  /** Cells that are the same thing in both: old index by new index, or -1. */
  same: Int32Array;
  /** For the frame that is the closer look (the new one going in, the old one coming out): each cell's state while it is still the part. */
  part: Float32Array | null;
  /** For a way across: old by new, new by old. */
  pair: Int32Array; back: Int32Array;
  delay: Float32Array;
  /** Cells of either picture that are pieces of one thing, one over the other: they fade as one, through the color of the paper. */
  whole?: [Uint8Array, Uint8Array]; paper?: ArrayLike<number>;
  /** The camera: the part's middle, the middle of the closer look, how much closer it is, and how large the closer look is while it is still the part. */
  cx: number; cy: number; mx: number; my: number; zoom: number; small: number;
  /** In the closer look, the cells that are drawn before the rest while they are on their way: a large pane that shrinks to a small thing goes under the words it passes (1), but over the one it ends on (2). Small ones that go along as themselves pass over all the rest (3). */
  first: Uint8Array;
  /** The new picture's strings are tied to its cells: for each, the cell at either end (or -1), and where those cells are at the moment, against where they will be. */
  tied: Int32Array; off: Float32Array;
  /** The same picture in another room: everything goes over to its new place as it is, strings too. */
  twin: boolean;
  /** A card that opens into its page, or a page that closes into its card. */
  opens?: boolean;
  /** The new picture is made of the model's lights. */
  lights: boolean;
  /** For each word: the new cell it stands on, and for an old one the new cell that its own becomes, with the place that one stood at. */
  on: Map<string, number>; went: { i: number; x: number; y: number }[];
  /** Strings that are a piece of a longer line, in either picture: those come and go as a whole, because each by itself would leave a gap. */
  link: [Uint8Array, Uint8Array];
  now: Order;
}
/** A new picture may gain or lose a cell while it is on its way, anywhere in its order. Here is which of its cells is which of the plan's (or -1: it has come since),
    how the cells were in the last frame, and the cells in the plan's order. */
interface Order { n: number; m: number; plain: boolean; rank: Int32Array; last: Float32Array; cells: Float32Array }

const bounds = (f: Frame, ix: Iterable<number>): Rect => {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const i of ix) { const k = i * CELL, d = f.cells; if (d[k + 11] < 0.01) continue; x0 = Math.min(x0, d[k] - d[k + 2] / 2); x1 = Math.max(x1, d[k] + d[k + 2] / 2); y0 = Math.min(y0, d[k + 1] - d[k + 3] / 2); y1 = Math.max(y1, d[k + 1] + d[k + 3] / 2); }
  return x1 < x0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
};
/** Whether a cell is a layer's curtain of light (Frame.layer). It becomes another curtain, or it goes: on the way to a chip it would be a plain block. */
const curtain = (d: Float32Array, k: number) => d[k + 15] > 0;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Whether a cell is only a ring. A ring stays a thin line all the way: it becomes another ring, or it goes. */
const hollow = (d: Float32Array, k: number) => d[k + 7] < 0.5;
const thick = (d: Float32Array, k: number) => d[k + 7] * Math.min(d[k + 2], d[k + 3]);
/** Whether a cell is round. */
const disc = (d: Float32Array, k: number) => Math.abs(d[k + 2] - d[k + 3]) < 2 && d[k + 4] > 0.44 * d[k + 2];
/** Cells that lie over one another make one thing: for each cell of such a thing, the one that stands for it. */
function things(f: Frame, all: number[]) {
  const c = f.cells, one = new Map(all.map((i) => [i, i])), head = (i: number): number => { const j = one.get(i)!; if (j === i) return i; const h = head(j); one.set(i, h); return h; }, many = new Set<number>();
  if (all.length < 400) for (let p = 0; p < all.length; p += 1) for (let q = 0; q < p; q += 1) if (over(c, all[p], all[q])) { one.set(head(all[p]), head(all[q])); many.add(all[p]).add(all[q]); }
  return new Map([...many].map((i) => [i, head(i)]));
}
/** What kind of mark a cell is: a neuron by its shape, or the chip of a word. "" for all else. */
function kind(d: Float32Array, k: number, worded: boolean) {
  const w = d[k + 2], h = d[k + 3];
  if (d[k + 11] < 0.3 || curtain(d, k) || hollow(d, k) || w < 6 || h < 3) return "";
  if (d[k + 5]) return d[k + 5] > 0 ? "up" : "down";
  if (worded) return w * h < 90000 && strong(d, k) > 0.16 ? "chip" : ""; // what is lit; the gray ones are only the ground of a word
  if (w > 180) return "";
  return disc(d, k) ? "disc" : Math.abs(w - h) < 1.5 && d[k + 4] > 0.18 * w && d[k + 4] < 0.34 * w ? "tile" : "";
}
/** How much color a cell has. */
const strong = (d: Float32Array, k: number) => (Math.max(d[k + 8], d[k + 9], d[k + 10]) - Math.min(d[k + 8], d[k + 9], d[k + 10])) * d[k + 11];
/** The few marks that lead from one picture to the other, as [old, new]: of each kind the most striking ones, by the shortest ways. A dot of a field is none next to a large neuron. */
function leads(a: Frame, b: Frame, free: number[], come: number[], most = 3): [number, number][] {
  const A = a.cells, B = b.cells, words = (f: Frame) => new Set(f.words.filter((w) => w.a > 0.2 && w.text.trim()).map((w) => under(f, w))), wa = words(a), wb = words(b), out: [number, number][] = [];
  for (const what of ["chip", "disc", "tile", "up", "down"]) {
    const top = (d: Float32Array, all: number[], worded: Set<number>) => all.filter((i) => kind(d, i * CELL, worded.has(i)) === what && (what === "chip" || !all.some((j) => j !== i && d[j * CELL + 11] > 0.3 && over(d, i, j) && !beneath(d, i, j)))).map((i) => ({ i, v: (0.12 + strong(d, i * CELL)) * Math.sqrt(d[i * CELL + 2] * d[i * CELL + 3]) })).sort((p, q) => q.v - p.v).filter((p, _, all) => what === "chip" || p.v > all[0].v * 0.35).slice(0, most).map((p) => p.i);
    const p = top(A, free.filter((i) => A[i * CELL + 11] > 0.6), wa), q = top(B, come, wb), ways: [number, number, number][] = [];
    for (const i of p) for (const j of q) {
      const k = i * CELL, m = j * CELL, r = (A[k + 2] * A[k + 3]) / (B[m + 2] * B[m + 3]);
      if (r < 16 && r > 1 / 16 && B[m + 2] >= (what === "disc" ? 12 : 0) && strong(B, m) > 0.05) ways.push([Math.hypot(A[k] - B[m], A[k + 1] - B[m + 1]) * (1.4 - Math.min(1, strong(A, k) + strong(B, m)) * 0.4), i, j]);
    }
    const used = new Set<string>();
    for (const [, i, j] of ways.sort((x, y) => x[0] - y[0])) if (!used.has(`a${i}`) && !used.has(`b${j}`)) { used.add(`a${i}`).add(`b${j}`); out.push([i, j]); }
  }
  return out;
}
/** Whether j is only what a mark was drawn over: something much smaller, or the rim of paper around it. */
const beneath = (d: Float32Array, i: number, j: number) => { const p = i * CELL, q = j * CELL; return j < i && (d[q + 2] * d[q + 3] < 0.5 * d[p + 2] * d[p + 3] || (Math.hypot(d[p] - d[q], d[p + 1] - d[q + 1]) < 1 && strong(d, q) < 0.05)); };
/** Whether two cells of a picture lie over one another. */
const over = (n: Float32Array, i: number, j: number) => { const p = i * CELL, q = j * CELL; return Math.abs(n[p] - n[q]) < (n[p + 2] + n[q + 2]) / 2 - 1 && Math.abs(n[p + 1] - n[q + 1]) < (n[p + 3] + n[q + 3]) / 2 - 1; };
/** The small cells that go along as themselves, unless something else stands on them. */
function late(f: Frame, held: (i: number) => boolean, first: Uint8Array) {
  const c = f.cells;
  for (let i = 0; i < f.n; i += 1) {
    if (first[i] || !held(i) || c[i * CELL + 2] * c[i * CELL + 3] > 12000) continue;
    let bare = true;
    for (let j = i + 1; j < f.n && bare; j += 1) if (!held(j) && c[j * CELL + 11] > 0.05 && over(c, i, j)) bare = false;
    if (bare) first[i] = 3;
  }
  return first;
}
/** The cell a string's end stands on: the smallest one it touches. */
function ties(f: Frame) {
  const out = new Int32Array(f.m * 2).fill(-1), c = f.cells, s = f.strings;
  for (let i = 0; i < f.m * 2; i += 1) {
    const k = (i >> 1) * STRING + (i & 1) * 6, x = s[k], y = s[k + 1]; let best = 1e9;
    for (let j = 0; j < f.n; j += 1) { const q = j * CELL, w = c[q + 2] * c[q + 3]; if (w < best && c[q + 11] > 0.05 && Math.abs(x - c[q]) < c[q + 2] / 2 + 12 && Math.abs(y - c[q + 1]) < c[q + 3] / 2 + 12) { best = w; out[i] = j; } }
  }
  return out;
}

/** The filled cell a word stands on: the smallest one its middle lies in, or -1. */
function under(f: Frame, w: Word) {
  const c = f.cells, x = w.x - (w.align / 2) * measure(w.text, w.size, w.weight, w.display); let out = -1, best = 1e9;
  for (let j = 0; j < f.n; j += 1) { const q = j * CELL, size = c[q + 2] * c[q + 3]; if (size < best && c[q + 11] > 0.3 && c[q + 7] > 0.5 && Math.abs(x - c[q]) < c[q + 2] / 2 && Math.abs(w.y - c[q + 1]) < c[q + 3] / 2) { best = size; out = j; } }
  return out;
}

const stands = (f: Frame, w: Word) => { const i = under(f, w); return i < 0 && w.who ? f.owner.subarray(0, f.n).indexOf(w.who) : i; };

/** Which strings go on where another one ends, or nearly there. */
function links(f: Frame) {
  const s = f.strings, out = new Uint8Array(f.m), ends = new Map<string, number[]>(), at = (x: number, y: number) => `${Math.round(x / 6)} ${Math.round(y / 6)}`;
  for (let i = 0; i < f.m; i += 1) { const k = i * STRING, q = at(s[k + 6], s[k + 7]); ends.set(q, [...(ends.get(q) ?? []), i]); }
  for (let i = 0; i < f.m; i += 1) for (const x of [-6, 0, 6]) for (const y of [-6, 0, 6]) for (const j of ends.get(at(s[i * STRING] + x, s[i * STRING + 1] + y)) ?? []) if (j !== i) out[i] = out[j] = 1;
  return out;
}

/** `alone`: the two pictures have nothing to give each other; the old one goes, and the new one comes once the lights are there. */
export function plan(a: Frame, b: Frame, way: Way, part = "", alone = false, lights = false): Plan {
  const same = new Int32Array(b.n).fill(-1), taken = new Uint8Array(a.n), twin = !alone && a.n === b.n && a.m === b.m && a.words.length > 0 && a.words.length === b.words.length && a.words.every((w, i) => w.key === b.words[i].key && w.text === b.words[i].text);
  if (twin) { way = "across"; for (let i = 0; i < b.n; i += 1) { same[i] = i; taken[i] = 1; } }
  else if (!alone) for (const [id, i] of b.ids) { const j = a.ids.get(id); if (j !== undefined) { same[i] = j; taken[j] = 1; } }
  // A word that stands in both takes along what it stands on.
  if (!alone && !twin) {
    const before = new Map(a.words.map((w) => [w.key, w]));
    for (const w of b.words) {
      const o = before.get(w.key); if (!o || o.text !== w.text || o.a < 0.05 || w.a < 0.05) continue;
      const i = under(b, w), j = under(a, o); if (i >= 0 && j >= 0 && same[i] < 0 && !taken[j]) { same[i] = j; taken[j] = 1; }
    }
  }
  const near = way === "into" ? b : a, far = way === "into" ? a : b; // the closer look, and the farther one
  const owner = far.owners.indexOf(part), spot = far.parts.find((p) => p.id === part);
  if (way !== "across" && owner < 0 && !spot) way = "across";
  // Two chips in the same place of two different sentences aren't the same thing.
  if (way === "across" && !twin) {
    const says = (f: Frame) => { const out = new Map<number, string>(), c = f.cells; for (const w of f.words) { const x = w.x - (w.align / 2) * measure(w.text, w.size, w.weight, w.display); for (let i = 0; i < f.n; i += 1) { const k = i * CELL; if (!out.has(i) && c[k + 3] < 6 * w.size && Math.abs(x - c[k]) < c[k + 2] / 2 && Math.abs(w.y - c[k + 1]) < c[k + 3] / 2) out.set(i, w.text.trim()); } } return out; }, p = says(a), q = says(b);
    same.forEach((j, i) => { if (j >= 0 && p.get(j) !== q.get(i) && !disc(b.cells, i * CELL)) { same[i] = -1; taken[j] = 0; } });
  }
  const link: Plan["link"] = [links(a), links(b)], on = new Map(b.words.map((w) => [w.key, under(b, w)]));
  const follow = (pair: Int32Array) => { const to = new Int32Array(a.n).fill(-1); for (let i = 0; i < b.n; i += 1) { const j = same[i] >= 0 ? same[i] : pair[i] ?? -1; if (j >= 0) to[j] = i; } return a.words.map((w) => { const j = under(a, w), i = j < 0 ? -1 : to[j]; return { i, x: j < 0 ? 0 : a.cells[j * CELL], y: j < 0 ? 0 : a.cells[j * CELL + 1] }; }); };
  const delay = new Float32Array(b.n), now: Order = { n: b.n, m: b.m, plain: true, rank: Int32Array.from(range(b.n)), last: b.cells.slice(0, b.n * CELL), cells: b.cells.slice(0, b.n * CELL) };
  const all = bounds(near, range(near.n)), tied = ties(b), off = new Float32Array(b.n * 2);
  if (way === "across") {
    const A = a.cells, B = b.cells, was = bounds(a, range(a.n)), pair = new Int32Array(b.n).fill(-1), back = new Int32Array(a.n).fill(-1);
    // Only layers become one another, in their order. Anything else that isn't the same thing in both gives way where it is.
    const open = alone ? [] : range(a.n).filter((i) => !taken[i] && A[i * CELL + 11] > 0.01), come = range(b.n).filter((i) => same[i] < 0 && B[i * CELL + 11] > 0.01);
    const by = (d: Float32Array) => (p: number, q: number) => d[p * CELL] - d[q * CELL] || d[p * CELL + 1] - d[q * CELL + 1], hung = (d: Float32Array) => (i: number) => curtain(d, i * CELL);
    const falls = open.filter(hung(A)), hangs = come.filter(hung(B)), rest = come.filter((i) => !hung(B)(i)).sort(by(B));
    hangs.forEach((i, k) => { if (falls.length) pair[i] = falls[Math.floor((k * falls.length) / hangs.length)]; delay[i] = k / Math.max(1, hangs.length); });
    if (hangs.length) falls.forEach((i, k) => { back[i] = hangs[Math.floor((k * hangs.length) / falls.length)]; });
    if (!alone) for (const [j, i] of leads(a, b, open, come)) pair[i] = j;
    come.forEach((i) => { if (pair[i] >= 0) back[pair[i]] = -2; }); // it goes with that cell
    rest.forEach((i, k) => { delay[i] = k / Math.max(1, rest.length); });
    // What is made of several cells comes as one.
    const old = things(a, open.filter((i) => back[i] === -1)), one = things(b, rest.filter((i) => pair[i] < 0));
    for (const [i, j] of one) delay[i] = delay[j];
    const solid = (d: Float32Array, n: number, of: Map<number, number>) => { const out = new Uint8Array(n); for (const i of of.keys()) if (d[i * CELL + 11] > 0.98 && !hollow(d, i * CELL)) out[i] = 1; return out; };
    const whole: Plan["whole"] = [solid(A, a.n, old), solid(B, b.n, one)];
    return { way, same, part: null, pair, back, whole, delay, on, went: follow(pair), link, cx: was.x, cy: was.y, mx: all.x, my: all.y, zoom: 1, small: 1, first: late(b, (i) => same[i] >= 0, new Uint8Array(b.n)), tied, off, now, twin, lights };
  }
  const picks: number[] = [];
  for (let i = 0; i < far.n; i += 1) if (far.owner[i] === owner && owner > 0 && !hollow(far.cells, i * CELL)) if (far.cells[i * CELL + 11] > 0.01) picks.push(i);
  const held = new Set<number>();
  same.forEach((j, i) => { if (j >= 0) held.add(way === "into" ? i : j); });
  let source = far, use = picks;
  if (!picks.length && spot) { source = far.copy(); use = [source.cell(spot.x, spot.y, Math.min(spot.w, 60), Math.min(spot.h, 24), [near.cells[8] ?? 0.5, near.cells[9] ?? 0.5, near.cells[10] ?? 0.5], { r: 8, a: 0 })]; }
  const p: Rect = picks.length || !spot ? bounds(source, use) : spot, n = near.cells, state = n.slice(0, near.n * CELL), k = clamp(Math.min(p.w / Math.max(all.w, 1), p.h / Math.max(all.h, 1)), 0.1, 1);
  for (let i = 0; i < near.n; i += 1) { const q = i * CELL; state[q] = p.x + (n[q] - all.x) * k; state[q + 1] = p.y + (n[q + 1] - all.y) * k; for (const j of [2, 3, 4, 12, 14]) state[q + j] *= k; state[q + 11] = 0; }
  const zoom = clamp(Math.max(all.w / Math.max(p.w, 8), all.h / Math.max(p.h, 8)) * 0.8, 1.3, 3);
  const first = late(near, (i) => held.has(i), new Uint8Array(near.n));
  return { way, same, part: state, pair: new Int32Array(0), back: new Int32Array(0), delay, on, went: follow(new Int32Array(0)), link, cx: p.x, cy: p.y, mx: all.x, my: all.y, zoom, small: k, first, tied, off, now, twin, lights };
}

/** Whether an old cell goes on as the same thing in the new picture. */
const taken = (pl: Plan, i: number) => pl.same.includes(i);
function put(out: Frame, from: Float32Array, k: number) {
  const i = out.n; out.n += 1;
  if (out.n * CELL > out.cells.length) { const more = new Float32Array(out.cells.length * 2); more.set(out.cells); out.cells = more; }
  const q = i * CELL;
  for (let j = 0; j < CELL; j += 1) out.cells[q + j] = from[k + j];
  return q;
}
function between(d: Float32Array, q: number, a: Float32Array, i: number, b: Float32Array, j: number, u: number, bend = 0) {
  for (let m = 0; m < 16; m += 1) d[q + m] = lerp(a[i + m], b[j + m], u);
  // What is large at one end only turns and takes its colour while it is small.
  const p = a[i + 2] * a[i + 3], r = b[j + 2] * b[j + 3];
  if (Math.max(p, r) > 15000 && Math.max(p, r) > 3 * Math.min(p, r)) { const v = r > p ? smooth(u / 0.4) : smooth((u - 0.6) / 0.4); for (const m of [6, 8, 9, 10]) d[q + m] = lerp(a[i + m], b[j + m], v); }
  if (curtain(b, j)) d[q + 7] = b[j + 7];
  else if (hollow(a, i) && hollow(b, j)) d[q + 7] = lerp(thick(a, i), thick(b, j), u) / Math.min(d[q + 2], d[q + 3]);
  d[q + 13] = u < 0.5 ? a[i + 13] : b[j + 13]; // whether it lies under the strings
  if (bend) { const dx = b[j] - a[i], dy = b[j + 1] - a[i + 1], k = bump(u) * bend; d[q] += -dy * k; d[q + 1] += dx * k; }
}

const ORDER = [2, 1, 0, 3];
/** Going into a part, the camera moves up to it, and coming out it moves back: where the farther picture is at the moment u, as (x, y) => (X + (x - cx) z, Y + (y - cy) z). */
export function camera(pl: Plan, u: number) {
  const go = pl.way === "into" ? flow(u) : pl.way === "out" ? 1 - flow(u) : 0;
  return { z: Math.exp(Math.log(pl.zoom) * go), X: lerp(pl.cx, pl.mx, go), Y: lerp(pl.cy, pl.my, go) };
}
/** The new picture's cells in the plan's order. */
function settle(pl: Plan, b: Frame) {
  const o = pl.now, c = b.cells, was = o.rank.length;
  if (b.n !== was) {
    // One or more next to each other have come or gone: where, is what leaves all others nearly where they were a frame ago.
    const more = Math.max(0, b.n - was), less = Math.max(0, was - b.n), n = Math.min(b.n, was);
    const off = (i: number, j: number) => { const p = i * CELL, q = j * CELL; let d = 0; for (const k of [0, 1, 2, 3]) d += Math.abs(c[p + k] - o.last[q + k]); return Math.min(d, 300); };
    let sum = 0; for (let i = 0; i < n; i += 1) sum += off(i + more, i + less);
    let low = sum, at = 0; for (let i = 0; i < n; i += 1) { sum += off(i, i) - off(i + more, i + less); if (sum <= low + 1e-3) { low = sum; at = i + 1; } }
    o.rank.forEach((k, j) => { if (k >= 0) for (let m = 0; m < CELL; m += 1) o.cells[k * CELL + m] = o.last[j * CELL + m]; });
    const rank = new Int32Array(b.n).fill(-1); for (let i = 0; i < n; i += 1) if (i < at) rank[i] = o.rank[i]; else rank[i + more] = o.rank[i + less];
    o.rank = rank; o.plain = b.n === o.n && rank.every((k, i) => k === i);
  }
  if (b.m !== o.m) { o.m = b.m; pl.tied = ties(b).map((i) => (i < 0 ? -1 : o.rank[i])); pl.link[1] = links(b); }
  if (o.last.length < b.n * CELL) o.last = new Float32Array(b.n * CELL * 2);
  o.last.set(c.subarray(0, b.n * CELL));
  if (o.plain) return c;
  for (let k = 0; k < o.n; k += 1) o.cells[k * CELL + 11] = 0;
  o.rank.forEach((k, i) => { if (k >= 0) for (let m = 0; m < CELL; m += 1) o.cells[k * CELL + m] = c[i * CELL + m]; });
  return o.cells;
}
/** Puts the moment u (0 to 1) of the way from a to b into `out`. */
export function mixFrames(out: Frame, a: Frame, b: Frame, pl: Plan, u: number) {
  out.clear(); pl.off.fill(0);
  const A = a.cells, B = settle(pl, b), N = pl.now.n, S = 0.28, comes = (i: number) => smooth((u - (alone ? 0.5 : 0.17) - pl.delay[i] * 0.2) / 0.34), here = (i: number, q: number) => { pl.off[i * 2] = out.cells[q] - B[i * CELL]; pl.off[i * 2 + 1] = out.cells[q + 1] - B[i * CELL + 1]; };
  const time = (d: number) => flow(clamp((u - d * S) / (1 - S)));
  const all = pl.twin && !pl.opens ? smooth(u) : flow(u);
  // Where the new picture is made of lights and next to nothing else, the old one stays until they have come.
  const alone = N < 3 && !b.m && pl.way === "across" && pl.lights, stay = alone ? 0.46 : 0.32;
  // Between two pictures the old one steps a little toward us as it goes, and the new one comes up from as far behind.
  const cross = pl.way === "across" && !pl.twin, go1 = cross ? 1 + 0.05 * smooth(u / 0.5) : 1, go2 = cross ? 1 - 0.05 * (1 - flow(clamp((u - 0.14) / 0.6))) : 1;
  const step = (d: Float32Array, q: number, x: number, y: number, k: number, n: number) => { for (let j = 0; j < n; j += 2) { d[q + j] = x + (d[q + j] - x) * k; d[q + j + 1] = y + (d[q + j + 1] - y) * k; } };
  const fade = (d: Float32Array, q: number, c: number, whole?: number) => { if (!whole || !pl.paper) { d[q + 11] *= c; return; } d[q + 11] *= smooth(c * 3); for (let j = 0; j < 3; j += 1) d[q + 8 + j] = lerp(pl.paper[j], d[q + 8 + j], c); };
  if (pl.way === "across") {
    for (let i = 0; i < a.n; i += 1) {
      const j = pl.back[i];
      if (j === -2) continue;
      if (j < 0) { const gone = alone ? smooth((u - 0.2) / 0.6) : smooth(u / stay); if (gone < 1 && !taken(pl, i)) { const q = put(out, A, i * CELL); step(out.cells, q, pl.cx, pl.cy, go1, 2); fade(out.cells, q, 1 - gone, pl.whole?.[0][i]); } continue; }
      const e = time(pl.delay[j]), q = put(out, A, i * CELL);
      between(out.cells, q, A, i * CELL, B, j * CELL, e, (hash(i) - 0.5) * 0.3);
      out.cells[q + 11] *= 1 - smooth((e - 0.7) / 0.3);
    }
    for (const pass of ORDER) for (let i = 0; i < N; i += 1) {
      if (pl.first[i] !== pass) continue;
      const s = pl.same[i], j = s >= 0 ? s : pl.pair[i], e = s >= 0 ? all : time(pl.delay[i]), q = put(out, B, i * CELL);
      if (j < 0) { const c = comes(i), d = out.cells; fade(d, q, c, pl.whole?.[1][i]); step(d, q, pl.mx, pl.my, go2, 2); here(i, q); continue; }
      between(out.cells, q, A, j * CELL, B, i * CELL, e, s >= 0 ? 0 : (hash(i) - 0.5) * 0.24); here(i, q);
    }
  } else {
    const into = pl.way === "into", far = into ? A : B, near = into ? B : A;
    const go = into ? all : 1 - all, z = Math.exp(Math.log(pl.zoom) * go), X = lerp(pl.cx, pl.mx, go), Y = lerp(pl.cy, pl.my, go); // the camera on the farther look
    const show = into ? 1 - smooth(u / 0.36) : smooth((u - 0.4) / 0.5);
    const heldFar = new Set<number>();
    pl.same.forEach((j, i) => { if (j >= 0) heldFar.add(into ? j : i); });
    for (let i = 0, n = into ? a.n : N; i < n; i += 1) {
      if (heldFar.has(i)) continue;
      if (show <= 0.003) continue;
      const k = i * CELL, q = put(out, far, k), d = out.cells;
      d[q] = X + (d[q] - pl.cx) * z; d[q + 1] = Y + (d[q + 1] - pl.cy) * z; d[q + 2] *= z; d[q + 3] *= z; d[q + 4] *= z; d[q + 12] *= z; d[q + 14] *= z;
      d[q + 11] *= show; if (!into) here(i, q);
    }
    const st = pl.part!;
    const heldNear = new Map<number, number>(); // the closer look's cell -> the farther look's
    pl.same.forEach((j, i) => { if (j >= 0) { if (into) heldNear.set(i, j); else heldNear.set(j, i); } });
    for (const pass of ORDER) for (let i = 0, n = into ? N : a.n; i < n; i += 1) {
      if (pl.first[i] !== pass) continue;
      const k = i * CELL, h = heldNear.get(i), q = put(out, near, k);
      if (h !== undefined) { if (into) { between(out.cells, q, A, h * CELL, B, k, all); here(i, q); } else { between(out.cells, q, A, k, B, h * CELL, all); here(h, q); } continue; }
      const e = into ? time(pl.delay[i]) : flow(u);
      if (into) { between(out.cells, q, st, k, B, k, e); here(i, q); } else { between(out.cells, q, A, k, st, k, e); out.cells[q + 11] *= 1 - smooth((u - 0.5) / 0.4); }
    }
  }
  // What has come since they set out.
  if (!pl.now.plain) pl.now.rank.forEach((k, i) => { if (k < 0) { const q = put(out, b.cells, i * CELL); out.cells[q + 11] *= smooth((u - 0.3) / 0.45); step(out.cells, q, pl.mx, pl.my, go2, 2); } });
  // Strings let go at their far end and are taken up again once the cells are nearly there.
  if (pl.twin) for (let i = 0; i < b.m; i += 1) { const k = i * STRING; if (!out.strings.length || (out.m + 1) * STRING > out.strings.length) { const more = new Float32Array(Math.max(STRING * 64, out.strings.length * 2)); more.set(out.strings); out.strings = more; } const q = out.m * STRING; out.m += 1; const was = i < a.m ? a.strings : b.strings; for (let j = 0; j < STRING; j += 1) out.strings[q + j] = lerp(was[k + j], b.strings[k + j], all); if (i >= a.m) out.strings[q + 11] *= all; /* it has come since */ }
  const cam = pl.way === "into" ? all : 0, z = Math.exp(Math.log(pl.zoom) * cam), X = lerp(pl.cx, pl.mx, cam), Y = lerp(pl.cy, pl.my, cam);
  const sput = (f: Frame, i: number) => {
    out.m += 1;
    if (out.m * STRING > out.strings.length) { const more = new Float32Array(out.strings.length * 2); more.set(out.strings); out.strings = more; }
    const q = (out.m - 1) * STRING;
    for (let j = 0; j < STRING; j += 1) out.strings[q + j] = f.strings[i * STRING + j];
    return q;
  };
  const off = smooth(u / 0.34), on = flow(clamp((u - (cross ? 0.27 : 0.38)) / 0.4));
  if (off < 1 && !pl.twin) for (let i = 0; i < a.m; i += 1) {
    const q = sput(a, i), d = out.strings;
    if (cam) { for (let j = 0; j < 8; j += 2) { d[q + j] = X + (d[q + j] - pl.cx) * z; d[q + j + 1] = Y + (d[q + j + 1] - pl.cy) * z; } }
    if (cross) step(d, q, pl.cx, pl.cy, go1, 8);
    if (pl.link[0][i]) d[q + 11] *= 1 - off; else { d[q + 9] = lerp(d[q + 9], d[q + 10], off); d[q + 11] *= 1 - off * 0.6; }
  }
  if (on > 0 && !pl.twin) for (let i = 0; i < b.m; i += 1) {
    const q = sput(b, i), d = out.strings, p = pl.tied[i * 2] * 2, r = pl.tied[i * 2 + 1] * 2;
    const end = (k: number, j: number) => (k < 0 ? 0 : pl.off[k + j]), bent = cross ? Math.hypot(end(p, 0) - end(r, 0), end(p, 1) - end(r, 1)) : 0, now = on * (1 - smooth((bent - 40) / 160)); // while its ends are still far from standing to one another as they will, a line would be drawn out of shape
    if (pl.link[1][i]) d[q + 11] *= now; else d[q + 10] = lerp(d[q + 9], d[q + 10], now);
    for (let j = 0; j < 8; j += 1) { const u = (j >> 1) / 3; d[q + j] += (p < 0 ? 0 : pl.off[p + (j & 1)] * (1 - u)) + (r < 0 ? 0 : pl.off[r + (j & 1)] * u); }
  }
  // Words: one that stands in both pictures goes along; the others go and come with what they stand on.
  const old = new Map(a.words.map((w, n) => [w.key, { w, n }]));
  const fresh = smooth((u - (cross && !alone ? 0.25 : alone ? 0.66 : 0.38)) / 0.32), soon = smooth((u - 0.44) / 0.3), stale = 1 - smooth(u / (alone ? 0.6 : cross ? stay : 0.22));
  // On a chip that becomes another the two words follow one another closely, so that it never goes along blank.
  const last = 1 - smooth((u - 0.14) / 0.28), next = smooth((u - 0.36) / 0.26);
  const near = time(0), grown = lerp(pl.small, 1, near);
  const mist = smooth((u - 0.7) / 0.3), word = (w: Word, more: Partial<Word>) => out.words.push({ ...w, ...more }), clear = (w: Word) => (w.glass ? { mist } : {}); // the frosted glass under a word comes last: until then marks pass there
  b.words.forEach((w) => {
    // In another room of the same picture a word that is new there goes along with what it stands on, or with the part it was drawn for.
    const o = old.get(w.key)?.w, i = pl.on.get(w.key) ?? (pl.twin ? stands(b, w) : -1);
    // Its old place is told the way the new picture tells it: from the left, the middle or the right.
    if (o && o.text === w.text) { old.delete(w.key); const from = o.x + ((w.align - o.align) / 2) * (o.align === w.align ? 0 : measure(o.text, o.size, o.weight, o.display)); word(w, { x: lerp(from, w.x, all), y: lerp(o.y, w.y, all), size: lerp(o.size, w.size, all), a: lerp(o.a, w.a, all), ...(o.tone !== w.tone ? { was: o.tone, way: smooth((all - 0.52) / 0.18) } : {}), ...(o.glass ? {} : clear(w)) }); }
    else if (i >= 0 && !alone) { const c = pl.same[i] >= 0 || pl.pair[i] >= 0 ? next : cross ? comes(i) : soon; if (c > 0) { const q = i * CELL, k = pl.twin ? lerp(a.cells[q + 2], B[q + 2], all) / Math.max(1, B[q + 2]) : 1; word(w, { a: w.a * c, x: B[q] + pl.off[i * 2] + (w.x - B[q]) * k, y: B[q + 1] + pl.off[i * 2 + 1] + (w.y - B[q + 1]) * k, ...clear(w) }); } }
    else if (pl.way === "into") { if (fresh > 0) word(w, { a: w.a * fresh, x: lerp(pl.cx, pl.mx, near) + (w.x - pl.mx) * grown, y: lerp(pl.cy, pl.my, near) + (w.y - pl.my) * grown, size: w.size * grown, ...clear(w) }); }
    else if (fresh > 0) word(w, { a: w.a * fresh, x: pl.mx + (w.x - pl.mx) * go2, y: pl.my + (w.y - pl.my) * go2, ...clear(w) });
  });
  if (stale > 0 || last > 0) for (const { w, n } of old.values()) {
    const { i, x, y } = pl.went[n];
    if (i >= 0 && !alone) { if (last > 0) word(w, { key: `~${w.key}`, a: w.a * last, x: w.x + B[i * CELL] + pl.off[i * 2] - x, y: w.y + B[i * CELL + 1] + pl.off[i * 2 + 1] - y }); }
    else if (stale > 0) word(w, { key: `~${w.key}`, a: w.a * stale, x: cam ? X + (w.x - pl.cx) * z : pl.cx + (w.x - pl.cx) * go1, y: cam ? Y + (w.y - pl.cy) * z : pl.cy + (w.y - pl.cy) * go1 });
  }
  if (u > 0.6) out.parts.push(...b.parts);
}
