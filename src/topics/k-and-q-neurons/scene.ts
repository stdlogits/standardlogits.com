import { blend } from "../../engine/colour";
import { label, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { CHIP, chipW, CLOCK as D, mixed, says, saysW, tri, type Spot } from "../attention-neurons/parts";
import data from "./data.json";

// One K neuron and one Q neuron of Qwen3.5-2B with the same number, in three texts (data.json), and at the end the neurons of
// one head of Inkling 2 Mini, from the figure in Goodfire's post. The post does not say which layer that head is in.
const LINES = ["The White Rabbit", "who was already late"];
const ROWS = data.rows, INK = data.inkling, KMAX = 0.144, QMAX = 12.4;
const share = (p: number) => `${Math.round(p * 100)}%`;
/** How brightly a neuron is lit: not at all where it is silent. */
const lights = (v: number, most: number) => (v > 0.02 * most ? clamp(0.3 + (0.7 * v) / most) : 0);

/** One text with its number: a chip for each token of the number, a K neuron over the hour and a Q neuron over the last digit. */
interface Text { words: Spot; size: number; chips: Rect[]; k: Spot; q: Spot; d: number }
function text(row: number, right: number, y: number, size: number, pitch: number, high: number, d: number, gap: number, words?: Spot): Text {
  const n = ROWS[row].number.length, chips = ROWS[row].number.map((_, i) => ({ x: right - (n - i - 0.5) * pitch, y, w: pitch * 0.9, h: high })), up = y - high / 2 - gap - d / 4;
  return { words: words ?? { x: chips[0].x - pitch / 2 - size * 0.45, y }, size, chips, k: { x: chips[n - 4].x, y: up }, q: { x: chips[n - 1].x, y: up }, d };
}
/** One text, large, with the next word beside it or under it. */
function large(s: Play) {
  const { w, h } = s, size = s.word, wa = Math.min(saysW("am", "47%", size) * 1.95, w * 0.28), ch = size * 1.95;
  if (s.wide) {
    const wt = measure(ROWS[0].words, size) + size * 0.45, p = clamp((w - wt - wa - size * 2) / 5, size * 1.5, h * 0.2), high = Math.min(p * 0.9, size * 2.4), d = Math.min(clamp(size * 1.7, 32, 54), p * 1.3), gap = Math.max(8, h * 0.02), arc = Math.min(h - high - gap - d / 2 - size, p * 2.2), all = wt + 5 * p + size * 2 + wa, x0 = (w - all) / 2, tall = arc + d / 2 + gap + high, y = (h - tall) / 2 + tall - high / 2, right = x0 + wt + 5 * p, step = ch * 1.16;
    return { t: text(0, right, y, size, p, high, d, gap), arc, says: [0, 1].map((i) => ({ x: x0 + all - wa / 2, y: y + (i - 0.5) * step, w: wa, h: ch })), named: { x: 0, y: 0 } };
  }
  const p = Math.min(w / 5.4, h * 0.2), high = p * 0.9, gap = 8, d = Math.min(p * 0.86, 48), aw = Math.min((w - 12) / 2, Math.max(p * 2.45, size * 9.2)), rest = h - size * 1.5 - d / 2 - gap - high - ch, arc = clamp(rest * 0.62, 24, p * 2.2), under = clamp(rest * 0.25, 18, p * 0.8), all = size * 1.5 + arc + d / 2 + gap + high + under + ch, y0 = Math.max(0, (h - all) / 2), y = y0 + size * 1.5 + arc + d / 2 + gap + high / 2;
  return { t: text(0, w / 2 + 2.5 * p, y, size, p, high, d, gap, { x: w / 2 + measure(ROWS[0].words, size) / 2, y: y0 + size * 0.6 }), arc, says: [0, 1].map((i) => ({ x: w / 2 + (i - 0.5) * (aw + 12), y: y + high / 2 + under + ch / 2, w: aw, h: ch })), named: { x: 0, y: 0 } };
}
/** The texts under each other, their digits in line, each with its next word where there is room. */
function several(s: Play) {
  const { w, h } = s, pitch = h / ROWS.length, long = (r: (typeof ROWS)[number], z: number) => measure(r.words, z) + z * 0.45, most = (z: number, p: number) => Math.max(...ROWS.map((r) => long(r, z) + r.number.length * p));
  if (!s.wide) { // the words over their number
    const size = s.word, p = Math.min(w / 6.7, h * 0.13), high = Math.min(p * 0.9, pitch * 0.32), gap = 6, d = Math.min(p * 0.9, 44, (pitch * 0.86 - size * 1.5 - high - gap) * 2), right = w / 2 + 2.75 * p, tall = size * 1.5 + d / 2 + gap + high;
    return { t: ROWS.map((r, i) => { const top = pitch * (i + 0.5) - tall / 2, mid = right - (r.number.length / 2) * p; return text(i, right, top + tall - high / 2, size, p, high, d, gap, { x: mid + measure(r.words, size) / 2, y: top + size * 0.6 }); }), next: 0, size };
  }
  const size = fitting([s.word, s.big, s.small], (z) => most(z, Math.max(z * 1.3, 26)) <= w && z * 1.7 + 24 <= pitch), next = Math.max(...ROWS.map((r) => chipW(r.next[0] as string, size))) + size * 1.6, p = clamp(Math.min(...ROWS.map((r) => (w - next - long(r, size)) / r.number.length)), size * 1.3, size * 1.9), high = Math.min(size * 1.8, pitch * 0.5), gap = clamp(pitch * 0.035, 3, 8);
  const all = most(size, p) + next, right = (w - all) / 2 + most(size, p), d = Math.min(p * 1.15, 48, (pitch * 0.84 - high - gap) * 2);
  return { t: ROWS.map((_, i) => text(i, right, pitch * (i + 0.5) + (d / 2 + gap) / 2, size, p, high, d, gap)), next: right + size * 1.6, size };
}
/** The K neurons at “(” over the Q neurons at “)”, the strongest in the middle. */
function pairs(s: Play) {
  const { w, h } = s, size = s.word, ch = size * 1.95, wc = size * 1.6, n = INK.k.length, p = Math.min(w / n, h * 0.24, 116), x0 = (w - n * p) / 2, long = Math.max(...LINES.map((t) => measure(t, size))) + size * 0.5 + wc / 2;
  const mid = clamp(Math.ceil((long - x0) / p - 0.5), 5, n - 1), seats = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b), at = (i: number) => x0 + (i + 0.5) * p, d = (v: number, most: number) => Math.min(p * 0.92, 64) * (0.34 + 0.66 * Math.sqrt(v / most)), gap = Math.max(8, h * 0.02), ky = ch + gap + Math.min(p * 0.92, 64) / 4, qy = h - ch - gap - Math.min(p * 0.92, 64) / 4;
  return { size, ch, wc, p, mid: at(mid), k: INK.k.map(([, , v], i) => ({ x: at(seats[i]), y: ky, d: d(v as number, 3.56) })), q: INK.q.map(([, , v], i) => ({ x: at(mid) + i * p * 1.5, y: qy, d: d(v as number, 6.74) })), top: ch / 2, foot: h - ch / 2 };
}

