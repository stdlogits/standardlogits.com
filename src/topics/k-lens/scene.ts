import type { Frame } from "../../engine/frame";
import { clamp, flow, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import shared from "../lens/data.json";
import { AT, backAt, backMid, backs, full, inputs, M, matrix, model, N, planOf, put, ringAt, swap, way, write, type Plan } from "../lens/way";
import data from "./data.json";

// Which input words push the vector after layer 18 toward “Shakespeare”, that is along the direction the J-lens reads that word from. The S-lens is Standard Logits' for Qwen3.5-2B;
// the K-lens was measured by us with the true gradient on 96 passages of WikiText. Whole English words in their order. At the end one neuron of the same model: its
// readings as Neuron Lens lists them (the same word with and without a space is one), over seven by seven numbers of the two matrices at its layer.
type Which = "K" | "S";
const NAME: Record<Which, string> = { K: "K-\u2060lens", S: "S-\u2060lens" }, ASKS = "toward “Shakespeare”";

export default {
  secs: [0, 1.9, 1.2, 1.9],
  controls: [{ kind: "choice", id: "lens", label: "Lens", from: 2, until: 2, value: "S", options: [{ value: "K", label: "K-\u2060lens" }, { value: "S", label: "S-\u2060lens" }] }],
  draw(f, s) {
    const P = planOf(s), p1 = s.p(1), p3 = s.p(3), come = s.still ? 1 : clamp((s.t - 0.2) / 1.6), which: Which = s.step >= 2 ? s.state.lens : "K", gone = 1 - smooth(p3 * 2.6), mid = backMid(P, AT), t = smooth(come * 2 - 1), still = s.to("still", which === "S" ? 1 : 0, 0.7), shown = backs(P, mid, 4);
    // How it is measured: a word's vector is changed at the first step, and the change goes through the first layers to the ring.
    const front = p1 > 0 && p1 < 1 ? clamp((p1 - 0.12) / 0.62) * (AT + 3) - 1 : -9, near = (l: number) => Math.max(0, 1 - Math.abs(front - l) / 2.2), dim = smooth(p1 * 5) * (1 - smooth(p1 * 5 - 4));
    write(f, s, P.text, { a: gone });
    model(f, s, P, { pos: AT, a: gone, over: mid > ringAt(P, AT) + 3 ? 1 : 0, ring: smooth(come * 3 - 1.4), lit: (l) => Math.min(smooth(come * 2 - (0.6 * l) / N), l <= AT ? lerp(1, Math.max(0.25, near(l), front > l ? 1 : 0), dim) : 0), long: (l) => 1 + 0.25 * near(l) * dim });
    const fill = (i: number) => (p1 > 0 && p1 < 1 ? Math.max(1 - smooth(p1 * 6), smooth((p1 - 0.7) * 8 - i * 0.1)) : 1);
    way(f, s, P, { pos: AT, mid, a: gone, t, m: 1, right: 0, left: 1, vector: (i) => full(shared.ask[i]), out: (i) => lerp(full(data.asked[i]), full(shared.asked[i]), still), cell: (q, i) => lerp(full(data.K[i][q]), full(matrix.S[i][q]), still) * fill(M - 1 - i) });
    const words = swap(s, "words", which);
    inputs(f, s, P, { mid, words: shared.back[words.now].slice(0, shown), a: gone * smooth(t * 3 - 2), t, said: words.a });
    if (gone > 0.004) { const q = P.wide ? { x: P.w - (P.w - P.end) * 0.5, y: P.low } : { x: P.low, y: P.end + P.small * 1.2 }; f.word("which", NAME[words.now], P.wide ? Math.min(P.end + P.fan, P.w - measure(ASKS, P.small)) : q.x, P.wide ? P.low : q.y, { size: P.z, align: P.wide ? -1 : 0, weight: 600, tone: "ink", a: gone * words.a * smooth(t * 3 - 2) }); f.word("asks", ASKS, P.wide ? Math.min(P.end + P.fan, P.w - measure(ASKS, P.small)) : q.x, (P.wide ? P.low : q.y) + P.z * 1.25, { size: P.small, align: P.wide ? -1 : 0, tone: "ink2", a: gone * smooth(t * 3 - 2) }); }
    if (p3 > 0) neuron(f, s, P, p3);

    if (s.step < 3) {
      const m = P.text.mark, long = P.long + 8, r = ringAt(P, AT), A = put(P, (P.u0 + r) / 2, P.top), Q = put(P, mid, P.low), O = put(P, r, P.top), la = r - P.u0 - P.gap / 2;
      f.part({ id: "sentence", ...(P.wide ? { x: P.text.wide / 2, y: (P.text.at[0].y + m.y) / 2, w: P.text.wide + 12, h: m.y - P.text.at[0].y + 1.6 * P.z } : { x: P.w / 2, y: P.text.deep / 2, w: P.w, h: Math.max(44, P.text.deep) }), round: 12, name: "The sentence", note: "Example input to Qwen3.5-2B. The two lenses do not depend on it.", to: "token" });
      f.part({ id: "layers", x: A.x, y: A.y, w: P.wide ? la : long, h: P.wide ? long : la, round: 12, name: "Layers 0 to 18", note: "The matrix approximates the average effect of an input token on these layers.", to: "layer" });
      f.part({ id: "vector", x: O.x, y: O.y, w: Math.max(40, 2 * P.ring + 8), h: Math.max(40, 2 * P.ring + 8), round: 24, name: "A direction after layer 18", note: "The direction the J-\u2060lens decodes as “Shakespeare”. The squares show its first twelve entries.", to: "vector" });
      f.part({ id: "way", x: Q.x, y: Q.y, w: P.side + 8, h: P.side + 8, round: 12, name: `The matrix ${which}`, note: which === "S" ? "The K-\u2060lens computed with the gates and norms frozen." : "The effect of the input embeddings on the vector after layer 18 averaged over many texts.", to: "weights" });
      const list = shared.back[which], x = P.wide ? (backAt(P) - 10) / 2 : P.low;
      f.part({ id: "words", x, y: P.wide ? P.low : (P.u0 + backAt(P, mid)) / 2, w: P.wide ? backAt(P) - 20 : P.w * 0.48, h: P.wide ? shown * 1.45 * P.z + 16 : backAt(P, mid) - P.u0, round: 12, name: `Output of the ${NAME[which]}`, note: `Input words with the largest effect: ${list.slice(0, 5).join(" · ")}. Word fragments are excluded.` });
    }
  },
} satisfies Scene;

/** One neuron from both sides: what it reads through the S-lens, what it writes through the R-lens. */
function neuron(f: Frame, s: Play, P: Plan, p: number) {
  const C = s.C, { w, h, wide, big: z, small } = s, a = smooth(p * 2.6 - 0.9), grow = flow(clamp((p - 0.3) / 0.5)), depth = data.layer / (N - 1), d = clamp(Math.min(wide ? h * 0.24 : w * 0.24, wide ? w * 0.12 : h * 0.16), 48, 120), cx = w / 2, cy = h / 2, side = clamp(Math.min(wide ? h * 0.3 : h * 0.15, wide ? w * 0.13 : w * 0.3), 44, 170), n = 7, c = side / n, says = smooth(p * 4 - 3), hot = s.at("neuron");
  const foot = cy + Math.max(side, d) / 2 + small * 1.15, run = wide ? w / 2 - z * 7.6 : h / 2 - z * 4.6, box = d / 2 + (run - d / 2) * 0.5;
  for (const k of [-1, 1]) {
    const c0 = C.ramp(depth), c1 = C.ramp(k < 0 ? 0 : 1), at = (u: number): [number, number] => (wide ? [cx + k * u, cy] : [cx, cy + k * u]), line = (u0: number, u1: number, from: number) => { const A = at(u0), B = at(u1), t = clamp(grow * 3 - from); if (t > 0) f.string(A[0], A[1], B[0], B[1], from ? c1 : c0, { w: P.thin, t1: t, a, silk: false }); };
    line(d / 2 - 2, box - side / 2 - 5, 0); line(box + side / 2 + 5, run, 2);
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const [bx, by] = at(box), t = smooth(grow * 3 - 1 - (k > 0 ? x : n - 1 - x) * 0.1), deep = wide ? (k > 0 ? x : n - 1 - x) / (n - 1) : (k > 0 ? y : n - 1 - y) / (n - 1), M0 = k < 0 ? data.S : data.R; if (t > 0.004) f.of(k < 0 ? "reads" : "writes", () => f.cell(bx + (x - 3) * c, by + (y - 3) * c, c * 0.84 * t, c * 0.84 * t, C.lit(lerp(depth, k < 0 ? 0 : 1, deep), 0.05 + 0.95 * full(M0[y][x], k < 0 ? 0.6 : 1)), { r: c * 0.22, a })); }
    const E = at(run + 3.5); f.of(k < 0 ? "reads" : "writes", () => f.cell(E[0], E[1], wide ? 7 : z * 5.6 * smooth(grow * 3 - 2), wide ? z * 5.2 * smooth(grow * 3 - 2) : 7, c1, { r: 3.5, a, id: k < 0 ? "first" : "answer" }));
    const list = k < 0 ? data.reads : data.writes, name = k < 0 ? "S-\u2060lens" : "R-\u2060lens";
    list.forEach((t, i) => { const y = wide ? cy + (i - (list.length - 1) / 2) * z * 1.45 : k < 0 ? cy - run - z * 1.15 - (list.length - 1 - i) * z * 1.35 : cy + run + z * 1.05 + i * z * 1.35; f.word(`n${k}${i}`, t, wide ? cx + k * (run + z * 0.95) : cx, y, { size: z, align: wide ? (k > 0 ? -1 : 1) : 0, weight: i ? 500 : 600, tone: i ? "ink2" : "ink", a: a * says }); });
    const L = at(box); f.word(`n${k}`, name, wide ? L[0] : L[0] + side / 2 + small * 0.8, wide ? foot : L[1], { size: small, align: wide ? 0 : -1, tone: "ink2", a: a * says });
  }
  f.of("neuron", () => f.neuron(cx, cy, d * lerp(0.3, 1, grow) * (1 + 0.06 * hot), C.ramp(depth), a));
  f.word("nname", `neuron ${data.neuron}`, wide ? cx : cx + d / 2 + small * 0.8, wide ? foot : cy, { size: small, align: wide ? 0 : -1, tone: "ink2", a: a * says });
  if (p < 0.9) return;
  f.part({ id: "neuron", x: cx, y: cy, w: d + 6, h: d + 6, round: d, name: `Layer ${data.layer} neuron ${data.neuron}`, note: "It fires on words such as “myths”. Both lenses decode its weights without any input.", href: "https://neuron-lens.com/qwen3.5-2b/L7/n3039" });
  for (const k of [-1, 1]) { const u = (box - side / 2 + run + (wide ? z * 6.5 : z * 4.4)) / 2, len = run + (wide ? z * 6.5 : z * 4.4) - box + side / 2; f.part({ id: k < 0 ? "reads" : "writes", x: wide ? cx + k * u : cx, y: wide ? cy : cy + k * u, w: wide ? len : side + 40, h: wide ? side + 10 : len, round: 12, name: k < 0 ? "What it reads" : "What it writes", note: k < 0 ? "Top words of the S-\u2060lens on its input weights. They activate the neuron most." : "Top words of the R-\u2060lens on its output weights. The neuron promotes them.", ...(k < 0 ? {} : { to: "r-lens" }) }); }
}
