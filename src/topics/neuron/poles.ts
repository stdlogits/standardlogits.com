// What makes a gated neuron's activation: its gate goes through SiLU, which dips a little below zero, and scales its input. So
// there are four ways to fire. First the curve, then all pairs of gate and input as a field, each dot as large as the
// activation it gives, and in it a neuron of layer 16 at four words. Last, what its two signs do to the next token.

import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { chips, type Curve } from "../../engine/kit";
import { clamp, lerp, lin, sizes, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

const D = 16 / 23, silu = (x: number) => x / (1 + Math.exp(-x)), slope = (x: number) => { const q = 1 / (1 + Math.exp(-x)); return q + x * q * (1 - q); };
/** Where the curve is lowest, and how low. */
export const LOW = -1.278;
/** Neuron 831 of layer 16 at four words: how often each was read, and the medians of gate, input and activation. */
export const POLES = [
  { word: "either", n: 67, gate: 4.02, input: 0.84, act: 3.33 },
  { word: "or", n: 87, gate: 5.09, input: -0.6, act: -2.86 },
  { word: "both", n: 79, gate: -1.53, input: 0.42, act: -0.11 },
  { word: "and", n: 394, gate: -1.8, input: -1.29, act: 0.3 },
];
const signed = (a: number, digits = 1) => `${a < 0 ? "−" : "+"}${Math.abs(a).toFixed(digits)}`;

/** `curve`, `field` and `sides`: how far each of the three has come, and `line`: how far the curve has been drawn, evenly in time. `from`: where the neuron of the step before comes from, how large it is there, and its color. */
export function poles(f: Frame, s: Play, o: { curve: number; line: number; field: number; sides: number; from: { x: number; y: number; d: number; c: RGB; a: number } }) {
  const C = s.C, { big, small } = sizes(s.w, s.h), wide = s.wide, e = o.field, on = o.curve, z = wide ? big : small, plus = C.ramp(D), minus = C.no;
  // The room of the curve, and that of the field. The words the two signs raise stand at its side, or under it.
  const side = wide ? measure("and", big, 600) + big * 2.2 : 0, foot = wide ? 0 : big * 2, W = Math.min(s.w - (wide ? side * 2 + 40 : 0), s.h * 2.1, 1000), x0 = (s.w - W) / 2 + (wide ? 0 : 6), x1 = x0 + W - (wide ? 0 : 12), top = z * 1.6, low = s.h - z * 1.7 - foot * smooth(e * 2 - 1);
  // Across: the gate, first up to where the curve leaves the picture, then as far to either side.
  const most = lerp(2.75, 6, e), X = (g: number) => lerp(x0, x1, (g + 6) / (most + 6)), mid = lerp(low - (low - top) * 0.17, (top + low) / 2, e), unit = ((mid - top) / silu(2.75)) * (1 - e), Y = (a: number) => mid - a * unit;
  const rows = wide ? 13 : 11, half = Math.min((low - top) / 2, (x1 - x0) * (wide ? 0.25 : 0.62)), cell = Math.min((2 * half) / rows, 999), cols = Math.floor((x1 - x0) / cell / 2) * 2 + 1, U = (u: number) => mid - (u / 1.6) * half;

  // The two axes.
  f.under(() => { f.string(x0, mid, x1, mid, C.rest, { w: 2, a: on, silk: false }); f.string(X(0), lerp(top, mid - half, e), X(0), lerp(low, mid + half, e), C.rest, { w: 2, a: on, silk: false }); });
  // Every pair of gate and input.
  if (e > 0.004) for (let j = 0; j < cols; j += 1) for (let i = 0; i < rows; i += 1) {
    const x = (x0 + x1) / 2 + (j - (cols - 1) / 2) * cell, g = lerp(-6, 6, (x - x0) / (x1 - x0)), y = mid + (i - (rows - 1) / 2) * cell, u = ((mid - y) / half) * 1.6, a = silu(g) * u, k = Math.sqrt(Math.min(1, Math.abs(a) / 8)), there = smooth(clamp(s.still ? 9 : e * 2.6 - 0.6 - Math.hypot((x - X(0)) / (x1 - x0), (y - mid) / (x1 - x0)) * 2)); if (k * there < 0.02) continue;
    f.neuron(x, y, Math.max(1.6, cell * 0.92 * k), blend(C.paper, a > 0 ? plus : minus, 0.3 + 0.35 * k), there * on);
  }

  // The curve, and what is under zero of it.
  const flat = 1 - e;
  if (on > 0.004 && flat > 0.02) {
    const L = 15, N = 21, at = (i: number) => (i < L ? lerp(-6, 0, i / L) : lerp(0, 2.75, (i - L) / (N - L))), drawn = s.still ? 1 : smooth(lin(o.line, 0.12, 1));
    for (let i = 0; i < N; i += 1) {
      const a = at(i), b = at(i + 1), h = (b - a) / 3, t = clamp(drawn * N - i); if (t <= 0) break;
      const c: Curve = [X(a), Y(silu(a)), X(a + h), Y(silu(a) + slope(a) * h), X(b - h), Y(silu(b) - slope(b) * h), X(b), Y(silu(b))];
      f.curve(...c, a < 0 ? minus : plus, { w: 5, a: smooth(flat * 2), t1: t, silk: false, piece: true });
    }
  }
  // The neuron on it, as large as the activation is far from zero.
  const g = s.to("gate", Number(s.state.gate ?? LOW), 0.35), a = silu(g), P = POLES[0], big0 = clamp(Math.min(s.h * 0.15, s.w * 0.115), 30, 76), size = (v: number) => lerp(0.3, 1, Math.sqrt(clamp(Math.abs(v) / 3.4))) * big0;
  const px = lerp(o.from.x, lerp(X(g), X(P.gate), e), on), py = lerp(o.from.y, lerp(Y(a), U(P.input), e), on), pd = lerp(o.from.d, lerp(size(a), size(P.act), e), on);
  f.dot(px, py, pd + 8, C.paper, on);
  f.of("one", () => f.neuron(px, py, pd, blend(blend(o.from.c, plus, smooth(on * 2)), minus, smooth(on) * (1 - e) * smooth(clamp(-a * 6))), lerp(o.from.a, 1, smooth(on * 3))));
  const say = smooth(flat * 2 - 1) * smooth(on * 3 - 2);
  if (say > 0.004) {
    f.word("value", `${a < 0 ? "−" : ""}${Math.abs(a).toFixed(2)}`, px, py + (a < 0.6 ? 1 : -1) * (pd / 2 + z * 1.05), { size: z, weight: 600, tone: "ink", a: say * smooth(1 - e * 5), glass: true });
    f.word("axis-g", "gate", x1, mid + z * 1.15, { size: small, align: 1, tone: "ink2", a: say });
    f.word("axis-a", "SiLU", X(0) - 10, top + small * 0.4, { size: small, align: 1, tone: "ink2", a: say });
  }

  // The four words, each in its corner.
  POLES.forEach((q, i) => {
    const u = i ? smooth(clamp((s.still ? 1 : e) * 3 - 1.3 - i * 0.22)) : 1, x = X(q.gate), y = U(q.input), d = size(q.act) * u, near = s.at(q.word), c = q.act > 0 ? plus : minus;
    if (i) { if (u <= 0.004 || e <= 0.004) return; f.dot(x, y, d + 8, C.paper, u); f.of(q.word, () => f.neuron(x, y, d * (1 + 0.08 * near), c, u)); }
    // Its name stands on its left, or over or under it where there is no room.
    const t = `${q.word} ${signed(q.act)}`, up = q.input > 0 ? -1 : 1, w = measure(t, z, 600) / 2 + 8, r = (i ? size(q.act) : pd) / 2, a = smooth(e * 3 - 2) * (i ? u : 1), tx = i ? x : px, ty = i ? y : py;
    if (wide) f.word(`pole${i}`, t, tx - r - z * 0.75, ty, { size: z, weight: 600, align: 1, tone: "ink", a, glass: true }); else f.word(`pole${i}`, t, clamp(tx, x0 + w, x1 - w), ty + up * (r + z * 1.05), { size: z, weight: 600, tone: "ink", a, glass: true });
  });
  if (e > 0.5) {
    const v = smooth(e * 2 - 1); f.word("axis-g2", "gate", x1, mid - small * 0.95, { size: small, align: 1, tone: "ink2", a: v, glass: true }); f.word("axis-u", "input", X(0), mid - half - small * 0.7, { size: small, tone: "ink2", a: v, glass: true });
  }

  // What the two signs raise.
  if (o.sides > 0.004) {
    const v = o.sides, h = big * 1.95, w = measure("and", big, 600) + big * 1.5, at = wide ? [{ x: x1 + (s.w - x1) / 2 + 8, y: U(1) }, { x: x1 + (s.w - x1) / 2 + 8, y: U(-1) }] : [{ x: s.w * 0.27 + big, y: s.h - h / 2 }, { x: s.w * 0.73 + big, y: s.h - h / 2 }], sum = [0, 0];
    // On a phone the colors alone say which is which: a small neuron before each word.
    if (!wide) at.forEach((q, k) => { const x = q.x - w / 2 - big * 1.35, d = big * 1.05 * smooth(v * 2); f.neuron(x, q.y, d, k ? minus : plus, smooth(v * 2)); });
    else POLES.forEach((q, i) => {
      const k = q.act > 0 ? 0 : 1, to = at[k], x = X(q.gate), y = U(q.input), wide1 = lerp(1.4, 9, Math.abs(q.act) / 3.4), shift = (sum[k] ? 1 : -1) * 5, end = to.x - w / 2 + 6, m = lerp(x, end, 0.55); sum[k] += 1;
      f.under(() => f.curve(x, y, m, y, m, to.y + shift, end, to.y + shift, blend(C.paper, k ? minus : plus, 0.75), { w: wide1, a: v, t1: smooth(lin(s.still ? 1 : v, 0.1, 0.8)), yarn: 70 + i, silk: wide1 > 3.6 }));
    });
    const there = smooth(lin(v, 0.55, 0.95)), come = smooth(lin(v, 0, 0.4));
    chips(f, s, ["or"], [{ ...at[0], w, h }], { size: big, key: "raise-or", lit: () => there, depth: () => D, part: () => "raises", a: () => come });
    f.of("lowers", () => f.cell(at[1].x, at[1].y, w, h, blend(C.wash2, minus, there), { r: big * 0.5, id: "raise-and0", a: come })); f.word("raise-and0", "and", at[1].x, at[1].y, { size: big, weight: 500, tone: "ink", a: come });
    if (s.step === 5) at.forEach((q, k) => f.part({ id: k ? "lowers" : "raises", x: q.x, y: q.y, w: w + 8, h: h + 8, round: big * 0.5, name: k ? "Negative activations" : "Positive activations", note: k ? "They raise the logits of “and” and its translations (“și”, “và”, “και”)." : "They raise the logits of “or” and its translations (“oder”, “или”, “或者”).", to: "logits" }));
  }

  if (s.step === 3) f.part({ id: "one", x: px, y: py, w: pd + 20, h: pd + 20, round: pd, name: "The gate after SiLU", note: "Lowest at −0.28 where the gate is −1.28. With ReLU everything left of zero would be 0." });
  else if (s.step > 3) POLES.forEach((q, i) => f.part({ id: i ? q.word : "one", x: X(q.gate), y: U(q.input), w: Math.max(40, size(q.act) + 12), h: Math.max(40, size(q.act) + 12), round: 40, name: `Neuron 831 at “${q.word}”`, note: `Gate ${signed(q.gate)}, input ${signed(q.input)}, activation ${signed(q.act)}. Medians of ${q.n} uses in Wikipedia articles.`, href: "https://neuron-lens.com/qwen3.5-2b/L16/n831" }));
}
