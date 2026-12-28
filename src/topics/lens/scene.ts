import { fitting, clamp, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Frame } from "../../engine/frame";
import type { Play, Scene } from "../../engine/play";
import data from "./data.json";
import { answers, answersPart, AT, backMid, backs, full, inputs, lastStep, matrix, midAt, model, next, planOf, put, ringAt, swap, top, way, write, type Plan } from "./way";
import { second } from "./second";

// Qwen3.5-2B at the last word of the sentence. Every reading is measured there, after layer 18; the family is the one of the post.
const CHOICE = ["logit", "tuned", "J", "R", "S", "future"] as const, NAME: Record<string, string> = { logit: "logit lens", tuned: "tuned lens", J: "J-\u2060lens", R: "R-\u2060lens", S: "S-\u2060lens", future: "future lens" }, PAGE: Record<string, string> = { logit: "logit-lens", tuned: "tuned-lens", J: "j-lens", R: "r-lens", S: "k-lens", future: "future-lens" };
const DOES: Record<string, string> = {
  logit: "The vector goes straight to the unembedding. The layers in between are skipped.",
  tuned: "One matrix per layer trained to match the model’s output.",
  J: "An average Jacobian: how a change after layer 18 affects the last layer.",
  R: "The J-\u2060lens matrix computed with the gates and norms frozen.",
  S: "This matrix maps back to the input. It finds the input tokens that push the vector toward “Shakespeare”.",
  future: "The vector is patched into a second run and the model generates from there.",
};
/** The family: which column and row each stands in, and the one it builds on. In an upright picture they stand one under another in this order. */
const KIN: { name: string; to: string; col: number; row: number; of: number[]; back?: boolean; note: string }[] = [
  { name: "Logit lens", to: "logit-lens", col: 0, row: 3, of: [], note: "The first lens. It applies the unembedding to an earlier vector." },
  { name: "Coda lens", to: "coda-lens", col: 1, row: 0, of: [0], note: "For looped models. It runs only the layers after the loops." },
  { name: "Future lens", to: "future-lens", col: 1, row: 1, of: [0], note: "Patches the vector into a second run and generates from it." },
  { name: "Tuned lens", to: "tuned-lens", col: 1, row: 2, of: [0], note: "Trains one matrix per layer to match the model’s output." },
  { name: "J-\u2060lens", to: "j-lens", col: 1, row: 4.5, of: [0], note: "Averages how a change of the vector affects the last layer." },
  { name: "Chain lens", to: "chain-lens", col: 2, row: 3, of: [4], note: "Extends the tokens of the J-\u2060lens to whole words and phrases." },
  { name: "Template lens", to: "phrase-lenses", col: 2, row: 4, of: [4], note: "Compares the vector with the mean vector before each word." },
  { name: "Oracle lens", to: "phrase-lenses", col: 3, row: 4, of: [6], note: "A model copy trained to describe a vector in phrases." },
  { name: "R-\u2060lens", to: "r-lens", col: 2, row: 5, of: [4], note: "A J-\u2060lens computed with the gates and norms frozen." },
  { name: "J++ lens", to: "j-plus-plus-lens", col: 3, row: 5, of: [8], note: "A weighted sum of eight R-\u2060lenses for eight clusters of vectors." },
  { name: "K-\u2060lens", to: "k-lens", col: 2, row: 6, of: [4], back: true, note: "Maps back to the input tokens that push a vector in a direction." },
  { name: "S-\u2060lens", to: "k-lens", col: 3, row: 6, of: [10], back: true, note: "The K-\u2060lens with the gates and norms frozen. By Standard Logits." },
];

