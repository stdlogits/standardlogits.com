import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { arrow, on, pct, type Curve, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, settle, smooth, stagger, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { crossing, D, feed, FOUR, kAt, kLine, type Loom, mixedLoom, NTH, OVER, qAt, thread, UNDER, weave } from "../attention-neurons/loom";
import { CHIP, chipW, type Spot } from "../attention-neurons/parts";
import { along, run } from "../linear-attention/memory";
import data from "./data.json";

// One head of a small model we trained to say what followed a letter the last time (data.json). Its learned matrix stands over the
// letters. On the left are its K neurons, each with the slot it writes to; on the right its Q neurons, which read. A neuron's number
// means nothing, so the pair that answers for B stands in the middle, and the one that reads all four slots at the outside.
const LETTERS = ["B", "G", "D", "N", "B"], FROM = 1, ASKS = 4, ORDER = [1, 2, 3, 0], Q = 2, K = 1, WIDEST = 3, LAST = 10000;
const PATH = data.path.map((m) => ORDER.map((a) => ORDER.map((b) => m[a][b]))), END = PATH[PATH.length - 1], EACH = LAST / (PATH.length - 1), LOSS = data.loss;
/** The weights after so many steps of training. */
const matrix = (n: number) => { const u = clamp(n / EACH, 0, PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(u)); return PATH[i].map((r, a) => r.map((v, b) => lerp(v, PATH[i + 1][a][b], u - i))); };
/** How often it is right after each letter, with the weight and without it. */
const AFTER = ["B", "G", "D", "N"].map((t, i) => ({ t, whole: data.right[i], cut: data.cut[i] })), minus = (v: number) => v.toFixed(2).replace("-", "−");
/** How far outside the square the K neurons stand, and their slots. */
const FAR = 2.02, SLOT = 1.04;

type Points = [number, number][];
/** A smooth line through points that never overshoots them: one curve from each point to the next. */
function smoothly(p: Points): Curve[] {
  const s = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (!i ? s[0] : i === p.length - 1 ? s[i - 1] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i])));
  return p.slice(1).map((q, i) => { const a = p[i], k = (q[0] - a[0]) / 3; return [a[0], a[1], a[0] + k, a[1] + m[i] * k, q[0] - k, q[1] - m[i + 1] * k, q[0], q[1]]; });
}
/** The same number of curves along two straight lines, the first `n` of them on the first. */
const bent = (a: Spot, x: Spot, b: Spot, n: number, all: number): Curve[] => Array.from({ length: all }, (_, i) => { const [p, q, u, v] = i < n ? [a, x, i / n, (i + 1) / n] : [x, b, (i - n) / (all - n), (i + 1 - n) / (all - n)], at = (t: number) => [lerp(p.x, q.x, t), lerp(p.y, q.y, t)]; return [...at(u), ...at(lerp(u, v, 1 / 3)), ...at(lerp(u, v, 2 / 3)), ...at(v)] as Curve; });
/** Curves that go on in one another, drawn as far as `upto`: one line, round at both ends. */
function line(f: Frame, all: Curve[], w: number, c: RGB, upto = 1, a = 1) {
  if (upto <= 0 || a <= 0.004) return; const n = all.length * clamp(upto), k = Math.min(all.length - 1, Math.floor(n - 1e-6)), tip = on(all[k], Math.min(1, n - k));
  f.under(() => { if (a > 0.99) { for (let i = 0; i <= k; i += 1) f.dot(all[i][0], all[i][1], w, c); f.dot(tip.x, tip.y, w, c); } });
  all.forEach((q, i) => i <= k && f.curve(...q, c, { w, a, t1: Math.min(1, n - i), silk: false, piece: true }));
}

