import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { answers, answersPart, AT, full, lastStep, midAt, model, N, next, planOf, put, ringAt, share, swap, top, way, write } from "../lens/way";
import data from "./data.json";

// Qwen3.5-2B at the last word of the sentence: the first words of the logit lens after every layer, and the first twelve numbers of the vector there.
const EARLY = 8, LAST = N - 2;

export default {
  secs: [0, 1.4, 1.3, 1.3],
  controls: [{ kind: "slider", id: "layer", label: "Layer", from: 3, until: 3, min: 0, max: LAST, step: 1, value: 20 }],
  draw(f, s) {
    const P = planOf(s), p1 = s.p(1), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), goal = s.step < 2 ? AT : s.step === 2 ? EARLY : (s.state.layer as number), pos = s.to("pos", goal, s.step === 3 ? 0.3 : 0.9), now = clamp(Math.round(pos), 0, LAST);
    // The layers after the ring go dark: the lens leaves them out. The ones it has passed stay lit.
    const left = smooth(p1), lit = (l: number) => Math.min(smooth(come * 2 - (0.6 * l) / N), 1 - left * smooth(l - pos + 0.2));
    write(f, s, P.text);
    model(f, s, P, { pos, lit, ring: smooth(come * 3 - 1.4) });
    way(f, s, P, { pos, t: smooth(come * 2 - 1), vector: (i) => { const a = Math.floor(pos), b = Math.min(a + 1, LAST), u = pos - a; return lerp(full(data.h[a][i], 1.3), full(data.h[b][i], 1.3), u); } });
    lastStep(f, s, P, { from: left });
    // The reading changes with the ring; on its way past other layers nothing is written.
    const said = swap(s, "said", Math.abs(pos - goal) < 0.6 || s.step === 3 ? now : goal), words = top.logit[said.now];
    answers(f, s, P, { key: "low", v: "low", name: "logit lens", words, a: smooth(come * 4 - 3), said: said.a * (s.step === 3 || said.now !== goal ? 1 : 1 - smooth((Math.abs(pos - goal) - 0.2) / 2)) });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: next, a: smooth(come * 4 - 3) * (1 - smooth(p1 * 2.4)) });

    const m = P.text.mark, mid = midAt(P, pos), long = P.long + 8, r = ringAt(P, pos), a = (P.u0 + r) / 2, b = (r + P.end) / 2, A = put(P, a, P.top), B = put(P, b, P.top), Q = put(P, mid, P.low), R = put(P, r, P.top), L = put(P, P.end + 3.5, s.step ? P.low : (P.top + P.low) / 2), la = r - P.u0 - P.gap / 2, lb = P.end - r - P.gap / 2;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "Input to Qwen3.5-2B. The line is the residual stream of its last token.", to: "token" });
    if (la > 12) f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: now ? `Layers 0 to ${now}` : "Layer 0", note: "The lens decodes the vector after the last of these layers.", to: "layer" });
    if (lb > 12) f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? lb : long, h: P.wide ? long : lb, round: 12, name: now < N - 2 ? `Layers ${now + 1} to ${N - 1}` : `Layer ${N - 1}`, note: s.step ? "The logit lens skips them." : "The model runs these layers. The lens skips them.", to: "layer" });
    f.part({ id: "vector", x: R.x, y: R.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: `The vector after layer ${now}`, note: "2,048 numbers. The squares show the first twelve.", to: "vector" });
    f.part({ id: "way", x: Q.x, y: Q.y, w: P.wide ? P.side + 8 : 44, h: P.wide ? 44 : P.side + 8, round: 12, name: "No matrix in between", note: "The vector goes to the unembedding unchanged.", to: "residual-stream" });
    f.part({ id: "last", x: L.x, y: L.y, w: P.wide ? 40 : 90, h: P.wide ? 90 : 28, round: 12, name: "The unembedding", note: "The model’s own unembedding: one logit for each of the 248,320 tokens.", to: "logits" });
    if (!s.step) answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
    answersPart(f, P, "low", { id: "read", name: `Logit lens after layer ${now}`, note: `“${top.logit[now][0][0]}” is the top token with ${share(top.logit[now][0][1])}.${top.logit[now][0][0].startsWith("_") ? " It is a blank to fill in." : now === EARLY ? " No word fits the sentence." : ""}` });
  },
} satisfies Scene;