/** The family: out of the ring comes the first lens, and out of each the ones that build on it. */
function family(f: Frame, s: Play, P: Plan, t: number) {
  const C = s.C, { w, h, wide } = s, z = fitting([s.big, s.small], (q) => (wide ? 4 * (measure("Template lens", q) + 1.4 * q) + 3 * q * 1.6 <= w && 7 * q * 1.75 <= h : 12 * q * 1.7 <= h)), H = Math.min(z * 1.8, wide ? h / 7 - 4 : h / 12 - 4), of = (i: number) => measure(KIN[i].name, z) + z * 1.3, start = put(P, P.u0 + (AT + 1) * P.step + P.gap / 2, P.top);
  const cols = [0, 1, 2, 3].map((c) => Math.max(...KIN.map((q, i) => (q.col === c ? of(i) : 0)))), room = wide ? Math.min((w - cols.reduce((a, b) => a + b, 0)) / 3, z * 7) : 0, all = cols.reduce((a, b) => a + b, 0) + 3 * room, left = (c: number) => (w - all) / 2 + cols.slice(0, c).reduce((a, b) => a + b, 0) + c * room;
  const pitch = wide ? Math.min((h - H) / 6, z * 3.6) : Math.min((h - H) / 11, z * 2.5), indent = z * 1.7, seat = (i: number) => { const q = KIN[i], b = of(i); return wide ? { x: left(q.col) + b / 2, y: h / 2 + (q.row - 3) * pitch, w: b } : { x: (w - (3 * indent + of(6))) / 2 + q.col * indent + b / 2, y: h / 2 + (i - 5.5) * pitch, w: b }; };
  const there = (i: number) => flow(clamp(stagger(t, KIN[i].col / 3, 0.6))), at = (i: number): { x: number; y: number; w: number } => { const g = seat(i), u = there(i), p = KIN[i].of.length ? seat(KIN[i].of[0]) : { ...start, w: 0 }; return { x: lerp(p.x, g.x, u), y: lerp(p.y, g.y, u), w: g.w }; };
  KIN.forEach((q, i) => q.of.forEach((o) => {
    const a = at(o), b = at(i), c = C.ramp(KIN[o].back ? 0 : 1), d = C.ramp(q.back ? 0 : 1), k = there(i), hot = Math.max(s.at(`k${i}`), s.at(`k${o}`));
    if (k <= 0.01) return;
    if (wide) { const x0 = a.x + a.w / 2 - 6, x1 = b.x - b.w / 2 + 6, m = (x0 + x1) / 2; f.curve(x0, a.y, m, a.y, m, b.y, x1, b.y, c, { to: d, w: 2.4 + hot, a: smooth(k * 3), silk: false }); }
    else { const x0 = a.x - a.w / 2 + indent * 0.5, x1 = b.x - b.w / 2 + 4; f.curve(x0, a.y + H / 2 - 3, x0, b.y, x0, b.y, x1, b.y, c, { to: d, w: 2.2 + hot, a: smooth(k * 3), silk: false }); }
  }));
  KIN.map((_, i) => i).reverse().forEach((i) => {
    const q = KIN[i], g = at(i), k = smooth(there(i) * 3), hot = s.at(`k${i}`);
    f.of(`k${i}`, () => f.cell(g.x, g.y, g.w + 6 * hot, H + 4 * hot, C.ramp(q.back ? 0 : 1), { r: H / 2, a: k, id: `kin${i}` }));
    f.word(`kin${i}`, q.name, g.x, g.y, { size: z, weight: 500, tone: "paper", a: smooth(lin(there(i), 0.3, 0.85)) });
    if (t > 0.6) f.part({ id: `k${i}`, x: g.x, y: g.y, w: g.w, h: Math.max(H, Math.min(40, pitch - 2)), round: H / 2, name: q.name, note: q.note, to: q.to });
  });
}

