import { clamp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { second } from "../lens/second";
import { answers, answersPart, AT, bars, lastStep, model, N, next, planOf, put, ringAt, write } from "../lens/way";
import data from "./data.json";

// Ten vectors trained by us for Qwen3.5-2B after layer 18, and what the second run writes for the sentence: five tokens, always the likeliest. The shares at the end are from the paper, for GPT-J-6B.
const ROWS: [string, number][] = [["trained vectors", data.paper.trained], ["a fixed text", data.paper.fixed], ["word pairs", data.paper.pairs]];

export default {
  secs: [0, 1.5, 2.6, 1.6],
  draw(f, s) {
    const P = planOf(s), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), come = s.still ? 1 : clamp((s.t - 0.2) / 2), gone = 1 - smooth(p3 * 2.4), words: [string, string][] = (P.wide ? data.three : P.w > 330 ? data.two : data.three.slice(0, 1).concat("Shakespeare")).map((t) => [t, ""]), n = words.length;
    // The first picture has all of it. Then the ten alone, and then the words, one after another.
    const only = smooth(p1 * 2.4) * (1 - smooth(p2 * 5)), all = 1 - smooth(p1 * 3), wrote = (i: number) => Math.max(all, smooth(p2 * 6 - 1.4 - (i * 3.2) / Math.max(n - 1, 1))), more = Math.max(all, p2) > 0 ? 2 * Math.max(all * smooth(come * 4 - 3), smooth(p2 * 2.6 - 0.9)) : 0;
    write(f, s, P.text);
    model(f, s, P, { pos: AT, said: P.wide ? 1 : 1 - smooth(p3 * 3), ring: smooth(come * 3 - 1), lit: (l) => smooth(come * 2.4 - (0.6 * l) / N) * (1 - 0.72 * only) });
    if (gone > 0.004) second(f, s, P, { a: gone, t: s.still ? 1 : clamp(come * 1.5 - 0.5), only, more: more * gone });
    lastStep(f, s, P, { low: gone, a: 1 - 0.72 * only });
    answers(f, s, P, { key: "low", v: "low", name: "future lens", words, a: gone * smooth(come * 4 - 3) * (1 - only), seen: wrote, phrase: true });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: next, a: smooth(come * 4 - 3) * (1 - only) });
    if (p3 > 0) bars(f, s, P, { t: p3, full: 60, rows: ROWS, part: { name: "The token after the next one", note: "In GPT-J-6B. “Fixed text” replaces the ten vectors. “Word pairs” is a bigram baseline." } });

    const m = P.text.mark, long = P.long + 8, r = ringAt(P, AT), A = put(P, (P.u0 + r) / 2, P.top), O = put(P, r, P.top), la = r - P.u0 - P.gap / 2, first = P.wide ? P.u0 - P.z * 2.5 : P.u0 + P.side / 20, D = put(P, (r + P.end) / 2, P.low), T = put(P, first, P.low), lb = P.end - r - P.gap / 2, tall = P.side * 0.8;
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "Input to the first run of Qwen3.5-2B. The second run never sees it.", to: "token" });
    f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: "Layers 0 to 18", note: "The first run. Only its vector after layer 18 is used.", to: "layer" });
    f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The vector after layer 18", note: "It replaces the vector of the second run at the same layer.", to: "vector" });
    answersPart(f, P, "top", { id: "next", name: "The model’s own prediction", note: "“William” has 49% after the last layer.", to: "logits" });
    if (s.step < 3) {
      const start = P.wide ? P.u0 : P.u0 + P.z * 2, lc = r - start - P.gap / 2;
      f.part({ id: "before", x: put(P, start + lc / 2, P.low).x, y: put(P, start + lc / 2, P.low).y, w: P.wide ? lc : tall, h: P.wide ? tall : lc, round: 12, name: "The second run up to layer 18", note: "The same model. Its last vector here is overwritten so these layers have no effect on it.", to: "layer" });
      f.part({ id: "run", x: D.x, y: D.y, w: P.wide ? lb : tall, h: P.wide ? tall : lb, round: 12, name: "The second run after layer 18", note: "Layers 19 to 23 process the vector from the first run.", to: "layer" });
      f.part({ id: "trained", x: T.x, y: T.y, w: P.wide ? 44 : P.side + 10, h: P.wide ? P.side + 10 : 40, round: 12, name: "Ten trained vectors", note: `They replace the token embeddings. Trained for ${data.steps} steps on WikiText for this layer only.` });
      if (s.step !== 1) answersPart(f, P, "low", { id: "read", name: "Output of the second run", note: `William ${data.p[0]}% · Shakespeare ${data.p[1]}% · ’ ${data.p[2]}% · s ${data.p[3]}% · play ${data.p[4]}%. Greedy decoding.` });
    }
  },
} satisfies Scene;
