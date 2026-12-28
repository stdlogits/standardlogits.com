// What one induction head of Goodfire's Inkling-2 Mini is made of: its Q neurons in the five groups that the authors found, each neuron one ▼.
// Figure 4 of “Neuron-Based Attention Might Just Work” (Goodfire, 23 Dec 2026): 147 of the head's 256 Q neurons are in a group. The post doesn't say in which layer the head is.

import type { Frame } from "../../engine/frame";
import { SLOT } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";
import { tri } from "../attention-neurons/parts";

/** A group: its name, how many neurons it has, one of them, the token it fires on and the token that the head then raises. */
export const GROUPS: [name: string, n: number, neuron: number, a: string, b: string][] = [
  ["Letters and capitals", 10, 31, "Per", "shing"],
  ["Pieces of words", 33, 219, "cyber", "security"],
  ["Content words", 36, 224, "spot", "diameter"],
  ["Small words", 19, 241, "is", "easy"],
  ["Punctuation and spaces", 49, 79, "–", "Morris"],
];
const N = GROUPS.length;

function layout(s: Play) {
  const { w, h } = s, chip = (t: string, z: number) => measure(t, z, 600) + z * 2 * SLOT.pad, pair = (z: number) => Math.max(...GROUPS.map((g) => chip(g[3], z) + chip(g[4], z))) + z * SLOT.gap, names = (z: number) => Math.max(...GROUPS.map((g) => measure(g[0], z, 600)));
  // So many neurons in a line, and the lines right under one another. The largest group has 49.
  if (s.wide) {
    const per = 20, size = fitting([s.word, s.big, s.small], (z) => names(z) + pair(z) + 3 * z + per * Math.max(16, z) <= w && h / N >= z * 1.7), left = names(size) + size * 1.6, right = pair(size) + size * 1.6, row = Math.min(h / N, 118), pitch = Math.min((w - left - right) / per, (row * 0.86) / 3 / 0.62, 38), all = left + per * pitch + right, x0 = (w - all) / 2, top = (h - N * row) / 2, mid = (r: number) => top + (r + 0.5) * row, step = pitch * 0.62;
    return { size, pitch, chip, name: (r: number) => ({ x: x0, y: mid(r) }), seat: (r: number, i: number) => ({ x: x0 + left + ((i % per) + 0.5) * pitch, y: mid(r) + (Math.floor(i / per) - (Math.ceil(GROUPS[r][1] / per) - 1) / 2) * step }), end: x0 + all, chips: mid, box: (r: number) => ({ y: mid(r), h: row }) };
  }
  const W = Math.min(w, 680), size = fitting([s.word, s.big, s.small], (z) => GROUPS.every((g) => measure(g[0], z, 600) + chip(g[3], z) + chip(g[4], z) + z * (SLOT.gap + 0.8) <= W)), head = size * SLOT.tall;
  const sums = [20, 25].map((per) => { const pitch = W / per, step = pitch * 0.66, high = GROUPS.map((g) => head + size * 0.4 + Math.ceil(g[1] / per) * step); return { per, pitch, step, high, sum: high.reduce((a, b) => a + b, 0) }; }), { per, pitch, step, high, sum } = sums.find((q) => q.sum + (N - 1) * size * 0.8 <= h) ?? sums[1];
  const gap = Math.min((h - sum) / (N - 1), size * 1.7), y0 = (h - sum - gap * (N - 1)) / 2, x0 = (w - per * pitch) / 2, top = (r: number) => y0 + high.slice(0, r).reduce((a, b) => a + b + gap, 0);
  return { size, pitch, chip, name: (r: number) => ({ x: x0, y: top(r) + head / 2 }), seat: (r: number, i: number) => ({ x: x0 + ((i % per) + 0.5) * pitch, y: top(r) + head + size * 0.4 + (Math.floor(i / per) + 0.5) * step }), end: x0 + per * pitch, chips: (r: number) => top(r) + head / 2, box: (r: number) => ({ y: top(r) + high[r] / 2, h: high[r] }) };
}

/** `p`: how far the groups are. The neurons come out of the word that the head looks back from, at `from`. */
export function groups(f: Frame, s: Play, p: number, from: { x: number; y: number }, depth: number) {
  if (p <= 0) return;
  const { C } = s, L = layout(s), z = L.size;
  GROUPS.forEach(([name, n, neuron, a, b], r) => {
    const near = s.at(`g${r}`), late = r / (N - 1), said = smooth(stagger(lin(p, 0.6, 1), late, 0.4));
    f.of(`g${r}`, () => {
      for (let i = 0; i < n; i += 1) {
        const t = flow(stagger(lin(p, 0.08, 0.82), (late + i / n) / 2, 0.55)); if (t <= 0) continue;
        const q = L.seat(r, i), d = L.pitch * 0.82 * lerp(0.2, 1, t) * (1 + 0.06 * near);
        tri(f, false, lerp(from.x, q.x, t), lerp(from.y, q.y, smooth(t * 1.1)), d, C.lit(depth, lerp(0.86, 1, near)), { a: clamp(t * 6) });
      }
      const q = L.name(r); f.word(`group${r}`, name, q.x, q.y, { size: z, weight: 600, align: -1, tone: "ink", a: said });
      const wb = L.chip(b, z), wa = L.chip(a, z), y = L.chips(r), high = z * SLOT.tall, xb = L.end - wb / 2, xa = L.end - wb - z * SLOT.gap - wa / 2;
      f.cell(xa, y, wa, high, C.ramp(0), { r: z * SLOT.r, a: said }); f.word(`a${r}`, a, xa, y, { size: z, weight: 600, tone: "paper", a: said });
      f.cell(xb, y, wb, high, C.ramp(1), { r: z * SLOT.r, a: said }); f.word(`b${r}`, b, xb, y, { size: z, weight: 600, tone: "paper", a: said });
    });
    if (s.step === 4) f.part({ id: `g${r}`, x: s.w / 2, w: L.end - L.name(r).x, ...L.box(r), round: 14, name: `${n} Q neurons`, note: `Q neuron ${neuron} of Goodfire’s Inkling-2 Mini fires on “${a}”. The head promotes “${b}” because it followed “${a}” before.`, to: "k-and-q-neurons" });
  });
}
