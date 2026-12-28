import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { answers, answersPart, bars, block, lastStep, layerAt, model, N, path, planOf, put, ringAt, swap, write, type Plan } from "../lens/way";
import data from "./data.json";

// Inkling 2 Mini: 24 layers, of which 7 to 18 run three times. The shares are read off figure 9 of Goodfire's post, after layer 18 in the first loop.
const [FIRST, LOOP] = data.blocks, BACK = FIRST + LOOP - 1, ROWS: [string, number][] = [["coda lens", data.found.coda], ["tuned lens", data.found.tuned], ["logit lens", data.found.logit]], RUNS = N + 2 * LOOP;
/** When a layer runs, counted in layers: the middle ones three times. */
const when = (l: number) => (l < FIRST ? [l] : l <= BACK ? [l, l + LOOP, l + 2 * LOOP] : [l + 2 * LOOP]);

export default {
  secs: [0, 4.2, 1.6, 1.6],
  controls: [{ kind: "choice", id: "loop", label: "Loop", from: 2, until: 2, value: "1", options: ["1", "2", "3"].map((v) => ({ value: v, label: `Loop ${v}` })) }],
  draw(f, s) {
    const C = s.C, P: Plan = planOf(s, ["Any", "text"]), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), come = s.still ? 1 : clamp((s.t - 0.2) / 1.8), g = P.z * 0.8, r = ringAt(P, BACK), c = C.ramp(BACK / (N - 1)), gone = 1 - smooth(p3 * 2.6);
    const lens = Math.max(1 - smooth(p1 * 6), smooth(p2 * 1.8)), runs = p1 > 0 && p1 < 1, front = runs ? clamp((p1 - 0.08) / 0.84) * (RUNS + 4) - 2 : RUNS, near = (l: number) => Math.max(0, ...when(l).map((q) => 1 - Math.abs(front - q) / 2.6));
    // The first time through, one light goes along every layer in the order in which they run.
    const dim = runs ? smooth(p1 * 12) * (1 - smooth(p1 * 12 - 11)) : 0, loop = s.step === 2 ? Number(s.state.loop) : runs ? clamp(Math.floor((front - FIRST) / LOOP) + 1, 1, 3) : 3;
    write(f, s, P.text);
    model(f, s, P, { pos: BACK, name: "layer 18", said: lens * (P.wide ? 1 : gone), ring: smooth(come * 3 - 1.4) * lens, lit: (l) => smooth(come * 2 - (0.6 * l) / N) * lerp(1, 0.22 + 0.78 * near(l), dim), long: (l) => 1 + 0.16 * near(l) * dim });

    // From layer 18 back to layer 7.
    const lane = P.top + P.long / 2 + P.z * 0.75, u7 = layerAt(P, FIRST, BACK) - P.step / 2, back = Math.max(0, ...[FIRST + LOOP, FIRST + 2 * LOOP].map((q) => 1 - Math.abs(front - q) / 3)), at = put(P, (u7 + r) / 2, lane + (P.wide ? P.small * 1.05 : P.small * 0.7));
    path(f, P, [[r, P.top + P.ring * smooth(lens)], [r, lane], [u7, lane], [u7, P.top + P.thin / 2]], c, { w: P.thin * 0.8, to: C.ramp(FIRST / (N - 1)), a: gone * lerp(1, 0.35 + 0.65 * back, dim), t1: clamp(come * 2.4 - 1), r: g });
    const times = swap(s, "times", s.step === 2 ? `loop ${loop} of 3` : runs ? `loop ${loop}` : "3 times");
    f.word("times", times.now, at.x, at.y, { size: P.small, align: P.wide ? 0 : -1, tone: "ink", a: gone * times.a * smooth(come * 4 - 3) });

    // The lens: the same vector goes to the last six layers at once.
    if (lens * gone > 0.004) {
      const t = s.step === 2 ? clamp(p2 * 1.6 - 0.4) : 1, k = lens * gone, tall = P.side * 0.8, first = r + P.gap / 2, go = clamp(t * 2) * clamp(come * 3 - 1.4), hot = s.at("coda");
      path(f, P, [[r, P.top + P.ring], [r, P.low], [first + 1, P.low]], c, { w: P.thin, a: k, t1: go, r: g });
      for (let l = BACK + 1; l < N; l += 1) {
        const u = layerAt(P, l, BACK), on = smooth(go * 2 - 1) * smooth(t * 4 - 1.6 - (l - BACK - 1) * 0.3), q = put(P, u, P.low), col = C.lit(l / (N - 1), on), deep = P.step * 0.96, long = tall * (1 + 0.05 * hot);
        f.of("coda", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : long, P.wide ? long : deep, col, { line: 2.4, right: P.wide, a: k, id: `coda${l}` }));
        block(f, P, u, P.low, P.step + 0.7, P.thin, col, { a: k });
      }
      path(f, P, [[P.end - 15, P.low], [P.end, P.low]], C.ramp(1), { w: P.thin, a: k * smooth(t * 4 - 3) });
    }
    lastStep(f, s, P, { low: lens * gone });
    answers(f, s, P, { key: "low", v: "low", name: "coda lens", words: [["next word", ""]], a: gone * smooth(come * 4 - 3) * smooth(lens * 3 - 2) });
    answers(f, s, P, { key: "top", v: "top", name: "the model", words: [["next word", ""]], a: smooth(come * 4 - 3) });
    if (p3 > 0) bars(f, s, P, { t: p3, full: 108, rows: ROWS, part: { name: "The model’s token in the top 50", note: "After layer 18 in the first loop. Read from figure 9 of the post. Mean over 1,250 web texts." } });

    const long = P.long + 8, box = (id: string, a: number, b: number, v: number, w: number, name: string, note: string) => { const q = put(P, (a + b) / 2, v); f.part({ id, x: q.x, y: q.y, w: P.wide ? b - a : w, h: P.wide ? w : b - a, round: 12, name, note, to: "layer" }); }, m = P.text.mark, O = put(P, r, P.top);
    f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: m.y, w: P.text.wide + 12, h: 1.8 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w * 0.6, h: Math.max(44, P.text.deep) }), round: 12, name: "The text", note: "The post shows no single example. The input is web text to Inkling 2 Mini.", to: "token" });
    box("layers", P.u0, u7, P.top, long, "Layers 1 to 6", "They run once. The post counts layers from 1.");
    box("middle", u7, r - P.gap / 2, P.top, long, "Layers 7 to 18", "The same twelve layers run three times. Each later loop also reads from the previous one.");
    box("later", r + P.gap / 2, P.end, P.top, long, "Layers 19 to 24", "They run once after the third loop. The post calls them the coda.");
    if (s.step !== 1) f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "The vectors after layer 18", note: "The lens needs the vectors of the whole text because the last layers contain attention.", to: "vector" });
    if (s.step === 0 || s.step === 2) { box("coda", r + P.gap / 2, P.end, P.low, P.side * 0.8, "The coda lens", "The model’s own layers 19 to 24. No training is needed."); answersPart(f, P, "low", { id: "read", name: "Output of the coda lens", note: `After loop ${s.step === 2 ? loop : 1} its top 50 contain the model’s next token in ${data.ends.coda[(s.step === 2 ? loop : 1) - 1]}% of cases.` }); }
  },
} satisfies Scene;
