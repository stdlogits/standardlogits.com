import { blend, type RGB } from "../../engine/colour";
import { label, stack, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, smooth, sideways } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { stage } from "../../engine/stage.svelte";
import { modelPlan, over } from "../transformer/plan";
import { after, RIGHT, run, SEEN, WORDS, type Weights } from "./net";

// The whole page is one small network (net.ts): first a single string of it, from “owl” to the neuron it lights, then all.
// Its strings are as wide as its weights are large; what lights up is what it works out for the word that is put in.
const D = 0.5, NAMES = ["night", "day"];
/** The answer a word gets, and every group of words that shares one at some point of the training. */
const sideOf = (W: Weights, i: number): number => (run(W, i).p[0] > 0.5 ? 0 : 1);
const ROWS = [...new Set(Array.from({ length: SEEN / 4 + 1 }, (_, n) => after(n * 4)).flatMap((W) => [0, 1].map((k) => WORDS.map((_, i) => i).filter((i) => sideOf(W, i) === k).join(""))))].map((r) => [...r].map(Number));

/** The network laid out: where its words, neurons and answers stand, how large they are written, and how wide a weight of 1 is. */
interface Net { words: Rect[]; dots: Rect[]; answers: Rect[]; size: number; unit: number }
const between = (a: Net, b: Net, u: number): Net => {
  const r = (p: Rect, q: Rect): Rect => ({ x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u), w: lerp(p.w, q.w, u), h: lerp(p.h, q.h, u) });
  return { words: a.words.map((p, i) => r(p, b.words[i])), dots: a.dots.map((p, i) => r(p, b.dots[i])), answers: a.answers.map((p, i) => r(p, b.answers[i])), size: lerp(a.size, b.size, u), unit: lerp(a.unit, b.unit, u) };
};
/** The real model's lights need room for 24 layers beside the words; on a very small screen they are drawn as bars. */
const roomy = (w: number, h: number) => { const m = modelPlan(w, h, sideways(w, h)); return !m.wide || m.layers[1].x - m.layers[0].x > 7; };

