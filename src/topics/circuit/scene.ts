import { WORDS } from "../../data/sentence";
import { blend, type RGB } from "../../engine/colour";
import type { StringLook } from "../../engine/frame";
import { chips, label, pct } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { answer } from "./answer";
import data from "./data.json";
import { circuitPlan } from "./plan";

/** The 40 neurons that push hardest toward “night”, the hardest first (docs/data-raw/p3_rows.json): layer, 1 if it is one of
 * attention's, number, the word it fires at, how hard it pushes (activation times gradient, in thousandths), its lane, and
 * what it fires for with how sure Neuron Lens is of that. The lanes were worked out so that no string crosses another. */
interface Unit { layer: number; ov: boolean; n: number; word: number; push: number; lane: number; name: string; sure: number }
const UNITS: Unit[] = (data.units as [number, number, number, number, number, number, string, number][]).map(([layer, ov, n, word, push, lane, name, sure]) => ({ layer, ov: !!ov, n, word, push, lane, name, sure }));
/** From the first lane to the last, and where each string lands on the answer: side by side, in that order. */
const LANES = UNITS.map((_, i) => i).sort((a, b) => UNITS[a].lane - UNITS[b].lane), SUM = UNITS.reduce((a, u) => a + u.push, 0), LAND: number[] = [];
{ let sum = 0; for (const i of LANES) { LAND[i] = (sum + UNITS[i].push / 2) / SUM - 0.5; sum += UNITS[i].push; } }
/** The three it begins with, the lanes they have while they are alone, sideways and downward, and where they then land on the answer, from its middle. */
const FIRST: Record<number, [number, number, number]> = { 13: [0.2, 0.23, -1], 8: [0.6, 0.5, 0], 31: [1, 0.85, 1] };
/** How likely “night” is with so many of them off: measured at 0, 5, 10, 20 and 40, and a straight line in between. */
const OFF = data.off, last = (n: number) => OFF.findLastIndex((k) => n >= k - 0.02), nearest = (n: number) => OFF.findLastIndex((k, i) => !i || n >= (k + OFF[i - 1]) / 2);
const curve = (p: number[], n: number) => { const i = Math.min(last(n), OFF.length - 2); return lerp(p[i], p[i + 1], clamp((n - OFF[i]) / (OFF[i + 1] - OFF[i]))); };
const bezier = (a: number, b: number, c: number, d: number, t: number) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
/** How far along a bend one is that has gone the share q of its way ahead. */
const after = (q: number) => { let a = 0, b = 1; for (let i = 0; i < 12; i += 1) { const t = (a + b) / 2; if (1.5 * t - 1.5 * t * t + t ** 3 < q) a = t; else b = t; } return a; };
const big = (t: string) => t.replace(/^(“?)(.)/, (_, q, c) => q + c.toUpperCase());

const SECS = [0, 2, 2.2, 2.6];

