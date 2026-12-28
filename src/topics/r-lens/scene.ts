import type { Frame } from "../../engine/frame";
import { clamp, lerp, smooth, TAU } from "../../engine/maths";
import type { Play, Scene } from "../../engine/play";
import shared from "../lens/data.json";
import { answers, answersPart, AT, chart, flowTo, full, lastStep, matrix, midAt, model, N, next, nth, passage, place, planOf, put, ringAt, share, swap, top, way, write, type Plan } from "../lens/way";
import data from "./data.json";

// The R-lens for Qwen3.5-2B (Standard Logits), and two readings of whole runs: the places of “Japan” in DeepSeek-V4-Flash after every second layer, read off the figure in
// the R-lens post (places from 10,000 up are rounded there), and those of “Shakespeare” in Qwen3.5-2B, measured by us.
const JAPAN = data.japan, SUSHI = "The capital of the country where sushi".split(" "), WHERE = JAPAN.at, COUNT = JAPAN.layers.length, LAST = N - 2, GATES = 5;

export default {
  secs: [0, 1.7, 1.5, 1.8, 1.5],
  live: true,
  controls: [{ kind: "slider", id: "layer", label: "Layer", from: 4, until: 4, min: 0, max: LAST, step: 1, value: 6 }],
  draw(f, s) {
    const plan = planOf(s), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), japan = smooth(p3 * 2 - 0.5) * (1 - smooth(p4 * 2)), lines = smooth(p3 * 2.2 - 0.6), known = 1 - smooth(p3 * 3);
    // DeepSeek was read after 22 of its layers: they take the whole line, and two of the 24 leave it.
    const count = lerp(N, COUNT, japan), P: Plan = { ...plan, step: (plan.step * N) / count }, other = passage(s, SUSHI, plan.top);
    const goal = s.step < 3 ? AT : s.step === 3 ? WHERE : (s.state.layer as number), pos = s.to("pos", goal, s.step === 4 && p4 > 0.9 ? 0.3 : 0.9), told = clamp(Math.round(pos), 0, LAST);

    const said = clamp(1 - Math.min(japan, 1 - japan) * 5);
    if (japan < 0.5) write(f, s, P.text, { a: japan > 0 ? said : 1 }); else write(f, s, other, { a: said, key: "sushi" });
    model(f, s, { ...P, text: { ...P.text, mark: { x: lerp(P.text.mark.x, other.mark.x, japan), y: lerp(P.text.mark.y, other.mark.y, japan), w: lerp(P.text.mark.w, other.mark.w, japan), h: P.text.mark.h } } }, { pos, name: `layer ${japan > 0.5 ? JAPAN.layers[Math.min(told, COUNT - 1)] : told}`, said: japan > 0 && japan < 1 ? said : 1, lit: (l) => smooth(come * 2 - (0.6 * l) / N), ring: smooth(come * 3 - 1.4), show: (l) => clamp(count - l), count });

    // Out of the matrix come the gates of the later layers, through which it was measured: first the J-lens's, that move with every change, then the R-lens's, that stand still.
    const open = smooth(p1 * 2.4 - 0.5), still = smooth(p2 * 1.6), square = 1 - smooth(p1 * 3);
    const t = s.still ? 3 : s.t, sway = (g: number) => (1 - still) * (0.62 * Math.sin(g * 1.15 - (t * TAU) / 7) + 0.38 * Math.sin(g * 2.1 + (t * TAU) / 5.2));
    way(f, s, P, { pos, a: 1 - smooth(p3 * 2.6), t: smooth(come * 2 - 1), m: 1, cell: (q, i) => full(matrix.R[q][i]), seen: () => clamp(square), out: (q) => full(shared.end.R[q], 1.3), came: () => clamp(square), right: clamp(square) });
    if (open > 0.004) gates(f, s, P, midAt(P, AT), open * (1 - smooth(p3 * 3)), sway);

    lastStep(f, s, P, { low: 1 - lines });
    const who = swap(s, "who", s.step === 1 ? "J" : "R");
    answers(f, s, P, { key: "low", v: "low", name: `${who.now}-\u2060lens`, words: top[who.now as "J"][AT], a: smooth(come * 4 - 3) * known, said: who.a });
    const model2 = swap(s, "model", s.step === 3 ? "deepseek" : "qwen");
    answers(f, s, P, { key: "top", v: "top", name: model2.now === "qwen" ? "the model" : "DeepSeek-V4-Flash", words: model2.now === "qwen" ? next : [["43 layers", ""]], a: smooth(come * 4 - 3), said: model2.a, fan: model2.now === "qwen" ? 1 : 0 });
    if (lines > 0.004) {
      const which = swap(s, "chart", s.step === 3 ? "Japan" : "Shakespeare"), jp = which.now === "Japan", at = Math.min(told, jp ? COUNT - 1 : LAST), R = jp ? JAPAN.R : place.R, J = jp ? JAPAN.J : place.J, grow = s.still ? 1 : jp ? clamp((p3 - 0.42) / 0.58) : clamp((p4 - 0.3) / 0.7);
      chart(f, s, P, { pos: Math.min(pos, (jp ? COUNT : N) - 1), a: lines * which.a, t: grow, of: jp ? JAPAN.known : undefined, layers: jp ? COUNT : N, lines: jp ? [{ key: "J", name: "J-\u2060lens", place: J, quiet: true, at: 8, under: true }, { key: "R", name: "R-\u2060lens", place: R, at: 18, under: true }] : [{ key: "R", name: "R-\u2060lens", place: R, at: 12 }, { key: "J", name: "J-\u2060lens", place: J, quiet: true, at: 9.5, under: true }] });
      answers(f, s, P, { key: "chart", v: "low", name: `“${which.now}”`, fan: 0, words: [["R-\u2060lens", nth(R[at])], ["J-\u2060lens", nth(J[at])]], a: smooth(lines * 2 - 1), said: which.a });
    }

    const m = P.text.mark, mid = midAt(P, pos), long = P.long + 8, r = ringAt(P, pos), A = put(P, (P.u0 + r) / 2, P.top), B = put(P, (r + P.end) / 2, P.top), Q = put(P, mid, P.low), O = put(P, r, P.top), la = r - P.u0 - P.gap / 2, lb = P.end - r - P.gap / 2, jp = s.step === 3, layer = jp ? JAPAN.layers[Math.min(told, COUNT - 1)] : told, end = jp ? 42 : N - 1;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: jp ? "Input to DeepSeek-V4-Flash. The line is the residual stream of “sushi”." : "Input to Qwen3.5-2B. The line is the residual stream of its last token.", to: "token" });
    if (la > 12) f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: layer ? `Layers 0 to ${layer}` : "Layer 0", note: jp ? "Every second layer is shown." : "Every layer has its own R-\u2060lens.", to: "layer" });
    if (lb > 12) f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? lb : long, h: P.wide ? long : lb, round: 12, name: layer < end - 1 ? `Layers ${layer + 1} to ${end}` : `Layer ${end}`, note: "The matrix approximates the average effect of these layers on a change.", to: "layer" });
    f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: `The vector after layer ${layer}`, note: "The input to the lens.", to: "vector" });
    if (s.step === 0) f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: "The matrix R", note: "Norms and gates stay constant. A product passes on half of the change of each factor.", to: "weights" });
    if (s.step === 1 || s.step === 2) f.part({ id: "gates", x: Q.x, y: Q.y, w: P.wide ? P.side * 1.3 : P.side + 8, h: P.wide ? P.side + 8 : P.side * 1.2, round: 12, name: "The gates of the later layers", note: s.step === 1 ? "A gate scales a value. Its size depends on the input vector." : "They stay constant. A product passes on half of the change of each factor." });
    if (s.step < 3) {
      { const L = put(P, P.end + 3.5, (P.top + P.low) / 2), tall = P.low - P.top - 4.6 * P.z; f.part({ id: "last", x: L.x, y: L.y, w: P.wide ? 40 : Math.max(40, tall), h: P.wide ? Math.max(40, tall) : 28, round: 12, name: "The unembedding", note: "The model’s own unembedding.", to: "logits" }); }
      answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
      { const k = s.step === 1 ? "J" : "R"; answersPart(f, P, "low", { id: "read", name: `${k}-\u2060lens after layer 18`, note: `“Shakespeare” is the top token with ${share(top[k][AT][0][1])}.` }); }
    } else answersPart(f, P, "low", { id: "read", name: jp ? "“Japan” after layer 8" : `“Shakespeare” after layer ${told}`, note: jp ? "Ranks read from the figure in the R-\u2060lens post. The vocabulary has 129,280 tokens." : "On our 16 sentences the J-\u2060lens ranks the word higher in 573 of 690 readings.", to: "j-lens" });
  },
} satisfies Scene;

