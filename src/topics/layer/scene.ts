import data from "../../data/layer15.json";
import { WORDS } from "../../data/sentence";
import { chips, gather, reach } from "../../engine/kit";
import { clamp, fitting, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { rowOf } from "./neurons";
import { layerPlan } from "./plan";

// Layer 15, where the answer moves over to the last word. The streams are its head 4; the discs are some of its MLP neurons.
const D = 15 / 23, HEAD = data.attn[4];

export default {
  sky: "layer",
  secs: [0, 1, 1, 1.2],
  draw(f, s) {
    const C = s.C, p = layerPlan(s.w, s.h, s.wide), { attention: A, mlp: M } = p, add = s.e(3), wide = s.wide, rise = s.still ? 1 : clamp((s.t - 0.25) / 1.5);
    const sel = s.state.sel ?? 7, near = s.near.startsWith("word") ? Number(s.near.slice(4)) : sel, a0 = A.x - A.w / 2, end = s.w + f.ox + 12, x0 = a0 + 6, x1 = a0 + A.w * 0.86; // out of the window, on to the next layer
    // While one half is told about the other steps back.
    const quiet = { a: 1 - 0.72 * s.e(2) * (1 - add), m: 1 - 0.72 * s.e(1) * (1 - s.e(2)) }, on = WORDS.map((_, i) => s.to(`on${i}`, i === near ? 1 : 0, 0.3)), most = Math.min(p.pitch * 0.42, 18), talk = smooth(lin(rise, 0, 0.62));
    const n = wide ? 12 : 7, step = (M.w * (wide ? 0.86 : 0.98)) / n, dd = Math.min(p.pitch * 0.46, step * 0.72), seat = (j: number) => M.x - M.w / 2 + (j + 0.5) * step, fires = p.words.map((_, i) => rowOf(i, n));

    // The words' lines. In attention streams leave the earlier ones for the word that looks back, each as wide as its share of the look, and
    // lie side by side in its line from there on.
    p.words.forEach((r, i) => {
      const hot = Math.max(on[i], add), c = C.lit(D, lerp(0.35, 1, hot)), look = i ? on[i] * talk : 0, from = HEAD[i].slice(0, i).map((k, j) => ({ k, j })).filter((q) => q.k > 0.008);
      const go = smooth(lin(rise, 0.42, 0.8)), all = from.reduce((v, q) => v + q.k, 0) * most * look, joined = look > 0.01 && all > 0.05;
      if (joined) gather(f, [...from.map(({ k, j }) => ({ x: x0, y: p.words[j].y, w: k * most * look, c: C.lit(D, 0.9), o: { a: 0.95 * quiet.a, t1: smooth(clamp(rise * 2 - ((i - j) / 8) * 0.7)), yarn: 30 + j, silk: k * most > 3.5, from: k * most > 3.5 ? 18 : undefined } })), { x: x0, y: r.y, w: 2, c }], x1, r.y, true, { level: 0.56 });
      f.string(r.x + r.w / 2 - 6, r.y, joined ? x0 : end, r.y, c, { w: 2 });
      // Each stream stays itself from there on: the same silk, in the same place beside the others. The word's own line is the lowest.
      const top = r.y - (2 + all) / 2; let v = top;
      if (joined) { for (const { k, j } of from) { const w = k * most * look, y = v + w / 2; v += w; if (go > 0.004) f.string(x1 - 0.5, y, lerp(x1, end, go), y, C.lit(D, 0.9), { w: Math.max(w, 0.8), a: 0.95 * lerp(quiet.a, 1, 0.4), yarn: 30 + j, silk: k * most > 3.5, run: reach([x0, p.words[j].y, lerp(x0, x1, 0.56), p.words[j].y, lerp(x0, x1, 0.44), y, x1, y]) }); } f.string(x1 - 0.5, v + 1, end, v + 1, c, { w: 2 }); }
      // What the MLP adds leaves its neurons at the end, and lies down on the others.
      if (add > 0.004) { const two = seat(n - 1) + dd * 0.5, w = (2 + 1.4 * on[i]) * add, y = (joined ? top : r.y - 1) - w / 2; f.curve(two - dd * 0.4, r.y, two + 14, r.y, two + 14, y, two + 44, y, c, { w }); f.string(two + 43.5, y, lerp(two + 44, end, add), y, c, { w }); }
    });
    // The MLP: the same neurons for every word, each lit as strongly as it fires there.
    f.of("mlp", () => fires.forEach((row, i) => row.forEach((v, j) => { const go = smooth(clamp(rise * 3 - 1.1 - (j / n) * 0.7 - (i / 8) * 0.2)); if (go > 0.004) f.neuron(seat(j), p.words[i].y, dd * lerp(0.4, lerp(0.62, 1.12, v), go) * (1 + 0.06 * s.at("mlp")), C.lit(D, lerp(0.16, 1, v * lerp(0.35, 1, quiet.m))), go); })));
    chips(f, s, WORDS, p.words, { size: p.size, lit: (i) => on[i] * quiet.a, depth: () => D });
    // The names of its two halves.
    const big = fitting([s.big, s.small], (q) => measure("Attention", q, 600, true) + q * 0.9 < M.x - A.x - 8), y = p.head - big * 0.95;
    f.word("t-att", "Attention", a0 + 4, y, { size: big, weight: 600, align: -1, tone: quiet.a > 0.6 ? "ink" : "ink3", display: true, opens: true }); f.word("t-mlp", "MLP", M.x - M.w / 2 + 4, y, { size: big, weight: 600, align: -1, tone: quiet.m > 0.6 ? "ink" : "ink3", display: true, opens: true });
    p.words.forEach((r, i) => f.part({ id: `word${i}`, x: r.x, y: r.y, w: r.w + 8, h: p.pitch, round: 10, name: `Attention from “${WORDS[i].trim()}”`, press: () => { s.state.sel = i; }, on: sel === i }));
    f.part({ id: "attention", ...A, round: 16, name: "Attention", note: "Moves information from earlier tokens to this one.", to: "attention" });
    f.part({ id: "mlp", ...M, round: 16, name: "MLP", note: "6,144 neurons applied to each token separately. Twelve are drawn.", to: "mlp" });
  },
} satisfies Scene;