interface Plan { L: Loom; letters: Rect[]; answer: Rect; size: number }
/** The square by itself in a room, its two sides called by their names. */
function alone(s: Play): Plan { const z = s.wide ? 0 : s.small * 2.2, u = Math.min((s.h - z) / (OVER + FAR + 0.3), (s.w - (s.wide ? s.big * 13 : 4)) / 10.1, 72); return { ...stood(s, u, s.w / 2 + u * 0.45, (s.h - (OVER + FAR + 0.3) * u) / 2 + OVER * u, s.wide ? s.word : s.big) }; }
/** The same over the letters, in the first `w` px of the room and `h` of its height. */
function over(s: Play, w: number, h: number): Plan {
  const down = 0.62, most = (z: number) => Math.min((h - z * CHIP) / (OVER + FAR + down), (w - 2) / 9.96, 64), size = fitting(s.wide ? [s.word, s.big, s.small] : [s.big, s.small], (z) => z * CHIP < most(z) * 1.4 && chipW("G", z) * 6 + z * 3.4 <= w), u = most(size);
  const P = stood(s, u, 0, 0, size), lo = Math.min(P.letters[0].x - P.letters[0].w / 2, -(3 + FAR) * u - P.L.d / 2), hi = Math.max(P.answer.x + P.answer.w / 2, (3 + UNDER) * u + P.L.d / 2); return stood(s, u, (w - lo - hi) / 2, (h - (OVER + FAR + down) * u - size * CHIP) / 2 + OVER * u, size);
}
/** The letters stand so that the one that is found is under its K neuron and the one that asks under its Q neuron, as far as there is room beside them for the answer. */
function stood(s: Play, u: number, x: number, y: number, size: number): Plan {
  const L: Loom = { x, y, u, d: clamp(u * 0.82, 15, 48), k: FAR, q: UNDER }, cw = chipW("G", size), gap = size * 2.1, room = s.wide ? 1e4 : 9.94 * u, pitch = Math.max(Math.min(u * 1.75, cw * 1.6, (room - 2 * cw - gap) / 4), cw * 1.08), ly = y + (FAR + 0.62) * u + (size * CHIP) / 2;
  const first = Math.max(Math.min(-2.5 * pitch, s.wide ? 1e4 : 4.51 * u - 4 * pitch - gap - 1.5 * cw), s.wide ? -1e4 : -5.43 * u + cw / 2), letters: Rect[] = LETTERS.map((_, i) => ({ x: x + first + i * pitch, y: ly, w: cw, h: size * CHIP })), last = letters[ASKS]; return { L, letters, size, answer: { x: last.x + cw + gap, y: ly, w: cw, h: size * CHIP } };
}
const between = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const mixed = (a: Plan, b: Plan, t: number): Plan => (t <= 0 ? a : t >= 1 ? b : { L: mixedLoom(a.L, b.L, t), size: lerp(a.size, b.size, t), letters: a.letters.map((r, i) => between(r, b.letters[i], t)), answer: between(a.answer, b.answer, t) });

/** How long each step takes: with everything that happens on the way forward, and without it on the way back. */
const THERE = [0, 3.4, 3.4, 2, 2.6], BACK = [0, 1.1, 1.8, 1.4, 1.6], SECS = [...THERE];

