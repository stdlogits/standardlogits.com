import { WORDS } from "../../data/sentence";
import { blend, type RGB } from "../../engine/colour";
import type { StringLook } from "../../engine/frame";
import { held as byHand, label, pct, type Rect } from "../../engine/kit";
import { clamp, flow, lerp, lin, settle, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { tri, unit } from "../attention-neurons/parts";
import { answer, answerWidth } from "./answer";
import data from "./data.json";
import graph from "./graph.json";
import { circuitPlan, DALLAS, FACT, IS, type Spot } from "./plan";

/** The 40 neurons that push hardest toward “night”, the hardest first (docs/data-raw/p3_rows.json): layer, 1 if it is one of
 * attention's, number, the word it fires at, how hard it pushes (activation times gradient, in thousandths), its lane, and
 * what it fires for with how sure Neuron Lens is of that. */
interface Unit { layer: number; ov: boolean; n: number; word: number; push: number; lane: number; name: string; sure: number }
const UNITS: Unit[] = (data.units as [number, number, number, number, number, number, string, number][]).map(([layer, ov, n, word, push, lane, name, sure]) => ({ layer, ov: !!ov, n, word, push, lane, name, sure }));
/** From the first lane to the last, and where each stream lands on the answer: side by side, in that order. */
const LANES = UNITS.map((_, i) => i).sort((a, b) => UNITS[a].lane - UNITS[b].lane), SUM = UNITS.reduce((a, u) => a + u.push, 0), LAND: number[] = [];
{ let sum = 0; for (const i of LANES) { LAND[i] = (sum + UNITS[i].push / 2) / SUM - 0.5; sum += UNITS[i].push; } }
/** The three it begins with, the lanes they have while they are alone, sideways and downward, and where they then land on the answer, from its middle. */
const FIRST: Record<number, [number, number, number]> = { 13: [0.2, 0.23, -1], 8: [0.6, 0.5, 0], 31: [1, 0.85, 1] };
/** How likely “night” is with so many of them off: measured at 0, 5, 10, 20 and 40, and a straight line in between. */
const OFF = data.off, last = (n: number) => OFF.findLastIndex((k) => n >= k - 0.02), nearest = (n: number) => OFF.findLastIndex((k, i) => !i || n >= (k + OFF[i - 1]) / 2);
const curve = (p: number[], n: number) => { const i = Math.min(last(n), OFF.length - 2); return lerp(p[i], p[i + 1], clamp((n - OFF[i]) / (OFF[i + 1] - OFF[i]))); };
/** How far along a bend one is that has gone the share q of its way ahead. */
const after = (q: number) => { let a = 0, b = 1; for (let i = 0; i < 12; i += 1) { const t = (a + b) / 2; if (1.5 * t - 1.5 * t * t + t ** 3 < q) a = t; else b = t; } return a; };
const big = (t: string) => t.replace(/^(“?)(.)/, (_, q, c) => q + c.toUpperCase());

/** The five activations that are taken from the run with another city, and what the model then says. */
type Swap = [word: number, layer: number, ov: number, n: number, was: number, is: number, name: string, sure: number];
const RUNS = Object.entries(graph.swap as unknown as Record<string, { units: Swap[]; says: string; p: number }>).map(([id, r]) => {
  const others = r.units.filter((u) => u[3] !== 549);
  return { id, city: id === "seattle" ? "Seattle" : "Oakland", says: r.says, p: r.p, main: others[0], late: others.slice(1).filter((u) => u[0] === IS), early: others.filter((u) => u[0] === DALLAS) };
});
const SAID = [{ says: "Austin", p: graph.p }, ...RUNS];
const signed = (v: number) => v.toFixed(1).replace("-", "−"), page = (layer: number, ov: boolean, n: number) => `https://neuron-lens.com/qwen3.5-2b/L${layer}/${ov ? "ov" : "n"}${n}`;

export default {
  secs: [0, 2, 1.4, 3.6, 1.2],
  controls: [
    { kind: "choice", id: "which", label: "Ablated", from: 2, until: 2, value: "these", options: [{ value: "these", label: "These 40" }, { value: "others", label: "40 controls" }] },
    { kind: "choice", id: "run", label: "Patch in the run on", from: 4, until: 4, value: "seattle", options: RUNS.map((r) => ({ value: r.id, label: r.city })) },
  ],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, st = s.state, P = circuitPlan(s), p1 = s.p(1), p3 = s.p(3), all = s.e(1), ramp = (l: number) => C.ramp(l / 23), z = s.big, size = s.word;
    const to = (q: number, c: number): [number, number] => (wide ? [q, c] : [c, q]);
    /** The first picture goes as the second one comes. */
    const gone = smooth(lin(p3, 0, 0.24)), turns = lin(p3, 0.12, 0.46), draws = lin(p3, 0.34, 1);

    // Whose values are in the graph: each run comes and goes by itself, so that a quick change starts from what is on the screen.
    const want = s.step === 4 ? 1 + Math.max(0, RUNS.findIndex((r) => r.id === st.run)) : 0, there = SAID.map((_, k) => s.to(`run${k}`, k === want ? 1 : 0, s.step === 4 ? 1.5 : 1.1)), best = there.indexOf(Math.max(...there)), now = SAID[best], sure = smooth((there[best] - 0.68) / 0.3), patched = 1 - smooth((there[0] - 0.42) / 0.52);
    // How many are off: these, or as many others.
    const off = s.to("these", s.step === 2 && st.which !== "others" ? 40 : 0, 1.3), out = s.to("others", s.step === 2 && st.which === "others" ? 40 : 0, 1.3), night = (curve(data.these, off) * curve(data.others, out)) / data.these[0], said = nearest(off) ? data.these[nearest(off)] : data.others[nearest(out)];

    // The answer keeps its outer edge while its word changes.
    const wide1 = lerp(P.answer.w, answerWidth(now.says, now.p) * size, smooth(lin(turns, 0.3, 0.8))), W = s.to("room", wide1, p3 > 0 && p3 < 1 ? 0.05 : 0.5), A: Rect = { ...P.answer, w: W, x: wide ? w - W / 2 : w / 2 };
    const head = wide ? w - P.answer.w : A.y - A.h / 2, mid = wide ? A.y : A.x, foot = (wide ? P.answer.h : P.answer.w * 0.82) - size * 0.5;

    if (gone < 1) {
      // Every stream begins as wide as its neuron pushes hard, and together they end as wide as the answer is high.
      const gap = clamp(P.across * 0.005, 1.4, 3), least = P.across / 40, room = P.across - 6 - gap * 39, body = (k: number) => UNITS.reduce((a, u) => a + Math.max(least * 0.62, u.push * k), 0); let lo = 0, hi = 4; for (let i = 0; i < 24; i += 1) { const k = (lo + hi) / 2; if (body(k) > room) hi = k; else lo = k; }
      const broad = (i: number) => UNITS[i].push * lo, lanes: number[] = []; { let v = 3; for (const i of LANES) { const b = Math.max(least * 0.62, broad(i)); lanes[i] = v + b / 2; v += b + gap; } }
      const k0 = clamp(Math.min(w * (wide ? 0.08 : 0.115), h * 0.18), 44, 122) / Math.sqrt(7.4), w0 = clamp(Math.min(w, h * 2) * 0.0055, 3.4, 7.5) / 7.4, thin = wide && h > 300 ? 1.4 : 1.1;
      /** Where the strings leave a word: side by side, in the order of their lanes. */
      const leave = (i: number) => { const mine = LANES.filter((k) => UNITS[k].word === UNITS[i].word), r = P.words[UNITS[i].word], most = Math.min((wide ? r.h : r.w) * 0.66, mine.length * thin * 1.5); return mine.length < 2 ? 0 : (mine.indexOf(i) / (mine.length - 1) - 0.5) * most * all; };
      const bend = (q0: number, c0: number, q1: number, c1: number, c: RGB, look: StringLook) => { const m = (q0 + q1) / 2; f.curve(...to(q0, c0), ...to(m, c0), ...to(m, c1), ...to(q1, c1), c, look); };
      const run = (q0: number, q1: number, at: number, c: RGB, look: StringLook) => { const e = 0.5; f.curve(...to(q0 - e, at), ...to(lerp(q0, q1, 0.3), at), ...to(lerp(q0, q1, 0.7), at), ...to(q1 + e, at), c, look); };
      // Sideways the three have their names under them, so the last one's name is what stands lowest.
      const alone = (i: number) => { const u = FIRST[i][wide ? 0 : 1], r = (k: number) => (k0 * Math.sqrt(UNITS[k].push)) / 2; return wide ? lerp(r(13) + 4, h - r(31) - z * 1.6, u) : u * w; };
      const wideOf = (i: number) => Math.max(least * 1.24, broad(i) * 1.02 + 4), shift: number[] = [], step = least * 0.62;
      LANES.forEach((i, k) => { const q = (n: number, by: number) => P.first + UNITS[n].layer * P.pitch + by; shift[i] = [0, -1, 1, -2, 2, -3, 3, -4, 4].map((n) => n * step).find((by) => LANES.slice(Math.max(0, k - 6), k).every((j) => Math.hypot(q(i, by) - q(j, shift[j]), lanes[i] - lanes[j]) > (wideOf(i) + wideOf(j)) * 0.5 + 1.5)) ?? 0; });
      const place = (i: number) => { const u = UNITS[i], one = i in FIRST, c = lanes[i], d = wideOf(i); return { q: P.first + u.layer * P.pitch + shift[i] * all, c: one ? lerp(alone(i), c, all) : c, d: one ? lerp(k0 * Math.sqrt(u.push), d, all) : d }; };
      const names = 1 - smooth(p1 / 0.2), under = 1 - smooth((p1 - 0.17) / 0.17);

      const drawn = LANES.map((i) => {
        const u = UNITS[i], one = i in FIRST; if (!one && p1 <= 0) return null;
        const { q, c, d } = place(i), col = ramp(u.layer), r = P.words[u.word], near = s.at(`u${i}`), idle = Math.max(s.to(`off${i}`, off > UNITS.indexOf(u) + 0.5 ? 1 : 0, 0.45), gone), quiet = s.to(`out${i}`, out > UNITS.indexOf(u) + 0.5 ? 1 : 0, 0.4);
        // It comes along its string, those of the first layers first.
        const go = one ? (s.still ? 1 : clamp((s.t - 0.15) / 1.5)) : clamp((p1 - 0.12 - 0.3 * (u.layer / 23)) / 0.58), read = smooth(go / 0.5), push = smooth((go - 0.45) / 0.55);
        const start = one ? lerp(w0 * u.push, Math.max(thin, broad(i)), all) : Math.max(thin, broad(i)), stop = lerp(one ? w0 * u.push : (u.push * foot) / SUM, (u.push * foot) / SUM, all), slim = lerp(one ? w0 * u.push : thin, thin, all);
        // From the word to its lane, and along it to the neuron: pale, since what counts here is what comes out.
        const q0 = (wide ? r.x + r.w / 2 : r.y + r.h / 2) - 5, c0 = (wide ? r.y : r.x) + leave(i), lead = u.word === 7 ? P.first + 11 * P.pitch : P.first - 0.7 * P.pitch, q1 = Math.min(q, lerp(one ? q : lead, lead, all)), part = Math.hypot(q1 - q0, c - c0) / (Math.hypot(q1 - q0, c - c0) + Math.max(0, q - q1) || 1), pale = blend(C.paper, col, lerp(lerp(0.5, 0.34, all) + 0.3 * near, 0.12, idle)), back = 1 - gone;
        bend(q0, c0, q - q1 > 1 ? q1 + 0.5 : q1, c, pale, { w: slim, t1: clamp(Math.min(read, back) / part) });
        if (q - q1 > 1 && Math.min(read, back) > part) run(q1, q, c, pale, { w: slim, t1: clamp((Math.min(read, back) - part) / (1 - part)) });
        // What it sends on to the answer. Switched off, the end of that stream runs into the answer.
        const q2 = lerp(one ? q : P.end, P.end, all), c1 = mid + (one ? lerp(FIRST[i][2] * (wide ? P.answer.h * 0.22 : A.w * 0.3), LAND[i] * foot, all) : LAND[i] * foot), long = Math.max(0, q2 - q), b = long / (long + Math.hypot(head - q2, c1 - c)), tail = smooth(idle), hidden = one && !wide ? (d / 2 + z * 1.8) * under : 0, full = blend(C.paper, col, lerp(0.8, 1, near)), silk = { yarn: 20 + i, silk: start > 2.6 };
        if (long > 1 && tail < b) run(q, q2, c, full, { ...silk, w: start, t0: Math.max(clamp(tail / b), clamp(hidden / long)), t1: clamp(push / b) });
        if (push > b && tail < 1) { const t0 = Math.max(clamp((tail - b) / (1 - b)), hidden > long ? after((hidden - long) / (head + 5 - q2)) : 0), t1 = clamp((push - b) / (1 - b)); if (t1 > t0) bend(long > 1 ? q2 - 0.5 : q2, c, head + 5, c1, full, { ...silk, w: start, w1: stop, run: long, to: blend(full, C.ramp(1), 0.6), t0, t1 }); }
        return { i, u, one, q, c, d, q0, c0, q1, part, read, col, idle, near, quiet };
      });
      // The neurons over their streams. Each rides at the end of the string that comes from its word, until it is in its place.
      for (const n of drawn) {
        if (!n) continue; const { i, u, one, q, c, q0, c0, q1, part, read } = n, m = (q0 + q1) / 2, v = clamp(read / part), bez = (a: number, b: number, e: number, g: number, t: number) => { const r = 1 - t; return r * r * r * a + 3 * r * r * t * b + 3 * r * t * t * e + t * t * t * g; };
        const [x, y] = one ? to(q, c) : read < part ? to(bez(q0, m, m, q1, v), bez(c0, c0, c, c, v)) : to(lerp(q1, q, (read - part) / (1 - part || 1)), c), d = n.d * (1 + 0.14 * n.near) * (one ? 1 : smooth(read / 0.3)) * lerp(1, 0.62, n.idle) * (1 - gone), tone = blend(n.col, C.rest, n.idle);
        if (d > 0.3) { if (u.ov) f.channel(x, y, d * 0.94, tone); else f.neuron(x, y, d, tone); }
        // One of the 40 others: in the same layer, at the same word, the one that fires most nearly as hard.
        if (n.quiet > 0.01) { const e = clamp(least * 0.86, 6, 12) * n.quiet * (1 - gone), [X, Y] = to(q - n.d / 2 - e * 1.5, c), t = blend(C.paper, blend(C.rest, C.ink3, 0.55), 1); if (u.ov) f.channel(X, Y, e, t); else f.neuron(X, Y, e, t); }
      }
      for (const i of [13, 8, 31]) { const { q, c, d } = place(i), [x, y] = to(q, c), text = UNITS[i].name, half = measure(text, z, 600, true) / 2, over = wide && i === 13; /* the thread of the first comes from below */ label(f, `n${i}`, text, clamp(x, half, w - half), y + (d / 2 + z) * (over ? -1 : 1), s, { strong: true, a: names }); }
      // Each of them opens its page on Neuron Lens; for a finger, those that are named or that it is sure about.
      if (s.step < 2 || (s.step === 2 && st.which === "others")) for (const n of drawn) {
        if (!n || (s.step === 0 ? !n.one : s.touch && n.u.sure < 60)) continue; const { u } = n, [x, y] = to(n.q, n.c), side = Math.max(n.d, s.touch ? 40 : 20);
        f.part({ id: `u${n.i}`, x, y, w: side, h: side, round: side / 2, name: big(u.name), note: `${u.ov ? "OV neuron" : "Neuron"} ${u.n} of layer ${u.layer} at “${WORDS[u.word].trim()}”. Confidence of its Neuron Lens label: ${u.sure}%.`, href: `https://neuron-lens.com/qwen3.5-2b/L${u.layer}/${u.ov ? "ov" : "n"}${u.n}` });
      }
    }

    // The words. For the graph another sentence takes their places, from the first word on.
    FACT.forEach((t, i) => {
      const a = P.words[i], b = P.fact[i], u = flow(lin(turns, i * 0.045, 0.5 + i * 0.045)), extra = i >= WORDS.length; if (extra && u <= 0) return;
      const from = a ?? { ...b, y: b.y + b.h * 0.4 }, r = { x: lerp(from.x, b.x, u), y: lerp(from.y, b.y, u), w: lerp(from.w, b.w, u), h: lerp(from.h, b.h, u) }, on0 = i === 7 || i === 4 ? 1 - u : 0, on1 = (i === DALLAS || i === IS ? 1 : 0) * smooth(lin(draws, 0, 0.12)), lit = Math.max(on0, on1), c = on1 > on0 ? ramp(i === IS ? 20 : 3) : ramp(i === 4 ? 5 : 16), show = extra ? smooth(u * 2) : 1;
      f.of(i === DALLAS && p3 > 0.5 ? "dallas" : "", () => f.cell(r.x, r.y, r.w, r.h, blend(C.wash2, c, lit), { r: P.size * 0.5, a: show, id: `w${i}` }));
      if (!extra) f.word(`w${i}`, WORDS[i].trim(), r.x, r.y, { size: P.size, weight: 500, tone: on0 > 0.5 ? "paper" : "ink", a: 1 - smooth(u * 2.6) });
      f.word(`fact${i}`, t, r.x, r.y, { size: P.size, weight: 500, tone: on1 > 0.5 ? "paper" : "ink", a: smooth(u * 2.6 - 1.6) * show });
    });

    // The graph. A stream is as wide as what one neuron adds to the next.
    if (draws > 0) {
      const d1 = clamp(Math.min(size * 1.5, h * 0.1), 26, 46), d2 = d1 * 1.12, d3 = d1 * 0.6, T = d1 * 1.25, base = clamp(Math.min(w, h * 1.4) * 0.0125, 3.4, 9), dw = P.fact[DALLAS], iw = P.fact[IS], late = ramp(20), M = P.main, texas: Spot = { x: lerp(M.x, P.aside.x, patched), y: lerp(M.y, P.aside.y, patched) }, dim = 0.62 * patched;
      const out0 = (r: Rect): Spot => (wide ? { x: r.x + r.w / 2 - 3, y: r.y } : { x: r.x, y: r.y + r.h / 2 - 3 });
      const link = (a: Spot, b: Spot, c: RGB, t: number, look: StringLook) => { if (t <= 0) return; const m = wide ? (a.x + b.x) / 2 : (a.y + b.y) / 2; if (wide) f.curve(a.x, a.y, m, a.y, m, b.y, b.x, b.y, c, { ...look, t1: t }); else f.curve(a.x, a.y, a.x, m, b.x, m, b.x, b.y, c, { ...look, t1: t }); };
      const t = (a: number, b: number) => flow(lin(draws, a, b)), shade = (c: RGB) => blend(c, C.rest, dim), head1 = wide ? w - W : A.y - A.h / 2, into = (v: number): Spot => (wide ? { x: head1 + 4, y: A.y + v * A.h } : { x: A.x + v * A.w, y: head1 + 4 });
      const F = P.fort, S = P.places, K = P.key, Q = P.query;
      link(out0(dw), F, ramp(3), t(0.02, 0.2), { w: base * 0.95, yarn: 3 }); link(out0(dw), S, ramp(3), t(0.08, 0.32), { w: base * 0.5, to: ramp(4) }); link(F, S, ramp(3), t(0.2, 0.36), { w: base * 0.7, to: ramp(4), yarn: 4 });
      link(F, K, ramp(3), t(0.24, 0.5), { w: base * 0.5, to: late }); link(S, K, ramp(4), t(0.34, 0.52), { w: base * 0.7, to: late, yarn: 5 });
      link(out0(iw), Q, late, t(0.2, 0.46), { w: base * 0.6 }); link(K, M, shade(late), t(0.5, 0.68), { w: base * 0.95, yarn: 6 }); link(Q, M, shade(late), t(0.5, 0.68), { w: base * 0.6, yarn: 7 });
      const goes = smooth(patched * 2.4), said1 = t(0.72, 0.92); if (goes < 1) link(texas, into(0), late, said1, { w: base * 1.5, to: C.ramp(1), t0: goes, yarn: 8 });
      RUNS.forEach((r, j) => {
        const v = smooth((there[j + 1] - 0.62) / 0.3); if (v <= 0) return; const slate = C.hand, tint = blend(slate, C.ink3, 0.4);
        link(M, into(0.08), tint, v, { w: base * 1.5, yarn: 9 }); r.late.forEach((_, k) => link(P.late[k], into(-0.3 + 0.13 * k), tint, v, { w: base * 0.6 })); r.early.forEach(() => { link(out0(dw), P.early, tint, v, { w: base * 0.5 }); if (wide) link(P.early, M, tint, clamp(v * 2 - 1), { w: base * 0.5 }); });
      });

      const grown = (a: number) => settle(lin(draws, a, a + 0.16)), pop = { f: grown(0.16), s: grown(0.3), k: grown(0.44), q: grown(0.4), m: grown(0.62) }, small = wide && h > 320 ? z : s.small, name = (id: string, text: string, x: number, y: number, a: number, align: -1 | 0 | 1 = 0, weight = 600) => { if (a > 0.004) f.word(id, text, x, y, { size: small, weight, align, display: weight > 500, tone: weight > 500 ? "ink" : "ink2", a }); };
      f.of("fort", () => f.neuron(F.x, F.y, d1 * pop.f * (1 + 0.08 * s.at("fort")), ramp(3))); f.of("places", () => f.neuron(S.x, S.y, d1 * pop.s * (1 + 0.08 * s.at("places")), ramp(4)));
      f.of("key", () => tri(f, true, K.x, K.y, T * pop.k * (1 + 0.08 * s.at("key")), shade(late), { id: "key547" })); f.of("query", () => tri(f, false, Q.x, Q.y, T * pop.q * (1 + 0.08 * s.at("query")), shade(late), { id: "query547" }));
      const open = smooth((patched - 0.3) / 0.4), dT = lerp(d2, d1 * 0.8, patched) * pop.m * (1 + 0.08 * s.at("texas")); f.of("texas", () => unit(f, "ov", texas.x, texas.y, dT, blend(late, C.no, open), { id: "ov549" }));
      const told = (a: number) => smooth(lin(draws, a + 0.07, a + 0.2));
      /** Beside a mark, clear of the threads: under it to the right where the picture goes sideways, right of it in two lines where it goes down. */
      const beside = (id: string, text: string, q: Spot, d: number, v: number, o: { up?: boolean; left?: boolean; soft?: boolean; /** A thread passes under its left end: the name begins farther right, and takes two lines if it would come to the next mark. */ clear?: boolean } = {}) => {
        const weight = o.soft ? 500 : 600, cut = text.replace("–Fort", "– Fort").split(" ");
        if (wide) {
          const x = o.left ? q.x + d * 0.2 : q.x + d * (o.clear ? 0.26 : -0.32), y = q.y + (o.up ? -1 : 1) * (d / 2 + small * 0.85);
          if (o.clear && x + measure(text, small, weight, true) > M.x - d2 / 2 - small * 0.5) { name(id, cut[0], x, y, v, -1, weight); name(`${id}1`, cut.slice(1).join(" "), x, y + small * 1.22, v, -1, weight); } else name(id, text, x, y, v, o.left ? 1 : -1, weight);
          return;
        }
        const rows = cut.length > 1 && !o.soft ? [cut.slice(0, -1 * Math.max(1, cut.length - 1)).join(" "), cut.slice(-1 * Math.max(1, cut.length - 1)).join(" ")] : [text]; rows.forEach((r, k) => name(`${id}${k || ""}`, r, q.x + (o.left ? -1 : 1) * (d * 0.5 + small * 0.55), q.y + (k - (rows.length - 1) / 2) * small * 1.22, v, o.left ? 1 : -1, weight));
      };
      beside("n-fort", "Dallas–Fort Worth", F, d1, told(0.16), { clear: true }); beside("n-places", "Texas places", S, d1, told(0.3), { up: true });
      beside("n-key", "K neuron", K, wide ? T * 0.6 : T, told(0.44) * (1 - 0.5 * patched), { up: true, left: !wide, soft: true }); beside("n-query", "Q neuron", Q, wide ? T * 0.6 : T, told(0.4) * (1 - 0.5 * patched), { up: true, left: true, soft: true });
      beside("n-texas", "Texas", M, d2, told(0.62) * (1 - smooth(patched * 2))); if (patched > 0.5) name("aside", "Texas", texas.x + (wide ? 1 : -1) * (dT * 0.5 + small * 0.5), texas.y, smooth((patched - 0.6) / 0.4), wide ? -1 : 1, 500);

      // What the other run puts in, in slate.
      RUNS.forEach((r, j) => {
        const v = there[j + 1]; if (v <= 0.5) return; const u = flow(clamp((v - 0.5) / 0.42)), a = smooth(clamp((v - 0.5) / 0.42) * 1.3), g = settle(u), chip = (id: string, q: Spot, d: number, ov: boolean) => f.of(id, () => byHand(f, s, q.x, q.y, d * (1 + 0.08 * s.at(id)), d * (1 + 0.08 * s.at(id)), { r: ov ? d * 0.25 : d / 2, a, c: C.wash2 }));
        chip(`put${j}`, M, d2 * g, true); const text = r.main[6]; beside(`put${j}`, text, M, d2, a);
        const one = (x: Swap, q: Spot, id: string) => { chip(id, q, d3 * settle(lin(u, 0.3, 1)), !!x[2]); if (v > 0.9) f.part({ id, x: q.x, y: q.y, w: Math.max(d3, 36), h: Math.max(d3, 36), round: d3 / 2, name: x[6], note: `${x[2] ? "OV neuron" : "Neuron"} ${x[3]} of layer ${x[1]} at “${FACT[x[0]]}” goes from ${signed(x[4])} to ${signed(x[5])}.`, href: page(x[1], !!x[2], x[3]) }); };
        r.late.forEach((x, k) => one(x, P.late[k], `more${j}${k}`)); r.early.forEach((x) => one(x, P.early, `early${j}`));
        if (v > 0.9) f.part({ id: `put${j}`, ...M, w: Math.max(d2, 44), h: Math.max(d2, 44), round: 12, name: text, note: `OV neuron ${r.main[3]} goes from ${signed(r.main[4])} to ${signed(r.main[5])}. That is its activation in the ${r.city} run.`, href: page(20, true, r.main[3]) });
      });

      // What answers.
      const side = Math.max(d1, 44), at = (id: string, q: Spot, more: { name: string; note: string; href: string }) => f.part({ id, ...q, w: side, h: side, round: side / 2, ...more });
      if (p3 >= 1) {
        at("fort", F, { name: "Dallas–Fort Worth", note: "Neuron 5734 of layer 3. It fires on all five Texas cities we tested and stays low on ten others.", href: page(3, false, 5734) }); at("places", S, { name: "Texas places", note: "Neuron 3103 of layer 4. It is negative on all five Texas cities we tested and near zero on ten others.", href: page(4, false, 3103) });
        at("key", K, { name: "K neuron 547", note: "It fires on “Dallas” in layer 20 and writes that token’s value to its memory slot.", href: "https://neuron-lens.com/qwen3.5-2b/L20/qk547" }); at("query", Q, { name: "Q neuron 547", note: "It fires on “is” and reads that slot. The pair contributes 6.2 of the OV neuron’s 13.5.", href: "https://neuron-lens.com/qwen3.5-2b/L20/qk547" });
        at("texas", texas, { name: "Texas", note: patched > 0.5 ? "OV neuron 549 of layer 20 is set to its activation on the other city. That value is negative." : "OV neuron 549 of layer 20. It fires on cities in Texas. Ablating it alone drops “Austin” from 42% to 9%.", href: page(20, true, 549) });
        f.part({ id: "dallas", x: dw.x, y: dw.y, w: dw.w, h: Math.max(dw.h, 30), round: P.size * 0.5, name: "The rest of the graph", note: "The full graph has 60 neurons. Ablating them drops “Austin” below 0.1%. Ablating 60 control neurons leaves 38% (median of five)." });
      }
    }

    // The answer over all that leads to it.
    if (turns < 0.5) f.of("answer", () => answer(f, s, "answer", "night", night, A, size, { text: pct(said), id: "answer", show: 1 - smooth(lin(turns, 0, 0.3)), word: 1 - smooth(lin(turns, 0.2, 0.42)), number: 1 - smooth(lin(turns, 0, 0.24)) }));
    else { const come = smooth(lin(draws, 0.82, 1)); f.of("answer", () => answer(f, s, `say-${now.says}`, now.says, now.p, A, size, { id: "answer", show: sure * come, word: sure * smooth(lin(turns, 0.6, 0.9)), number: come })); }
    f.part({ id: "answer", ...A, round: size * 0.5, name: "The next token", note: s.step < 3 ? "p(night) after this sentence." : `Probability of “${now.says}” in Qwen3.5-2B: ${Math.round(now.p * 100)}%.`, to: "logits" });
  },
} satisfies Scene;
