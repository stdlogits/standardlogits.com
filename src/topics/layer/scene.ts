import { WORDS } from "../../data/sentence";
import { chips } from "../../engine/kit";
import { clamp, fitting, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { D, half, inside, openLayer } from "./open";
import { layerPlan } from "./plan";

// Layer 15, where the answer moves over to the last word.
export default {
  sky: "layer",
  secs: [0, 1, 1, 1.2],
  draw(f, s) {
    const C = s.C, p = layerPlan(s.w, s.h, s.wide), add = s.e(3), rise = s.still ? 1 : clamp((s.t - 0.25) / 1.5), sel = s.state.sel ?? 7, near = s.near.startsWith("word") ? Number(s.near.slice(4)) : sel;
    const big = fitting([s.big, s.small], (q) => s.wide || measure("Attention", q, 600, true) + q * 1.2 < (p.out - p.edge) * 0.42), I = inside(p.edge + p.gap, p.out, p.words.map((r) => r.y), true, { name: measure("Attention", big, 600, true) + big * 1.5 });
    // While one half is told about the other steps back.
    const attention = 1 - 0.72 * s.e(2) * (1 - add), mlp = 1 - 0.72 * s.e(1) * (1 - s.e(2)), on = WORDS.map((_, i) => s.to(`on${i}`, i === near ? 1 : 0, 0.3));

    // The words' lines, out of the window to the next layer. What each half adds makes a line wider from there on.
    const end = s.w + f.ox + 12, line = 2, more1 = s.wide ? 1.7 : 1.1, more2 = s.wide ? 1.9 : 1.2;
    p.words.forEach((r, i) => {
      const c = C.lit(D, lerp(0.35, 1, Math.max(on[i], add))), more = smooth(lin(rise, 0.5, 1)), k = Math.max(on[i] * 0.6, add) * more, x0 = r.x + r.w / 2 - 6, x1 = I.squares + I.step * 0.5, x2 = I.discs + I.step * 0.5;
      f.string(x0, r.y, x1, r.y, c, { w: line, silk: false }); f.string(x1 - 0.5, r.y, x2, r.y, c, { w: line + more1 * k * attention, silk: false }); f.string(x2 - 0.5, r.y, end, r.y, c, { w: line + (more1 + more2 * mlp) * k, silk: false });
    });
    openLayer(f, s, I, { come: smooth(lin(rise, 0.25, 1)), go: smooth(lin(rise, 0.1, 0.75)), reads: (i) => on[i], attention, mlp, line });
    chips(f, s, WORDS, p.words, { size: p.size, lit: (i) => on[i], depth: () => D });

    // The names of its two halves.
    const y = p.head - big * 0.95, name = (id: string, text: string, x: number, loud: number) => f.word(id, text, x, y, { size: big, weight: 600, align: -1, tone: loud > 0.6 ? "ink" : "ink3", display: true, opens: true });
    name("t-att", "Attention", I.squares, attention); name("t-mlp", "MLP", I.discs, mlp);
    p.words.forEach((r, i) => f.part({ id: `word${i}`, x: r.x, y: r.y, w: r.w + 8, h: p.pitch, round: 10, name: `Attention from “${WORDS[i].trim()}”`, press: () => { s.state.sel = i; }, on: sel === i }));
    const A = half(I, "ov"), M = half(I, "mlp"), deep = A.x + A.w / 2 - I.lead;
    f.part({ id: "attention", ...A, x: I.lead + deep / 2, w: deep, round: 12, name: "Attention", note: "The squares are OV neurons. They fire on what they read from earlier tokens.", to: "attention" });
    f.part({ id: "mlp", ...M, round: 12, name: "MLP", note: "The discs are MLP neurons. Each reads only its own token. The layer has 6,144.", to: "mlp" });
  },
} satisfies Scene;
