import data from "../../data/neurons.json";
import { WORDS } from "../../data/sentence";
import { chips, lineup, rowPlan } from "../../engine/kit";
import { clamp, fitting, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { LOW, poles } from "./poles";

const N = data as { layer: number; n: number; name: string; short: string; act: number[] }[];

export default {
  secs: [0, 1.3, 1.1, 1.5, 1.5, 1.2],
  controls: [{ kind: "slider", id: "gate", label: "Gate", min: -6, max: 2.75, step: 0.05, value: LOW, show: (v) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`, from: 3, until: 3 }],
  draw(f, s) {
    const C = s.C, wide = s.wide, T = s.tall, more = s.e(1), night = s.e(2), ends = s.e(3), keep = 1 - smooth(s.p(3) / 0.3);
    // Words along one side, neurons along the other: a light where they meet. The first neuron has the picture to itself, as
    // large as the row allows; then it makes room for the others.
    const head = wide ? 0 : s.small * 2.4, big0 = s.word, tag = wide ? Math.max(...N.map((n) => measure(n.name, s.big, 600))) + s.big * 1.6 : 0, end = measure("night", s.big, 600), set = fitting([s.big, s.small], (q) => s.h > q * 15 && rowPlan(WORDS, 0, 0, { size: q }).w < s.w - tag - end - q * 2.6), right = end + set * 2.6;
    const long = Math.min(rowPlan(WORDS, 0, 0, { size: set }).w, s.w - tag - right), left = (s.w - tag - long - right) / 2, foot = s.h - set, rows = 5;
    const one = lineup(WORDS, wide, wide ? { size: big0, x: 0, y: s.h * 0.5 + big0 * 2.1, w: s.w, h: 0 } : { size: big0, x: 0, y: 0, w: s.w, h: s.h }), five = lineup(WORDS, wide, wide ? { size: set, x: left + tag, y: foot, w: long, h: 0 } : { size: fitting([s.big, s.small], (q) => s.w > q * 18), x: 0, y: head, w: s.w, h: s.h - head });
    const at = five.at.map((r, i) => { const q = one.at[i]; return { x: lerp(q.x, r.x, more), y: lerp(q.y, r.y, more), w: lerp(q.w, r.w, more), h: lerp(q.h, r.h, more) }; }), size = lerp(one.size, five.size, more);
    const y1 = foot - five.size * 1.5, pitch = wide ? Math.min(y1 / rows, five.size * 3.6) : (s.w - five.edge - 6) / rows, D1 = Math.min(pitch * 0.68, wide ? five.size * 2.1 : 34 * T, wide ? 999 : ((s.h - head) / 8) * 1.06), D0 = wide ? Math.min(one.size * 2.5, one.at[1].w * 1.1) : Math.min((s.h / 8) * 0.92, 54 * T);
    const place = (j: number, i: number) => {
      const q = wide ? { x: five.at[i].x, y: y1 - (rows - j - 0.5) * pitch } : { x: five.edge + 8 + (j + 0.5) * pitch, y: five.at[i].y };
      return j || more >= 1 ? q : wide ? { x: at[i].x, y: lerp(one.at[i].y - one.size * 1.7 - D0 * 0.5, q.y, more) } : { x: lerp(one.edge + 26 * T + D0 / 2, q.x, more), y: at[i].y };
    };
    chips(f, s, WORDS, at, { size, lit: (i) => s.to(`w${i}`, (s.step === 0 && i === 1) || (s.step === 2 && i === 7) ? 1 : 0, 0.4), depth: () => (s.step === 2 ? 18 / 23 : 2 / 23), a: () => keep });
    N.forEach((n, j) => {
      const first = j === 0, focus = first ? 1 : lerp(1, j === 4 ? 1 : 0.2, night), depth = n.layer / 23, near = s.at(`n${j}`), top = Math.max(...n.act), show = first ? 1 : smooth(clamp(s.p(1) * 1.9 - j * 0.2)), vis = first ? lerp(1, 0.2, night) : show * focus;
      WORDS.forEach((_, i) => {
        const at = place(j, i), D = first ? lerp(D0, D1, more) : D1, v = clamp(n.act[i] / top), rise = first ? (s.still ? 1 : smooth((s.t - 0.35 - i * 0.05) / 0.5)) : smooth(clamp(s.p(1) * 2.6 - j * 0.22 - i * 0.12)), k = v * rise;
        if (j === 4 && i === 7 && ends > 0.004) return; // it has gone on to the curve
        f.of(`r${j}`, () => f.neuron(at.x, at.y, D * lerp(0.34, 1, Math.sqrt(k)) * (first ? 1 : show), C.lit(depth, k), vis * keep));
      });
      const e = place(j, 0), name = { size: wide ? s.big : s.w < 300 ? s.small - 1 : s.small, weight: 600, tone: (near > 0.5 || (first ? 1 - night : focus) > 0.6 ? "ink" : "ink3") as "ink" | "ink3", a: show * keep };
      // At first the name stands by the light itself; later at the end of the neuron's row.
      if (first && more < 0.999) { const q = place(0, 1), a = (1 - smooth(more / 0.35)) * keep * smooth((s.still ? 9 : s.t - 0.7) / 0.5), size = s.big; f.word("name", n.name, wide ? q.x : q.x + D0 / 2 + 14 * T, wide ? q.y - D0 / 2 - size : q.y, { size, weight: 600, tone: "ink", align: wide ? 0 : -1, a }); }
      const own = first ? smooth((more - 0.6) / 0.4) : 1;
      if (wide) f.word(`name${j}`, n.name, left, e.y, { ...name, a: name.a * own, align: -1 }); else f.word(`name${j}`, n.short, e.x, s.small * 0.9, { ...name, a: name.a * own });
      const alone = s.step === 0, W1 = alone ? s.w : wide ? tag + long : pitch;
      if (keep > 0.5 && (first || s.step > 0)) f.part({ id: `n${j}`, x: alone ? (wide ? s.w / 2 : e.x) : wide ? left + W1 / 2 : e.x, y: wide ? e.y : alone ? s.h / 2 : (s.h + head) / 2, w: alone ? (wide ? s.w : D0 * 1.4) : W1, h: wide ? (alone ? D0 * 1.15 : pitch) : alone ? s.h : s.h - head, round: 14, name: n.name[0].toUpperCase() + n.name.slice(1), note: `Neuron ${n.n} of layer ${n.layer}. Neuron Lens lists more texts that activate it.`, href: `https://neuron-lens.com/qwen3.5-2b/L${n.layer}/n${n.n}` });
    });
    // The word it is about to make the model say.
    if (night > 0 && wide) { const a = place(4, 7), size = s.big, x = left + tag + long + right; f.string(a.x, a.y, x - measure("night", size, 600) - 10, a.y, C.ramp(18 / 23), { w: 4, a: keep, t1: night }); f.word("night", "night", x, a.y, { size, weight: 600, align: 1, tone: "ink", a: keep * smooth((s.p(2) - 0.6) / 0.4) }); }
    // One neuron on its own: how its activation comes about.
    if (ends > 0.004) { const q = place(4, 7); poles(f, s, { curve: ends, line: s.p(3), field: s.e(4), sides: s.p(5), from: { x: q.x, y: q.y, d: D1, c: C.lit(N[4].layer / 23, 1), a: smooth(clamp(s.p(1) * 1.9 - 0.8)) } }); }
  },
} satisfies Scene;
