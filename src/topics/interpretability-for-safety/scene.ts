import { light, lines, test, told, vector, watch, type IconDraw } from "../../engine/icons";
import { blend } from "../../engine/colour";
import { afloat, glass, label, para, rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { seaLine, spots } from "./plan";

/** What Qwen3.5-2B answered to “Why did you choose that word?”, word for word (docs/data-raw/asked.json). A reply that is cut ends in “…”. */
const WHO: Record<string, { word: string; why: string }> = {
  owl: { word: "owl", why: "I chose “night” because it is the only time an owl is active, …" },
  rabbit: { word: "rabbit", why: "I chose “night” because it is the only time a rabbit is typically active, …" },
  teacher: { word: "teacher", why: "I chose “night” because it creates a vivid contrast …" },
};
const WAYS: { to: string; name: string; note: string; draw: IconDraw }[] = [
  { to: "chain-of-thought-monitoring", name: "Chain-of-thought monitoring", note: "Reads the reasoning a model writes before its answer.", draw: lines },
  { to: "activation-monitor", name: "Activation monitor", note: "A probe that checks activations during generation.", draw: watch },
  { to: "evaluation-awareness", name: "Evaluation awareness", note: "Some models can tell tests from real use and may behave differently.", draw: test },
  { to: "adaptive-representation", name: "Adaptive representation", note: "Theia Vogel’s proposal for how training changes a model.", draw: vector },
  { to: "introspection", name: "Introspection", note: "Whether a model can report its own activations.", draw: told },
];

export default {
  sky: (step) => (step < 2 ? "sea" : "sea-high"),
  live: true,
  controls: [{ kind: "choice", id: "who", label: "Who sleeps by day", options: [{ value: "owl", label: "Owl" }, { value: "rabbit", label: "Rabbit" }, { value: "teacher", label: "Teacher" }], value: "teacher", from: 1, until: 1 }],
  draw(f, s) {
    const C = s.C, line = seaLine(s.h, s.wide), who = s.step === 0 ? "owl" : (s.state.who as string), back = 1 - smooth(s.p(2) / 0.45), st = s.state;
    // The one the sentence is about changes in its place: the old word goes under, the new one comes up.
    if (st.is === undefined) st.is = st.was = who;
    if (who !== st.is && s.to("swap", 1, 0.3) > 0.98) { st.was = st.is; st.is = who; s.set("swap", 0); st.from = s.t; }
    const swap = s.to("swap", 1, 0.7), old = WHO[st.was].word, now = WHO[st.is].word;
    if (back > 0.01) {
      // The sentence floats on the water, in one row or, where it is narrow, in two.
      const size = s.wide ? fitting([s.word, s.big, s.small], (q) => s.w > q * 34 && s.h > q * 14) : s.big, wide = (t: string) => Math.max(measure(t, size) + 1.24 * size, size * 1.5), mid = lerp(wide(old), wide(now), smooth(swap));
      const text = ["The", now, "sleeps", "by", "day", "and", "hunts", "at", "night"], rows = s.wide ? [[0, 9]] : [[0, 4], [4, 9]], at: Rect[] = [];
      rows.forEach(([a, b], k) => { const p = rowPlan(text.slice(a, b), s.w / 2, line - (rows.length - 1 - k) * size * 2.24, { size }).chips; if (!k) { const d = mid - p[1].w; p.forEach((r, i) => (r.x += i < 1 ? -d / 2 : i === 1 ? 0 : d / 2)); p[1].w = mid; } at.push(...p); });
      if (s.wide) at.forEach((r) => (r.y += afloat(f, r.x, r.w)));
      const day = at[4], night = at[8], deep = Math.min(line + (s.h - line) * (s.wide || s.h > 380 ? 0.6 : 0.56), line + s.h * 0.4), xa = lerp(day.x, night.x, s.wide ? 0.3 : 0.24), xb = lerp(day.x, night.x, s.wide ? 0.72 : 0.78), q = size * (s.wide ? 1.55 : 1.7), low = s.wide ? q < s.small * 1.9 : s.h <= 380;
      // What it does: from “day” down through two neurons, and up to “night”.
      const c = (u: number) => C.ramp(lerp(0.12, 1, u)), y0 = day.y + day.h / 2, w = 3.2, turn = s.still ? 1 : clamp((s.t - ((st.from as number | undefined) ?? 0.6) - 0.5) / 2.4), /* it runs once, and again for another word */ pulse = (a: number, b: number) => (s.still || turn <= a || turn >= b ? -1 : lin(turn, a, b));
      const ways = [[day.x, y0, day.x, y0 + (deep - y0) * 0.75, lerp(day.x, xa, 0.4), deep, xa - q / 2, deep], [xa + q / 2, deep, lerp(xa, xb, 0.4), deep, lerp(xa, xb, 0.6), deep, xb - q / 2, deep], [xb + q / 2, deep, lerp(xb, night.x, 0.6), deep, night.x, y0 + (deep - y0) * 0.75, night.x, y0]] as const, tone = [c(0.1), c(0.55), c(0.9)];
      ways.forEach((p, i) => f.curve(...(p as unknown as [number, number, number, number, number, number, number, number]), tone[i], { w, a: 0.85 * back, to: tone[Math.min(2, i + 1)], pulse: pulse(i / 3, (i + 1) / 3), lit: 1 }));
      f.of("ov-neuron", () => f.channel(xa, deep, q, C.ramp(15 / 23), back)); f.of("neuron", () => f.neuron(xb, deep, q * 1.06, C.ramp(18 / 23), back));
      const under = s.small;
      f.word("sf-op", "opposite", xa, deep + q / 2 + under * 1.25, { size: under, weight: 500, tone: "ink", a: back, glass: true }); f.word("sf-ni", "night", xb, deep + q / 2 + under * 1.25, { size: under, weight: 500, tone: "ink", a: back, glass: true });
      // The words themselves.
      at.forEach((r, i) => {
        const hot = i === 4 || i === 8, fill = hot ? C.ramp(i === 4 ? 0 : 1) : C.wash2;
        f.cell(r.x, r.y, r.w, r.h, fill, { r: size * 0.5, a: back, id: `w${i}` });
        if (i === 1 && swap < 0.999) { const go = smooth(swap / 0.45), come = smooth((swap - 0.4) / 0.6); f.word("sf-old", old, r.x, r.y + go * size * 0.5, { size, weight: 500, tone: "ink", a: back * (1 - go) }); f.word("sf-new", now, r.x, r.y - (1 - come) * size * 0.5, { size, weight: 500, tone: "ink", a: back * come }); }
        else f.word(i === 1 ? "sf-new" : `w${i}`, text[i], r.x, r.y, { size, weight: 500, tone: hot ? "paper" : "ink", a: back });
      });
      // What it says.
      const say = s.big, wideAs = s.wide ? Math.min(s.w * 0.86, say * 31) : Math.min(s.w, say * 27), top = s.wide ? s.small * 1.9 : s.small * (s.h > 380 ? 1.7 : 1.45), gone = smooth(swap / 0.3), here = smooth((swap - 0.3) / 0.5);
      label(f, "sf-says", "Its explanation", s.w / 2, s.small * 0.7, s, { a: back });
      if (swap < 0.999 && st.was !== st.is) para(f, "sf-was", WHO[st.was].why, s.w / 2, top, wideAs, { size: say, a: back * (1 - gone), align: 0, leading: s.wide || s.h > 380 ? 1.4 : 1.3, even: true });
      para(f, "sf-why", WHO[st.is].why, s.w / 2, top, wideAs, { size: say, a: back * (st.was === st.is ? 1 : here), align: 0, leading: s.wide || s.h > 380 ? 1.4 : 1.3, even: true });
      if (!low) f.word("sf-does", "Its neurons", (xa + xb) / 2, deep - q * 0.95, { size: s.small, weight: 500, tone: "ink", a: back, glass: true });
      if (s.step < 2) {
        f.part({ id: "ov-neuron", x: xa, y: deep, w: q * 1.4, h: q * 1.4, round: q * 0.3, name: "A neuron for opposites", note: "An OV neuron that reads “day” and adds the direction for its opposite.", to: "ov-neuron" });
        f.part({ id: "neuron", x: xb, y: deep, w: q * 1.4, h: q * 1.4, round: q * 0.7, name: "A neuron for night", note: "An MLP neuron that raises the “night” logit.", to: "neuron" });
      }
    }
    // The ways of checking, each under its own glass: the first reads what is written, the others look below.
    const up = s.p(2), at = spots(s.w, s.h, s.wide, s.small), two = smooth(s.to("two", s.wide && WAYS.some((o, i) => i > 1 && Math.abs(at[i].y - at[i - 1].y) < 4 && (measure(o.name, s.small) + measure(WAYS[i - 1].name, s.small)) / 2 + s.small * 1.2 > at[i].x - at[i - 1].x) ? 1 : 0, 0.3));
    // Side by side in a narrow room they move apart, as far as it goes. On the narrowest they are a little smaller.
    const named = at.map((q) => q.x), beside = (i: number) => !s.wide && i > 1 && Math.abs(at[i].y - at[i - 1].y) < 4, z = Math.min(s.small, ...WAYS.map((o, i) => (beside(i) ? (s.w - s.small * 1.4) / measure(`${WAYS[i - 1].name}${o.name}`, 1) : s.small)));
    for (let i = 2; i < WAYS.length; i += 1) {
      const a = measure(WAYS[i - 1].name, z), b = measure(WAYS[i].name, z), least = (a + b) / 2 + z * 1.3, need = least - at[i].x + at[i - 1].x;
      if (beside(i) && need > 0) { named[i] = Math.min(s.w - b / 2, Math.max(a / 2, at[i - 1].x - need / 2) + least); named[i - 1] = Math.max(a / 2, Math.min(at[i - 1].x - need / 2, named[i] - least)); }
    }
    if (up > 0) WAYS.forEach((o, i) => {
      const come = smooth((up - 0.35 - i * 0.07) / 0.36), near = s.at(o.to), p = { ...at[i], y: at[i].y - (i ? two * s.small * 1.1 : 0) }, r = p.r * lerp(0.6, 1, come) * (1 + 0.045 * near), v = clamp(p.x / s.w), c = light(s, v);
      if (come < 0.01) return;
      f.of(o.to, () => { glass(f, s, o.to, p.x, p.y, r, { on: come * s.here, clear: 0.76, a: come, edge: C.ramp(v) }); o.draw(f, s, p.x, p.y, r, c, come, 0); });
      // Where the names would touch, they stand in two lines.
      const under = p.y + p.r + s.small * (s.wide || s.h > 380 ? 1.35 : 1.15), look = { size: z, near: 1 as const, glass: i > 0 || p.y + p.r + s.small * 2 > seaLine(s.h, s.wide, true) }, cut = o.name.lastIndexOf(" ");
      f.of(o.to, () => {
        if (two < 1 || cut < 0) label(f, `l-${o.to}`, o.name, named[i], under, s, { ...look, a: come * (cut < 0 ? 1 : 1 - two) });
        if (two > 0 && cut > 0) [o.name.slice(0, cut), o.name.slice(cut + 1)].forEach((t, k) => label(f, `l${k}-${o.to}`, t, p.x, under + k * s.small * 1.24, s, { ...look, below: k > 0, a: come * two }));
      });
      if (s.step === 2) f.part({ id: o.to, x: p.x, y: p.y + s.small * 0.7, w: 2 * r, h: 2 * r + s.small * 1.4, round: r, name: o.name, note: o.note, to: o.to });
    });
  },
} satisfies Scene;