function plans(s: Play) {
  const { w, h, wide, big } = s, chip = (t: string, z: number) => measure(t, z, 600) + z * 1.24;
  const size = fitting([s.word, s.big, s.small], (q) => (wide ? 4 * q * 1.95 + 3 * 12 <= h : WORDS.reduce((a, t) => a + chip(t, q), 0) + 3 * 8 <= w)), ch = size * 1.95, ws = WORDS.map((t) => chip(t, size)), cw = Math.max(...ws), aw = Math.max(...NAMES.map((t) => chip(t, size)));
  // Room for the words once they stand by the answer they were given: in a row beside it, or under it.
  // In a low room there is none, and the words that go in light up instead. What it was at that step holds on the way back.
  const little = fitting([big, s.small], (q) => wide || ROWS.every((r) => r.length < 2 || r.reduce((a, i) => a + chip(WORDS[i], q) + 6, -6) <= w / 2)), lws = WORDS.map((t) => chip(t, little)), lh = little * 1.95, lg = little * 0.42, off = 16, right = wide ? off - lg + Math.max(...ROWS.map((r) => r.reduce((a, i) => a + lws[i] + lg, 0))) : 0;
  if (s.step === 2 || s.state.low === undefined) s.state.low = !wide && h < 245;
  const tight = s.to("tight", s.state.low ? 1 : 0, 0.25);
  const lay = (two: number): Net => {
    if (wide) {
      const pitch = Math.min((h - ch - 8) / 3, size * 3.3), mid = h / 2, x2 = w - aw / 2 - two * right, x1 = (cw + x2 - aw / 2) / 2, d0 = clamp(Math.min(h * 0.25, (x2 - aw / 2 - cw) * 0.3), 34, 190), d = Math.min(d0, clamp(size * 2.2, 34, 58));
      return { size, unit: clamp(size * 0.13, 2.6, 5.2), words: ws.map((q, i) => ({ x: cw - q / 2, y: mid + (i - 1.5) * pitch, w: q, h: ch })), dots: [0, 1, 2].map((j) => ({ x: x1, y: mid + (j - 1) * Math.min((h - d) / 2, d0 * 1.42), w: d, h: d })), answers: [0, 1].map((k) => ({ x: x2 - aw / 2 + chip(NAMES[k], size) / 2, y: mid + (k - 0.5) * h * 0.44, w: chip(NAMES[k], size), h: ch })) };
    }
    const y0 = ch / 2, y2 = h - ch / 2 - two * (lh + 12) * (1 - tight), d = clamp(Math.min(h * 0.2, w * 0.2), 34, 52);
    return { size, unit: clamp(size * 0.14, 2.6, 5.2), words: ws.map((q, i) => ({ x: (w * (i + 0.5)) / 4, y: y0, w: q, h: ch })), dots: [0, 1, 2].map((j) => ({ x: w / 2 + (j - 1) * w * 0.32, y: (y0 + y2) / 2, w: d, h: d })), answers: [0, 1].map((k) => ({ x: w * (k ? 0.75 : 0.25), y: y2, w: aw, h: ch })) };
  };
  // To begin with there are one word, one string and one neuron, large; everything else is still behind them.
  const Z = s.word, zw = chip("owl", Z), zd = wide ? clamp(h * 0.2, 60, 96) : clamp(h * 0.18, 60, 88), lab = measure("activation", big, 600), gap = Math.max(14, big * 0.8);
  const run = wide ? clamp(w * 0.32, 130, 560) : 0, x0 = (w - (wide ? zw + run + zd : zd) - gap - lab) / 2, owl: Rect = wide ? { x: x0 + zw / 2, y: h / 2, w: zw, h: Z * 1.95 } : { x: x0 + zd / 2, y: Z * 0.975 + h * 0.03, w: zw, h: Z * 1.95 }, dot: Rect = wide ? { x: x0 + zw + run + zd / 2, y: h / 2, w: zd, h: zd } : { x: x0 + zd / 2, y: h - zd / 2 - h * 0.03, w: zd, h: zd };
  const zero: Net = { size: Z, unit: (wide ? 7 : 6) / 1.39, words: WORDS.map(() => owl), dots: [0, 1, 2].map(() => dot), answers: [0, 1].map(() => ({ x: dot.x, y: dot.y, w: 2, h: 2 })) };
  // At the end it stands small beside the real model, on the same ground.
  const m = modelPlan(w, h, wide), ok = roomy(w, h), dx = ok ? over(m, w) : 0, a = m.layers[0], z = m.layers[23], left = wide ? (ok ? a.x - a.w / 2 : w * 0.26) : 84, tw = wide ? Math.min(left - 28, 190) : 84, th = wide ? Math.min(tw * 0.86, h * 0.5) : a.y - a.h / 2 - 12, foot = wide ? (ok ? a.y + a.h / 2 : h - 4) : th, my = foot - th / 2;
  const bars: Rect = ok ? { x: (a.x + z.x) / 2 + dx, y: (a.y + z.y) / 2, w: wide ? z.x - a.x + a.w : a.w, h: wide ? a.h : z.y - a.y + a.h } : { x: (left + w) / 2, y: wide ? (foot + big * 1.7) / 2 : foot / 2, w: w - left, h: wide ? foot - big * 1.7 : foot };
  // It lies as it did when it was large: from left to right, or from the top down.
  const r = wide ? th / 6.4 : th / 4.2, tiny: Net = { size: 5, unit: clamp(tw * 0.016, 1, 3), ...(wide
    ? { words: WORDS.map((_, i) => ({ x: dx + tw * 0.09, y: my + (i - 1.5) * th * 0.27, w: tw * 0.18, h: th * 0.13 })), dots: [0, 1, 2].map((j) => ({ x: dx + tw * 0.5, y: my + (j - 1) * th * 0.35, w: r, h: r })), answers: [0, 1].map((k) => ({ x: dx + tw * 0.91, y: my + (k - 0.5) * th * 0.5, w: tw * 0.18, h: th * 0.14 })) }
    : { words: WORDS.map((_, i) => ({ x: (tw * (i + 0.5)) / 4, y: th * 0.09, w: tw * 0.19, h: th * 0.18 })), dots: [0, 1, 2].map((j) => ({ x: tw / 2 + (j - 1) * tw * 0.32, y: my, w: r, h: r })), answers: [0, 1].map((k) => ({ x: tw * (k ? 0.76 : 0.24), y: th * 0.91, w: tw * 0.3, h: th * 0.18 })) }) };
  return { zero, one: lay(0), two: lay(1), tiny, m, ok, dx, bars, tw, th, my, gap, little: { size: little, w: lws, h: lh, gap: lg, off, tight } };
}

