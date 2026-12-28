import type { Frame } from "../../engine/frame";
import { clamp, flow, hash, lerp, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { answers, answersPart, bars, block, flowTo, full, lastStep, midAt, model, planOf, put, ringAt, way, write, type Plan } from "../lens/way";
import data from "./data.json";

// The J++ lens for Qwen3.6-27B, from its post and its files: the sentence and its readings after layer 32 of 64, twelve by twelve numbers of the matrix there, how many of the
// places in the texts fall into each of the eight groups, the weights of the eight, and how often each lens has the word among its first ten.
const WORDS = "… the organ that pumps blood through the body has this many chambers :".split(" "), SHORT = ["…", ...WORDS.slice(-5)], COUNT = 22, POS = 10, { share, weight } = data.groups, E = share.length, HEAVY = Math.max(...weight);
const DOTS = share.flatMap((n, g) => Array.from({ length: n }, (_, i) => ({ g, i }))), RECALL: [string, number][] = [["J++ lens", data.recall["J++"]], ["R-\u2060lens", data.recall.R], ["J-\u2060lens", data.recall.J], ["logit lens", data.recall.logit]];

export default {
  secs: [0, 1.9, 1.5, 1.6, 1.5],
  draw(f, s) {
    const words = textFor(s), plan = planOf(s, words, words === WORDS ? roomFor(s) : undefined), P: Plan = { ...plan, step: (plan.step * 24) / COUNT }, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), square = 1 - smooth(p1 * 3), gone = 1 - smooth(p4 * 2.4), said = Math.max(1 - smooth(p1 * 3), smooth(p3 * 4 - 3)) * gone, mid = midAt(P, POS);
    write(f, s, P.text);
    model(f, s, P, { pos: POS, name: "layer 32", said: P.wide ? 1 : square, count: COUNT, show: (l) => clamp(COUNT - l), lit: (l) => smooth(come * 2 - (0.6 * l) / COUNT), ring: smooth(come * 3 - 1.4) });
    way(f, s, P, { pos: POS, a: square, t: smooth(come * 2 - 1), m: 1, from: POS / (COUNT - 1), vector: (i) => 0.45 + 0.4 * hash(i + 3), out: (i) => 0.45 + 0.4 * hash(i + 40), cell: (q, i) => full(data.matrix[q][i], 0.6) });
    if (p1 > 0.1 && gone > 0) groups(f, s, P, gone, p1, p2, p3, mid);
    lastStep(f, s, P, { low: Math.max(1 - smooth(p1 * 3), smooth(p3 * 3 - 1)) * gone });
    answers(f, s, P, { key: "low", v: "low", name: "J++ lens", words: [["heart", ""]], a: smooth(come * 4 - 3) * said });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: [["4", ""]], a: smooth(come * 4 - 3) });
    if (p4 > 0) bars(f, s, P, { t: p4, full: 60, rows: RECALL, part: { name: "Hidden word in the top ten", note: "At any of seven layers. Mean over five tasks. Tokens without a letter or digit are excluded for all four lenses." } });

    const m = P.text.mark, long = P.long + 8, r = ringAt(P, POS), A = put(P, (P.u0 + r) / 2, P.top), B = put(P, (r + P.end) / 2, P.top), Q = put(P, mid, P.low), O = put(P, r, P.top), la = r - P.u0 - P.gap / 2, lb = P.end - r - P.gap / 2;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: words === WORDS ? "It begins with “Fact: In humans”. Input to Qwen3.6-27B." : "It begins with “Fact: In humans, the organ that pumps blood through the body”. Input to Qwen3.6-27B.", to: "token" });
    f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: "Layers 0 to 32", note: "The model has 64 layers. Every third one is shown.", to: "layer" });
    f.part({ id: "later", x: B.x, y: B.y, w: P.wide ? lb : long, h: P.wide ? long : lb, round: 12, name: "Layers 33 to 63", note: "The matrix approximates the average effect of these layers on a change.", to: "layer" });
    f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The vector after layer 32", note: "5,120 numbers. The input to the lens.", to: "vector" });
    if (s.step === 0) f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: "The matrix", note: "The first 12 × 12 of 5,120 × 5,120 entries. Stronger color means larger.", to: "weights" });
    if (s.step > 0 && s.step < 4) Array.from({ length: E }, (_, g) => { const q = seat(P, g); f.part({ id: `g${g}`, x: q.x, y: q.y, w: q.w, h: q.h, round: 10, name: `Cluster ${g + 1}`, note: s.step < 3 ? s.step === 1 ? `${share[g]}% of all token positions. The layout of the dots is a sketch.` : "An R-\u2060lens computed on this cluster alone. The squares are a sketch." : `Its weight is ${weight[g] < 0 ? `−${-weight[g]}` : weight[g]}%. By itself it finds the word in ${data.groups.found[g]}% of cases.` }); });
    answersPart(f, P, "top", { id: "next", name: "The model’s answer", note: "“heart” appears neither in the prompt nor in the answer." });
    if (s.step === 0 || s.step === 3) answersPart(f, P, "low", { id: "read", name: "J++ lens after layer 32", note: "Its top token is “heart”. The J-\u2060lens has a blank and the R-\u2060lens has three dots." });
  },
} satisfies Scene;

