import { WORDS } from "../../data/sentence";
import { blend, type RGB } from "../../engine/colour";
import { chips, label, on as along2, strip, train, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { above, along, AND, BAND, band, BEFORE, below, between, D, HERO, LEFT, lights, named, NOTE, reads, run, SLEEPS, slots, stand, TAKEN, thick, wireOf, writes, type Curve } from "./memory";

/** The slots two words write to. */
const SHARED = BAND.map((_, j) => BEFORE.map((_, i) => i).filter((i) => LEFT[i][j] > 0)), PAIRS = SHARED.map((w, j) => (w.length > 1 ? j : -1)).filter((j) => j >= 0);
/** What each word writes there: sketches, six numbers of 128. */
const VALUE = [[0.4, 0.8, 0.2, 0.9, 0.1, 0.6], [0.7, 0.1, 0.9, 0.3, 0.8, 0.2], [0.95, 0.12, 0.8, 0.05, 0.62, 0.2], [0.1, 0.85, 0.25, 0.95, 0.5, 0.7], [0.8, 0.3, 0.05, 0.4, 0.95, 0.15]], CELLS = 6;
// Softmax attention keeps 1,024 numbers for a word (its key and its value), and a linear layer 262,144 in all: as much as 256 words.
const NAMES = ["Softmax attention", "Linear attention"], KEPT = 262144, EACH = 1024;
const said = (i: number) => `“${BEFORE[i]}”`, amount = (n: number) => `${n < 1e6 ? thousands(n) : `${n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} million`} numbers`;
/** The layers from the outside in, layer 17 last: it lies on top. */
const LAYERS = Array.from({ length: 24 }, (_, l) => l).sort((a, b) => Math.abs(b - 17) - Math.abs(a - 17)), LAST = BEFORE.length - 1;

/** The pile of softmax attention and the memory side by side, both to one scale, after `many` words. A block of the pile is as large as the memory (256 words). It doubles to the side, then upwards, and so on, so that no block ever changes its place. `ready`: how often it can double before it needs more room, so that the picture zooms ahead of the blocks and without a stop. */
function pileOf(F: { w: number; h: number }, many: number, ready: number, w: number, h: number, names: number[]) {
  const m = Math.max(1, many / 256), k = Math.floor(Math.log2(m) + 1e-9), more = m - 2 ** k, side = k % 2 === 0, c = 2 ** Math.ceil(k / 2), r = 2 ** Math.floor(k / 2), gap = Math.min(clamp(w * 0.06, 16, 90), Math.max(10, w - names[0] - names[1]));
  const wider = (n: number, each: number) => n + Math.min(n, more / each + Math.min(1, more * 2)), at = Math.floor(ready), part = ready - at, room = (odd: number) => 2 ** lerp(Math.floor((at + odd) / 2), Math.floor((at + odd + 1) / 2), part), cols = Math.max(room(1), side ? wider(c, r) : c), rows = Math.max(room(0), side ? r : wider(r, c));
  const z = Math.min((w - gap) / (F.w * (cols + 1)), (w - gap - names[1]) / (F.w * cols), h / (F.h * rows), 0.8), left = Math.max(F.w * z * cols, names[0]), x = (w - left - gap - Math.max(F.w * z, names[1])) / 2;
  return { bw: F.w * z, bh: F.h * z, x, at: x + left + gap, gap, cols, rows };
}
/** Where the pile's i-th block stands: how many to the right, how many up. */
function seat(i: number): [number, number] {
  if (!i) return [0, 0];
  const k = Math.floor(Math.log2(i)), n = i - 2 ** k, c = 2 ** Math.ceil(k / 2), r = 2 ** Math.floor(k / 2);
  return k % 2 === 0 ? [c + Math.floor(n / r), n % r] : [n % c, r + Math.floor(n / c)];
}

export default {
  secs: [0, 2.8, 2.9, 3.4, 3, 2.4, 1.8],
  controls: [
    { kind: "slider", id: "words", label: "Tokens", from: 2, until: 2, min: 3, max: 18, step: 1, value: 12, show: (v) => thousands(2 ** v) },
    { kind: "slider", id: "gate", label: "Kept at each token", from: 5, until: 5, min: 0, max: 1, step: 0.05, value: 0.65, show: (v) => `${Math.round(v * 100)}%` },
  ],
  draw(f, s) {
    const C = s.C, c = C.ramp(D), pale = blend(C.paper, c, 0.42), grey = blend(C.rest, C.ink3, 0.12), st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), p5 = s.p(5), whole = s.p(6);
    const even = flow(lin(p1, 0, 0.3)), back = lin(p3, 0, 0.45), apart = p2 * (1 - (back < 0.5 ? back * 1.2 : lerp(0.6, 1, back * 2 - 1))), share = flow(lin(p3, 0.38, 0.62)), move = flow(lin(apart, 0.06, 0.38)), slide = flow(lin(apart, 0.03, 0.34)), drop = flow(lin(apart, 0.22, 0.5)), grow = lin(apart, 0.36, 1), strings = 1 - smooth(lin(p2, 0, 0.09));
    const out = flow(lin(p5, 0, 0.3)), gone = smooth(lin(whole, 0, 0.22)), pick = st.slot ?? PAIRS[0], first = run(s, "first", 2.4);

    // One slot stands out; it goes back into its row when all words write; then a shared one comes forward, and goes back too.
    const S = between(between(between(stand(s, { reads: true, focus: true }), stand(s, { reads: true }), even), stand(s, { focus: true, open: true }), smooth(lin(p3, 0.05, 0.4))), stand(s), out);
    const near = BAND.map((_, i) => ((i === HERO ? 1 - even : 0) + s.to(`pick${i}`, i === pick ? 1 : 0, 0.45) * share) * (1 - out)), sum = Math.max(1, near.reduce((a, b) => a + b, 0)), B = band(s, S, near.map((v) => v / sum), share * (1 - out) * 0.62);
    const size = S.size, h = size * 1.95, foot = below(s, S);
    // “sleeps” stands over its slot, and the other words come down beside it.
    const come = BEFORE.map((_, i) => (i === SLEEPS ? 1 : flow(lin(p1, 0.14 + i * 0.05, 0.4 + i * 0.05)))), seats = above(s, S).map((q, i): Rect => ({ ...q, y: S.top - (1 - come[i]) * h * 0.4 - gone * h * 0.4 }));

    // Who writes where, and how far it has got.
    const wrote = BEFORE.map((_, i) => smooth(lin(p1, 0.34 + i * 0.07, 0.56 + i * 0.07))), here = BEFORE.map((_, i) => smooth(lin(p1, 0.5 + i * 0.07, 0.6 + i * 0.07))), sent = smooth(lin(first, 0.04, 0.4)), lands = smooth(lin(first, 0.34, 0.46));
    const down = smooth(lin(first, 0.52, 0.8)), got = smooth(lin(first, 0.84, 1)), too = smooth(lin(p1, 0.84, 1));
    const word = s.step === 1 ? (s.near.match(/^w(\d)$/)?.[1] ?? st.who ?? "") : "", place = s.step === 1 && s.near.startsWith("slot") ? Number(s.near.slice(4)) : -1, some = word !== "" || place >= 0;
    const quiet = (i: number, j: number) => s.to(`q${i}-${j}`, some && !(place >= 0 ? place === j : Number(word) === i) ? 1 : 0, 0.22);

    // Two words and one slot. Added up, their values can no longer be told apart. With the delta rule the second word first reads
    // what is there and writes only the difference, so its own value is what stands there afterwards.
    const both = SHARED[pick], only = s.step === 3 ? (s.near.match(/^w(\d)$/)?.[1] ?? st.only ?? "") : "", mine = BEFORE.map((_, i) => s.to(`mine${i}`, both.includes(i) ? 1 : 0, 0.35)), there = both.map((i) => s.to(`only${i}`, only === "" || Number(only) === i || !both.includes(Number(only)) ? 1 : 0, 0.3));
    const goes = (k: number) => smooth(lin(p3, 0.62 + k * 0.14, 0.76 + k * 0.14)), comes = (k: number) => smooth(lin(p3, 0.74 + k * 0.14, 0.84 + k * 0.14)), wide = smooth(lin(near[pick], 0.7, 1));
    const go = Math.min(p4, st.turn ? run(s, "delta", 3) : 1), clears = smooth(lin(go, 0, 0.16)), tells = lin(go, 0.2, 0.46), sends = lin(go, 0.5, 0.8), over = smooth(lin(go, 0.72, 0.96));

    // The words write one after the other, and with each new one the gate lets go of a part of all that was there.
    const goal = st.last ?? LAST; if (s.still || s.step !== 5) st.pos = goal; else st.pos ??= goal;
    if (st.pos !== goal) { const e = goal - st.pos; st.pos = Math.abs(e) < s.dt * 4 ? goal : st.pos + Math.sign(e) * s.dt * 4; s.moving = true; }
    const pos = Math.min(lerp(-1, LAST, lin(p5, 0.3, 0.96)), st.pos), keep = s.to("keep", st.gate, 0.18), after = (i: number) => keep ** Math.max(0, pos - i), left = (i: number) => smooth(lin(pos, i - 1, i - 0.55)) * after(i), landed = (i: number) => smooth(lin(pos, i - 0.35, i)) * after(i);

    // The pile: 256 words of it are as large as the memory.
    const text = fitting([s.big, s.small], (z) => NAMES.reduce((a, t) => a + measure(t, z, 600, true), 24) <= s.w), many = 2 ** lerp(3, s.to("words", st.words, 0.9), smooth(grow)), fits = Math.max(0, st.words - 8), ready = (st.room = s.to("room", fits, fits > (st.room ?? 0) ? 0.5 : 1.3)) * smooth(grow / 0.7), stored = [Math.round(many) * EACH, KEPT], names = NAMES.map((t, i) => Math.max(measure(t, text, 600, true), measure(amount(i ? KEPT : 268435456), s.small)) + 4), under = text * 1.7 + s.small * 1.5, deep = s.h - under, side = Math.min(deep, Math.max(deep * 0.5, s.w * 0.94 - names[1])), floor = deep - Math.max(0, deep - (s.w - names[1])) * 0.42, F = { w: side, h: side };
    const P = pileOf(F, many, ready, s.w, floor, names), { bw, bh } = P, x0 = P.x, seam = Math.min(6, bw * 0.05), corner = clamp(bw * 0.07, 0, 14), block = { x: P.at + bw / 2, y: floor - bh / 2 };
    if (s.step === 2) along(s, "words", Math.round(Math.log2(many)), p2 < 1);

    // Zooming out: the memory becomes a part of its layer, and the other layers come in on both sides.
    const flat = s.wide, foothold = s.big * 1.8, high = (s.h - foothold) * (flat ? 0.93 : 1), box: Rect = { x: s.w / 2, y: s.h - foothold - high / 2, w: s.w * (flat ? 0.96 : 1), h: high }, away = flow(lin(whole, 0.08, 0.6));
    const bar = (l: number): Rect => { const all = flat ? box.w : box.h, each = all / 25.6, u = (l + 0.5 + Math.floor(l / 4) * 0.32) * each - all / 2, t = each * 0.96; return flat ? { x: box.x + u, y: box.y, w: t, h: box.h } : { x: box.x, y: box.y + u, w: box.w, h: t }; };
    // Its slots stand on a thin strip, which grows into the block and gets its color on the way.
    const thin = B.seats[0].d * 2.3, home = bar(17), M: Rect = whole > 0 ? { x: lerp(B.x, home.x, away), y: lerp(B.y, home.y, away), w: lerp(B.w, home.w, away), h: lerp(B.h, home.h, away) } : { x: lerp(B.x, block.x, move), y: lerp(B.y, block.y, move), w: lerp(B.w, bw - seam, move), h: lerp(thin, bh - seam, smooth(lin(move, 0.12, 1))) };

    f.of("memory", () => {
      const zx = M.w / B.w, z = Math.min(zx, M.h / (whole > 0 ? B.h : thin), 1), solid = smooth(lin(move, 0, 0.3)), faint = (1 - smooth(lin(move, 0.3, 0.62))) * (1 - gone);
      if (solid > 0) f.under(() => f.cell(M.x, M.y, M.w, M.h, blend(C.lit(D, 0.14), c, smooth(lin(move, 0.16, 0.8))), { r: Math.min(lerp(thin * 0.36, corner, move), M.h / 2), a: solid, id: "memory" }));
      const held = (j: number) => Math.min(1, LEFT.reduce((a, l, i) => a + lights(l[j]) * (i === SLEEPS && j === HERO ? lands : here[i]) * (place < 0 && word !== "" ? 1 - 0.75 * quiet(i, j) : 1), 0));
      const key = (j: number) => lerp(lerp(lerp(held(j), j === HERO ? lands : 0, 1 - even), smooth(lin(near[j], 0.4, 0.9)) * (j === pick ? comes(0) : 1), share), Math.min(1, LEFT.reduce((a, l, i) => Math.max(a, lights(l[j]) * landed(i)), 0)), out);
      if (faint > 0) slots(f, s, { ...B, seats: B.seats.map((q) => ({ ...q, x: M.x + (q.x - B.x) * zx, y: M.y, d: q.d * z, off: q.off * z, open: q.open * z })) }, key, (j) => (TAKEN[j] ? (j === HERO ? smooth(lin(first, 0.5, 0.6)) : TAKEN[j] * too * smooth(even)) : 0) * (1 - share), () => faint);
    });

    // The strings lie under what they join.
    if (strings > 0) {
      BEFORE.forEach((_, i) => LEFT[i].forEach((v, j) => { if (v) wireOf(f, writes(seats[i], B.seats[j]), thick(s, v * 2), blend(c, grey, quiet(i, j)), { t0: 1 - strings, t1: i === SLEEPS && j === HERO ? sent : wrote[i], a: lerp(1, 0.6 + 0.4 * lights(v), even) }); }));
      TAKEN.forEach((v, j) => { if (v) wireOf(f, reads(B.seats[j], foot), thick(s, v * 0.6), blend(c, grey, quiet(AND, j)), { t0: 1 - strings, t1: j === HERO ? down : too }); });
      if (first > 0.5 && first < 0.98 && even === 0) train(f, s, reads(B.seats[HERO], foot), lerp(-0.1, 1.1, lin(first, 0.54, 0.94)), NOTE, { n: 6, size: clamp(size * 0.5, 9, 18), depth: D, long: clamp((size * 0.46) / (S.foot - S.mid - S.d * 0.5), 0.05, 0.2) });
    }
    // What the two words write hangs under them, a strip of cells each, and what the slot holds stands between its halves.
    const q = B.seats[pick], tall = clamp(size * 0.46, 9, 17), sheds = 1 - smooth(lin(p5, 0, 0.14));
    if (share > 0 && sheds > 0) {
      const hang = both.map((_, k) => smooth(lin(p3, 0.46 + k * 0.1, 0.62 + k * 0.1)) * sheds), tags = both.map((i, k): Rect => ({ ...seats[i], h: h + 2 * (tall * 1.55) * hang[k] })), old = p4 > 0 ? over : 0, way: Curve = writes(tags[1], q);
      f.under(() => both.forEach((i, k) => strip(f, s, VALUE[i], seats[i].x, seats[i].y + h / 2 + tall * lerp(-0.6, 1, hang[k]), Math.max(seats[i].w * 0.94, size * 1.9), tall, { depth: D, top: 1, a: hang[k] * (k ? 1 : 1 - 0.5 * old), key: `value${i}` })));
      both.forEach((_, k) => wireOf(f, writes(tags[k], q), thick(s, 0.4), blend(c, grey, Math.max(1 - there[k], k ? 0 : old)), { t0: 1 - sheds, t1: goes(k) }));
      const A = VALUE[both[0]], N = VALUE[both[1]], w0 = comes(0) * there[0], w1 = comes(1) * there[1], deepness = Math.max(1, (w0 + w1) * 0.75);
      const now = A.map((v, i) => lerp(lerp((w0 * v + w1 * N[i]) / deepness, v, clears), N[i], smooth(lin(go, 0.7 + i * 0.03, 0.8 + i * 0.03)))), W = q.wide * 0.94;
      strip(f, s, now, q.x, q.y, W, Math.min((W / CELLS) * 1.1, Math.max(4, q.open * 0.8)), { depth: D, top: 1, a: wide * (1 - smooth(lin(out, 0, 0.4))), key: "said" });
      // What is read comes up its string; the difference goes back down, slate where the number falls.
      const cars = (t: number, tint: (i: number) => RGB) => { const each = clamp(size * 0.42, 8, 16), len = Math.max(1, q.y - tags[1].y - tags[1].h / 2 - q.d); for (let i = 0; i < CELLS; i += 1) { const u = t + ((i - (CELLS - 1) / 2) * each * 1.12) / len; if (u <= 0 || u >= 1) continue; const p = along2(way, u), e = Math.min(1, u * 9, (1 - u) * 9); f.cell(p.x, p.y, each * 0.86 * e, each * 1.15 * e, tint(i), { rot: p.turn, r: each * 0.2 }); } };
      if (p4 > 0 && tells > 0 && tells < 1) cars(lerp(1.25, -0.25, tells), (i) => C.lit(D, 0.2 + 0.8 * A[CELLS - 1 - i]));
      if (p4 > 0 && sends > 0 && sends < 1) cars(lerp(-0.25, 1.25, sends), (i) => { const v = N[i] - A[i]; return v < 0 ? blend(C.rest, C.no, 0.3 - v) : C.lit(D, 0.2 + 0.8 * v); });
    }
    // What each word wrote, as bright as it still is.
    if (p5 > 0) BEFORE.forEach((_, i) => LEFT[i].forEach((v, j) => { if (v) wireOf(f, writes(seats[i], B.seats[j]), thick(s, v * 2), blend(blend(C.rest, C.ink3, 0.3), c, left(i)), { t0: smooth(lin(whole, 0, 0.16)), t1: smooth(lin(pos, i - 0.85, i - 0.1)), a: lerp(0.5, 1, left(i)) }); }));

    // The words.
    const stale = (i: number) => (i === both[0] && p4 > 0 ? over : 0), lit = (i: number) => (i === AND ? got * (1 - share) : lerp(lerp(i === SLEEPS ? 1 - even : 0, (mine[i] ?? 0) * (1 - 0.72 * stale(i)), share), left(i), out));
    const a = (i: number) => (i === AND ? 1 - smooth(lin(p3, 0, 0.12)) : come[i] * lerp(lerp(1, lerp(0.4, 1, mine[i] ?? 0), share), 1 - 0.5 * clamp(i - pos) * smooth(lin(out, 0.5, 1)), out)) * (1 - gone);
    const writing = (i: number) => smooth(lin(p1, 0.28 + i * 0.07, 0.36 + i * 0.07)) * (1 - smooth(lin(p1, 0.54 + i * 0.07, 0.66 + i * 0.07)));
    const chosen = (i: number) => s.to(`on${i}`, word === String(i) ? 1 : 0, 0.22);
    const at = (i: number) => (i === AND ? foot : seats[i]);
    // The words go to their side and the memory to its own before the words come down, so that none passes over it.
    if (slide === 0) { if (gone < 1) chips(f, s, WORDS.slice(0, AND + 1), Array.from({ length: AND + 1 }, (_, i) => at(i)), { size, depth: () => D, lit: (i) => Math.max(lit(i), i < AND && share === 0 ? writing(i) : 0, chosen(i)), a }); }
    else f.of("plain", () => {
      // A block is filled from its foot, 256 words high. The words of the sentence are the first line of the first one.
      const panes = Math.ceil(many / 256), first6 = (AND + 1) / 256;
      for (let k = 0; k < panes; k += 1) {
        const [right, up] = seat(k), n = clamp(many / 256 - k), X = x0 + (right + 0.5) * bw, Y = floor - (up + 0.5) * bh, shown = smooth(drop * 2 - 1);
        f.cell(X, Y, bw - seam, bh - seam, C.wash2, { r: corner, a: shown * smooth(n * 12) });
        f.cell(X, Y, bh - seam, bw - seam, pale, { r: corner, rot: -Math.PI / 2, a: smooth(drop * 5 - 4), cut: (1 - n) * (bh - seam) });
      }
      const line = first6 * (bh - seam) * 1.4;
      for (let i = 0; i <= AND; i += 1) {
        const each = (bw - seam) / (AND + 1), a0 = at(i), m: Rect = { x: lerp(a0.x, x0 + seam / 2 + (i + 0.5) * each, slide), y: lerp(a0.y, floor - seam / 2 - line / 2, drop), w: lerp(a0.w, each, slide), h: lerp(a0.h, line, drop) }, last = 1 - smooth(drop * 5 - 4);
        f.cell(m.x, m.y, m.w, m.h, blend(blend(C.wash2, c, lit(i)), pale, drop), { r: lerp(size * 0.5, 1, drop), a: a(i) * last, id: `w${i}` });
        f.word(`w${i}`, WORDS[i].trim(), m.x, m.y, { size, weight: 500, tone: lit(i) > 0.5 ? "paper" : "ink", a: a(i) * (1 - smooth(Math.max(drop * 4, slide * 3.2 - 0.1))) });
      }
    });
    if (move > 0) {
      const show = smooth(lin(apart, 0.34, 0.5)), y = floor + text * 1.05, x1 = lerp(x0 + names[0] + P.gap, block.x - bw / 2 + seam / 2, smooth(move * 2 - 1));
      [x0 + seam / 2, x1].forEach((x, i) => { label(f, `t-${i}`, NAMES[i], x, y, s, { strong: true, align: -1, a: show, size: text }); label(f, `t-${i}n`, amount(stored[i]), x, y + text * 0.62 + s.small * 0.85, s, { align: -1, a: show }); });
    }
    named(f, s, B, (1 - smooth(p1 * 5)) * (s.still ? 1 : smooth(s.t * 2 - 0.6)));

    // The model's layers, every fourth one of the other kind. The memory turns into the lights of its own layer, and the others open on both sides of it.
    if (whole > 0.08) {
      const t = flow(lin(whole, 0.4, 1)), shown = smooth(lin(whole, 0.8, 1));
      for (const l of LAYERS) {
        const own = l === 17; if (!own && t <= 0) continue;
        const b = bar(l), other = l % 4 === 3, n = s.at(`layer${l}`), r: Rect = own && away < 1 ? M : { ...b, x: lerp(home.x, b.x, t), y: lerp(home.y, b.y, t) };
        const draw = () => f.layer(r.x, r.y, r.w, r.h, other ? blend(C.rest, C.ink3, 0.55 + 0.45 * n) : C.ramp(l / 23), { right: flat, line: 3 + 1.4 * n, a: own ? smooth(lin(whole, 0.12, 0.36)) : smooth(t * 2), bow: Math.min((flat ? b.w : b.h) * 0.75, (flat ? r.h : r.w) * 0.045) });
        if (other) f.of(`layer${l}`, draw); else draw();
      }
      const z = bar(23); label(f, "other", "Gated attention", flat ? z.x + z.w / 2 : z.x - z.w / 2, s.h - s.big * 0.65, s, { strong: true, align: flat ? 1 : -1, a: shown, opens: true });
    }

    // What answers.
    const round = size * 0.5, memory = (name: string, note: string) => f.part({ id: "memory", x: B.x, y: B.y, w: B.w, h: B.h, round: B.round, name, note });
    if (s.step === 0) {
      memory("The memory", "7 of the 128 memory slots of one head in layer 17 of Qwen3.5-2B.");
      const q = B.seats[HERO]; f.part({ id: "slot", x: q.x, y: q.y, w: q.d, h: q.d, round: 12, name: "One slot", note: "A K neuron ▲ writes it and a Q neuron ▼ reads it. 98% of what “and” reads here comes from “sleeps”.", to: "k-and-q-neurons" });
      f.part({ id: "w2", ...seats[SLEEPS], round, name: "Replay the write from “sleeps”", press: () => { st.first = 0; } }); f.part({ id: "w5", ...foot, round, name: "Replay the read from “and”", press: () => { st.first = 0.5; } });
    }
    if (s.step === 1) {
      memory("The memory", "7 of its 128 slots. The tokens also write to others that are not drawn.");
      B.seats.forEach((q, j) => { const who = SHARED[j].map(said); f.part({ id: `slot${j}`, x: q.x, y: q.y, w: Math.max(q.d, 24), h: Math.max(q.d, 40), round: 10, name: `${who.join(" and ")} ${who.length > 1 ? "write" : "writes"} here`, note: TAKEN[j] ? "“and” reads this slot." : "“and” barely reads this slot." }); });
      BEFORE.forEach((w, i) => f.part({ id: `w${i}`, ...seats[i], round, name: `Where “${w}” writes`, on: st.who === String(i), press: () => { st.who = st.who === String(i) ? "" : String(i); } })); f.part({ id: "w5", ...foot, round, name: "What “and” reads", on: st.who === "5", press: () => { st.who = st.who === "5" ? "" : "5"; } });
    }
    if (s.step === 2) {
      f.part({ id: "plain", x: x0 + (P.cols * bw) / 2, y: floor - (P.rows * bh) / 2, w: P.cols * bw, h: P.rows * bh, round: corner, name: NAMES[0], note: "It stores 1,024 numbers per token in each of the 6 layers of Qwen3.5-2B that use softmax attention.", to: "attention" });
      f.part({ id: "memory", x: block.x, y: block.y, w: bw, h: bh, round: corner, name: NAMES[1], note: "It stores 262,144 numbers per layer at any text length. Softmax attention reaches that size at 256 tokens." });
    }
    if (s.step === 3) {
      memory("The memory", "The stored value is the sum of both. The six cells are a sketch.");
      for (const j of PAIRS) { const q = B.seats[j]; f.part({ id: `slot${j}`, x: q.x, y: q.y, w: Math.max(q.d, 36), h: Math.max(q.d + q.open, 40), round: 12, name: `${SHARED[j].map(said).join(" and ")} share this slot`, on: j === pick, press: () => { st.slot = j; st.only = ""; } }); }
      both.forEach((i) => f.part({ id: `w${i}`, ...seats[i], round, name: `Show only the value from “${BEFORE[i]}”`, on: st.only === String(i), press: () => { st.only = st.only === String(i) ? "" : String(i); } }));
    }
    if (s.step === 4) {
      const press = () => { st.turn = (st.turn ?? 0) + 1; st.delta = 0; };
      memory("The memory", "7 of the 128 memory slots of one head in layer 17 of Qwen3.5-2B.");
      f.part({ id: "slot", x: q.x, y: q.y, w: q.wide, h: q.d + q.open, round: 14, name: `The value from ${said(both[1])}`, note: "It replaced the one from before. The six cells are a sketch.", press }); f.part({ id: `w${both[1]}`, ...seats[both[1]], round, name: "Replay the write", press });
    }
    if (s.step === 5) BEFORE.forEach((w, i) => f.part({ id: `w${i}`, ...seats[i], round, name: `Show the memory after “${w}”`, on: i === goal, press: () => { st.last = i; } }));
    if (s.step === 6) {
      f.part({ id: "layers", ...box, round: 8, name: "Gated DeltaNet", note: "Their memory has a fixed size. Kimi K3 uses a related design in 69 of its 93 layers." });
      for (let l = 3; l < 24; l += 4) { const b = bar(l); f.part({ id: `layer${l}`, x: b.x, y: b.y, w: flat ? Math.max(40, b.w) : b.w, h: flat ? b.h : Math.max(40, b.h), round: 8, name: `Layer ${l}: gated attention`, note: "It stores the keys and values of every token and attends over all of them.", to: "gated-attention" }); }
    }
  },
} satisfies Scene;