/** The gates of the later layers, large: each a layer that is open in its middle, and the string that goes through them all. `sway`: how far each has moved aside. */
function gates(f: Frame, s: Play, P: Plan, mid: number, a: number, sway: (g: number) => number) {
  const C = s.C, u0 = mid - P.side / 2, u1 = P.end, far = P.side * 0.17, gap = P.side * 0.2, step = (u1 - u0 - P.side * 0.08) / GATES, deep = Math.min(step * 0.9, P.side * 0.2), at = (g: number) => u0 + (g + 0.72) * step, c = (g: number) => C.ramp((AT + 1 + g) / (N - 1));
  for (let g = 0; g < GATES; g += 1) {
    const v = P.low + far * sway(g), hot = s.at("gates");
    for (const k of [-1, 1]) {
      const outer = P.low + (k * P.side) / 2, inner = v + (k * gap) / 2, q = put(P, at(g), (outer + inner) / 2), len = Math.abs(outer - inner);
      f.of("gates", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : len, P.wide ? len : deep, c(g), { line: 3 + hot, right: P.wide, a, id: `gate${g}${k}` }));
    }
  }
  // From the vector the string goes round to the first gate, and bends through them as they stand.
  const pts: [number, number][] = [[u0 - P.z * 0.2, P.low + far * sway(0) * 0.6], ...Array.from({ length: GATES }, (_, g): [number, number] => [at(g), P.low + far * sway(g)]), [u1, P.low]];
  const A = put(P, u0 - 2, P.row), B = put(P, u0 - P.z * 1.5, P.row), D = put(P, u0 - P.z * 1.5, pts[0][1]), E = put(P, pts[0][0] + 0.6, pts[0][1]);
  f.curve(A.x, A.y, B.x, B.y, D.x, D.y, E.x, E.y, c(0), { w: P.thin, a, silk: false });
  for (let i = 0; i < pts.length - 1; i += 1) flowTo(f, P, [pts[i][0] - 0.6, pts[i][1]], [pts[i + 1][0] + 0.6, pts[i + 1][1]], c(clamp(i - 1, 0, 4)), { w: P.thin, to: c(clamp(i, 0, 4)), a });
}
