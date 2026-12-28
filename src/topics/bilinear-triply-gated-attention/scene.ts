import { blend, type RGB } from "../../engine/colour";
import { label, on, type Curve, type Rect } from "../../engine/kit";
import { clamp, flow, lerp, lin, settle, smooth, stagger } from "../../engine/maths";
import type { Play, Scene } from "../../engine/play";
import { CHIP, chipW, tri, unit, type Spot } from "../attention-neurons/parts";
import data from "./data.json";

// One head of a small model we trained to say what followed a letter the last time (data.json). It stands round the letters as a frame:
// its K neurons on the way up from the letter that is found, its OV neurons on the way over, its Q neurons on the way down to the letter
// that asks. Between the K and the Q neurons are the sixteen links of the learned matrix.
const LETTERS = ["B", "T", "G", "A", "B"], FROM = 1, ASKS = 4, FOUR = [0, 1, 2, 3], Q = 2, K = 0, D = 0.55, PATH = data.path;
const fires = (m: { k: number[]; q: number[]; units: number[] }) => ({ k: m.k.map((v) => clamp(v)), q: m.q.map((v) => clamp(v)), v: m.units.map((v) => clamp(Math.abs(v) / 4.2)) }), OURS = fires(data), TWIN = fires(data.twin), TWINS = 1;
const matrix = (u: number) => { const n = clamp(u) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(n)); return FOUR.map((a) => FOUR.map((b) => lerp(PATH[i][a][b], PATH[i + 1][a][b], n - i))); };
const nth = ["first", "second", "third", "fourth"], RIGHT: Record<string, string> = { whole: "100% right", cut: "30% right", alone: "100% right" };

function plan(s: Play) {
  const { w, h, wide } = s, size = wide ? s.word : s.big, ch = size * CHIP, cw = chipW("G", size), says = chipW("none", size), over = s.big * 1.9, under = s.small * 2;
  const long = Math.min(w, wide ? Math.max(h * 1.75, 640) : 560), side = wide ? s.big * 5 : 0, x0 = (w - long) / 2 + side * 0.3, off = size * (wide ? 2.2 : 1.3), run = long - side * 0.3 - says - off - cw, pitch = run / 4;
  const letters: Rect[] = LETTERS.map((_, i) => ({ x: x0 + cw / 2 + i * pitch, y: 0, w: cw, h: ch })), high = Math.min(h - ch - over - under, wide ? 420 : pitch * 5.6), y = (h + high + over - under) / 2 - ch * 0.02;
  for (const r of letters) r.y = y;
  const x1 = letters[FROM].x, x2 = letters[ASKS].x, top = y - ch / 2 - high, d = clamp(Math.min(high / 8.5, (x2 - x1) / 9), 13, 34), turn = Math.min(high * 0.2, (x2 - x1) * 0.14), low = y - ch / 2 - d * 0.75, first = top + turn + d * 0.55, rows = (low - first) / 3;
  return { size, letters, answer: { x: letters[ASKS].x + cw / 2 + off + says / 2, y, w: says, h: ch } as Rect, x1, x2, top, d, turn, k: (i: number): Spot => ({ x: x1, y: first + i * rows }), q: (i: number): Spot => ({ x: x2, y: first + i * rows }), v: (i: number): Spot => ({ x: (x1 + x2) / 2 + (i - 1.5) * Math.min(d * 2.1, (x2 - x1 - 2 * turn) / 3.6), y: top }), under };
}
/** From one Q neuron over to one K neuron. */
const wire = (P: ReturnType<typeof plan>, a: number, b: number): Curve => { const q = P.q(a), k = P.k(b), x0 = q.x - P.d * 0.62, x1 = k.x + P.d * 0.62; return [x0, q.y, lerp(x0, x1, 0.5), q.y, lerp(x0, x1, 0.5), k.y, x1, k.y]; };

