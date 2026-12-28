import { blend } from "../../engine/colour";
import { held as slate } from "../../engine/kit";
import { bump, clamp, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { figure, HEAD } from "../introspection/figure";
import { between, CHIP, FEET, GAP, PAIR, PARTING, place, type Place, SETS } from "./plan";

// Texts and labels are Neuron Lens's, for Qwen3.5-2B: L16 n2249 below zero, whose label holds, and L21 n3828 above zero, whose
// label doesn't. Claude Haiku 5.5 wrote both and gave each a confidence of 90%.

const LABEL = "separation and being apart", WRONG = "plants and vegetation", OWN = 1;
const SECS = [0, 2, 2.4, 2.2];

export default {
  secs: SECS,
  controls: [
    { kind: "choice", id: "better", label: "Label", from: 3, until: 3, value: "claude", options: [{ value: "claude", label: "Claude’s label" }, { value: "feet", label: "Our label" }] },
  ],
  draw(f, s) {
    const C = s.C, { w, h } = s, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3);
    SECS[1] = s.step < 1 ? 1.2 : 2; SECS[2] = s.step < 2 ? 1.4 : 2.4; SECS[3] = s.step < 3 ? 1.4 : 2.2;

    // Where everything stands: the neuron, the model that reads it and the label it writes; then the neuron with the texts, then with two others, then those of another neuron.
    const u1 = flow(lin(p1, 0.08, 0.46)), wide = s.wide, A0 = place(s, PARTING), z0 = wide ? s.word : s.big, long = measure(LABEL, z0, 600), H = Math.min(h * (wide ? 0.66 : 0.4), w * 0.24 + (wide ? 0 : 60), 230), m = A0.disc.d * 1.15, hop = wide ? clamp((w - m - H * 0.96 - long) / 2, 28, w * 0.13) : clamp((h - m - H - z0 * 1.6) / 2, 20, 74);
    const x0 = (w - m - H * 0.96 - long - 2 * hop) / 2, y0 = (h - m - H - z0 * 1.6 - 2 * hop) / 2, first = wide ? { x: x0 + m / 2, y: h / 2 } : { x: w / 2, y: y0 + m / 2 }, bot = wide ? { x: x0 + m + hop + H * 0.48, base: h / 2 + H * HEAD.y } : { x: w / 2, base: y0 + m + hop + H }, tag = wide ? { x: x0 + m + H * 0.96 + 2 * hop + long / 2, y: h / 2 } : { x: w / 2, y: y0 + m + H + 2 * hop + z0 * 0.8 };
    const A: Place = { ...A0, disc: { x: lerp(first.x, A0.disc.x, u1), y: lerp(first.y, A0.disc.y, u1), d: lerp(m, A0.disc.d, u1) } }, D = place(s, PAIR), E = place(s, FEET), u2 = flow(lin(p2, 0.12, 0.46)), u3 = flow(lin(p3, 0.08, 0.38));
    const AD = between(A, D, u2), now = between(AD, E, u3), own = blend(C.ramp(16 / 23), C.ramp(21 / 23), u3), wire = clamp(Math.min(w * 0.6, h) * 0.013, 3, 7), step = wire * 2.1;

    const feet = s.state.better === "feet", better = [0, 1, 2].map((i) => s.to(`feet${i}`, feet ? 1 : 0, 0.5 + 0.12 * i));

    // From a lit word down through the ones under it to the neuron; in a flat room under the last line and up again. `t` counts from the word, `back` from the neuron.
    const bundle = (P: Place, i: number, t: number, o: { back?: boolean; w?: number; dx?: number } = {}) => {
      if (t <= 0.001) return;
      const to = P.disc, dx = o.dx ?? (i - 1) * step, x0 = P.X + dx, y0 = P.y[i], last = P.y[P.y.length - 1], x1 = to.x + (P.flat ? 0 : dx), under = last + P.z * 0.98 + (o.dx === undefined ? (2 - i) * step * 0.8 : 0), xm = Math.max(lerp(P.X, to.x, 0.5), P.end - P.z * 0.4), lap = (o.w ?? wire) / 2;
      const ways: number[][] = [[x0, y0, x0, lerp(y0, last, 0.33), x0, lerp(y0, last, 0.67), x0, last]];
      if (P.flat) ways.push([x0, last, x0, under, x0 + 8, under, xm + lap, under], [xm - lap, under, lerp(xm, x1, 0.6), under, lerp(xm, x1, 0.5), to.y, x1, to.y]);
      else ways.push([x0, last, x0, lerp(last, to.y, 0.5), x1, lerp(last, to.y, 0.5), x1, to.y]);
      const long = ways.map((c) => Math.hypot(c[6] - c[0], c[7] - c[1])), all = long.reduce((a, b) => a + b, 0); let gone = 0;
      ways.forEach((c, k) => {
        if (long[k] < 0.5) return;
        const a = gone / all, b = (gone + long[k]) / all; gone += long[k];
        const t0 = o.back ? clamp((1 - t - a) / (b - a)) : 0, t1 = o.back ? 1 : clamp((t - a) / (b - a));
        if (t1 > t0) f.curve(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], own, { w: o.w ?? wire, t0, t1 });
      });
    };
    // The texts come one after the other, and from the word at which each sets the neuron off a string goes down to it.
    const comes = (i: number) => smooth(lin(p1, 0.24 + 0.12 * i, 0.46 + 0.12 * i));
    for (let i = 0; i < 3; i += 1) bundle(A, i, flow(lin(p1, 0.42 + 0.14 * i, 0.72 + 0.14 * i)) * (1 - flow(lin(p2, 0, 0.18))));
    // By its label the neuron finds the one of two texts that is its own.
    bundle(D, OWN, flow(lin(p2, 0.54, 0.84)) * (1 - flow(lin(p3, 0, 0.16))), { back: true, dx: 0, w: wire * 1.5 });
    // Claude's label holds for none of the texts, a better one for all.
    for (let i = 0; i < 3; i += 1) bundle(E, i, flow(better[i]) * smooth(lin(p3, 0.88, 1)));

    // The three lit places stay and are used again: two for the test, three for the other neuron.
    const chosen = smooth(lin(p2, 0.8, 0.94)), there = [1 - lin(p2, 0, 0.2), lin(p2, 0.32, 0.5) * (1 - lin(p3, 0, 0.16)), lin(p3, 0.28, 0.44)], here = p3 > 0.26 ? 2 : p2 > 0.26 ? 1 : 0;
    for (const i of [2, 0, 1]) { // the third comes and goes from under the second
      const third = i === 2 ? 1 - smooth(lin(p2, 0.12, 0.34)) + smooth(lin(p3, 0.12, 0.34)) : 1, dim = 1 - smooth(lin(p2, 0.06, 0.24)), lit = clamp(dim + (i === OWN ? chosen : 0) + smooth(lin(p3, 0.44 + 0.1 * i, 0.58 + 0.1 * i))), at = `r${i}`, grow = third * lerp(0.7, 1, comes(i));
      f.of(at, () => f.cell(now.X, now.y[i], now.w[i] * grow, CHIP * now.z * grow, blend(blend(C.wash2, own, lit), C.ink, s.at(at) * 0.1), { r: now.z * 0.36, id: ["w2", "w7", "answer"][i], a: comes(i) }));
      SETS.forEach((set, k) => {
        const t = set[i], a = smooth(there[k]) * comes(i); if (!t || a <= 0.004) return;
        const P = [A, D, E][k], y = k === here ? now.y[i] : P.y[i], held = k === 1 && i !== OWN ? 1 - chosen : 1, side = a * lerp(0.5, 1, held), z = P.z;
        f.word(`${at}${k}`, t.word, P.X, y, { size: z, weight: 600, tone: lit > 0.5 ? "paper" : "ink", a: a * lerp(k ? 0.6 : 0.75, 1, lit > 0.5 ? 1 : held) });
        f.word(`${at}${k}l`, t.left, P.X - P.w[i] / 2 - GAP * z, y, { size: z, align: 1, tone: "ink", a: side });
        f.word(`${at}${k}r`, t.right, P.X + P.w[i] / 2 + GAP * z, y, { size: z, align: -1, tone: "ink", a: side });
      });
    }

    // At first: the neuron, the model that reads it, and the label it writes.
    const rise = s.still ? 1 : clamp((s.t - 0.5) / 1.5), start = 1 - smooth(lin(p1, 0, 0.13)), N = now.disc, d = N.d * (1 + 0.06 * bump(lin(p1, 0.7, 1)) + 0.08 * s.at("neuron"));
    if (start > 0.004) {
      const link = (a: number, b: number, t: number, yarn: number) => { if (t > 0.002) { if (wide) f.string(a, h / 2, b, h / 2, own, { w: wire * 1.6, t1: t, a: start, silk: true, yarn }); else f.string(w / 2, a, w / 2, b, own, { w: wire * 1.6, t1: t, a: start, silk: true, yarn }); } };
      if (wide) { link(first.x + m / 2, bot.x - H * 0.47, smooth(lin(rise, 0.05, 0.4)), 3); link(bot.x + H * 0.47, tag.x - long / 2 - z0 * 0.5, smooth(lin(rise, 0.4, 0.75)), 5); } else { link(first.y + m / 2, bot.base - H, smooth(lin(rise, 0.05, 0.4)), 3); link(bot.base, tag.y - z0 * 0.9, smooth(lin(rise, 0.4, 0.75)), 5); }
      const blink = s.still ? 1 : 1 - Math.max(0, 1 - Math.abs(((s.t + 1.2) % 4.6) - 0.1) * 10);
      figure(f, s, bot.x, bot.base, H, blend(C.paper, C.ramp(0.45), start), { open: blink });
    }
    f.of("neuron", () => f.neuron(N.x, N.y, d, own));
    // A label that holds stands there in ink, one that doesn't on slate.
    const then = (v: number) => smooth(v * 2 - 1), below = now.flat ? N.y - N.d / 2 - s.big * 1.1 : N.y + N.d / 2 + s.big * 1.15; // one label is gone before the next comes
    { const a = (1 - smooth(lin(p3, 0, 0.16))) * (p1 > 0 ? 1 : smooth(lin(rise, 0.66, 0.95))); if (a > 0.004) f.word("l", LABEL, lerp(tag.x, N.x, u1), lerp(tag.y, below, flow(lin(p1, 0.06, 0.28))), { size: lerp(z0, s.big, u1), weight: 600, display: true, tone: "ink", a }); }
    const late = smooth(lin(p3, 0.62, 0.8)), sure = s.to("claude", feet ? 0 : 1, 0.36), bad = late * then(sure), good = late * then(1 - sure);
    if (bad > 0.004) { slate(f, s, N.x, below + (now.flat ? -4 : 3), measure(WRONG, s.big, 600) + s.big * 1.24, s.big * 1.9, { r: s.big * 0.5, a: bad }); f.word("c", WRONG, N.x, below + (now.flat ? -4 : 3), { size: s.big, weight: 600, display: true, tone: "ink", a: bad }); }
    if (good > 0.004) f.word("f", "feet", N.x, below, { size: s.big, weight: 600, display: true, tone: "ink", a: good });

    // What answers.
    if (s.step === 0 && rise >= 1) { f.part({ id: "bot", x: bot.x, y: bot.base - H / 2, w: H * 0.96, h: H, round: 16, name: "Claude Haiku 5.5", note: "Its input: the neuron’s top-activating texts and the tokens it promotes." }); }
    const P = now, z = P.z;
    if (s.t > 0.8 && ![p1, p2, p3].some((p) => p > 0 && p < 1)) {
      if (s.step) SETS[here].forEach((t, i) => { const x0 = P.X - P.w[i] / 2 - GAP * z - measure(t.left, z), x1 = P.X + P.w[i] / 2 + GAP * z + measure(t.right, z); f.part({ id: `r${i}`, x: (x0 + x1) / 2, y: P.y[i], w: x1 - x0 + 8, h: Math.min(Math.max(40, CHIP * z), Math.abs(P.y[1] - P.y[0])), round: z * 0.36, name: here === 1 ? (i === OWN ? "This neuron’s text" : "Another neuron’s text") : `At “${t.word}”`, note: `“${t.all}”` }); });
      const least = Math.max(44, N.d), note = s.step === 0 ? "One of 147,456 MLP neurons in Qwen3.5-2B. This label is for its negative side." : s.step === 1 ? "Claude Haiku 5.5 read five texts and the neuron’s top tokens. Its confidence in the label is 90%." : s.step === 2 ? "Claude Sonnet 5.5 got the label and two texts and had to pick the right one. Accuracy: 88% over 150 neurons." : "Claude Haiku 5.5 was 90% confident here too. The top token “plant” refers to planting a foot.";
      f.part({ id: "neuron", x: N.x, y: N.y, w: least, h: least, round: least / 2, name: here === 2 ? "Neuron 3828 of layer 21" : "Neuron 2249 of layer 16", note, href: `https://neuron-lens.com/qwen3.5-2b/${here === 2 ? "L21/n3828" : "L16/n2249"}` });
    }
  },
} satisfies Scene;