export default {
  secs: SECS,
  live: true,
  controls: [{ kind: "slider", id: "steps", label: "Training steps", from: 1, until: 1, min: 0, max: LAST, step: 100, value: LAST, show: (v) => thousands(v) }],
  draw(f, s) {
    const C = s.C, c = C.ramp(D), { w, h, wide } = s, st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), tag = s.big, high = tag * CHIP, spare = wide ? clamp(h * 0.04, 9, 22) : 9, low = 2 * high + spare;
    for (const k of [1, 2, 3, 4]) SECS[k] = (s.step < k ? BACK : THERE)[k];
    const aside = flow(lin(p3, 0, 0.42)), W = wide ? w * 0.54 : w, room = wide ? h : h - low - clamp(h * 0.05, 14, 48), P = mixed(mixed(alone(s), over(s, w, h), flow(lin(p2, 0, 0.24))), over(s, W, room), aside), { L, size, letters, answer } = P, { u, d } = L;
    const rise = s.still ? 1 : clamp((s.t - 0.25) / 2.1), off = flow(lin(p4, 0, 0.42)), stays = 1 - smooth(lin(p4, 0.02, 0.26));

    // The weights: as trained, or at the step of the training that is looked at. On the way there they go back to where the training began.
    const trains = p1 > 0 && p1 < 1, calm = s.to("calm", s.step < 1 ? 1 : 0, 0.25), n = trains ? LAST * lerp(p1 < 0.29 ? 1 - flow(lin(p1, 0, 0.28)) : flow(lin(p1, 0.3, 1)), 1, calm) : s.to("steps", s.step === 1 ? st.steps : LAST, 0.45); if (trains) s.set("steps", n);
    if (s.step === 1) along(s, "steps", Math.round(n / 100) * 100, trains);
    const M = matrix(p1 > 0 ? n : LAST).map((row, a) => row.map((v, b) => s.to(`w${a}${b}`, v, 0.3))), cut = s.to("cut", s.step >= 3 && !st.whole && (s.still || p3 > 0.62) ? 1 : 0, 0.7);
    // At first the lines go only as far as in plain Gated DeltaNet, where each query meets the slot of its own key. Then they go on past all the others.
    const own = s.still ? 0 : 1 - flow(lin(s.t, 1.1, 2.5));

    // Who reads: the Q neuron that is pointed at or was picked, all four slots at once; then the one for B, out of its one slot.
    const near = s.near.match(/^q(\d)$/), pick = s.step < 2 ? (near ? +near[1] : (st.pick ?? (s.step ? -1 : WIDEST))) : -1, open = (1 - own) * s.to("open", trains && p1 < 0.98 && s.step > 0 ? 0 : 1, 0.3);
    const turn = st.turn ?? 0, go = Math.min(lin(p2, 0.44, 1), turn ? run(s, "read", 2.4) : 1), asks = smooth(lin(go, 0, 0.12)), reads = lin(go, 0.12, 0.62), falls = smooth(lin(go, 0.6, 0.82)), told = smooth(lin(go, 0.84, 1)), quiet = smooth(lin(p2, 0, 0.18));
    const kept = s.still ? -1 : ((s.t % 4.6) / 4.6) * 21, light = p2 >= 1 && go >= 1 && s.step === 2 ? kept : -1;
    const share = (a: number, b: number) => clamp(Math.max(0, END[a][b]) / 0.6);

    // The letters and their threads: the letter after a B goes up into the slot, and the next B asks for it.
    const come = (i: number) => lin(p2, 0.06 + i * 0.03, 0.2 + i * 0.03), lifts = flow(lin(p2, 0.26, 0.46)), chip = (b: number) => { const p = kLine(L, b, -SLOT), z = clamp(u * 0.78, 20, 54); return { ...p, w: z, h: z }; }, slot = chip(K);
    const thin = 1.3, wideW = thread(L), top = (r: Rect): Spot => ({ x: r.x, y: r.y - r.h / 2 + 3 }), rises = (a: Spot, low: number) => { const G = letters[FROM]; return feed({ x: clamp(a.x, G.x - G.w * 0.3, G.x + G.w * 0.3), y: G.y - G.h / 2 + 3 }, { x: a.x, y: a.y + low }); }, fades = smooth(lin(p2, 0.18, 0.3)) * stays;
    if (fades > 0.004) {
      const a = kAt(L, K), b = qAt(L, Q), up = rises(a, d * 0.23), q = feed(top(letters[ASKS]), { x: b.x, y: b.y + d * 0.18 }), back: Curve = [q[6], q[7], q[4], q[5], q[2], q[3], q[0], q[1]], w0 = smooth(lin(p2, 0.2, 0.36)), kl = kLine(L, K, -SLOT);
      f.under(() => {
        f.curve(...up, C.ramp(0.2), { to: c, w: lerp(thin, wideW * 0.7, 1), t1: w0, a: fades, silk: true, yarn: 5 }); f.string(a.x, a.y, kl.x, kl.y, c, { w: wideW * 0.7, t1: smooth(lin(p2, 0.32, 0.44)), a: fades, silk: true, yarn: 6 });
        f.curve(...q, blend(C.rest, C.ramp(0.8), 0.55), { to: blend(C.rest, c, 0.55), w: thin + 0.5, t1: asks, a: fades });
        const e = 1 - cut; if (falls > 0) f.curve(...back, c, { to: C.ramp(0.8), w: wideW, t1: falls, a: fades * e, silk: true, yarn: 32 });
      });
    }

    // The square with its slots.
    const grown = (at: number) => settle(lin(rise, at, at + 0.24)), dims = FOUR.map((a) => FOUR.map((b) => s.to(`dim${a}${b}`, pick >= 0 && pick !== a ? 0.55 : 0, 0.3))), slots = FOUR.map((b) => clamp(Math.max(...FOUR.map((a) => (s.step < 2 ? s.to(`r${a}`, pick === a ? 1 : 0, 0.35) : 0) * share(a, b) * open)) * (1 - quiet) + (b === K ? smooth(lin(p2, 0.42, 0.5)) : 0)));
    if (stays > 0.004) {
      weave(f, s, L, {
        m: (a, b) => { const v = M[a][b] * (a === b ? 1 : 1 - own); return a === Q && b === K ? v * (1 - cut) : v; }, k: (b) => Math.max(slots[b] * 0.8 * (1 - quiet), b === K ? smooth(lin(p2, 0.3, 0.42)) : 0), q: (a) => Math.max(s.step < 2 ? s.to(`q${a}`, pick === a ? 1 : 0, 0.3) * open : 0, a === Q ? asks : 0),
        lines: lin(rise, 0.1, 0.62), own, ends: (i, q) => grown(q ? 0.34 + i * 0.03 : 0.08 + i * 0.03), knots: (a, b) => (p1 > 0 ? 1 : smooth(stagger(lin(rise, 0.3, 0.86), (a + b) / 6, 0.5))), dim: (a, b) => dims[a][b], a: stays,
        reads: [...FOUR.map((a) => ({ q: a, k: (b: number) => share(a, b), on: s.to(`on${a}`, pick === a && open > 0.6 ? 1 : 0, 0.5) * (1 - quiet), light: pick === a && !s.still && open >= 1 ? ((s.t % 4.2) / 4.2) * 24 : -1, from: SLOT })), { q: Q, k: (b: number) => Number(b === K), on: smooth(reads * 6) * (p2 > 0 ? 1 : 0), through: () => (1 - cut) * smooth(reads * 2.2 - 0.9), light: go < 1 ? reads * (Q + SLOT + K + L.q) : light, from: SLOT }],
      });
      FOUR.forEach((b) => { const r = chip(b), g = grown(0.16 + b * 0.03), lit = slots[b]; f.of(`s${b}`, () => f.cell(r.x, r.y, r.w * g * (1 + 0.06 * s.at(`s${b}`)), r.h * g, blend(blend(C.wash2, C.rest, 0.5), c, 0.9 * lit), { r: r.w * 0.24, a: stays, id: `slot${b}` })); });
      const z = fitting([s.big, s.small], (q) => q * 1.3 < slot.w), full = smooth(lin(p2, 0.38, 0.5)); if (full > 0) f.word("held", "G", slot.x, slot.y, { size: z, weight: 600, tone: "paper", a: full * stays });
      // What the two sides are called.
      const a = smooth(lin(rise, 0.7, 1)) * (1 - smooth(lin(p2, 0, 0.12))), size1 = wide ? s.big : s.small, look = { size: size1, weight: 600, display: true, tone: "ink" as const, a }, k3 = kAt(L, 3), s3 = chip(3), q3 = qAt(L, 3), k0 = kAt(L, 0);
      if (wide) { f.word("n-k", "K neurons", k3.x - d * 0.5 - size1 * 0.5, k3.y, { ...look, align: 1 }); f.word("n-s", "Slots", s3.x - s3.w * 0.5 - size1 * 0.5, s3.y, { ...look, align: 1 }); f.word("n-q", "Q neurons", q3.x + d * 0.5 + size1 * 0.5, q3.y, { ...look, align: -1 }); }
      else { f.word("n-k", "K neurons", Math.max(0, k3.x - d / 2), k0.y, { ...look, align: -1 }); f.word("n-s", "Slots", Math.max(0, k3.x - d / 2), s3.y - s3.h * 0.5 - size1, { ...look, align: -1 }); f.word("n-q", "Q neurons", Math.min(w, q3.x + d / 2), qAt(L, 0).y, { ...look, align: 1 }); }
    }

    const letter = (id: string, t: string, r: Rect, z: number, colour: RGB, light1: boolean, a: number) => { if (a < 0.004) return; f.cell(r.x, r.y, r.w, r.h, colour, { r: z * 0.5, a, id }); f.word(id, t, r.x, r.y, { size: z, weight: 500, tone: light1 ? "paper" : "ink", a }); };
    if (p2 > 0.02 && stays > 0.004) LETTERS.forEach((t, i) => { const a = smooth(come(i) * 1.6) * stays, r = letters[i], lit = i === ASKS ? asks : i === FROM ? 0.85 * smooth(lin(p2, 0.2, 0.28)) : 0, e = s.at(`l${i}`) * 3; f.of(`l${i}`, () => letter(`w${i}`, t, { x: r.x, y: r.y + (1 - flow(come(i))) * r.h * 0.6, w: r.w + e, h: r.h + e }, size, blend(C.wash2, C.ramp(i === FROM ? 0.2 : 0.8), lit), lit > 0.5, a)); });
    if (lifts > 0 && p2 < 0.5) { const a = kAt(L, K), up = rises(a, 0), p = lifts < 0.72 ? on(up, lifts / 0.72) : { x: lerp(a.x, slot.x, (lifts - 0.72) / 0.28), y: lerp(a.y, slot.y, (lifts - 0.72) / 0.28) }, z = lerp(size, s.small, lifts) * 0.9; f.word("fly", "G", p.x, p.y, { size: z, weight: 600, tone: "ink", a: smooth(lin(p2, 0.26, 0.33)) * (1 - smooth(lin(p2, 0.4, 0.5))), glass: true }); }
    const ready = smooth(lin(p2, 0.3, 0.44)) * stays, wrong = smooth(cut * 2 - 0.8);
    if (ready > 0.004) {
      const from = letters[ASKS]; arrow(f, from.x + from.w / 2 + size * 0.42, from.y, answer.x - answer.w / 2 - size * 0.42, answer.y, blend(C.rest, C.ramp(0.9), told * (1 - 0.8 * wrong)), { w: 2.4, a: ready, head: clamp(size * 0.5, 8, 14) });
      f.of("answer", () => f.cell(answer.x, answer.y, answer.w, answer.h, blend(blend(C.wash2, C.ramp(1), told), C.hand, wrong), { r: size * 0.5, a: ready, id: "answer" }));
      f.word("a-g", "G", answer.x, answer.y, { size, weight: 600, tone: "paper", a: ready * told * s.to("is-g", cut < 0.4 ? 1 : 0, 0.22) }); f.word("a-d", "D", answer.x, answer.y, { size, weight: 600, tone: "ink", a: ready * s.to("is-d", cut > 0.7 ? 1 : 0, 0.22) });
    }

    // How often it is right after each letter: a full bar each, until the weight is gone and the one for B runs empty.
    const bars = 1 - smooth(lin(p4, 0, 0.16)), lead = Math.max(...AFTER.map(({ t }) => chipW(t, tag))), cw = wide ? w * 0.38 : (w - 14) / 2, mid = wide ? h / 2 : 0;
    const places = AFTER.map((_, i): Rect => (wide ? { x: w - cw / 2, y: mid + (i - 1.5) * (high + spare), w: cw, h: high } : { x: i % 2 ? w - cw / 2 : cw / 2, y: h - high / 2 - (i < 2 ? high + spare : 0), w: cw, h: high }));
    if (p3 > 0.2 && bars > 0) AFTER.forEach(({ t, whole, cut: left }, i) => {
      const R = places[i], a = smooth(lin(p3, 0.22 + i * 0.04, 0.4 + i * 0.04)) * bars, grow = flow(lin(p3, 0.3 + i * 0.04, 0.6 + i * 0.04)), x0 = R.x - R.w / 2, bx = x0 + lead + tag * 0.4, bw = R.w - lead - tag * 0.4, v = lerp(whole, left, cut), len = Math.max(v * bw, tag * 0.5) * grow, end = R.x + R.w / 2 - tag * 0.62, look = { size: tag, weight: 600, align: 1 as const }, there = a * smooth(lin(grow, 0.9, 1));
      f.cell(x0 + lead / 2, R.y, lead, high, i ? C.wash2 : c, { r: tag * 0.5, a }); f.word(`after${i}`, t, x0 + lead / 2, R.y, { size: tag, weight: 500, tone: i ? "ink" : "paper", a });
      f.box(bx + bw / 2, R.y, bw, high, tag * 0.5, C.wash2, a); if (grow > 0.01) f.cell(bx + bw / 2, R.y, bw, high, i ? C.lit(D, 0.42) : c, { r: tag * 0.5, a, cut: bw - len });
      if (!i) { f.word("right", `${pct(whole)} right`, end, R.y, { ...look, tone: "paper", a: there * s.to("whole", cut < 0.04 ? 1 : 0, 0.18) }); f.word("right%", `${pct(left)} right`, end, R.y, { ...look, tone: "ink", a: there * s.to("left", cut > 0.8 ? 1 : 0, 0.25) }); }
    });

    // The way that was read becomes the curve of what the model has learned, and lies down on the other model's.
    let names: { id: string; x: number; y: number; w: number; h: number }[] = [];
    if (p4 > 0.02) {
      const pad = clamp(w * 0.012, 6, 16), fat = clamp(h * 0.03, 9, 15), slim = fat * 0.36, last = LOSS.steps.length - 1, foot = s.small * 2.1, X = (v: number) => lerp(pad, w - pad, (v - LOSS.steps[0]) / (LOSS.steps[last] - LOSS.steps[0])), Y = (v: number) => lerp(pad + fat, h - foot - fat, (LOSS.plain[0] - v) / (LOSS.plain[0] - LOSS.wired[last]));
      const [plain, wired] = [LOSS.plain, LOSS.wired].map((l) => smoothly(l.map((v, i) => [X(LOSS.steps[i]), Y(v)]))), way = bent(kLine(L, K, -SLOT), crossing(L, Q, K), qAt(L, Q), 10, last), wash = blend(C.rest, C.ink3, 0.22);
      const at = (j: number) => flow(lin(p4, 0.04 + (0.22 * j) / last, 0.6 + (0.22 * j) / last));
      f.of("lines", () => {
        line(f, plain, fat, wash, flow(lin(p4, 0.34, 0.84)));
        line(f, wired.map((q, i) => { const u = at(i), v = at(i + 1); return q.map((z, k) => lerp(way[i][k], z, k < 4 ? u : v)) as Curve; }), lerp(wideW * 0.6, slim, off), c, 1, smooth(lin(p4, 0.02, 0.14)));
      });
      const seen = smooth(lin(p4, 0.8, 1)), z = tag, y1 = wide ? h * 0.2 : h * 0.12 + s.small * 2, col = w - pad, nums = ["3.425", "3.423"], nw = Math.max(...nums.map((t) => measure(t, z, 600))), titles = ["Gated DeltaNet", "Bilinear"], tw = Math.max(...titles.map((t) => measure(t, z, 600, true))), key = z * 1.5, left = Math.max(pad, col - nw - z * 0.9 - tw - z * 0.6 - key);
      names = titles.map((t, i) => {
        const y = y1 + i * z * 1.75; f.cell(left + key / 2, y, key, i ? slim : fat, i ? c : wash, { r: fat / 2, a: seen });
        f.word(`t${i}`, t, left + key + z * 0.6, y, { size: z, weight: 600, display: true, align: -1, tone: "ink", a: seen }); f.word(`v${i}`, nums[i], col, y, { size: z, weight: 600, align: 1, tone: i ? "ink" : "ink2", a: seen }); return { id: i ? "wired" : "plain", x: (left + col) / 2, y, w: col - left + z * 0.6, h: z * 1.7 };
      });
      f.word("axis", "Loss on held-out text", col, y1 - z * 1.7, { size: s.small, align: 1, tone: "ink2", a: seen }); f.word("axis-x", "Training", w - pad, h - s.small * 0.7, { size: s.small, align: 1, tone: "ink2", a: seen });
    }

    // What answers.
    const side = Math.max(d * 1.1, 32), box = Math.max(u * 0.95, 24);
    if (s.step < 4) {
      FOUR.forEach((a) => FOUR.forEach((b) => { const p = crossing(L, a, b), hero = s.step === 3 && a === Q && b === K; f.part({ id: `m${a}${b}`, x: p.x, y: p.y, w: box, h: box, round: box / 2, name: `Weight ${minus(M[a][b])}`, note: hero ? `Press to ${st.whole ? "ablate" : "restore"} it.` : `From the ${NTH[b]} slot to the ${NTH[a]} Q neuron.`, ...(hero ? { on: !!st.whole, press: () => { st.whole = !st.whole; } } : {}) }); }));
      FOUR.forEach((i) => {
        const B = chip(i); f.part({ id: `s${i}`, x: B.x, y: B.y, w: Math.max(B.w, 30), h: Math.max(B.h, 30), round: 10, name: s.step > 1 && i === K ? "This slot holds G" : `The ${NTH[i]} slot`, note: s.step > 1 && i === K ? "Its K neuron fires after a B. The slot stores the letter that followed." : "Its K neuron ▲ decides when it is written." });
        f.part({ id: `k${i}`, ...kAt(L, i), w: side, h: side * 0.8, round: 10, name: `The ${NTH[i]} K neuron`, note: s.step > 1 && i === K ? "It fires after a B." : "It writes to its own slot.", to: "k-and-q-neurons" });
        f.part({ id: `q${i}`, ...qAt(L, i), w: side, h: side, round: 10, name: s.step < 2 ? `What the ${NTH[i]} Q neuron reads` : `The ${NTH[i]} Q neuron`, ...(s.step < 2 ? { on: pick === i, press: () => { st.pick = st.pick === i && s.step ? -1 : i; } } : { note: i === Q ? "Activation 0.99 on B and at most 0.2 on the other letters." : "It does not fire on B.", to: "k-and-q-neurons" }) });
      });
    }
    if (s.step === 2 || s.step === 3) {
      LETTERS.forEach((t, i) => f.part({ id: `l${i}`, ...letters[i], round: size * 0.5, name: i === ASKS && s.step === 2 ? "Replay the read" : `“${t}”`, note: i === FROM ? "This letter followed the first B." : i === ASKS ? "The task is to predict the letter that followed the previous B." : undefined, ...(i === ASKS && s.step === 2 ? { press: () => { st.turn = turn + 1; st.read = 0; } } : {}) }));
      f.part({ id: "answer", ...answer, round: size * 0.5, name: wrong > 0.5 ? "“D”" : "“G”", note: wrong > 0.5 ? "A wrong answer. The previous B was followed by G." : "The letter that followed the previous B." });
    }
    if (s.step === 3) AFTER.forEach(({ t }, i) => f.part({ id: `after${i}`, ...places[i], round: tag * 0.5, name: `After ${t}`, note: i ? "100% correct with and without the weight." : "100% correct with the weight and 3% without it." }));
    if (s.step === 4) {
      f.part({ id: "lines", x: w / 2, y: h / 2, w, h, round: 12, name: "Training curves", note: "One training run each on the same 1.2 billion tokens. Lower is better.", to: "linear-attention" });
      for (const r of names) f.part({ ...r, round: 12, ...(r.id === "plain" ? { name: "Gated DeltaNet", note: "About 86 million weights. Final loss on held-out text: 3.425.", to: "linear-attention" } : { name: "Bilinear Gated DeltaNet", note: "About 86 million weights. Final loss on held-out text: 3.423." }) });
    }
  },
} satisfies Scene;
