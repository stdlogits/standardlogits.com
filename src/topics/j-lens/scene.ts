import type { Frame } from "../../engine/frame";
import { clamp, flow, lerp, smooth, stagger } from "../../engine/maths";
import type { Play, Scene } from "../../engine/play";
import shared from "../lens/data.json";
import { answers, answersPart, AT, block, chart, flowTo, full, lastStep, M, matrix, midAt, model, N, next, nth, place, planOf, put, ringAt, share, swap, top, way, write, type Plan } from "../lens/way";
import data from "./data.json";

// The J-lens for Qwen3.5-2B (Neuronpedia's). How it is measured is shown on real numbers: in five texts the number in place `number` of the vector after layer 18 was raised
// (and lowered) at every word, and the change after the last layer added up over the words that follow, for each word that was raised.
const I = data.number, TEXTS = data.texts as number[][][], ENDS = TEXTS.map((t) => t[t.length - 1]), EARLY = 6, LAST = N - 2;

export default {
  secs: [0, 2.2, 3, 2.6, 1.7],
  controls: [{ kind: "slider", id: "layer", label: "Layer", from: 4, until: 4, min: 0, max: LAST, step: 1, value: EARLY }],
  draw(f, s) {
    const C = s.C, P = planOf(s), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), away = smooth(p1 * 4), back = smooth(p3 * 5 - 4), known = Math.max(1 - away, back);
    const goal = s.step < 4 ? AT : (s.state.layer as number), pos = s.to("pos", goal, s.step === 4 && p4 > 0.9 ? 0.3 : 0.9), told = clamp(Math.round(pos), 0, LAST), lines = smooth(p4 * 2.2 - 0.9), square = 1 - smooth(p4 * 2.6);

    // While the matrix is measured, other texts stand where the sentence was.
    const out = away * (1 - back);
    write(f, s, P.text, { a: 1 - out });
    if (out > 0.004) texts(f, s, P, out, smooth(p2 * 5));
    // A change goes through the later layers one after another, and lights them.
    const front = 19 + clamp((p1 - 0.38) / 0.4) * 6, hot = (l: number) => (l <= AT ? 1 : lerp(clamp(front - l), 1, 1 - out));
    model(f, s, P, { pos, lit: (l) => Math.min(smooth(come * 2 - (0.6 * l) / N), hot(l)), ring: smooth(come * 3 - 1.4), lead: 1 - out, long: (l) => 1 + (l > AT ? 0.22 * out * Math.max(0, 1 - Math.abs(front - 0.5 - l)) : 0) });

    // One number after another is raised; each gives a column. The first of them is looked at closely.
    const turn = (i: number) => stagger(clamp(p3 / 0.78), (i < I ? i : i - 1) / (M - 2), 0.86), fill = (i: number) => Math.max(1 - away, i === I ? smooth(p2 * 9 - 7.2) : smooth(turn(i)));
    const raise = (i: number) => (i === I ? smooth(p1 * 5 - 0.9) * (1 - smooth(p3 * 6)) : p3 > 0 && p3 < 1 ? Math.sin(Math.PI * turn(i)) : 0);
    way(f, s, P, { pos, a: square, t: smooth(come * 2 - 1), m: 1, raise, cell: (q, i) => full(matrix.J[q][i]) * fill(i), out: (q) => full(shared.end.J[q], 1.3), came: () => known, right: known });
    if (p1 > 0.6 && p3 < 0.5) changes(f, s, P, smooth(p1 * 4 - 2.9) * (1 - smooth(p3 * 5)), p2, midAt(P, AT));

    lastStep(f, s, P, { a: 1 - out, low: 1 - smooth(p4 * 2.2) });
    const words = swap(s, "said", told);
    answers(f, s, P, { key: "low", v: "low", name: "J-\u2060lens", words: top.J[AT], a: smooth(come * 4 - 3) * known * (1 - smooth(p4 * 3)), fan: 1 });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: next, a: smooth(come * 4 - 3) * known });
    if (lines > 0) {
      chart(f, s, P, { pos, a: smooth(p4 * 3 - 1), t: s.still ? 1 : clamp((p4 - 0.35) / 0.65), lines: [{ key: "G", name: "logit lens", place: place.logit, quiet: true, at: 10 }, { key: "J", name: "J-\u2060lens", place: place.J, at: P.wide ? 10 : 7, under: true }] });
      answers(f, s, P, { key: "chart", v: "low", name: "“Shakespeare”", fan: 0, words: [["J-\u2060lens", nth(place.J[words.now])], ["logit lens", nth(place.logit[words.now])]], a: smooth(p4 * 3 - 2), said: words.a });
    }

    const m = P.text.mark, mid = midAt(P, pos), long = P.long + 8, r = ringAt(P, pos), A = put(P, (P.u0 + r) / 2, P.top), B = put(P, (r + P.end) / 2, P.top), Q = put(P, mid, P.low), R = put(P, r, P.top), la = r - P.u0 - P.gap / 2, lb = P.end - r - P.gap / 2, busy = s.step > 0 && s.step < 3;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, ...(busy ? { name: "Other texts", note: "The matrix is computed once on 283 texts and then used for any input." } : { name: "The sentence", note: "Input to Qwen3.5-2B. The line is the residual stream of its last token." }), to: "token" });
    if (la > 12) f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: told ? `Layers 0 to ${told}` : "Layer 0", note: "Every layer has its own J-\u2060lens. This one belongs to the last of these layers.", to: "layer" });
    if (lb > 12) f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? lb : long, h: P.wide ? long : lb, round: 12, name: told < N - 2 ? `Layers ${told + 1} to ${N - 1}` : `Layer ${N - 1}`, note: "The matrix approximates the average effect of these layers on a change.", to: "layer" });
    f.part({ id: "vector", x: R.x, y: R.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: `The vector after layer ${told}`, note: busy ? `Entry ${I + 1} of 2,048 is raised slightly here and at all other tokens.` : "2,048 numbers. The squares show the first twelve.", to: "vector" });
    if (s.step < 4) f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: "The matrix J", note: s.step === 2 ? `This column is the average change at the last layer when entry ${I + 1} is raised.` : "The first 12 × 12 of 2,048 × 2,048 entries. Each column is the effect of one entry of the vector.", to: "weights" });
    if (!busy) {
      if (s.step < 4) { const L = put(P, P.end + 3.5, (P.top + P.low) / 2), tall = P.low - P.top - 4.6 * P.z; f.part({ id: "last", x: L.x, y: L.y, w: P.wide ? 40 : Math.max(40, tall), h: P.wide ? Math.max(40, tall) : 28, round: 12, name: "The unembedding", note: "The model’s own unembedding.", to: "logits" }); }
      answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
      const w = top.J[told][0]; answersPart(f, P, "low", { id: "read", name: `J-\u2060lens after layer ${told}`, note: `“${w[0]}” is the top token with ${share(w[1])}. “Shakespeare” ranks ${nth(place.J[told])}.` });
    } else { const q = put(P, P.end + 3.5 * P.cell, P.top); f.part({ id: "change", x: q.x, y: q.y, w: P.wide ? 7.5 * P.cell : P.long + 20, h: P.wide ? P.long + 8 : 7.5 * P.cell, round: 8, name: "The change at the last layer", note: s.step === 1 ? "The first twelve of 2,048 entries for one text. Measured on Qwen3.5-2B." : "Five texts side by side. The change is nearly the same in each." }); }
  },
} satisfies Scene;

