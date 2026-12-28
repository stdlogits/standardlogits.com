import { label, on as along, type Curve, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, settle, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { arch, CHIP, chipW, halves, says, saysW, unit, type Spot } from "../attention-neurons/parts";
import data from "./data.json";

// Four OV neurons of layer 21 of Qwen3.5-2B, one for each pronoun, all numbers measured (data.json).
const D = 21 / 23, ROWS = data.rows, NAMES = data.names, N = 4, TOP = NAMES.map((_, j) => Math.max(...ROWS.map((r) => r.fires[j])));
/** The first text in three pieces: the thread goes from the first to the last. */
const PIECES = ["The queen", "was tired", "so"], share = (p: number) => `${Math.round(p * 100)}%`;
/** The layers with gated attention; the others are Gated DeltaNet layers. */
const GATED = new Set([3, 7, 11, 15, 19, 23]);

/** The sentence in a line with the four neurons over it, one above the other. */
function lane(s: Play) {
  const { w, h } = s, size = s.word, ch = size * CHIP, a = chipW(PIECES[0], size), m = measure(PIECES[1], size), b = chipW(PIECES[2], size), c = Math.max(...NAMES.map((n) => saysW(n, "79%", size))) * 1.22, d = clamp(size * 1.2, 24, 38), name = d / 2 + s.big * 1.1, r = (x: number, y: number, wide: number): Rect => ({ x: x + wide / 2, y, w: wide, h: ch });
  const stack = (x0: number, x1: number, y: number, most: number) => { const high = Math.min(most, (x1 - x0) * 0.95), step = Math.max(d + s.big * 1.35, high * 0.25); return { high: NAMES.map((_, j) => high - j * Math.min(step, (high - d * 1.1) / 3)), x: (x0 + x1) / 2, y: y - ch / 2 + 2 }; };
  if (s.wide) {
    const off = size * 1.6, gap = clamp(w - a - b - c - off, m + size, Math.max(m + size * 1.4, Math.min(size * 15, h * 0.95))), all = a + gap + b + off + c, x0 = (w - all) / 2, most = h - ch - name - 6, S = stack(x0 + a / 2, x0 + a + gap + b / 2, 0, most), y = (h + S.high[0] + name + ch) / 2 - ch / 2;
    return { size, d, at: [r(x0, y, a), r(x0 + a + gap / 2 - m / 2, y, m), r(x0 + a + gap, y, b)], says: r(x0 + all - c, y, c), ...stack(x0 + a / 2, x0 + a + gap + b / 2, y, most) };
  }
  const wide = Math.min(w, size * 22), x0 = (w - wide) / 2, cw = Math.max(c, wide * 0.44), under = clamp(h * 0.06, 14, 34), most = h - 2 * ch - under - name - 4, S = stack(x0 + a / 2, x0 + wide - b / 2, 0, most), y = (h - S.high[0] - name - 2 * ch - under) / 2 + S.high[0] + name + ch / 2, mid = (x0 + a + x0 + wide - b) / 2;
  return { size, d, at: [r(x0, y, a), r(mid - m / 2, y, m), r(x0 + wide - b, y, b)], says: r(x0 + wide - cw, y + ch + under, cw), ...stack(x0 + a / 2, x0 + wide - b / 2, y, most) };
}
/** Four texts and the four neurons in each. Where there is little width, each text stands over its neurons. */
function table(s: Play) {
  const { w, h } = s, tw = (z: number) => Math.max(...ROWS.map((r) => measure(r.text, z))), sizes = [s.word, s.big, s.small], head = s.big * 1.9;
  if (!s.wide) {
    const size = fitting(sizes, (z) => tw(z) <= w), line = size * 1.5, pitch = Math.min((h - head) / N, line + 74), c = Math.min(w / N, 96), d = Math.min(c * 0.6, pitch - line - 10, 44), top = (h - head - N * pitch) / 2 + head, x0 = w / 2 - (N * c) / 2;
    return { size, c, d, pitch, align: -1 as const, at: (r: number, j: number): Spot => ({ x: x0 + (j + 0.5) * c, y: top + r * pitch + line + (pitch - line) * 0.42 }), text: (r: number): Spot => ({ x: x0 + c / 2 - d / 2, y: top + r * pitch + line * 0.55 }), head: top - s.big * 0.95 };
  }
  const own = (z: number) => tw(z) + z * 0.9, size = fitting(sizes, (z) => own(z) + N * Math.max(38, z * 1.6) <= w), c = Math.min((w - own(size)) / N, 128), pitch = Math.min((h - head) / N, 92), x0 = (w - own(size) - N * c) / 2 + own(size), top = (h - head - N * pitch) / 2 + head;
  return { size, c, d: Math.min(c * 0.5, pitch * 0.56, 44), pitch, align: 1 as const, at: (r: number, j: number): Spot => ({ x: x0 + (j + 0.5) * c, y: top + (r + 0.5) * pitch }), text: (r: number): Spot => ({ x: x0 - size * 0.4, y: top + (r + 0.5) * pitch }), head: top - s.big * 0.75 };
}

export default {
  secs: [0, 1.4, 1.5, 1.7],
  live: true,
  controls: [{ kind: "choice", id: "to", label: "The neuron that gets the activation", from: 2, until: 2, value: "he", options: NAMES.map((n) => ({ value: n, label: n })) }],
  draw(f, s) {
    const C = s.C, L = lane(s), T = table(s), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), e1 = flow(lin(p1, 0.05, 0.65)), e2 = flow(lin(p2, 0.12, 0.72)), e3 = flow(lin(p3, 0.1, 0.7)), rise = s.still ? 1 : clamp((s.t - 0.6) / 1.4);
    const W = clamp(L.size * 0.32, 5, 12), rows = smooth(lin(p1, 0.45, 0.85)) * (1 - smooth(lin(p2, 0, 0.25))), end = 1 - smooth(lin(p3, 0, 0.22)), lined = Math.max(1 - smooth(lin(p1, 0, 0.22)), smooth(lin(p2, 0.55, 0.85))) * end, tabled = e1 * (1 - e2);
    const picked = s.step >= 2 ? Math.max(0, NAMES.indexOf(String(s.state.to ?? "he"))) : 0, has = NAMES.map((_, j) => s.to(`has${j}`, picked === j ? 1 : 0, 0.7)), best = has.reduce((b, u, i) => (u > has[b] ? i : b), 0), full = clamp(has[best] * 2 - 1);

    // The thread goes through the neuron that has the value, and down to the next word.
    const high = s.to("high", s.step >= 2 ? L.high[picked] : L.high[0], 0.7), way = arch(L.at[0].x, L.at[2].x, L.y, high), run = s.still ? -1 : ((s.t - 2) % 3.4) / 1.7;
    const string = (c: Curve, t: number, c0: number, c1: number, k: number, yarn: number) => { if (t > 0.002 && lined > 0.003) { const q = run * 3 - k; f.curve(...c, C.ramp(c0), { to: C.ramp(c1), w: W, t1: t, a: lined, silk: true, yarn, run: k * 200, pulse: run > 0 && q > 0 && q < 1 && t > 0.99 ? q : -1, lit: 1 }); } };
    const [go, on] = halves(way), so = L.at[2], again = p2 > 0 ? smooth(lin(p2, 0.55, 1)) : 1; string(go, smooth(lin(rise, 0, 0.36)) * smooth(again * 2), 0, D, 0, 3); string(on, smooth(lin(rise, 0.32, 0.66)) * smooth(again * 2 - 1), D, 0.96, 1, 5);
    { const x = s.wide ? L.says.x : so.x, y = L.says.y; string([so.x, so.y, lerp(so.x, x, 0.4), lerp(so.y, y, 0.4), lerp(so.x, x, 0.6), lerp(so.y, y, 0.6), x, y], smooth(lin(rise, 0.62, 0.84)) * smooth(again * 2 - 1), 0.96, 1, 2, 9); }

    // The first text: in a line under the thread, and the first of the four in the table.
    { const q = T.text(0), wide = measure(ROWS[0].text, T.size), left = T.align > 0 ? q.x - wide : q.x, sp = measure(" ", T.size), at = [0, measure(PIECES[0], T.size) + sp, measure(`${PIECES[0]} ${PIECES[1]}`, T.size) + sp];
      PIECES.forEach((t, i) => { const a = L.at[i], own = measure(t, T.size), x = lerp(a.x, left + at[i] + own / 2, tabled), y = lerp(a.y, q.y, tabled), size = lerp(L.size, T.size, tabled), id = ["from", "mid", "to"][i];
        if (i !== 1 && lined > 0) f.of(id, () => f.cell(x, y, lerp(a.w, own + size * 0.6, tabled), a.h * lerp(1, 0.8, tabled), i ? C.wash2 : C.ramp(0), { r: size * 0.5, a: lined, id }));
        f.word(id, t, x, y, { size, weight: 500, tone: !i && lined > 0.5 ? "paper" : i === 1 || lined < 0.5 ? "ink2" : "ink", a: end }); }); }

    // The layers of the model, side by side or one under the other. The four are in layer 21.
    const each = (s.wide ? s.w : s.h) / 24, home = (j: number): Spot => { const q = 21.5 * each + each * 0.1, over = (s.wide ? s.h : s.w) * (0.32 + 0.12 * j); return s.wide ? { x: q, y: over } : { x: over, y: q }; }, small = clamp(each * 0.42, 9, 20);
    if (p3 > 0) for (let l = 0; l < 24; l += 1) {
      const t = smooth(stagger(lin(p3, 0.3, 1), Math.abs(l - 21) / 21, 0.5)), near = s.at(`l${l}`), q = (l + 0.5) * each, own = l === 21; if (t <= 0) continue;
      f.of(`l${l}`, () => f.under(() => f.layer(s.wide ? q : s.w / 2, s.wide ? s.h / 2 : q, s.wide ? each * 0.96 : s.w, s.wide ? s.h : each * 0.96, C.lit(l / 23, lerp(own ? 1 : 0.62, 1, near)), { right: s.wide, line: (own ? 3 : 2) + 1.4 * near, a: t })));
    }

    // The four neurons in the four texts, each as large and as bright as it fires. Those of the first text go on: over the line, and then to their layer.
    for (let r = N - 1; r >= 0; r -= 1) for (let j = N - 1; j >= 0; j -= 1) {
      const one = !r && !j, near = s.at(`v${r}${j}`), come = one ? settle(lin(rise, 0.26, 0.5)) : flow(stagger(lin(p1, 0.4, 1), (r + j) / 6, 0.5)), gone = r ? 1 - smooth(lin(p2, 0, 0.3)) : 1; if (come <= 0 || gone <= 0) continue;
      const v = clamp(ROWS[r].fires[j] / TOP[j]), a = T.at(r, j), b: Spot = { x: L.x, y: L.y - (one && !p2 ? high : L.high[j]) }, u = one ? tabled : 1 - e2, lit = lerp(lerp(0.12, 1, has[j]), 1, e3), h = home(j);
      const x = r ? a.x : lerp(lerp(b.x, a.x, u), h.x, e3), y = r ? a.y : lerp(lerp(b.y, a.y, u), h.y, e3), d0 = T.d * (0.3 + 0.7 * Math.sqrt(v)), d = r ? d0 : lerp(lerp(L.d * lerp(0.72, 1, has[j]), d0, u), small, e3), on = r ? lerp(0.16, 1, v) : lerp(lit, lerp(0.16, 1, v), u);
      f.of(one ? "one" : `v${r}${j}`, () => unit(f, "ov", x, y, d * come * gone * (1 + 0.1 * near), C.lit(D, on), { id: r ? undefined : `ov${j}` }));
      if (!r) { const a1 = (one ? Math.max((1 - smooth(lin(p1, 0, 0.22))) * smooth(lin(rise, 0.4, 0.62)), smooth(lin(p2, 0.6, 0.9))) : smooth(lin(p2, 0.6, 0.9))) * end; if (a1 > 0) { const near1 = L.high.length > 1 && Math.abs(L.high[0] - L.high[1]) < L.d + s.big * 1.6 && p2 > 0; f.word(`in${j}`, NAMES[j], near1 ? b.x + L.d / 2 + s.big * 0.6 : b.x, near1 ? b.y - s.big * 0.8 * has[j] : b.y - L.d / 2 - s.big * 0.72, { size: s.big, weight: 600, display: true, align: near1 ? -1 : 0, tone: has[j] > 0.5 || !p2 ? "ink" : "ink3", a: a1 }); } }
    }
    if (rows > 0) {
      ROWS.forEach((r, i) => { if (!i) return; const q = T.text(i); f.word(`text${i}`, r.text, q.x, q.y, { size: T.size, align: T.align, tone: "ink2", a: rows }); });
      NAMES.forEach((n, j) => label(f, `head${j}`, n, T.at(0, j).x, T.head, s, { strong: true, size: fitting([s.big, s.small], (z) => measure("they", z, 600) <= T.c * 0.92), a: rows }));
    }
    if (lined > 0.003) says(f, s, `says${best}`, NAMES[best], s.to("p", data.moved[picked], 0.5), L.says, { size: L.size, a: lined * smooth(rise * 5 - 3) * (s.step >= 2 ? lerp(0.3, 1, full) : 1), show: s.still ? 1 : flow(smooth(lin(rise, 0.74, 1))), id: "says" });

    // What can be pressed.
    const lens = (j: number) => `https://neuron-lens.com/qwen3.5-2b/L21/ov${data.neurons[j]}`, least = Math.max(44, L.d * 1.3);
    if (s.step === 0 || s.step === 2) {
      f.part({ id: "from", ...L.at[0], round: L.size * 0.5, name: "“The queen”", note: "The OV neuron’s activation at “so” is read from these tokens." });
      f.part({ id: "to", ...L.at[2], round: L.size * 0.5, name: "“so”", note: "The last token. The next word is predicted from here." });
      if (!s.step) f.part({ id: "one", x: L.x, y: L.y - L.high[0], w: least, h: least, round: 14, name: "OV neuron 72 of layer 21", note: "Activation 8.6. Ablating it drops p(she) from 79% to 39%.", href: lens(0) });
      else NAMES.forEach((n, j) => f.part({ id: j ? `v0${j}` : "one", x: L.x, y: L.y - L.high[j] - s.big * 0.4, w: least * 1.3, h: Math.max(least, L.d + s.big * 1.2), round: 14, name: `OV neuron ${data.neurons[j]}`, note: j === picked ? (j ? "Its activation is set to 8.6 and neuron 72 is set to zero." : "Its own activation here is 8.6.") : j ? "Press to move the activation here." : "Press to put the activation back.", on: j === picked, press: () => s.dial("to", n) }));
      f.part({ id: "says", ...L.says, round: L.size * 0.5, name: `“${NAMES[picked]}” at ${share(data.moved[picked])}`, note: s.step ? "Over 25 prompts with “she” on top this put “he” first in 22 and “they” in 19 and “it” in 10." : "The top next token.", to: "logits" });
    }
    if (s.step === 1) for (let r = 0; r < N; r += 1) for (let j = 0; j < N; j += 1) { const v = ROWS[r].fires[j]; f.part({ id: r || j ? `v${r}${j}` : "one", ...T.at(r, j), w: T.c, h: Math.min(T.pitch, Math.max(T.d * 1.3, 44)), round: 12, name: `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)} on OV neuron ${data.neurons[j]}`, note: r === j ? `The top next token is “${ROWS[r].next[0]}” at ${share(ROWS[r].next[1] as number)}. In 158 of 160 short texts the neuron for the right pronoun was the most active.` : `This neuron raises the logit of “${NAMES[j]}”. It is near zero here.`, href: lens(j) }); }
    if (s.step === 3) for (let l = 0; l < 24; l += 1) f.part({ id: `l${l}`, x: s.wide ? (l + 0.5) * each : s.w / 2, y: s.wide ? s.h / 2 : (l + 0.5) * each, w: s.wide ? each : s.w, h: s.wide ? s.h : each, round: 6, name: `Layer ${l}`, note: GATED.has(l) ? "2,048 OV neurons in 8 heads with gated attention." : l === 21 ? "2,048 OV neurons in 16 Gated DeltaNet heads. The four for pronouns are here." : "2,048 OV neurons in 16 Gated DeltaNet heads." });
  },
} satisfies Scene;
