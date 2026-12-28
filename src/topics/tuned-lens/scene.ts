import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { answers, answersPart, AT, full, lastStep, midAt, model, N, next, planOf, put, ringAt, share, swap, top, way, write } from "../lens/way";
import data from "./data.json";

// A tuned lens for Qwen3.5-2B, trained by us: one matrix (and one vector that is added) for each layer, from the logit lens on. Kept after so many steps: what it reads
// after layer 18, the first twelve by twelve numbers of the matrix, and how far its words are from the model's own answer on texts it wasn't trained on (KL, in nats).
interface Kept { step: number; top: [string, number][]; off: number; M: number[][] }
const TRAIN = data.train as unknown as Kept[], DONE = TRAIN.length - 1, LAST = N - 2, EARLY = 6;
const SECS = [0, 1.2, 4.2, 1.4];

export default {
  secs: SECS,
  controls: [
    { kind: "slider", id: "kept", label: "Training", from: 2, until: 2, min: 0, max: DONE, step: 1, value: DONE, show: (v) => `${TRAIN[v].step}` },
    { kind: "slider", id: "layer", label: "Layer", from: 3, until: 3, min: 0, max: LAST, step: 1, value: EARLY },
  ],
  draw(f, s) {
    const C = s.C, P = planOf(s), st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6);
    SECS[1] = s.step >= 1 ? 1.2 : 0.8; SECS[2] = s.step === 2 ? 4.2 : 0.8;
    // Training plays once by itself; as soon as a hand takes the slider, it has it.
    if (s.step === 2 && p2 < 1 && !s.still) { const k = Math.round(DONE * clamp((p2 - 0.08) / 0.86)); if (st.told !== undefined && st.kept !== st.told) st.hand = true; if (!st.hand) { st.told = k; if (st.kept !== k) { st.kept = k; s.dial("kept", k); } } }
    else { if (s.step !== 2) st.hand = false; if (st.told !== undefined && !st.hand && st.kept !== DONE) { st.kept = DONE; s.dial("kept", DONE); } st.told = undefined; }
    const want = s.step === 0 || s.step === 3 ? DONE : s.step === 1 ? 0 : (st.kept as number), kept = s.to("kept", want, 0.35), a0 = clamp(Math.floor(kept), 0, DONE), a1 = Math.min(a0 + 1, DONE), u = kept - a0;
    const goal = s.step < 3 ? AT : (st.layer as number), pos = s.to("pos", goal, s.step === 3 && p3 > 0.9 ? 0.3 : 0.9), l0 = clamp(Math.floor(pos), 0, LAST), l1 = Math.min(l0 + 1, LAST), v = pos - l0, moved = s.to("moved", s.step === 3 ? 1 : 0, 0.5);

    write(f, s, P.text);
    model(f, s, P, { pos, lit: (l) => smooth(come * 2 - (0.6 * l) / N), ring: smooth(come * 3 - 1.4) });
    const cell = (q: number, i: number) => lerp(lerp(full(TRAIN[a0].M[q][i]), full(TRAIN[a1].M[q][i]), u), lerp(full(data.layers[l0][q][i]), full(data.layers[l1][q][i]), v), moved);
    way(f, s, P, { pos, t: smooth(come * 2 - 1), m: 1, cell, vector: (i) => lerp(full(data.h[l0][i], 1.3), full(data.h[l1][i], 1.3), v), out: (i) => lerp(full(data.h[l0][i], 1.3), lerp(full(data.out[l0][i], 1.3), full(data.out[l1][i], 1.3), v), Math.max(moved, clamp(kept / 4))) });
    lastStep(f, s, P);
    const now = s.step === 3 ? { id: `l${goal}`, words: top.tuned[goal] } : { id: `k${want}`, words: want === DONE ? top.tuned[AT] : want === 0 ? top.logit[AT] : TRAIN[want].top }, said = swap(s, "said", now, (q) => q.id);
    answers(f, s, P, { key: "low", v: "low", name: "tuned lens", words: said.now.words, a: smooth(come * 4 - 3), said: said.a });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: next, a: smooth(come * 4 - 3) });

    // How far apart the two answers are: a bar between them.
    const gap = smooth(p1 * 2 - 1) * (1 - smooth(p3 * 2.5)), off = lerp(TRAIN[a0].off, TRAIN[a1].off, u);
    if (gap > 0) {
      const long = (P.wide ? P.w - P.end - P.fan : P.w * 0.36) * (off / TRAIN[0].off), x = P.wide ? P.end + P.fan : P.low - P.w * 0.18, tight = P.wide && P.low - P.top < 6.3 * P.z, y = tight ? (P.top + P.low) / 2 - 0.64 * P.z + P.small * 0.2 : P.wide ? (P.top + P.low) / 2 - P.z * 0.15 : P.u0 + P.small * 0.9;
      f.word("off", "KL", x, y - P.small * 0.2, { size: P.small, align: -1, tone: "ink2", a: gap }); f.word("offn", off.toFixed(1), x + P.small * 1.7, y - P.small * 0.2, { size: P.small, align: -1, tone: "ink", a: gap });
      if (!tight) f.of("off", () => f.cell(x + long / 2, y + P.small * 0.95, long, 6, C.ink3, { r: 3, a: gap }));
      f.part({ id: "off", x: x + P.w * (P.wide ? 0.07 : 0.18), y: y + P.small * 0.3, w: P.wide ? P.w * 0.14 + 16 : P.w * 0.4, h: 44, round: 8, name: "KL divergence from the model’s output", note: `Measured on held-out text. It falls from ${TRAIN[0].off.toFixed(1)} to ${TRAIN[DONE].off.toFixed(1)} nats.` });
    }

    const m = P.text.mark, mid = midAt(P, pos), long = P.long + 8, r = ringAt(P, pos), A = put(P, (P.u0 + r) / 2, P.top), B = put(P, (r + P.end) / 2, P.top), Q = put(P, mid, P.low), R = put(P, r, P.top), la = r - P.u0 - P.gap / 2, lb = P.end - r - P.gap / 2, near = Math.round(pos);
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "Input to Qwen3.5-2B. The line is the residual stream of its last token.", to: "token" });
    if (la > 12) f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: near ? `Layers 0 to ${near}` : "Layer 0", note: "Every layer has its own matrix. This one belongs to the last of these layers.", to: "layer" });
    if (lb > 12) f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? lb : long, h: P.wide ? long : lb, round: 12, name: near < N - 2 ? `Layers ${near + 1} to ${N - 1}` : `Layer ${N - 1}`, note: "The matrix replaces these layers. It is trained to predict their output.", to: "layer" });
    f.part({ id: "vector", x: R.x, y: R.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: `The vector after layer ${near}`, note: "2,048 numbers. The squares show the first twelve.", to: "vector" });
    f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: "The trained matrix", note: s.step === 1 ? "Ones on the diagonal and zeros elsewhere. The output equals the input." : "The first 12 × 12 of 2,048 × 2,048 entries. Stronger color means larger.", to: "weights" });
    const L = put(P, P.end + 3.5, (P.top + P.low) / 2), tall = P.low - P.top - 4.6 * P.z;
    f.part({ id: "last", x: L.x, y: L.y, w: P.wide ? 40 : Math.max(40, tall), h: P.wide ? Math.max(40, tall) : 28, round: 12, name: "The unembedding", note: "The model’s own unembedding. Only the matrix is trained.", to: "logits" });
    answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "The training target for the matrix.", to: "logits" });
    const w = now.words[0]; answersPart(f, P, "low", { id: "read", name: `Tuned lens after layer ${s.step === 3 ? goal : AT}`, note: s.step === 1 ? "Identical to the logit lens." : s.step === 3 && goal === EARLY ? "“the” with 42%. The J-\u2060lens has “poets” there." : `“${w[0]}” is the top token with ${share(w[1])}.` });
  },
} satisfies Scene;