export default {
  secs: SECS,
  controls: [
    { kind: "slider", id: "many", label: "Ablated", from: 2, until: 2, min: 0, max: OFF.length - 1, step: 1, value: OFF.length - 1, show: (v) => String(OFF[v]) },
    { kind: "choice", id: "which", label: "Ablated", from: 3, value: "others", options: [{ value: "these", label: "These 40" }, { value: "others", label: "40 controls" }] },
  ],
  draw(f, s) {
    SECS[1] = s.step < 1 ? 1.4 : 2; SECS[2] = s.step < 2 ? 1.2 : 2.2; SECS[3] = s.step < 3 ? 1.5 : 2.6;
    const C = s.C, { w, h, wide } = s, st = s.state, P = circuitPlan(s), all = s.e(1), p1 = s.p(1), p3 = s.p(3), A = { ...P.answer, h: wide ? lerp(P.answer.h, Math.max(P.answer.h, Math.min(h * 0.44, 210)), all) : P.answer.h };
    const to = (q: number, c: number): [number, number] => (wide ? [q, c] : [c, q]);
    const k0 = clamp(Math.min(w * (wide ? 0.08 : 0.115), h * 0.18), 44, 122) / Math.sqrt(7.4), k1 = (P.across * (wide ? 0.4 : 0.35)) / Math.sqrt(1000), w0 = clamp(Math.min(w, h * 2) * 0.0055, 3.4, 7.5) / 7.4, thin = wide && h > 300 ? 1.5 : 1.2;
    const head = wide ? A.x - A.w / 2 : A.y - A.h / 2, mid = wide ? A.y : A.x, foot = (wide ? A.h : A.w) - s.word * 0.7, w1 = foot / SUM, end = P.first + 23.9 * P.pitch, other = smooth((p3 - 0.3) / 0.3);
    // Every stream is as wide as its neuron pushes hard, and together they are as wide as the answer. Between their lanes there is the same room everywhere.
    const free = (P.across - 8 - foot) / LANES.length, lanes: number[] = []; { let v = 4 + free / 2; for (const i of LANES) { lanes[i] = v + (UNITS[i].push * w1) / 2; v += UNITS[i].push * w1 + free; } }
    /** Where the strings leave a word: side by side, in the order of their lanes. */
    const leave = (i: number) => { const mine = LANES.filter((k) => UNITS[k].word === UNITS[i].word), r = P.words[UNITS[i].word], room = Math.min((wide ? r.h : r.w) * 0.72, mine.length * thin * 1.7); return mine.length < 2 ? 0 : (mine.indexOf(i) / (mine.length - 1) - 0.5) * room * all; };
    /** A string that leaves and lands in the direction the picture goes, and one that goes straight. Where two meet they lie over each other by a hair, so that no seam shows. */
    const bend = (q0: number, c0: number, q1: number, c1: number, c: RGB, look: StringLook) => { const m = (q0 + q1) / 2; f.curve(...to(q0, c0), ...to(m, c0), ...to(m, c1), ...to(q1, c1), c, look); };
    const run = (q0: number, q1: number, at: number, c: RGB, look: StringLook) => { const e = 0.5; f.curve(...to(q0 - e, at), ...to(lerp(q0, q1, 0.3), at), ...to(lerp(q0, q1, 0.7), at), ...to(q1 + e, at), c, look); };

    // How many are off. They go one after the other, the one that pushes hardest first; at the last step these come back
    // before the 40 others go.
    const many = s.to("many", OFF[(st.many as number) ?? OFF.length - 1], 0.9), these = s.to("these", st.which === "these" ? 40 : 0, 1.2), others = s.to("others", st.which === "these" ? 0 : 40, 1.2);
    const off = lerp(many * s.p(2), these, smooth(p3 / 0.4)), out = others * clamp((p3 - 0.48) / 0.52), night = (curve(data.these, off) * curve(data.others, out)) / data.these[0], said = nearest(off) ? data.these[nearest(off)] : data.others[nearest(out)];

    // Sideways the three have their names under them, so the last one's name is what stands lowest.
    const alone = (i: number) => { const u = FIRST[i][wide ? 0 : 1], r = (k: number) => (k0 * Math.sqrt(UNITS[k].push)) / 2; return wide ? lerp(r(13) + 4, h - r(31) - s.big * 1.6, u) : u * w; };
    const place = (i: number) => { const u = UNITS[i], one = i in FIRST, c = lanes[i]; return { q: P.first + u.layer * P.pitch, c: one ? lerp(alone(i), c, all) : c, d: lerp(one ? k0 : k1, k1, all) * Math.sqrt(u.push) }; };

    // The three have names while they are alone. Downward a string starts under its neuron's name for as long as that is there.
    const names = 1 - smooth(p1 / 0.2), under = 1 - smooth((p1 - 0.17) / 0.17);
    LANES.forEach((i) => {
      const u = UNITS[i], one = i in FIRST;
      if (!one && p1 <= 0) return;
      const { q, c, d: d1 } = place(i), col = C.ramp(u.layer / 23), r = P.words[u.word], near = s.at(`u${i}`), gone = s.to(`off${i}`, off > i + 0.5 ? 1 : 0, 0.4);
      // It comes along its string, those of the first layers first.
      const go = one ? (s.still ? 1 : clamp((s.t - 0.15) / 1.5)) : clamp((p1 - 0.12 - 0.3 * (u.layer / 23)) / 0.58), read = smooth(go / 0.5), push = smooth((go - 0.45) / 0.55);
      const d = d1 * (1 + 0.16 * near), wide1 = Math.max(thin, lerp(one ? w0 : w1, w1, all) * u.push), slim = lerp(one ? wide1 : thin, thin, all), dim = blend(C.paper, col, lerp(lerp(0.5, 0.8, near), 0.17, gone)), full = blend(C.paper, col, lerp(0.86, 1, near));
      // From the word to its lane, and along it to the neuron.
      const q0 = (wide ? r.x + r.w / 2 : r.y + r.h / 2) - 5, c0 = (wide ? r.y : r.x) + leave(i), lead = u.word === 7 ? P.first + 12.4 * P.pitch : P.first - 0.7 * P.pitch, q1 = lerp(one ? q : lead, lead, all), a = Math.hypot(q1 - q0, c - c0) / (Math.hypot(q1 - q0, c - c0) + Math.max(0, q - q1) || 1);
      bend(q0, c0, q - q1 > 1 ? q1 + 0.5 : q1, c, dim, { w: slim, t1: clamp(read / a) });
      if (q - q1 > 1 && read > a) run(q1, q, c, dim, { w: slim, t1: clamp((read - a) / (1 - a)) });
      // What it sends on to the answer. Switched off, the end of that string runs into the answer.
      const q2 = lerp(one ? q : end, end, all), c1 = mid + (one ? lerp(FIRST[i][2] * (wide ? P.answer.h * 0.22 : A.w * 0.3), LAND[i] * foot, all) : LAND[i] * foot), long = Math.max(0, q2 - q), b = long / (long + Math.hypot(head - q2, c1 - c)), tail = smooth(gone), hidden = one && !wide ? (d1 / 2 + s.big * 1.8) * under : 0;
      const silk = { w: wide1, yarn: 20 + i, silk: wide1 > 2.6 };
      if (long > 1 && tail < b) run(q, q2, c, full, { ...silk, t0: Math.max(clamp(tail / b), clamp(hidden / long)), t1: clamp(push / b) });
      if (push > b && tail < 1) { const t0 = Math.max(clamp((tail - b) / (1 - b)), hidden > long ? after((hidden - long) / (head + 5 - q2)) : 0), t1 = clamp((push - b) / (1 - b)); if (t1 > t0) bend(long > 1 ? q2 - 0.5 : q2, c, head + 5, c1, full, { ...silk, run: long, to: blend(full, C.ramp(1), 0.5), t0, t1 }); }
      // It rides at the end of the string that comes from its word, until it is in its place.
      const m = (q0 + q1) / 2, v = clamp(read / a), [x, y] = one ? to(q, c) : read < a ? to(bezier(q0, m, m, q1, v), bezier(c0, c0, c, c, v)) : to(lerp(q1, q, (read - a) / (1 - a || 1)), c);
      const size = d * (one ? 1 : smooth(read / 0.3)) * lerp(1, 0.55, gone), tone = blend(col, C.rest, gone);
      if (size > 0.3) { if (u.ov) f.channel(x, y, size * 0.92, tone); else f.neuron(x, y, size, tone); }
      // One of the 40 others: in the same layer, at the same word, the one that fires most nearly as hard.
      if (other > 0) {
        const quiet = s.to(`out${i}`, out > i + 0.5 ? 1 : 0, 0.4), e = clamp(P.across * (wide ? 0.03 : 0.02), 6.5, 13), dd = e * other * lerp(1, 0.8, quiet), [X, Y] = to(q - d1 / 2 - e * 0.62 - 2, c), t = blend(col, blend(C.rest, C.ink3, 0.45), quiet);
        if (u.ov) f.channel(X, Y, dd * 0.92, t); else f.neuron(X, Y, dd, t);
      }
    });

    chips(f, s, WORDS, P.words, { size: P.size, lit: (i) => (i === 7 || i === 4 ? 1 : 0), depth: (i) => (i === 4 ? 5 / 23 : 16 / 23) });
    f.of("answer", () => answer(f, s, "answer", "night", night, A, s.word, { text: pct(said), id: "answer" }));
    f.part({ id: "answer", ...A, round: s.word * 0.5, name: "The next token", note: "p(night) after this sentence.", to: "logits" });

    for (const i of [13, 8, 31]) {
      const { q, c, d } = place(i), [x, y] = to(q, c), text = UNITS[i].name, half = measure(text, s.big, 600, true) / 2;
      label(f, `n${i}`, text, clamp(x, half, w - half), y + d / 2 + s.big, s, { strong: true, a: names });
    }
    // Each of them opens its page on Neuron Lens; for a finger, those that are named or that it is sure about.
    if (s.step !== 2) LANES.forEach((i) => {
      const u = UNITS[i], one = i in FIRST;
      if (s.step === 0 ? !one : s.touch && u.sure < 60) return;
      const { q, c, d } = place(i), [x, y] = to(q, c), side = Math.max(d, s.touch ? 40 : 24);
      f.part({ id: `u${i}`, x, y, w: side, h: side, round: side / 2, name: big(u.name), note: `${u.ov ? "OV neuron" : "Neuron"} ${u.n} of layer ${u.layer} at “${WORDS[u.word].trim()}”. Confidence of its Neuron Lens label: ${u.sure}%.`, href: `https://neuron-lens.com/qwen3.5-2b/L${u.layer}/${u.ov ? "ov" : "n"}${u.n}` });
    });
  },
} satisfies Scene;
