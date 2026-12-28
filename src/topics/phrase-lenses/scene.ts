import type { Frame } from "../../engine/frame";
import { SLOT } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { answers, answersPart, flowTo, full, lastStep, midAt, model, N, next, passage, path, planOf, put, ringAt, share, swap, way, write, WORDS, type Plan } from "../lens/way";
import data from "./data.json";

// Two lenses, each on a sentence of its own. The template lens was built by us for Qwen3.5-2B; the oracle lens is read off the data of a figure in the
// workspace paper (figure 64, G, Claude Haiku 4.5): the first two of its ten phrases.
const TEXT = { template: WORDS, oracle: "The soldier marched into the night, ⏎".split(" ") }, KINDS = ["template", "oracle"] as const;
const POS = { template: data.template.layer, oracle: Math.round(data.oracle.at * 0.01 * N) - 1 }, WIDE = [1, 4, 7, 10], /** With little height between the two lists. */ LOW = [2, 5, 8], TALL = [3, 8];

export default {
  secs: [0, 1.9, 1.9],
  draw(f, s) {
    const p1 = s.p(1), p3 = s.p(2), come = s.still ? 1 : clamp((s.t - 0.2) / 1.8), kind: (typeof KINDS)[number] = s.step < 2 ? "template" : "oracle";
    // The room beside or over the layers is that of the longest sentence, so that nothing else moves when the sentence changes.
    const size = (k: (typeof KINDS)[number]) => { const q = passage(s, TEXT[k], 0); return s.wide ? q.wide : q.deep; }, most = KINDS.reduce((a, b) => (size(b) > size(a) ? b : a)), plan = planOf(s, TEXT[most]);
    const said = swap(s, "text", kind), now = said.now, own = passage(s, TEXT[now], plan.top), drop = plan.wide ? 0 : plan.text.deep - own.deep, at = passage(s, TEXT[kind], plan.top), dropAt = plan.wide ? 0 : plan.text.deep - at.deep;
    const mark = { x: s.to("mx", at.mark.x, 0.5), y: s.to("my", at.mark.y + dropAt, 0.5), w: s.to("mw", at.mark.w, 0.5), h: at.mark.h }, P: Plan = { ...plan, text: { ...own, at: own.at.map((q) => ({ ...q, y: q.y + drop })), mark } }, pos = s.to("pos", POS[kind], 0.9);
    const calm = s.to("calm", s.step < 1 ? 1 : 0, 0.25), rows = smooth(come * 3 - 1.6) * (1 - smooth(p3 * 2.6)), oracle = smooth(p3 * 2 - 0.7), left = 1 - smooth(p3 * 2.6), mid = midAt(P, POS.template), Q = !P.wide ? TALL : P.low - P.top > 6 * P.z ? WIDE : LOW;

    write(f, s, P.text, { a: said.a, key: now });
    model(f, s, P, { pos, name: now === "oracle" ? "67% through" : `layer ${POS[now]}`, said: said.a, ring: smooth(come * 3 - 1.4), lit: (l) => smooth(come * 2 - (0.6 * l) / N) });
    lastStep(f, s, P, { low: smooth(p3 * 3 - 1.6) });

    const T = data.template.rows, z0 = 0.06;
    way(f, s, P, { pos, mid, a: left, t: smooth(come * 2 - 1), m: 1, right: 0, vector: (i) => full(data.template.z[i], z0), out: () => 0, came: () => 0,
      cell: (q, i) => { const n = Q.indexOf(q); return n < 0 ? 0 : full(T[n].t[i], z0); }, seen: (q) => (Q.includes(q) ? 1 : 0), to: pos / (N - 1) });
    if (rows > 0.004) templates(f, s, P, rows, p1 > 0 && p1 < 1 ? lerp(p1 < 0.36 ? 1 - smooth(p1 / 0.36) : lin(p1, 0.38, 0.96), 1, calm) : clamp(come * 3 - 1.9), mid, Q);
    if (oracle > 0.004) copy(f, s, P, oracle, s.step === 2 ? p3 : 1, pos);
    const words = now === "template" ? next : ([["Haiku 4.5", ""]] as [string, string][]);
    answers(f, s, P, { key: "top", v: "top", name: "the model", words, a: smooth(come * 4 - 3) * (P.wide ? 1 : 1 - smooth(p3 * 2.4)), said: said.a, fan: now === "oracle" ? 0 : 1 });

    const long = P.long + 8, r = ringAt(P, pos), A = put(P, (P.u0 + r) / 2, P.top), O = put(P, r, P.top), W = put(P, mid, P.low), la = r - P.u0 - P.gap / 2, m = P.text.mark;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2 + drop, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: kind === "template" ? "Input to Qwen3.5-2B. The line is the residual stream of its last token." : "The first line of a rhyming couplet. Input to Claude Haiku 4.5.", to: "token" });
    f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: kind === "oracle" ? "The first 67% of the layers" : `Layers 0 to ${POS[kind]}`, note: kind === "oracle" ? "The paper gives depth in percent. The 24 layers shown are a sketch." : "The lens decodes the vector after the last of these layers.", to: "layer" });
    f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The decoded vector", note: kind === "template" ? "The vector is centered and whitened before the comparison." : "Both lenses decode one vector.", to: "vector" });
    if (s.step < 2) answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
    if (s.step < 2) {
      f.part({ id: "way", x: W.x, y: W.y, w: P.side + 8, h: P.side + 8, round: 12, name: "One vector for each word", note: "The mean vector just before that word in 12 texts. We computed it for 12,700 words." });
      answersPart(f, P, "low", { id: "read", name: "The nearest words", note: Q === WIDE ? "Cosine similarity. “Gielgud” is four tokens and “Macbeth” two. The mean over all words is 0.00." : "Cosine similarity. Words can span several tokens. The mean over all words is 0.00." });
    } else {
      const R = put(P, (P.u0 + P.end) / 2, P.low), tall = P.side * 0.8;
      f.part({ id: "copy", x: R.x, y: R.y, w: P.wide ? P.end - P.u0 : tall, h: P.wide ? tall : P.end - P.u0, round: 12, name: "The oracle", note: "A trained copy of the model. The paper does not say where the vector enters so that part is a sketch." });
      const w = P.wide ? P.w - P.end - P.fan * 0.5 : P.w, h = P.wide ? P.z * 6.6 : P.h - P.end - 6; f.part({ id: "read", x: P.wide ? P.w - w / 2 : P.w / 2, y: P.wide ? P.low : P.h - h / 2, w, h, round: 12, name: "Two of its ten phrases", note: "The next line has to rhyme with “night”. The phrases explain 31% of a vector’s variance on average." });
    }
  },
} satisfies Scene;