/** How wide the sentence may run: wider where there is little height over the layers. */
const roomFor = (s: Play) => [12.4, 15, 18].find((r) => !s.wide || planOf(s, WORDS, r).text.at[0].y > s.big * 0.6) ?? 18;
/** Eight groups with their weights need room side by side: where the whole excerpt leaves too little, as on a small phone on its side, only its end is shown. */
const textFor = (s: Play) => { if (!s.wide) return WORDS; const P = planOf(s, WORDS, roomFor(s)); return (P.end - P.u0) / E < measure("−11%", s.small) + 6 ? SHORT : WORDS; };
/** Where a group stands: beside one another under the layers, or under one another beside them. */
function seat(P: Plan, g: number) {
  const from = P.wide ? P.u0 : P.u0 + P.small, pitch = ((P.wide ? P.end : P.end) - from) / E, u = from + (g + 0.42) * pitch, v0 = P.wide ? P.top + P.long / 2 + P.small * 0.4 : P.w * 0.41, v1 = P.wide ? P.h : P.w, q = put(P, u, (v0 + v1) / 2);
  return { u, pitch, v0, v1, x: q.x, y: q.y, w: P.wide ? pitch - 2 : v1 - v0, h: P.wide ? v1 - v0 : pitch - 2 };
}
function groups(f: Frame, s: Play, P: Plan, a: number, p1: number, p2: number, p3: number, mid: number) {
  const C = s.C, d0 = POS / (COUNT - 1), one = seat(P, 0), span = P.wide ? P.low - one.v0 : P.w * 0.44, dot = clamp(Math.min(one.pitch * 0.1, span * 0.055), 3.6, 9), vDots = P.wide ? one.v0 + span * 0.24 : P.w * 0.47, side = Math.min(one.pitch * 0.74, span * 0.34), vBox = P.wide ? P.low - span * 0.3 : P.w * 0.605, join = P.low;
  // Every place in the texts is a dot: first all of them together under the ring, then each in its group.
  for (const { g, i } of DOTS) {
    const q = seat(P, g), ang = i * 2.39996, rad = dot * 0.72 * Math.sqrt(i + 0.35), n = g * 31 + i, w = hash(n) * Math.PI * 2, far = Math.sqrt(hash(n + 500)) * P.side * 0.62, go = flow(stagger(clamp((p1 - 0.42) / 0.58), hash(n + 900), 0.4)), come = smooth(p1 * 5 - 0.6 - 0.8 * hash(n + 70));
    if (come < 0.004) continue;
    const u = lerp(mid + Math.cos(w) * far * (P.wide ? 1.5 : 0.8), q.u + Math.cos(ang) * rad, go), v = lerp((P.wide ? P.low - span * 0.35 : P.low) + Math.sin(w) * far * 0.8, vDots + Math.sin(ang) * rad, go);
    block(f, P, u, v, dot * 1.1, dot * 1.1, C.lit(d0, 0.55 + 0.45 * go), { r: dot, a: a * come });
  }
  for (let g = 0; g < E; g += 1) {
    const q = seat(P, g), k = smooth(p2 * 2.6 - 0.12 * g - 0.3), hot = s.at(`g${g}`), on = lerp(1, weight[g] > 0 ? 1 : 0.35, smooth(p3 * 3)), n = 5, c = side / n;
    if (k > 0.004) {
      if (vBox - side / 2 - 3 - vDots - dot * 4.6 > 5) flowTo(f, P, [q.u, vDots + dot * 4.6], [q.u, vBox - side / 2 - 3], C.ramp(d0), { w: 2, a: a * k, t1: k });
      for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) block(f, P, q.u + (x - 2) * c, vBox + (y - 2) * c, c * 0.84 * k, c * 0.84 * k, C.lit(lerp(d0, 1, x / 4), on * (x === y ? 1 : 0.15 + 0.4 * hash(g * 25 + y * 5 + x)) * (1 - 0.15 * hot)), { r: c * 0.22, a: a * k });
    }
    const w = smooth(p3 * 2.4 - 0.12 * g), neg = weight[g] < 0;
    if (w > 0.004) {
      const thick = 1.4 + (Math.abs(weight[g]) / HEAVY) * P.z * 0.4, m = q.u + Math.min(q.pitch * 0.45, P.z);
      const A = put(P, q.u, vBox + side / 2 + 3), B = put(P, q.u, join), D = put(P, m, join), T = put(P, m, join);
      f.curve(A.x, A.y, lerp(A.x, B.x, 0.8), lerp(A.y, B.y, 0.8), lerp(B.x, D.x, 0.4), lerp(B.y, D.y, 0.4), T.x, T.y, neg ? C.ink3 : C.ramp(1), { w: neg ? 2 : thick, w1: neg ? 2 : P.thin, a: a * w, t1: w, silk: false, against: neg });
      const L = put(P, q.u, P.wide ? join + P.z * 0.5 + P.small * 0.75 : P.w - P.small * 1.1);
      if (!P.wide || q.pitch > measure("−11%", P.small) + 4) f.word(`w${g}`, `${neg ? "−" : ""}${Math.abs(weight[g])}%`, L.x, L.y, { size: P.small, tone: neg ? "ink2" : "ink", a: a * w });
    }
  }
  const j = smooth(p3 * 2.2 - 1);
  if (j > 0) { const u = seat(P, 0).u + Math.min(seat(P, 0).pitch * 0.45, P.z); flowTo(f, P, [u, join], [P.end, P.low], C.ramp(1), { w: P.thin, a: a * j, t1: j }); }
}
