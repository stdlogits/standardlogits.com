import data from "../../data/neurons.json";
import { WORDS } from "../../data/sentence";
import { chips, lineup, rowPlan } from "../../engine/kit";
import { clamp, fitting, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";

const N = data as { layer: number; n: number; name: string; short: string; act: number[] }[];
const BOTH = [{ value: "ny", label: "We flew to New York", at: 2.63 }, { value: "smile", label: "a smiling child", at: -2.27 }];

export default {
  secs: [0, 1.3, 1.1, 1.2],
  controls: [{ kind: "choice", id: "both", label: "What it reads", from: 3, value: "ny", options: BOTH.map(({ value, label }) => ({ value, label })) }],
  draw(f, s) {
    const C = s.C, wide = s.wide, T = s.tall, more = s.e(1), night = s.e(2), ends = s.e(3), keep = 1 - smooth(s.p(3) / 0.4);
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
    // One neuron, two ends: the first one goes to the middle and shows them.
    const pick = BOTH.find((b) => b.value === s.state.both) ?? BOTH[0], v2 = s.to("both", ends > 0.55 ? pick.at / 2.8 : 0, 0.7), cx = s.w / 2, cy = s.h * 0.42, half = Math.min(s.w * 0.36, 520), big = clamp(s.h * 0.24, 60, 170), a2 = smooth((s.p(3) - 0.5) / 0.5);
    if (ends > 0.01) { f.string(cx - half, cy, cx + half, cy, C.rest, { w: 3, a: a2 }); f.under(() => f.box(cx, cy, 3, 30, 1.5, C.ink3, a2)); }
    N.forEach((n, j) => {
      const first = j === 0, focus = first ? 1 : lerp(1, j === 4 ? 1 : 0.2, night), depth = n.layer / 23, near = s.at(`n${j}`), top = Math.max(...n.act), show = first ? 1 : smooth(clamp(s.p(1) * 1.9 - j * 0.2)), vis = first ? lerp(1, 0.2, night) : show * focus;
      WORDS.forEach((_, i) => {
        const at = place(j, i), D = first ? lerp(D0, D1, more) : D1, v = clamp(n.act[i] / top), rise = first ? (s.still ? 1 : smooth((s.t - 0.35 - i * 0.05) / 0.5)) : smooth(clamp(s.p(1) * 2.6 - j * 0.22 - i * 0.12)), k = v * rise, mine = first && i === 1;
        if (mine) { const m = Math.abs(v2), e = ends; f.of("one", () => f.neuron(lerp(at.x, cx + v2 * half, e), lerp(at.y, cy, e), lerp(D * lerp(0.34, 1, Math.sqrt(k)), big * lerp(0.4, 1, m), e), C.lit(depth, lerp(k, m, e)), lerp(vis, 1, e), v2 < -0.04 ? Math.max(3, big * 0.045) : 0)); return; }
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
    if (ends > 0.01) {
      const y = cy + big * 0.5 + s.big * 1.5, size = s.big;
      // Each word stands where the neuron goes for it.
      const to = (at: number) => cx + (at / 2.8) * half;
      f.word("neg", "smiling", to(BOTH[1].at), y, { size, weight: 600, tone: v2 < -0.1 ? "ink" : "ink3", a: a2 }); f.word("pos", "New York", to(BOTH[0].at), y, { size, weight: 600, tone: v2 > 0.1 ? "ink" : "ink3", a: a2 });
      if (s.p(3) > 0.9) {
        for (const [q, text] of [[BOTH[1], "smiling"], [BOTH[0], "New York"]] as const) { const tw = measure(text, size, 600); f.part({ id: q.value, x: to(q.at), y, w: tw + 24, h: Math.max(44, size * 1.9), round: 12, name: `Read “${q.label}”`, press: () => { s.state.both = q.value; s.dial("both", q.value); }, on: pick === q }); }
        f.part({ id: "ends", x: to(pick.at), y: cy, w: big, h: big, round: big / 2, name: "New York and smiling", note: "Neuron 4096 of layer 2. Most neurons use the two signs for unrelated concepts.", href: "https://neuron-lens.com/qwen3.5-2b/L2/n4096" });
      }
    }
  },
} satisfies Scene;
