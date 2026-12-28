import type { Frame } from "../../engine/frame";
import { SLOT } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { answers, answersPart, bars, full, lastStep, model, N, passage, path, planOf, put, ringAt, share, way, write, type Plan } from "../lens/way";
import data from "./data.json";

// The chain lens on one sentence, run by us on Qwen3.5-2B: the J-lens reads the first token and the multi-token prediction head that the
// model came with writes on from it. The two scores are table 1 of the post (WorkspaceBench, the mean over 28 families of tests).
const TEXT = "… into sugar. This process is called".split(" "), POS = data.chain.layer, PIECES: [string, string] = [data.chain.first[0] as string, data.chain.then], SCORES: [string, number][] = [["Chain lens", 42], ["J-\u2060lens", 32]];

export default {
  secs: [0, 1.4, 2.4, 1.9],
  draw(f, s) {
    const p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), come = s.still ? 1 : clamp((s.t - 0.2) / 1.8), P = planOf(s, TEXT), mid = P.u0 + Math.max((P.end - P.u0) * 0.42, P.side / 2 + 4), a = 1 - smooth(p3 * 2.6);
    write(f, s, P.text, { a: 1, key: "chain" });
    model(f, s, P, { pos: POS, name: `layer ${POS}`, said: 1, ring: smooth(come * 3 - 1.4), lit: (l) => smooth(come * 2 - (0.6 * l) / N) });
    lastStep(f, s, P, { low: a });
    way(f, s, P, { pos: POS, mid, a, t: smooth(come * 2 - 1), m: 1, right: a, vector: (i) => full(data.chain.h[i], 1.3), out: (i) => full(data.chain.out[i], 1.3), came: () => 1, cell: (q, i) => full(data.chain.M[q][i]), seen: () => 1, to: 1 });
    // The head steps back while the J-lens alone reads the first token, and then writes the second.
    const there = p2 > 0 ? smooth(p2 * 4) : 1 - smooth(p1 * 2.4), reads = p1 > 0 && p1 < 1 ? Math.max(1 - smooth(p1 * 6), smooth(p1 * 2.4 - 1.2), s.to("calm", s.step < 1 ? 1 : 0, 0.25)) : 1;
    if (a > 0.004) head(f, s, P, a, smooth(come * 4 - 2.6) * there, p2 > 0 && p2 < 1 ? clamp(p2 * 1.5 - 0.3) : p2 > 0 ? 1 : 1 - smooth(p1 * 2.4), mid, reads);
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: data.chain.next as [string, number][], a: smooth(come * 4 - 3) * (P.wide ? 1 : a), said: 1, fan: 1 });
    if (p3 > 0) bars(f, s, P, { t: p3, full: 60, rows: SCORES, part: { name: "WorkspaceBench", note: "Mean pass rate over 28 test families. The oracle lens scores highest but has to be trained." } });

    const long = P.long + 8, r = ringAt(P, POS), A = put(P, (P.u0 + r) / 2, P.top), O = put(P, r, P.top), W = put(P, mid, P.low), la = r - P.u0 - P.gap / 2, m = P.text.mark;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "It begins with “Plants turn sunlight and carbon dioxide”. The model is Qwen3.5-2B." });
    f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: `Layers 0 to ${POS}`, note: `The lens decodes the residual stream after layer ${POS}.`, to: "layer" });
    f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The decoded vector", note: "It is the input to the J-\u2060lens and to every step of the head.", to: "vector" });
    if (s.step === 3) return;
    answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "A colon has 21% and a line break 15%. “photos” is third.", to: "logits" });
    f.part({ id: "way", x: W.x, y: W.y, w: P.side + 8, h: P.side + 8, round: 12, name: "The J-\u2060lens", note: `Its top token here is “photos” with ${share(data.chain.first[1] as number)}.`, to: "j-lens" });
    if (s.step !== 1) {
      const H = put(P, headAt(P, mid), P.low); f.part({ id: "head", x: H.x, y: H.y, w: P.wide ? 44 : P.side * 0.8, h: P.wide ? P.side * 0.8 : 40, round: 12, name: "Multi-token prediction head", note: "One extra layer that Qwen3.5 was trained with. It predicts the token after a given one." });
      answersPart(f, P, "low", { id: "read", name: "“photosynthesis”", note: "Two tokens. The head then repeats the same word." });
    }
  },
} satisfies Scene;

const headAt = (P: Plan, mid: number) => lerp(mid + P.side / 2 + 8 + P.cell, P.end, 0.56);
/** One extra layer takes the vector that the J-lens carried to the end and the last token written, and gives the next token. `on`: how much of it is there; `t`: how far it has come; `first`: how much of the first token is there. */
function head(f: Frame, s: Play, P: Plan, a: number, on: number, t: number, mid: number, first: number) {
  const C = s.C, u = headAt(P, mid), q = put(P, u, P.low), deep = P.step * 1.5, long = P.side * 0.8, c1 = C.ramp(1), c0 = C.ramp(0), g = P.z * 0.8, under = P.low + P.side / 2 + P.z * (P.wide && P.h > 260 ? 0.75 : 0.45), edge = P.end + 3.5, into = u - P.step * 1.6, hot = s.at("head");
  f.of("head", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : long, P.wide ? long : deep, c1, { line: 3.4 + hot, right: P.wide, a: a * on, id: "head" }));
  // The word goes back to the front of that layer, and the next one comes out.
  path(f, P, [[edge, P.low + (P.wide ? 1.55 * P.z : P.w * 0.2)], [edge, under], [into, under], [into, P.low + P.z * 0.5], [u + deep * 0.2, P.low + P.z * 0.5]], c1, { w: 2.4, to: c0, a: a * on, t1: clamp(t * 2 - 0.6), r: g });
  // The pieces of the word, each a token.
  const pad = SLOT.pad * P.z * (P.wide ? 0.8 : 1), seam = P.z * 0.16, w = PIECES.map((x) => measure(x, P.z, 600)), all = w[0] + w[1] + 4 * pad + seam, x0 = P.wide ? Math.min(P.end + P.fan, P.w - all) : clamp(P.low - all / 2, 0, P.w - all), y = P.wide ? P.low : P.end + P.small * 2.1 + 0.5 * 1.45 * P.z, there = [first, smooth(t * 5 - 4) * on];
  f.word("lowname", on > 0.5 ? "chain lens" : "J-\u2060lens", P.wide ? x0 : P.low, P.wide ? y - 1.45 * P.z : P.end + P.small * 1.25, { size: P.small, align: P.wide ? -1 : 0, tone: "ink2", a });
  if (P.wide) f.string(P.end + 5, P.low, x0 - P.small * 0.45, y, c1, { w: 6, a: a * there[0], silk: false });
  PIECES.forEach((x, i) => { const left = x0 + (i ? w[0] + 2 * pad + seam : 0); f.cell(left + pad + w[i] / 2, y, w[i] + 2 * pad, SLOT.tall * P.z, C.wash2, { r: SLOT.r * P.z, a: a * there[i], id: `piece${i}` }); f.word(`piece${i}`, x, left + pad, y, { size: P.z, align: -1, weight: 600, tone: "ink", a: a * there[i] }); });
}
