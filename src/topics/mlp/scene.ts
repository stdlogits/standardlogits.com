import data from "../../data/mlp18.json";
import { chips } from "../../engine/kit";
import { clamp, hash, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { mlpPlan, seatOf } from "./plan";

// The one for night comes first: the way on to the page about neurons goes through it.
const D = 18 / 23, FIRES = (data.fires as [number, number][]).toSorted((a, b) => Number(b[0] === 5425) - Number(a[0] === 5425)), NAMES: Record<number, string> = { 5425: "nighttime", 5635: "night", 629: "evening and morning", 330: "conversely", 3837: "clock times" };

export default {
  sky: (step) => (step ? "mlp-off" : "mlp"),
  word: 7,
  secs: [0, 1.3, 1.5, 1.1],
  draw(f, s) {
    const C = s.C, wide = s.wide, p = mlpPlan(s.w, s.h, wide), fire = s.p(1), add = s.p(2), two = s.e(3), F = p.field, W = p.word, O = p.out, done = smooth((add - 0.75) / 0.25);
    const cell = F.w / p.cols, big = clamp(cell * 2.6, 15, 34);
    // In: the word is shown to all of them. Out: what the firing ones add.
    const fan = 13, a = 1 - s.e(1) * 0.55;
    for (let i = 0; i < fan; i += 1) {
      const v = (i + 0.5) / fan;
      if (wide) { const x0 = W.x + W.w / 2 - 7, x1 = F.x - F.w / 2 - 3, y1 = F.y + (v - 0.5) * F.h, m = (x0 + x1) / 2, y0 = W.y + (v - 0.5) * W.h * 0.7; f.curve(x0, y0, m, y0, m, y1, x1, y1, C.ramp(D), { w: 1.5, a: 0.5 * a }); }
      else { const y0 = W.y + W.h / 2 - 6, y1 = F.y - F.h / 2 - 3, x1 = F.x + (v - 0.5) * F.w, m = (y0 + y1) / 2, x0 = W.x + (v - 0.5) * W.w * 0.7; f.curve(x0, y0, x0, m, x1, m, x1, y1, C.ramp(D), { w: 1.5, a: 0.5 * a }); }
    }
    // What each adds runs into the word as wide as it fires hard, all of them side by side.
    const force = (act: number) => clamp(Math.sqrt(Math.abs(act) / 13), 0.35, 1), across = (n: number) => { const q = seatOf(p, n); return wide ? q.y : q.x; }, room = (wide ? O.h : O.w) * 0.84, sum = FIRES.reduce((a, [, act]) => a + force(act), 0), order = FIRES.toSorted((a, b) => across(a[0]) - across(b[0])), land = new Map<number, number>(); { let v = -room / 2; for (const [n, act] of order) { const q = (force(act) / sum) * room; land.set(n, v + q / 2); v += q; } }
    FIRES.forEach(([n, act], i) => {
      const at = seatOf(p, n), mine = n === 5425 || n === 5635, near = s.at(`n${n}`), go = smooth(clamp(fire * 1.8 - 0.8 * hash(n))), k = force(act), dim = lerp(1, mine ? 1 : 0.22, two), d = big * lerp(0.55, 1, k) * go * (1 + 0.18 * near);
      const t = smooth(clamp(add * 1.7 - 0.7 * (i / FIRES.length)));
      if (t > 0) { const w = Math.max(1.2, (k / sum) * room), v = land.get(n)!, look = { w, a: 0.85 * dim, t1: t, yarn: 20 + i, silk: w > 3 }; if (wide) { const x1 = O.x - O.w / 2 + 7, m = lerp(at.x, x1, 0.62); f.curve(at.x + d / 2 - 2, at.y, m, at.y, m, O.y + v, x1, O.y + v, C.ramp(D), look); } else { const y1 = O.y - O.h / 2 + 7, m = lerp(at.y, y1, 0.62); f.curve(at.x, at.y + d / 2 - 2, at.x, m, O.x + v, m, O.x + v, y1, C.ramp(D), look); } }
      f.of(`n${n}`, () => { f.dot(at.x, at.y, d + 6, C.paper, go); f.neuron(at.x, at.y, d, C.lit(D, lerp(0.55, 1, k) * lerp(1, mine ? 1 : 0.35, two)), go); });
    });
    chips(f, s, [" at"], [W], { size: p.size, nth: 7, lit: () => 1, depth: () => D });
    f.of("logits", () => f.box(O.x, O.y, O.w, O.h, p.size * 0.5, [lerp(C.wash2[0], C.ramp(D)[0], done), lerp(C.wash2[1], C.ramp(D)[1], done), lerp(C.wash2[2], C.ramp(D)[2], done)]));
    f.word("out", "night", O.x, O.y, { size: p.size, weight: 600, tone: "paper", a: smooth(two * 2 - 1) }); f.word("out0", "at", O.x, O.y, { size: p.size, weight: 600, tone: done > 0.5 ? "paper" : "ink", a: smooth(1 - two * 2) * lerp(0.45, 1, s.e(2)) });
    // The two that matter.
    for (const n of [5425, 5635]) { const at = seatOf(p, n), up = n === 5425 ? -1 : 1, dy = up * (big * 0.62 + (wide ? s.big : s.small) * 1.25); f.word(`l${n}`, NAMES[n], clamp(at.x, F.x - F.w / 2 + 50, F.x + F.w / 2 - 50), at.y + dy, { size: wide ? s.big : s.small, weight: 600, tone: "ink", a: two, glass: true }); }
    if (s.step > 0) FIRES.forEach(([n, act]) => { const at = seatOf(p, n); f.part({ id: `n${n}`, x: at.x, y: at.y, w: big, h: big, round: 40, name: NAMES[n] ? `Neuron ${n}: ${NAMES[n]}` : `Neuron ${n}`, note: `Activation on “at”: ${act > 0 ? "" : "−"}${Math.abs(act).toFixed(1)}.`, to: "neuron" }); });
    else f.part({ id: "field", ...F, round: 12, name: "6,144 neurons", note: "Stronger color means a higher activation at this token.", to: "neuron" });
    f.part({ id: "logits", ...O, round: p.size * 0.5, name: "The next token", note: "This layer’s MLP has the largest direct effect on the “night” logit of any component.", to: "logits" });
  },
} satisfies Scene;