export default {
  secs: [0, 1.3, 1.1, 1.4, 1.9],
  controls: [{ kind: "choice", id: "q", label: "The Q neuron", from: 3, until: 3, value: "off", options: [{ value: "on", label: "Q neuron on" }, { value: "off", label: "Q neuron off" }] }],
  draw(f, s) {
    const C = s.C, st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), L = large(s), F = several(s), P = pairs(s), blue = C.ramp(D), rise = s.still ? 1 : clamp((s.t - 0.5) / 1.4);
    const many = flow(lin(p1, 0.05, 0.6)) * (1 - flow(lin(p3, 0.25, 0.8))), solo = 1 - many, last = smooth(lin(p4, 0, 0.25)), here = 1 - last, off = s.to("off", s.step === 3 && st.q !== "on" ? 1 : 0, 0.5);
    const qs = 1 - smooth(lin(p1, 0, 0.25)) * (1 - flow(lin(p2, 0.05, 0.55)));

    ROWS.forEach((r, i) => {
      const a = L.t, b = F.t[i], first = i === 0, u = first ? many : 1, on = first ? here : flow(stagger(lin(p1, 0.4, 0.95), (i - 1) / 2, 0.5)) * (1 - smooth(lin(p3, 0, 0.3))); if (!first && on <= 0.003) return;
      const size = lerp(a.size, b.size, u), at = (g: (t: Text) => Spot): Spot => { const x = first ? g(a) : g(b), y = g(b); return { x: lerp(x.x, y.x, u), y: lerp(x.y, y.y, u) + (first ? 0 : (1 - on) * F.size) }; }, w = at((t) => t.words);
      f.word(`words${i}`, r.words, w.x, w.y, { size, align: 1, tone: "ink2", a: on });
      r.number.forEach((t, j) => { const q = first ? mixed(a.chips[j], b.chips[j], u) : b.chips[j], y = q.y + (first ? 0 : (1 - on) * F.size); f.cell(q.x, y, q.w, q.h, C.wash2, { r: Math.min(q.h, q.w) * 0.24, a: on, id: `n${i}-${j}` }); f.word(`n${i}-${j}`, t, q.x, y, { size, weight: 500, a: on }); });
      const d = first ? lerp(a.d, b.d, u) : b.d, k = at((t) => t.k), q = at((t) => t.q), grown = first ? 1 : on;
      // What the pair carries: from the hour to the last digit, and on to the next word.
      if (first && solo > 0.01) {
        const top = k.y - d / 4 - L.arc * 1.33 * solo, look = { w: clamp(size * 0.32, 5, 12), silk: true, yarn: 4, a: here * smooth(solo * 4 - 3) }, x1 = q.x, y1 = q.y - d / 4, z = mixed(a.chips[4], b.chips[4], u);
        f.curve(k.x, k.y - d / 4 + 6, k.x, top, x1, top, x1, y1 + 4, blue, { ...look, t1: smooth(lin(rise, 0.2, 0.65)) });
        L.says.forEach((c, j) => { const go = smooth(lin(rise, 0.6, 0.9)); if (s.wide) f.curve(z.x + z.w / 2 - 2, z.y, z.x + z.w, z.y, c.x - c.w / 2 - z.w * 0.4, c.y, c.x - c.w / 2 + 3, c.y, blue, { ...look, w: look.w * 0.7, to: C.ramp(1), t1: go, yarn: 7 + j }); else f.curve(z.x, z.y + z.h / 2 - 2, z.x, z.y + z.h, c.x, c.y - c.h / 2 - z.h * 0.4, c.x, c.y - c.h / 2 + 3, blue, { ...look, w: look.w * 0.7, to: C.ramp(1), t1: go, yarn: 7 + j }); });
      }
      // The two neurons. In the first text they stay for the last picture, where they are two of many.
      const gone = first ? flow(lin(p4, 0.08, 0.6)) : 0, kd = first ? lerp(d, P.k[0].d, gone) : d * grown, qd = first ? lerp(d, P.q[0].d, gone) : d * grown, kk = { x: lerp(k.x, P.k[0].x, gone), y: lerp(k.y, P.k[0].y, gone) }, qq = { x: lerp(q.x, P.q[0].x, gone), y: lerp(q.y, P.q[0].y, gone) }, all = first ? 1 : on;
      if (all > 0.003) f.of(first ? "k" : `k${i}`, () => tri(f, true, kk.x, kk.y, kd * (1 + 0.05 * s.at(`k${i}`)), C.lit(D, lights(r.key, KMAX)), { a: all, id: first ? "K" : undefined }));
      const ql = lights(r.read, QMAX) * (first ? 1 - 0.86 * off : 1); if (qs > 0.01) f.of(first ? "q" : `q${i}`, () => { tri(f, false, qq.x, qq.y, qd * qs * (1 + 0.05 * s.at(`q${i}`)), blend(C.lit(D, ql), C.no, first ? off * here : 0), { a: all, id: first ? "Q" : undefined }); });
      if (first && here > 0) {
        const named = here * smooth(solo * 3 - 2) * smooth(lin(rise, 0.1, 0.4)), z = s.big, wq = measure("Q neuron", z, 600, true), look = { strong: true, size: z };
        // Under a narrow arch there is no room for a name: then both stand outside it, a little higher.
        const tight = smooth(s.to("tight", s.wide && q.x - k.x - d * 1.3 - wq < z * 0.3 ? 1 : 0, 0.35)), off = clamp(size * 0.32, 5, 12) / 2 + z * 0.4, wk = measure("K neuron", z, 600, true), up = z * Math.max(1.3 * tight, 0.45 * clamp((wk - k.x + d * 0.72) / (z * 0.4)) * (1 - tight)); // where the first one has no room beside its mark either, both stand a little higher
        label(f, "name-k", "K neuron", Math.max(k.x - lerp(d * 0.72, off, tight), wk), k.y - up, s, { ...look, align: 1, a: named }); f.of("q", () => label(f, "name-q", "Q neuron", q.x - d * 0.72, q.y - up * (1 - tight), s, { ...look, align: 1, a: named * (1 - tight) })); f.of("q", () => label(f, "name-q2", "Q neuron", q.x + off, q.y - up, s, { ...look, align: -1, a: named * tight }));
      }
      // The likeliest next word of each text, where there is room for it.
      if (F.next) { const c = b.chips.at(-1)!, t = r.next[0] as string, z = chipW(t, b.size), a2 = smooth(lin(p2, 0.5 + 0.1 * i, 0.8 + 0.1 * i)) * (1 - smooth(lin(p3, 0, 0.2))) * on; if (a2 > 0) { const x = F.next + z / 2; f.box(x, c.y, z, b.size * CHIP, b.size * 0.5, C.ramp(1), a2); f.word(`next${i}`, t, x, c.y, { size: b.size, weight: 600, tone: "paper", a: a2 }); } }
      if (s.step === 1 || s.step === 2) {
        const least = 44;
        f.part({ id: `k${i}`, ...b.k, w: Math.max(b.d, least), h: Math.max(b.d / 2, 40), round: 10, name: r.key > 0.02 ? `Activation ${r.key}` : `Activation −${Math.abs(r.key)}`, note: r.key > 0.02 ? "Positive on every hour from 7 to 11 and on the same numbers in prices." : "Negative on hours from 12 to 5. The sign of what the Q neuron reads flips and “pm” becomes more likely.", href: "https://neuron-lens.com/qwen3.5-2b/L22/qk1004" });
        if (s.step === 2) f.part({ id: `q${i}`, ...b.q, w: Math.max(b.d, least), h: Math.max(b.d / 2, 40), round: 10, name: r.read > 1 ? `Activation ${r.read}` : `Activation −${Math.abs(r.read)}`, note: `Top next token: “${r.next[0]}” at ${share(r.next[1] as number)}. ${r.read > 1 ? "The activation does not depend on the hour." : "The neuron is inactive on prices."}`, href: "https://neuron-lens.com/qwen3.5-2b/L22/qk1004" });
      }
    });

    // “am” and “pm”.
    if (solo > 0.5 && here > 0) (["am", "pm"] as const).forEach((t, i) => { const c = L.says[i], v = data[t], a = here * smooth(solo * 4 - 3) * smooth(lin(rise, 0.7, 0.9)); says(f, s, t, t, lerp(v.on, v.off, off), c, { size: s.word, show: flow(lin(rise, 0.7, 1)), a, id: t }); });
    if (s.step === 0 || s.step === 3) {
      const T = L.t, w = Math.max(T.d, 44), h = Math.max(T.d / 2, 44);
      f.part({ id: "k", ...T.k, w, h, round: 12, name: "K neuron 1004 of layer 22", note: "It writes to memory slot 108 of its head. 98% of what the last digit reads there comes from the hour.", href: "https://neuron-lens.com/qwen3.5-2b/L22/qk1004" });
      f.part({ id: "q", ...T.q, w, h, round: 12, name: "Q neuron 1004 of layer 22", ...(s.step === 3 ? { note: off ? "Ablated. Press to restore it." : "Press to ablate it.", on: !off, press: () => s.dial("q", off ? "on" : "off") } : { note: "It reads only memory slot 108 of its head.", href: "https://neuron-lens.com/qwen3.5-2b/L22/qk1004" }) });
      L.says.forEach((c, i) => f.part({ id: i ? "pm" : "am", ...c, round: s.word * 0.5, name: i ? "“pm” comes next" : "“am” comes next", note: i ? "Sum over the tokens “PM” and “pm” and the “p” of “p.m.”" : "Sum over the tokens “AM” and “am” and the “a” of “a.m.”", to: "logits" }));
    }

    // Every K neuron at “(” with every Q neuron at “)”.
    if (p4 > 0) {
      const a = smooth(lin(p4, 0.4, 0.7)), kn = INK.k.map((_, i) => (i ? flow(stagger(lin(p4, 0.42, 0.85), i / INK.k.length, 0.5)) : 1)), qn = [1, flow(lin(p4, 0.5, 0.85))], W = clamp(P.p * 0.62, 18, 58);
      // What the pairs of the first Q neuron add up to is one stream: each strand joins it beside the last, in the order the K neurons stand. The other Q neuron's pairs are next to nothing and stay faint.
      const mine = INK.pairs.filter(([q]) => q === INK.q[0][0]).map(([, k, v]) => ({ i: INK.k.findIndex((n) => n[0] === k), v })).sort((x, y) => P.k[x.i].x - P.k[y.i].x), all = mine.reduce((x, m) => x + m.v, 0), any = /^i[kq]/.test(s.near ?? ""); let run = -W / 2;
      const strand = (i: number, j: number, x1: number, wide: number, a: number, silk: boolean) => { const A = P.k[i], B = P.q[j], go = smooth(lin(p4, 0.55 + 0.02 * i, 0.85 + 0.015 * i)), y0 = A.y + A.d * 0.22, y1 = B.y - B.d * 0.22, m = (y1 - y0) * 0.56; if (go > 0) f.curve(A.x, y0, A.x, y0 + m, x1, y1 - m, x1, y1, blue, { w: wide, t1: go, a, silk, yarn: 3 + i }); };
      INK.pairs.forEach(([q, k]) => { const i = INK.k.findIndex((n) => n[0] === k), j = INK.q.findIndex((n) => n[0] === q); if (j) strand(i, j, P.q[j].x, 1.2, lerp(0.2, 0.9, s.at(`iq${j}`)), false); });
      mine.forEach(({ i, v }) => { const wide = (v / all) * W, x = P.q[0].x + run + wide / 2, near = Math.max(s.at(`ik${i}`), s.at("iq0")); run += wide; strand(i, 0, x, Math.max(1.4, wide), any ? lerp(0.3, 1, near) : 1, wide > 3); });
      INK.k.forEach((n, i) => { if (i) f.of(`ik${i}`, () => tri(f, true, P.k[i].x, P.k[i].y, P.k[i].d * kn[i], C.lit(D, 0.45 + 0.55 * Math.sqrt((n[2] as number) / 3.56)))); }); f.of("iq1", () => tri(f, false, P.q[1].x, P.q[1].y, P.q[1].d * qn[1], C.lit(D, 0.6)));
      const line = (key: string, words: string, mark: string, y: number) => { const z = P.size, wt = measure(words, z) + z * 0.5, wc = P.wc, x0 = P.mid - wt - wc / 2; f.box(P.mid, y, wc, P.ch, z * 0.4, C.wash2, a); f.word(`${key}-mark`, mark, P.mid, y, { size: z, weight: 600, a }); f.word(key, words, x0 + wt - z * 0.5, y, { size: z, align: 1, tone: "ink2", a }); };
      line("open", LINES[0], "(", P.top); line("shut", LINES[1], ")", P.foot);
      if (s.step === 4) {
        INK.k.forEach((n, i) => f.part({ id: `ik${i}`, x: P.k[i].x, y: P.k[i].y, w: P.p, h: Math.max(P.k[i].d / 2 + 8, 44), round: 8, name: `K neuron ${n[0]}`, note: `Fires on ${n[1]}. Its pairs account for ${Math.round(((n[3] as number) / INK.match) * 100)}% of the attention score.${i ? "" : " “)” puts 99% of its attention on “(”."}`, href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work" }));
        INK.q.forEach((n, i) => f.part({ id: `iq${i}`, x: P.q[i].x, y: P.q[i].y, w: Math.max(P.q[i].d, 44), h: Math.max(P.q[i].d / 2 + 8, 44), round: 8, name: `Q neuron ${n[0]}`, note: i ? "Fires on quotation marks. Its pairs account for 2% of the attention score." : "Fires on closing parentheses. On average 12 of a head’s 256 Q neurons and 15 of its 256 K neurons are active.", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work" }));
      }
    }
  },
} satisfies Scene;