/** Texts as lines without words, each with its own way into the model. `more`: how far the ones after the first are there. */
function texts(f: Frame, s: Play, P: Plan, a: number, more: number) {
  const C = s.C, n = TEXTS.length, wide = P.wide ? P.text.wide * 0.62 : (P.w - 4 * 12) / n, tall = P.wide ? Math.min((P.low + P.side / 2 - (P.top - P.long / 2)) / n - 12, P.z * 2.2) : Math.min(P.text.deep, P.z * 1.7), t = Math.max(3, tall * 0.13);
  for (let i = 0; i < n; i += 1) {
    const k = a * (i ? smooth(more * 2 - (i - 1) * 0.25) : 1), x = P.wide ? wide / 2 : wide / 2 + i * (wide + 12), y = P.wide ? P.top + i * (tall + 12) : tall / 2;
    if (k < 0.004) continue;
    for (let l = 0; l < 4; l += 1) { const w = wide * [1, 0.94, 0.98, 0.6][l]; f.cell(x - (wide - w) / 2, y + (l - 1.5) * tall * 0.29, w, t, C.lit(0, 0.55), { r: t / 2, a: k }); }
    flowTo(f, P, P.wide ? [x + wide / 2 + 6, y] : [tall + 4, x], [P.u0 + 2, P.top], C.ramp(0), { w: i ? 1.8 : P.thin, a: k * (i ? 0.75 : 1) });
  }
}
/** The change at the last layer, a column for each text. From each of them one goes over to the matrix, and there the five lie on one another as their average. */
function changes(f: Frame, s: Play, P: Plan, a: number, p: number, mid: number) {
  const C = s.C, K = Math.min(P.cell, (P.long / M) * 1.12), cu = mid + (I - (M - 1) / 2) * P.cell;
  ENDS.forEach((col, t) => {
    const k = a * (t ? smooth(p * 6 - 0.4 - t * 0.35) : 1), u0 = P.end + K * (0.9 + t * 1.35), go = flow(clamp((p - 0.46 - t * 0.03) / 0.36));
    if (k < 0.004) return;
    col.forEach((v, q) => {
      const v0 = P.top + (q - (M - 1) / 2) * K, z = K * 0.86;
      block(f, P, u0, v0, z, z, C.lit(1, 0.05 + 0.95 * full(v)), { r: z * 0.26, a: k });
      if (go > 0 && go < 1) { const c = lerp(K, P.cell, go) * 0.86; block(f, P, lerp(u0, cu, go), lerp(v0, P.low + (q - (M - 1) / 2) * P.cell, go), c, c, C.lit(1, 0.05 + 0.95 * full(lerp(v, matrix.J[q][I], go))), { r: c * 0.26, a: k * (1 - smooth(go * 12 - 11)) }); }
    });
  });
}