export default {
  secs: [0, 1.5, 1.1, 1.9],
  controls: [{ kind: "choice", id: "lens", label: "Lens", from: 2, until: 2, value: "tuned", options: CHOICE.map((k) => ({ value: k, label: k.length > 1 ? k[0].toUpperCase() + k.slice(1) : k })) }],
  draw(f, s) {
    const C = s.C, P = planOf(s), p1 = s.p(1), e3 = s.p(3), gone = 1 - smooth(s.p(3) * 2.4), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), id: string = s.step >= 2 ? s.state.lens : "logit";
    const is = Object.fromEntries(CHOICE.map((k) => [k, s.to(`is-${k}`, k === id ? 1 : 0, 0.5)])) as Record<(typeof CHOICE)[number], number>, square = clamp(is.tuned + is.J + is.R + is.S), ahead = clamp(is.tuned + is.J + is.R + is.logit), on = (k: number) => smooth(k * 1.6 - 0.6);

    if (gone > 0) {
      write(f, s, P.text, { a: gone });
      // The layers after the ring are dark until the model's own way is looked at.
      model(f, s, P, { pos: AT, a: gone, over: backMid(P, AT) > ringAt(P, AT) + 3 ? smooth(is.S) : 0, ring: smooth(come * 3 - 1), lit: (l) => (l <= AT ? smooth(come * 2 - (0.6 * l) / AT) : smooth(p1 * 2.2 - (l - AT - 1) * 0.2)) });
      const cell = (q: number, i: number) => { const sum = is.tuned + is.J + is.R + is.S; return sum > 0.001 ? (is.tuned * full(matrix.tuned[q][i]) + is.J * full(matrix.J[q][i]) + is.R * full(matrix.R[q][i]) + is.S * full(matrix.S[i][q])) / sum : 0; };
      const end = data.end as Record<string, number[]>, out = (q: number) => { const sum = is.tuned + is.J + is.R; return is.S > 0.5 ? full(data.asked[q]) : sum > 0.001 ? (is.tuned * full(end.tuned[q], 1.3) + is.J * full(end.J[q], 1.3) + is.R * full(end.R[q], 1.3)) / sum : 0.4; };
      const mid = lerp(midAt(P, AT), backMid(P, AT), smooth(is.S));
      way(f, s, P, { pos: AT, mid, a: gone * (1 - smooth(is.future * 1.8)), t: smooth(come * 2 - 1), m: smooth(square), cell, out, right: smooth(ahead), left: smooth(is.S), vector: (i) => lerp(full(data.vector[i], 1.3), full(data.ask[i]), smooth(is.S)) });
      if (is.future > 0.004) second(f, s, P, { a: gone, t: smooth(is.future) });
      lastStep(f, s, P, { a: gone, low: 1 - smooth(is.S), from: 1 - on(p1) });
      const said = swap(s, "said", id), k = said.now, phrase = k === "future", a = said.a * (k === id && k !== "logit" ? smooth((is[k as "J"] - 0.6) / 0.35) : 1), words: [string, number | string][] = k === "future" ? [["William", ""], ["Shakespeare", ""]] : k === "S" ? [] : (top[k as "J"][AT]);
      if (k !== "S") answers(f, s, P, { key: "low", v: "low", name: NAME[k], words, a: gone * smooth(come * 4 - 3), said: a, phrase });
      answers(f, s, P, { key: "top", v: "top", name: "the model", words: next, a: gone * smooth(p1 * 3 - 2) });
      inputs(f, s, P, { mid, words: data.back.S.slice(0, backs(P, backMid(P, AT), 3)), a: gone * smooth(is.S * 2 - 0.4), t: smooth(is.S) });
    }

    if (e3 > 0) family(f, s, P, e3);
    else {
      const m = P.text.mark, mid = id === "S" ? backMid(P, AT) : midAt(P, AT), long = P.long + 8, A = put(P, (P.u0 + P.u0 + (AT + 1) * P.step) / 2, P.top), B = put(P, P.end - 2.5 * P.step, P.top), R = put(P, P.u0 + (AT + 1) * P.step + P.gap / 2, P.top), Q = put(P, mid, P.low), len = (AT + 1) * P.step, far = 5 * P.step;
      f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "Input to Qwen3.5-2B. The line is the residual stream of its last token.", to: "token" });
      f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? len : long, h: P.wide ? long : len, round: 12, name: "Layers 0 to 18", note: "Each layer adds its output to the token’s residual stream.", to: "layer" });
      f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? far : long, h: P.wide ? long : far, round: 12, name: "Layers 19 to 23", note: "The model runs these layers. The lens replaces them.", to: "layer" });
      f.part({ id: "vector", x: R.x, y: R.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The vector after layer 18", note: "2,048 numbers. The squares show the first twelve.", to: "vector" });
      f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: NAME[id][0].toUpperCase() + NAME[id].slice(1), note: DOES[id], to: PAGE[id] });
      const L = put(P, P.end + 3.5, (P.top + P.low) / 2), tall = P.low - P.top - 4.6 * P.z;
      f.part({ id: "last", x: L.x, y: L.y, w: P.wide ? 40 : Math.max(40, tall), h: P.wide ? Math.max(40, tall) : 28, round: 12, name: "The unembedding", note: "The unembedding: one logit for each of the 248,320 tokens.", to: "logits" });
      if (s.step) answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
      if (id !== "S") answersPart(f, P, "low", { id: "read", name: `Output of the ${NAME[id]}`, note: id === "logit" ? "“Shakespeare” is the top word with 5%. “____” is a blank to fill in." : DOES[id], to: PAGE[id] });
    }

  },
} satisfies Scene;