export default {
  secs: [0, 1.6, 3.2, 1.6, 1.6],
  live: true,
  controls: [{ kind: "choice", id: "link", label: "The weight", from: 3, until: 3, value: "cut", options: [{ value: "whole", label: "Weight on" }, { value: "cut", label: "Weight off" }] }],
  draw(f, s) {
    const C = s.C, P = plan(s), { size, d } = P, c = C.ramp(D), rise = s.still ? 1 : clamp((s.t - 0.35) / 1.7), p1 = s.p(1), p2 = s.p(2), T = P.letters[FROM], A = P.letters[ASKS], ch = T.h;

    // The matrix: trained at first, the identity in plain TGA, and then trained again step by step.
    const tied = flow(lin(p1, 0.1, 0.7)) * (p2 > 0 ? 0 : 1), M = p2 > 0 ? matrix(flow(lin(p2, 0.12, 0.92))) : FOUR.map((a) => FOUR.map((b) => lerp(PATH.at(-1)![a][b], a === b ? 1 : 0, tied)));
    const state = s.step === 3 && s.state.link !== "whole" && (s.still || s.p(3) > 0.35) ? "cut" : s.step === 4 ? "alone" : "whole", cut = s.to("cut", state === "cut" ? 1 : 0, 0.6), alone = s.to("alone", state === "alone" ? 1 : 0, 0.9);
    // Plain TGA is a model of its own, trained with the matrix held at the identity: other neurons fire in it.
    const twin = s.to("twin", s.step === 1 || (s.step === 2 && p2 < 0.7) ? 1 : 0, 0.7), learns = p2 > 0.1 && p2 < 0.9 ? 1 : 0, lost = Math.max(cut, 0.7 * s.to("learns", s.still ? 0 : learns, 0.5)), found = 1 - lost, FIRES = { k: OURS.k.map((v, i) => lerp(v, TWIN.k[i], twin)), q: OURS.q.map((v, i) => lerp(v, TWIN.q[i], twin)), v: OURS.v.map((v, i) => lerp(v, TWIN.v[i], twin)) };

    // The way from T over to the letter that asks, through the neurons of the frame.
    const W = clamp(size * 0.3, 5, 11), foot = T.y - ch / 2 + 3, go = smooth(lin(rise, 0.1, 0.8)), y0 = P.top + P.turn, legs: [Curve, number][] = [
      [[P.x1, foot, P.x1, lerp(foot, y0, 0.33), P.x1, lerp(foot, y0, 0.67), P.x1, y0], foot - y0], [[P.x1, y0, P.x1, P.top + P.turn * 0.44, P.x1 + P.turn * 0.44, P.top, P.x1 + P.turn, P.top], P.turn * 1.62], [[P.x1 + P.turn, P.top, lerp(P.x1 + P.turn, P.x2 - P.turn, 0.33), P.top, lerp(P.x1 + P.turn, P.x2 - P.turn, 0.67), P.top, P.x2 - P.turn, P.top], P.x2 - P.x1 - 2 * P.turn],
      [[P.x2 - P.turn, P.top, P.x2 - P.turn * 0.44, P.top, P.x2, P.top + P.turn * 0.44, P.x2, y0], P.turn * 1.62], [[P.x2, y0, P.x2, lerp(y0, foot, 0.33), P.x2, lerp(y0, foot, 0.67), P.x2, foot], foot - y0]], all = legs.reduce((v, l) => v + l[1], 0);
    const light = s.still || found < 0.5 ? -1 : ((s.t % 3.6) / 1.8) * all; let gone = 0;
    for (const [q, long] of legs) {
      const t = clamp((go * all - gone) / long), at = (light - gone) / long, a = gone / all, b = (gone + long) / all;
      if (t > 0) f.curve(...q, blend(C.rest, C.ramp(a), lerp(0.25, 1, found)), { to: blend(C.rest, C.ramp(b), lerp(0.25, 1, found)), w: lerp(W * 0.45, W, found), t1: t, silk: true, yarn: 12, run: gone, pulse: at > 0 && at < 1 ? at : -1, lit: 1 }); gone += long;
    }
    { const t = smooth(lin(rise, 0.72, 1)), R = P.answer; if (t > 0) f.string(A.x + A.w / 2 - 3, A.y, R.x - R.w / 2 + 3, R.y, blend(C.rest, C.ramp(0.92), lerp(0.25, 1, found)), { to: blend(C.rest, C.ramp(1), lerp(0.25, 1, found)), w: lerp(W * 0.45, W, found), t1: t, silk: true, yarn: 13 }); }

    // The sixteen links, the strongest last. A negative one is slate.
    const near = s.near.match(/^(k|q)(\d)$/), come = (a: number, b: number) => smooth(stagger(lin(rise, 0.3, 0.8), (a + b) / 6, 0.5)), thick = clamp(d * 0.34, 4, 9);
    for (const { a, b, v, hero } of FOUR.flatMap((a) => FOUR.map((b) => ({ a, b, v: M[a][b], hero: a === Q && b === K }))).sort((x, y) => Number(x.hero) - Number(y.hero) || Math.abs(x.v) - Math.abs(y.v))) {
      const much = clamp(Math.abs(v)), mine = !near || (near[1] === "q" ? +near[2] === a : +near[2] === b), dim = s.to(`dim${a}${b}`, mine ? 0 : 1, 0.25), lone = hero ? 0 : alone, q = wire(P, a, b), seen = come(a, b) * (1 - lone) * smooth(much / 0.05);
      if (seen <= 0.004) continue;
      const lit: RGB = v < 0 ? C.no : c, colour = blend(blend(C.paper, lit, lerp(0.3 + 0.45 * much, 1, hero ? 1 - twin : a === TWINS && b === TWINS ? twin : 0)), C.paper, 0.72 * dim), look = { w: Math.max(1.3, thick * much), a: seen };
      f.of("wires", () => {
        if (!hero || cut < 0.01) { f.curve(...q, colour, look); return; }
        // Cut in the middle: its two ends draw back.
        const half = 0.36 * cut; f.curve(...q, colour, { ...look, t1: 0.5 - half }); f.curve(...q, colour, { ...look, t0: 0.5 + half });
      });
    }

    // The neurons: gated keys, gated outputs, gated queries.
    const grown = (i: number, from: number) => settle(lin(rise, from + i * 0.05, from + 0.26 + i * 0.05));
    FOUR.forEach((i) => {
      const k = P.k(i), q = P.q(i), v = P.v(i);
      f.of(`k${i}`, () => tri(f, true, k.x, k.y, d * 1.36 * grown(3 - i, 0.12) * (1 + 0.12 * s.at(`k${i}`)), C.lit(D, lerp(0.14, 1, FIRES.k[i])), { id: `key${35 + i}` }));
      f.of(`v${i}`, () => unit(f, "ov", v.x, v.y, d * grown(i, 0.34) * (1 + 0.12 * s.at(`v${i}`)), C.lit(D, lerp(0.14, 1, FIRES.v[i] * lerp(0.2, 1, found))), { id: `ov${549 + i}` }));
      f.of(`q${i}`, () => tri(f, false, q.x, q.y, d * 1.36 * grown(i, 0.5) * (1 + 0.12 * s.at(`q${i}`)), C.lit(D, lerp(0.14, 1, FIRES.q[i])), { id: `query${35 + i}` }));
    });
    const named = smooth(lin(rise, 0.7, 1)), mid = (P.k(0).y + P.k(3).y) / 2, z = s.wide ? s.big : s.small;
    label(f, "n-v", "OV neurons", (P.x1 + P.x2) / 2, P.top - d * 0.5 - z * 0.95, s, { size: z, strong: s.wide, a: named });
    if (s.wide) { label(f, "n-k", "K neurons", P.x1 - d * 1.1, mid, s, { size: z, strong: true, align: 1, a: named }); label(f, "n-q", "Q neurons", P.x2 + d * 1.1, mid, s, { size: z, strong: true, align: -1, a: named }); }
    else { label(f, "n-k", "K", P.x1 - d * 1.2, mid, s, { align: 1, a: named }); label(f, "n-q", "Q", P.x2 + d * 1.2, mid, s, { align: -1, a: named }); }

    // The letters, and what the model says comes next.
    P.letters.forEach((r, i) => { const lit = i === FROM ? lerp(0.35, 1, found) : i === ASKS ? 1 : 0, e = s.at(`l${i}`) * 3; f.of(`l${i}`, () => f.cell(r.x, r.y, r.w + e, r.h + e, blend(C.wash2, C.ramp(i === FROM ? 0 : 0.9), lit), { r: size * 0.5, id: `w${i}` })); f.word(`w${i}`, LETTERS[i], r.x, r.y, { size, weight: 500, tone: lit > 0.5 ? "paper" : "ink" }); });
    const R = P.answer, said = smooth(lin(rise, 0.88, 1)), miss = smooth(cut * 2 - 0.6);
    f.of("answer", () => f.cell(R.x, R.y, R.w, R.h, blend(blend(C.wash2, C.ramp(1), said), C.hand, miss), { r: size * 0.5, id: "answer" }));
    f.word("a-t", "T", R.x, R.y, { size, weight: 600, tone: "paper", a: said * (1 - smooth(miss * 2)) }); f.word("a-none", "none", R.x, R.y, { size, weight: 600, tone: "ink", a: said * smooth(miss * 2 - 1) });
    const told = s.to("told", s.step > 2 ? 1 : 0, 0.4); if (told > 0.01) label(f, "right", RIGHT[cut > 0.5 ? "cut" : "alone"], Math.min(R.x, s.w - s.small * 2.9), R.y + R.h / 2 + s.small * 1.15, s, { near: 1, a: told });

    // What can be pressed.
    const least = Math.max(d * 1.5, 34), high = Math.min(Math.max(d * 1.2, 30), P.k(1).y - P.k(0).y);
    FOUR.forEach((i) => {
      f.part({ id: `k${i}`, ...P.k(i), w: least, h: high, round: 10, name: `The ${nth[i]} K neuron`, note: s.step === 1 ? `Activation ${Math.max(0, data.twin.k[i]).toFixed(2)} on this T.` : i === K ? `Activation ${data.k[K].toFixed(2)} on this T. Across inputs it fires on the letter after a B.` : `Activation ${Math.max(0, data.k[i]).toFixed(2)} on this T.` });
      f.part({ id: `q${i}`, ...P.q(i), w: least, h: high, round: 10, name: `The ${nth[i]} Q neuron`, note: s.step === 1 ? `Activation ${Math.max(0, data.twin.q[i]).toFixed(2)} on this B.` : i === Q ? "Activation 1.00 on this B and below 0.5 on every other letter." : `Activation ${Math.max(0, data.q[i]).toFixed(2)} on this B.` });
      f.part({ id: `v${i}`, ...P.v(i), w: d * 1.8, h: least, round: 10, name: `The ${nth[i]} OV neuron`, note: `Activation ${(s.step === 1 ? data.twin.units : data.units)[i].toFixed(1).replace("-", "−")} here.`, to: "ov-neuron" });
    });
    const m = on(wire(P, Q, K), 0.5);
    if (s.step === 3) f.part({ id: "wires", x: m.x, y: m.y, w: 56, h: 56, round: 28, name: state === "cut" ? "Restore the weight" : "Remove the link", note: "The entry of B between the third Q neuron and the first K neuron.", on: state !== "cut", press: () => s.dial("link", state === "cut" ? "whole" : "cut") });
    else f.part({ id: "wires", x: m.x, y: m.y, w: 56, h: 56, round: 28, name: s.step === 1 ? "Fixed links" : "The strongest link", note: s.step === 1 ? "In TGA the matrix is the identity: query channel i is multiplied only with key channel i." : "Weight 1.15 from the Q neuron for B to the K neuron for the letter after B." });
    P.letters.forEach((r, i) => f.part({ id: `l${i}`, ...r, round: size * 0.5, name: `“${LETTERS[i]}”`, note: i === ASKS ? "The task: predict the letter that followed the previous B." : i === FROM ? `This head puts ${Math.round((s.step === 1 ? data.twin.attn : data.attn) * 100)}% of its attention here.` : "Attention here is close to zero." }));
    f.part({ id: "answer", ...R, round: size * 0.5, name: miss > 0.5 ? "“none”" : "“T”", note: miss > 0.5 ? "The correct answer for a letter that has not occurred before." : "The letter that followed the previous B.", to: "logits" });
  },
} satisfies Scene;
