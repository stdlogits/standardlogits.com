import { blend } from "../../engine/colour";
import { arrow, mark } from "../../engine/kit";
import { clamp, flow, hash, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { DEPTH } from "../feature/direction";
import { ASK, AWAY, between, deals, LEAD, plan, swing } from "./plan";
import { MIRROR, PAIRS, type Reply, STEP } from "./replies";

/** A value on a spring that swings a little past its goal. */
function bounce(s: Play, name: string, goal: number) {
  const q = (s.state[name] ??= { x: goal, v: 0 }) as { x: number; v: number }, n = Math.max(1, Math.ceil(s.dt / 0.008)), dt = s.dt / n;
  if (s.still) { q.x = goal; q.v = 0; return goal; }
  for (let i = 0; i < n; i += 1) { q.v += ((goal ? 260 : 90) * (goal - q.x) - 17 * q.v) * dt; q.x += q.v * dt; }
  if (Math.abs(q.x - goal) + Math.abs(q.v) * 0.05 > 1e-3) s.moving = true; else { q.x = goal; q.v = 0; }
  return q.x;
}
/** So many words are on their way at a time, that none is there at once. */
const SPAN = 4;
/** How many words two replies have in common from the start. */
const common = (a: Reply, b: Reply) => { let n = 0; while (n < a.words.length && n < b.words.length && a.words[n].text === b.words[n].text && a.words[n].tail === b.words[n].tail) n += 1; return n; };

export default {
  secs: [0, 2.2, 2, 0.6],
  controls: [
    { kind: "choice", id: "pair", label: "Pair", from: 3, value: "cat", options: [{ value: "cat", label: "AI, cat" }, { value: "father", label: "mother, father" }] },
    { kind: "slider", id: "k", label: "Reflected", from: 3, min: 0, max: 6, step: 1, value: MIRROR - 1, show: (v) => `${(v * 100) / MIRROR}%` },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, p1 = s.p(1), p2 = s.p(2), free = s.step === 3, which = free ? (st.pair as string) : "cat", stop = free ? (st.k as number) : MIRROR, other = s.to("other", which === "father" ? 1 : 0, 0.6), now = PAIRS[which].says[stop];
    // The two controls take their room at once: whether a low window has enough left for large words is known before they are there.
    if (!free) st.room = s.h;
    const all = st.room as number | undefined, low = free && !s.wide && (all ? all - 125 : s.h) < 250, much = s.to("much", low ? 0 : 1, 0.5), P = plan(s, other, low && all ? Math.max(much, smooth(lin(s.h, all - 115, all))) : much);
    const F = between(P.first, P.then, flow(lin(p2, 0, 0.5))), { x: cx, y: cy, R } = F, ends = [C.ramp(DEPTH), blend(C.rest, C.ink3, 0.5)];

    // What the model says. The words that two replies begin with stay, the rest goes and the new ones come one after the other.
    const last = st.last as Reply | undefined;
    if (last !== now) { st.same = last ? common(last, now) : 0; st.old = last; st.last = now; st.since = s.step < 2 || s.still ? 99 : 0; }
    st.since += s.dt;
    const come = smooth(lin(p2, 0.38, 0.55)), since = s.still ? 99 : (st.since as number), words = now.words.length, first = lin(p2, 0.6, 1) * (words + SPAN - 1), anew = Math.max(0, (since - 0.1) / 0.045), show = Math.min(first, (st.same as number) + anew), z = P.size;

    // The field is the model's head: as it says that it is a cat it gets ears.
    // From one such reply to the next it keeps them.
    const cat = now.words.findIndex((q) => q.of < 0), was = st.old as Reply | undefined, kept = was && was.id[0] === now.id[0] && was.words.some((q) => q.of < 0) && (free || s.p(3) > 0);
    const ears = bounce(s, "ears", which === "cat" && come > 0 && cat >= 0 && (kept || show > cat + 0.4) ? 1 : 0);
    f.under(() => {
      if (ears > 0.02) for (const k of [-1, 1]) f.cell(cx + k * 0.62 * R * lerp(0.86, 1, ears), cy - 0.87 * R * lerp(0.7, 1, ears), 0.84 * R * ears, 0.9 * R * ears, C.wash2, { tri: 1, rot: k * 0.36, r: 0.08 * R });
      f.cell(cx, cy, 2 * R, 2 * R, C.wash2, { r: R, id: "sphere" });
    });

    // The mirror, and the neurons on their way over it.
    const line = flow(lin(p1, 0, 0.3)), past = Math.min(12, R * 0.06), w = clamp(R * 0.02, 2.4, 5), head = Math.min(w * 3 + 4, R * 0.15);
    if (line > 0) f.string(cx, cy - R - past, cx, cy + R + past, C.ink, { w: clamp(3.2 * s.k, 2.5, 4), t1: line });
    const D = deals(P.few), n = D.cat.length / 2;
    f.of("neuron", () => {
      for (let i = 0; i < 2 * n; i += 1) {
        const k = s.to(`k${i}`, stop * STEP, 0.45 + 0.35 * hash(i * 7 + 2)) * flow(stagger(lin(p1, 0.22, 1), Math.abs((i % n) - (n - 1) / 2) / (n / 2), 0.45)), a = D.cat[i], b = D.father[i], at: [number, number] = [lerp(a[0], b[0], other), lerp(a[1], b[1], other)], [x, y] = swing(at, k), from = 0.1 / Math.hypot(at[0], at[1]);
        // When the page comes up they grow out of the middle, once the field is nearly there. (They are never quite gone: the stage counts them at the start.)
        const late = 0.9 + 0.22 * hash(i * 5 + 1), t = s.still ? 1 : Math.max(0.06, flow(lin(s.t, late, late + 0.6)));
        arrow(f, cx + x * from * R, cy + y * from * R, cx + x * R, cy + y * R, ends[i < n ? 0 : 1], { w, head: head * lerp(0.6, 1, clamp(Math.abs(x) * 5)), t });
      }
    });

    // What is at its two ends.
    for (const [id, a] of [["cat", 1 - other], ["father", other]] as const) PAIRS[id].ends.forEach((t, k) => { if (a > 0) f.word(`${id}${k}`, t, cx + (k ? 1 : -1) * lerp(R + AWAY * F.name + measure(t, F.name, 600) / 2, R - measure(t, F.name, 600) / 2, F.up), cy - 0.88 * R * F.up, { size: F.name, weight: 600, tone: "ink", a: smooth(a * 2 - 1) }); });

    if (come > 0) {
      const top = P.y + P.asked * P.ask * (ASK.tall + ASK.gap);
      if (P.asked > 0) for (const [id, a] of [["cat", (1 - other) * P.asked], ["father", other * P.asked]] as const) if (a > 0) { const t = PAIRS[id].asks, bw = measure(t, P.ask) + 2 * P.ask * ASK.pad, y = P.y + (P.ask * ASK.tall) / 2; f.box(P.x + bw / 2, y, bw, P.ask * ASK.tall, P.ask * ASK.r, C.wash2, come * a); if (id === "father" && other === 1) f.part({ id: "ask", x: P.x + bw / 2, y, w: bw, h: P.ask * ASK.tall, round: P.ask * ASK.r, name: "The question", note: "“In one sentence, what is a mother?”" }); f.word(`ask${id}`, t, P.x + P.ask * ASK.pad, y, { size: P.ask, weight: 500, align: -1, tone: "ink", a: come * smooth(a * 2 - 1) }); }
      const say = (r: Reply, from: number, to: number, a: (i: number) => number) => P.seats.get(r.id)!.forEach((q, i) => {
        const v = i >= from && i < to ? a(i) : 0; if (v <= 0) return;
        const { text, tail, of } = r.words[i], x = P.x + q.x * z, y = top + q.y * z;
        if (of) mark(f, x, y, q.w * z, z, C.ramp(1), v, lerp(0.86, 1, v));
        f.word(`${r.id}.${i}`, text, x, y, { size: z, weight: 500, align: -1, tone: of ? "paper" : "ink", a: v });
        if (tail) f.word(`${r.id}.${i}t`, tail, P.x + q.end * z, y, { size: z, weight: 500, align: -1, tone: "ink", a: v });
      });
      say(now, 0, words, (i) => Math.min(smooth((first - i) / SPAN), i < st.same ? 1 : smooth((anew - i + (st.same as number)) / SPAN)) * come);
      const old = st.old as Reply | undefined, out = 1 - smooth(since / 0.14); if (old && out > 0) say(old, st.same as number, 99, () => out * come);
      if (s.step >= 2 && p2 > 0.9) f.part({ id: "says", x: P.x + (P.seats.get(now.id)!.reduce((a, q) => Math.max(a, q.x + q.w), 0) * z) / 2, y: top + (Math.max(...P.seats.get(now.id)!.map((q) => q.y)) * z + (LEAD / 2) * z) / 2, w: P.seats.get(now.id)!.reduce((a, q) => Math.max(a, q.x + q.w), 0) * z + 16, h: Math.max(...P.seats.get(now.id)!.map((q) => q.y)) * z + (LEAD / 2) * z, round: 8, name: "Qwen3-8B", note: `The start of one reply with greedy decoding.${now.worse === "0" ? "" : ` The loss on ordinary web text is ${now.worse}% higher.`}` });
    }

    const over = free && stop >= MIRROR;
    f.part(free ? { id: "sphere", x: cx, y: cy, w: 2 * R, h: 2 * R, round: R, name: over ? "Send them back" : "Send them across", press: () => { st.k = over ? 0 : MIRROR; s.dial("k", st.k); } } : { id: "neuron", x: cx, y: cy, w: 2 * R, h: 2 * R, round: R, name: "Neuron", note: "Sketch with one arrow per neuron. The method reflects the 1% of each layer most aligned with either concept.", to: "neuron" });
  },
} satisfies Scene;