/** The template lens: the vector is held against one vector for each word, and the nearest words are read. */
function templates(f: Frame, s: Play, P: Plan, a: number, t: number, mid: number, Q: number[]) {
  const C = s.C, rows = data.template.rows.slice(0, Q.length), n = rows.length, y = (i: number) => (P.wide ? P.low + (i - (n - 1) / 2) * 1.45 * P.z : P.end + P.small * 2.1 + (i + 0.36) * 1.45 * P.z), c = C.ramp(data.template.layer / (N - 1)), one = C.ramp(1);
  if (P.wide) f.word("tname", "template lens", P.end + P.fan, y(0) - 1.28 * P.z, { size: P.small, align: -1, tone: "ink2", a }); else f.word("tname", "template lens", P.low, P.end + P.small * 1.25, { size: P.small, tone: "ink2", a });
  rows.forEach((r, i) => {
    const v = P.low + (Q[i] - 5.5) * P.cell, k = clamp(stagger(t, n > 1 ? i / (n - 1) : 0, 0.4)), u0 = mid + P.side / 2 + 5, w = 1.4 + 26 * Math.max(0, r.score - 0.14) , score = r.score.toFixed(2), wide = measure(r.word, P.z, i ? 500 : 600), all = wide + P.small * 0.45 + measure(score, P.small), x = P.wide ? P.end + P.fan : clamp(P.low - all / 2, 0, P.w - all);
    if (P.wide) flowTo(f, P, [u0, v], [P.end + P.fan - P.small * 0.45, y(i)], c, { w, to: one, a, t1: k }); else flowTo(f, P, [u0, v], [P.end - 2, P.low], c, { w, to: one, a, t1: k });
    f.word(`t${i}`, r.word, x, y(i), { size: P.z, align: -1, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: a * smooth(k * 1.8 - 0.8) });
    f.word(`t${i}p`, score, x + wide + P.small * 0.45, y(i) + 0.12 * (P.z - P.small), { size: P.small, align: -1, tone: "ink2", a: a * smooth(k * 1.8 - 0.8) });
  });
}
/** The oracle lens: a trained copy of the model takes the vector in and writes phrases. */
function copy(f: Frame, s: Play, P: Plan, a: number, t: number, pos: number) {
  const C = s.C, r = ringAt(P, pos), c = C.ramp(pos / (N - 1)), lane = lerp(P.top + P.long / 2, P.low - P.side * 0.4, P.wide ? 0.42 : 0.72), g = Math.min(P.z * 0.8, (P.low - lane) * 0.5), first = P.u0 - (P.wide ? P.z * 0.9 : 2), step = (P.end - 14 - P.u0) / N, go = clamp(t * 2.4 - 0.9), run = clamp(t * 3 - 1.7), hot = s.at("copy");
  path(f, P, [[r, P.top + P.ring], [r, lane], [first, lane], [first, P.low], [P.u0 + 1, P.low]], c, { w: P.thin, a, t1: go, r: g });
  for (let l = 0; l < N; l += 1) {
    const u = P.u0 + (l + 0.5) * step, on = smooth(run * 2 - (0.9 * l) / N), q = put(P, u, P.low), col = C.lit(l / (N - 1), on), deep = step * 0.96, long = P.side * 0.8 * (1 + 0.05 * hot);
    f.of("copy", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : long, P.wide ? long : deep, col, { line: 2.4, right: P.wide, a, id: `copy${l}` }));
    f.cell(q.x, q.y, P.wide ? step + 0.7 : P.thin, P.wide ? P.thin : step + 0.7, col, { a });
  }
  flowTo(f, P, [P.end - 15, P.low], [P.end, P.low], C.lit(1, smooth(run * 2 - 0.9)), { w: P.thin, a });
  const done = smooth(t * 6 - 5) * a, phrases = data.oracle.phrases;
  if (!P.wide) { f.word("oname", "oracle lens", P.w / 2, P.end + P.small * 1.25, { size: P.small, tone: "ink2", a: done }); phrases.forEach((x, i) => f.word(`o${i}`, x, P.w / 2, P.end + P.small * 2.1 + (i + 0.36) * 1.45 * P.z, { size: P.z, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: done })); return; }
  const x = P.end + P.fan, at = [-2.05, -0.8, 0.8, 2.05], lines = phrases.flatMap((q) => fold(q, P.z));
  f.word("oname", "oracle lens", x, P.low + (at[0] - 1.28) * P.z, { size: P.small, align: -1, tone: "ink2", a: done });
  lines.forEach((q, i) => f.word(`o${i}`, q, x, P.low + at[i] * P.z, { size: P.z, align: -1, weight: i < 2 ? 600 : 500, tone: i < 2 ? "ink" : "ink2", a: done }));
  [-1.425, 1.425].forEach((v, i) => { const y = P.low + v * P.z, to = x - P.small * 0.45; f.curve(P.end + 5, P.low, lerp(P.end + 5, to, 0.55), P.low, lerp(P.end + 5, to, 0.4), y, to, y, C.ramp(1), { w: i ? 2 : 4, a: done, silk: false }); });
}
/** A phrase on two lines, as even as they can be. */
function fold(t: string, z: number): [string, string] {
  const w = t.split(" "); let best: [string, string] = [t, ""], least = Infinity;
  for (let i = 1; i < w.length; i += 1) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), most = Math.max(measure(a, z, 600), measure(b, z, 600)); if (most < least) { least = most; best = [a, b]; } }
  return best;
}