/** Moves the slider under the picture, as a hand would. */
const turn = (v: number) => { const e = document.getElementById("c-seen") as HTMLInputElement | null; if (e && Number(e.value) !== v) { e.value = String(v); e.dispatchEvent(new Event("input", { bubbles: true })); } };

const SECS = [0, 1.7, 4.6, 1.8];

export default {
  secs: SECS,
  controls: [{ kind: "slider", id: "seen", label: "Examples", min: 0, max: SEEN, step: 4, value: SEEN, from: 2, until: 2 }],
  sky: (step) => (step === 3 && roomy(stage.box.w, stage.box.h) ? "layers-mid" : "aurora"),
  draw(f, s) {
    const C = s.C, wide = s.wide, P = plans(s), p1 = s.p(1), p2 = s.p(2), room = s.to("room", s.step < 2 ? 0 : 1, 0.55), small = flow(s.p(3) * 1.75), open = flow(p1), N = between(between(between(P.zero, P.one, open), P.two, room), P.tiny, small), focus = 1 - room, st = s.state;

    // Training: on the way in the strings are shaken loose, then the examples come one by one. After that the slider has them,
    // or as soon as a hand takes it. The ways back are short, and who goes on early need not wait for them.
    SECS[1] = s.step === 1 ? 1.7 : 1; SECS[2] = s.step === 2 ? 4.6 : 0.6; SECS[3] = s.step < 3 ? 1.4 : 1.8;
    const played = p2 < 0.21 ? SEEN * (1 - smooth(p2 / 0.15)) : SEEN * clamp((p2 - 0.21) / 0.79) ** 2.1;
    if (s.step === 2 && p2 < 1) {
      if (st.told !== undefined && st.seen !== st.told) st.hand = true;
      if (!st.hand) { st.told = Math.round(played / 4) * 4; turn(st.told); }
    } else { if (s.step !== 2) { st.hand = false; turn(SEEN); } else if (st.told !== undefined && !st.hand) turn(SEEN); st.told = undefined; }
    const auto = s.step === 2 && p2 < 1 && !st.hand, seen = s.to("seen", auto ? played : s.step === 2 ? st.seen : SEEN, auto ? 0.1 : 0.3), W = after(seen);

    // The word that is put in, and what it reaches, one after the other. At first there is only “owl”, and it can be taken away.
    if (s.step !== 0) st.off = false;
    const now = s.step > 1 ? -1 : s.step === 0 ? (st.off ? -1 : 0) : s.near.startsWith("word") && !s.touch ? Number(s.near.slice(4)) : (st.word ?? 0);
    if (st.now !== now) { st.now = now; st.t0 = s.t; }
    const go = s.still ? 9 : s.t - st.t0;
    if (go > 0.3) st.deep = now;
    if (go > 0.62) st.out = now;
    const deep = st.deep ?? -1, out = st.out ?? -1, H = [0, 1, 2].map((j) => s.to(`h${j}`, deep < 0 ? 0 : run(W, deep).h[j], 0.32)), night = s.to("night", out < 0 ? 0.5 : run(W, out).p[0], 0.4), show = s.to("show", out < 0 ? 0 : 1, 0.4);
    const inn = WORDS.map((_, i) => s.to(`in${i}`, i === now ? 1 : 0, i === now ? 0.45 : 0.25)), along = s.to("along", deep < 0 ? 0 : 1, 0.45);

    // The strings, the wide ones first, and the first of all last. While it is alone the others lie on it, unseen; then they come away from it.
    const come = smooth((p1 - 0.06) / 0.28), there = p1 > 0 ? 1 : 0, at = (q: number) => { if (q < 12) { const a = N.words[Math.floor(q / 3)], b = N.dots[q % 3]; return [a.x, a.y, b.x, b.y]; } const a = N.dots[Math.floor((q - 12) / 2)], b = N.answers[(q - 12) % 2]; return wide ? [a.x, a.y, b.x - b.w / 2 + b.h * 0.6, b.y] : [a.x, a.y, b.x, b.y]; };
    const order = W.map((_, q) => q).sort((a, b) => (a === 1 ? 1 : b === 1 ? -1 : Math.abs(W[b]) - Math.abs(W[a]))), tone = (v: number, on: number): RGB => (v < 0 ? blend(C.rest, C.ink3, on) : C.lit(D, on)), wide1 = (v: number) => Math.max(1.4, Math.abs(v) * N.unit);
    // The string that is pointed at says its weight.
    let near = -1;
    if (s.pointer.on && !s.near && small < 0.01 && (!s.touch || s.pointer.down)) { let best = 1e9; for (const q of s.step === 0 ? [1] : order) { const [x0, y0, x1, y1] = at(q), dx = x1 - x0, dy = y1 - y0, t = clamp(((s.pointer.x - x0) * dx + (s.pointer.y - y0) * dy) / (dx * dx + dy * dy)), d = Math.hypot(s.pointer.x - x0 - dx * t, s.pointer.y - y0 - dy * t) - wide1(W[q]) / 2; if (t > 0.05 && t < 0.95 && d < 10 && d < best) { best = d; near = q; } } }
    // What the light does not go along is grey as long as a word is put in; while it learns, all strings show what they do.
    const pick = s.to("pick", near >= 0 ? 1 : 0, 0.2), base = lerp(0.35 * (1 - open), 0.8, room);
    for (const q of order) { const [x0, y0, x1, y1] = at(q), hot = s.to(`q${q}`, near === q ? 1 : 0, 0.2); f.string(x0, y0, x1, y1, tone(W[q], lerp(base * (1 - 0.6 * pick * room), 1, hot)), { w: wide1(W[q]), a: q === 1 ? 1 : come, against: W[q] < 0 }); }
    // The light runs along them: first from the word, then on from the neurons it has reached.
    if (focus > 0) for (const q of order) {
      const [x0, y0, x1, y1] = at(q), v = W[q], h = clamp(H[Math.floor((q - 12) / 2)] ?? 0), first = q < 12, run = first ? inn[Math.floor(q / 3)] : along;
      if (run > 0.01 && (first || h > 0.02)) f.string(x0, y0, x1, y1, tone(v, first ? 1 : lerp(0.3, 1, h)), { w: wide1(v), t1: run, a: Math.min(1, focus * 1.5) * (first ? 1 : smooth(h * 4)) * (q === 1 ? 1 : come), against: v < 0 });
    }

    // Which answer each word gets; while the words are on their way, the one it had before it learned anything.
    // One word changes sides at a time, so that the eye can follow it.
    const shown = s.to("shown", s.step > 1 && p2 > 0.1 ? 1 : 0, 0.6), L = P.little, given = WORDS.map((_, i) => sideOf(auto && p2 < 0.21 ? after(0) : W, i));
    if (shown < 0.01 || s.still || !st.sides) st.sides = given;
    else if (s.t > (st.next ?? 0)) { const i = given.findIndex((k, j) => k !== st.sides[j]); if (i >= 0) { st.sides = st.sides.map((k: number, j: number) => (j === i ? given[i] : k)); st.next = s.t + 0.32; } }
    const sides: number[] = st.sides, ok = WORDS.map((_, i) => s.to(`ok${i}`, sides[i] === RIGHT[i] ? 1 : 0, 0.55));

    // Where each word is between the two answers, and its place in the row of either. A row opens before one arrives and
    // closes once one is gone; the word itself goes sideways only between the two. As long as none is seen, they are there at once.
    // Under the answers of a tall room its name leaves first, then it goes.
    const last: number[] = shown < 0.01 || !st.last ? (st.last = [...sides]) : st.last, mute = sides.map((k, i) => (wide ? 0 : s.to(`mute${i}`, Math.abs(last[i] - k) > 0.02 ? 1 : 0, 0.3)));
    const side = sides.map((k, i) => { if (shown < 0.01) s.set(`side${i}`, k); return (last[i] = s.to(`side${i}`, wide || s.still || mute[i] > 0.6 || Math.abs(last[i] - k) < 0.5 ? k : Math.round(last[i]), 0.6)); });
    const slot = (i: number, k: number) => { const upTo = (n: number) => side.slice(0, n).reduce((a, q, j) => a + (L.w[j] + L.gap) * (1 - smooth((Math.abs(q - k) - 0.3) / 0.45)), 0); return upTo(i) + L.w[i] / 2 - (wide ? 0 : (upTo(4) - L.gap) / 2); };

    // While it learns, each word stands by the answer it is given, having come out from behind it: slate while that is wrong, lit once it is right.
    // Under the answers of a tall room, one that changes sides goes back behind its answer and comes out from behind the other.
    if (shown > 0 && small < 1) {
      const A = N.answers[0], B = N.answers[1], out = shown * (1 - smooth(small * 2.2)), read = 1 - smooth(s.p(3) * 5), end = Math.max(A.x + A.w / 2, B.x + B.w / 2);
      WORDS.forEach((t, i) => {
        const q = side[i], w = L.w[i], u = lerp(slot(i, 0), slot(i, 1), smooth((q - 0.3) / 0.4)), clear = wide ? 1 : 1 - smooth(Math.min(q, 1 - q) / 0.2), bare = out * clear;
        const x = wide ? lerp(lerp(A.x + A.w / 2, B.x + B.w / 2, q) - w / 2 - 4, end + L.off + u, out) : lerp(A.x, B.x, smooth((q - 0.12) / 0.76)) + u, y = wide ? lerp(A.y, B.y, q) : A.y + bare * (A.h / 2 + 12 + L.h / 2);
        f.cell(x, y, w, L.h, blend(C.hand, C.ramp(D), clamp(ok[i] / 0.6)), { r: L.size * 0.5, a: smooth(out * 6) * (1 - L.tight) }); f.word(`it${i}`, t, x, y, { size: L.size, weight: ok[i] > 0.5 ? 600 : 500, tone: ok[i] > 0.5 ? "paper" : "ink", a: smooth((shown - 0.5) / 0.5) * (1 - smooth(mute[i] * 1.7)) * read * (1 - L.tight) * smooth(Math.max(1 - ok[i] / 0.46, (ok[i] - 0.54) / 0.46)) });
      });
    }

    // What they join. “owl” and its neuron come last: the others were behind them.
    const gone = 1 - smooth(small * 2.4), quiet = (c: RGB) => blend(c, C.lit(D, 0.62), small), corner = (r: Rect, size: number) => lerp(Math.min(size * 0.5, r.h / 2), r.h * 0.36, small), named = smooth((p1 - 0.45) / 0.3) * gone;
    N.answers.forEach((r, k) => {
      const on = smooth(((k ? 1 - night : night) - 0.5) * 2) * show * focus;
      f.cell(r.x, r.y, r.w, r.h, quiet(blend(C.wash2, C.ramp(D), on)), { r: corner(r, N.size), a: there, id: `out${k}` });
      f.word(`out${k}`, NAMES[k], r.x, r.y, { size: Math.max(N.size, 6), weight: on > 0.5 ? 600 : 500, tone: on > 0.5 ? "paper" : "ink", a: named });
    });
    for (const i of [1, 2, 3, 0]) {
      const r = N.words[i], on = Math.max(inn[i] * focus, L.tight * ok[i] * shown * smooth((1 - small) * 5)), hover = s.at(`word${i}`) * (1 - on);
      f.cell(r.x, r.y, r.w, r.h, quiet(blend(blend(C.wash2, C.rest, hover), C.ramp(D), on)), { r: corner(r, N.size), a: i ? there : 1, id: `in${i}` });
      f.word(`in${i}`, WORDS[i], r.x, r.y, { size: Math.max(N.size, 6), weight: on > 0.5 ? 600 : 500, tone: on > 0.5 ? "paper" : "ink", a: i ? named : gone });
    }
    for (const j of [0, 2, 1]) { const r = N.dots[j]; f.of(`dot${j}`, () => f.neuron(r.x, r.y, r.w, quiet(blend(C.lit(D, clamp(H[j] / 1.4) * focus), C.ink3, 0.12 * s.at(`dot${j}`))), j === 1 ? 1 : there)); }

    // The two names, while there is one of each.
    const first = 1 - smooth(p1 / 0.12), A0 = N.words[0], B0 = N.dots[1];
    if (first > 0) {
      const v = near === 1 && s.step === 0 ? `weight ${W[1].toFixed(1)}` : "weight";
      if (wide) label(f, "weight1", v, (A0.x + A0.w / 2 + B0.x - B0.w / 2) / 2, A0.y - s.big * 1.05, s, { size: s.big, a: first }); else label(f, "weight1", v, A0.x + 8 + P.gap, (A0.y + A0.h / 2 + B0.y - B0.h / 2) / 2, s, { size: s.big, align: -1, a: first });
      label(f, "act", "activation", B0.x + B0.w / 2 + P.gap, B0.y, s, { size: s.big, align: -1, a: first });
    }
    if (pick > 0.01 && s.step > 0) { const q = near >= 0 ? near : (st.last ?? 0); st.last = q; const [x0, y0, x1, y1] = at(q), v = W[q]; f.word("weight", `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`, (x0 + x1) / 2, (y0 + y1) / 2 - wide1(v) / 2 - s.big * 0.8, { size: s.big, weight: 600, tone: "ink", a: pick, glass: true }); }

    // The real model beside it.
    if (small > 0) {
      // On the way back its bars and its number go at once, and the lights are left to leave by themselves.
      const still = s.to("there", s.step > 2 ? 1 : 0, 0.3), a = smooth((s.e(3) - 0.5) / 0.5) * still, B = P.bars, hot = s.at("model");
      if (P.ok) f.under(() => P.m.layers.forEach((r, l) => f.layer(r.x + P.dx, r.y, r.w, r.h, C.lit(l / 23, 0.75 + 0.25 * hot), { right: wide, line: 1.6 + hot, a: (0.55 + 0.45 * hot) * smooth(clamp(s.e(3) * 1.9 - 0.3 - l / 40)) * still })));
      else stack(f, s, B, { a, lit: () => 0.85 });
      // How many weights each has.
      if (wide) { label(f, "few", "18", P.dx, P.my - P.th / 2 - s.big * 1.1, s, { a, strong: true, align: -1 }); label(f, "many", "2.3 billion", B.x - B.w / 2, Math.max(s.big * 0.6, B.y - B.h / 2 - s.big * 0.95), s, { a, strong: true, align: -1 }); }
      else { label(f, "few", "18", P.tw + 14, P.my, s, { a, strong: true, align: -1 }); label(f, "many", "2.3 billion", s.w / 2, B.y + B.h / 2 + s.big * 1.25, s, { a, strong: true }); }
      if (s.step === 3) f.part({ id: "model", ...B, round: 12, name: "Qwen3.5-2B", note: "Everything learned in training is stored in the weights.", to: "transformer" });
    }

    if (s.step === 0) f.part({ id: "word0", ...N.words[0], round: N.size * 0.5, name: st.off ? "Put “owl” in" : "Take “owl” away", press: () => { st.off = !st.off; }, on: !st.off });
    if (s.step === 1) N.words.forEach((r, i) => f.part({ id: `word${i}`, x: r.x, y: r.y, w: r.w, h: Math.max(r.h, 40), round: N.size * 0.5, name: `Put in “${WORDS[i]}”`, press: () => { st.word = i; }, on: (st.word ?? 0) === i }));
    if (s.step === 1) N.answers.forEach((r, k) => { const p = run(W, now < 0 ? 0 : now).p[k]; f.part({ id: `out${k}`, x: r.x, y: r.y, w: r.w, h: Math.max(r.h, 40), round: N.size * 0.5, name: `“${NAMES[k]}”`, note: `Probability ${Math.round(p * 100)}% for “${WORDS[now < 0 ? 0 : now]}”.`, to: "logits" }); });
    if (s.step < 3) N.dots.forEach((r, j) => { if (s.step || j === 1) f.part({ id: `dot${j}`, x: r.x, y: r.y, w: r.w, h: r.h, round: r.w / 2, name: "A neuron", note: now >= 0 ? (H[j] > 0.05 ? `Activation on “${WORDS[now]}”: ${H[j].toFixed(1)}.` : `Activation on “${WORDS[now]}”: 0.`) : s.step ? "Computes a weighted sum of its inputs and sets negative results to zero." : "Its activation is 0 without an input.", to: "neuron" }); });
  },
} satisfies Scene;
