import { WORDS } from "../../data/sentence";
import { blend } from "../../engine/colour";
import { chips, label, train, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { above, along, AND, BAND, band, BEFORE, below, between, blurred, D, HERO, LEFT, lights, named, NOTE, pane, reads, run, SLEEPS, slots, stand, TAKEN, thick, wireOf, writes } from "./memory";

// Plain attention keeps 1,024 numbers for a word (its key and its value), and a linear layer 262,144 in all: as much as 256 words.
/** The slots two words write to, and what each of the two leaves there: a sketch. */
const SHARED = BAND.map((_, j) => BEFORE.map((_, i) => i).filter((i) => LEFT[i][j] > 0)), PAIRS = SHARED.map((w, j) => (w.length > 1 ? j : -1)).filter((j) => j >= 0), OTHER = [0.52, 0.94, 0.8, 0.66, 0.42, 0.6];
const said = (i: number) => `“${BEFORE[i]}”`, NAMES = ["Plain attention", "Linear attention"];

/** The pile of plain attention and the memory side by side, both to one scale, after `many` words. A block of the pile is as large as the memory (256 words). It doubles to the side, then upwards, and so on, so that no block ever changes its place. */
function pileOf(F: { w: number; h: number }, many: number, w: number, h: number, names: number[]) {
  const m = Math.max(1, many / 256), k = Math.floor(Math.log2(m) + 1e-9), more = m - 2 ** k, side = k % 2 === 0, c = 2 ** Math.ceil(k / 2), r = 2 ** Math.floor(k / 2), gap = Math.min(clamp(w * 0.06, 16, 90), Math.max(10, w - names[0] - names[1]));
  const wider = (n: number, each: number) => n + Math.min(n, more / each + Math.min(1, more * 2)), cols = side ? wider(c, r) : c, rows = side ? r : wider(r, c); // room is made before a block comes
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
  secs: [0, 2.8, 2.6, 3.2],
  controls: [{ kind: "slider", id: "words", label: "Tokens", from: 2, until: 2, min: 3, max: 18, step: 1, value: 12, show: (v) => thousands(2 ** v) }],
  draw(f, s) {
    const C = s.C, c = C.ramp(D), grey = blend(C.rest, C.ink3, 0.12), st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3);
    const even = flow(lin(p1, 0, 0.3)), apart = p2 * (1 - lin(p3, 0, 0.45)), share = flow(lin(p3, 0.38, 0.62)), move = flow(lin(apart, 0.06, 0.38)), drop = flow(lin(apart, 0.2, 0.48)), grow = lin(apart, 0.36, 1), strings = 1 - smooth(lin(p2, 0, 0.09));
    const pick = st.slot ?? PAIRS[0], first = run(s, "first", 2.4);

    // One slot stands out; it goes back into its row when all words write; and a shared one comes forward.
    const S = between(between(stand(s, { reads: true, focus: true }), stand(s, { reads: true }), even), stand(s, { focus: true, open: true }), smooth(lin(p3, 0.05, 0.4)));
    const near = BAND.map((_, i) => (i === HERO ? 1 - even : 0) + s.to(`pick${i}`, i === pick ? 1 : 0, 0.45) * share), sum = Math.max(1, near.reduce((a, b) => a + b, 0)), B = band(s, S, near.map((v) => v / sum), share);
    const size = S.size, h = size * 1.95, foot = below(s, S);
    // “sleeps” stands over its slot, and the other words come down beside it.
    const come = BEFORE.map((_, i) => (i === SLEEPS ? 1 : flow(lin(p1, 0.14 + i * 0.05, 0.4 + i * 0.05)))), seats = above(s, S).map((q, i): Rect => ({ ...q, y: S.top - (1 - come[i]) * h * 0.8 }));

    // Who writes where, and how far it has got.
    const wrote = BEFORE.map((_, i) => smooth(lin(p1, 0.34 + i * 0.07, 0.56 + i * 0.07))), here = BEFORE.map((_, i) => smooth(lin(p1, 0.5 + i * 0.07, 0.6 + i * 0.07))), sent = smooth(lin(first, 0.04, 0.4)), lands = smooth(lin(first, 0.34, 0.46));
    const down = smooth(lin(first, 0.52, 0.8)), got = smooth(lin(first, 0.84, 1)), too = smooth(lin(p1, 0.84, 1));
    const word = s.step === 1 ? (s.near.match(/^w(\d)$/)?.[1] ?? st.who ?? "") : "", place = s.step === 1 && s.near.startsWith("slot") ? Number(s.near.slice(4)) : -1, some = word !== "" || place >= 0;
    const quiet = (i: number, j: number) => s.to(`q${i}-${j}`, some && !(place >= 0 ? place === j : Number(word) === i) ? 1 : 0, 0.22);
    const both = SHARED[pick], only = s.step === 3 ? (s.near.match(/^w(\d)$/)?.[1] ?? st.only ?? "") : "", mine = BEFORE.map((_, i) => s.to(`mine${i}`, both.includes(i) ? 1 : 0, 0.35)), there = both.map((i) => s.to(`only${i}`, only === "" || Number(only) === i || !both.includes(Number(only)) ? 1 : 0, 0.3));
    // The first note is clear, until the second one comes into the same slot.
    const goes = (k: number) => smooth(lin(p3, 0.54 + k * 0.18, 0.7 + k * 0.18)), comes = (k: number) => smooth(lin(p3, 0.68 + k * 0.18, 0.8 + k * 0.18)), wide = smooth(lin(near[pick], 0.7, 1));

    // The pile: each word becomes one small block of it, 256 of them as large as the memory.
    const text = fitting([s.big, s.small], (z) => NAMES.reduce((a, t) => a + measure(t, z, 600, true), 24) <= s.w), names = NAMES.map((t) => measure(t, text, 600, true) + 4), deep = s.h - text * 1.9, side = Math.min(deep, Math.max(deep * 0.5, s.w * 0.94 - names[1])), floor = deep - Math.max(0, deep - (s.w - names[1])) * 0.42, F = { w: side, h: side };
    const many = 2 ** lerp(3, s.to("words", st.words, 0.9), flow(grow)), P = pileOf(F, many, s.w, floor, names), { bw, bh } = P, x0 = P.x, block = { x: P.at + bw / 2, y: floor - bh / 2 };

    if (s.step === 2) along(s, "words", Math.round(Math.log2(many)), p2 < 1);

    f.of("memory", () => {
      const u = { x: lerp(B.x, block.x, move), y: lerp(B.y, block.y, move), w: lerp(B.w, bw, move), h: lerp(B.h, bh, move) }, zx = u.w / B.w, z = Math.min(zx, u.h / B.h);
      pane(f, { ...u, round: lerp(B.round, clamp(bw * 0.08, 2, 14), move) }, C.wash, smooth(move * 3 - 1));
      const G = { ...B, seats: B.seats.map((q) => ({ ...q, x: u.x + (q.x - B.x) * zx, y: u.y, d: lerp(q.d * z, Math.min((B.seats[1].x - B.seats[0].x) * zx * 0.86, u.h * 0.5), move), off: q.off * z, open: q.open * z })) };
      const held = (j: number) => Math.min(1, LEFT.reduce((a, l, i) => a + lights(l[j]) * (i === SLEEPS && j === HERO ? lands : here[i]) * (place < 0 && word !== "" ? 1 - 0.75 * quiet(i, j) : 1), 0));
      slots(f, s, G, (j) => lerp(lerp(held(j), j === HERO ? lands : 0, 1 - even), smooth(lin(near[j], 0.4, 0.9)) * (j === pick ? comes(0) : 1), share), (j) => (TAKEN[j] ? (j === HERO ? smooth(lin(first, 0.5, 0.6)) : TAKEN[j] * too * smooth(even)) : 0) * (1 - share), () => 1);
    });
    if (wide > 0) { const q = B.seats[pick]; f.of("memory", () => blurred(f, s, q.x, q.y, q.wide * 0.94, q.wide * 0.44, both.map((_, k) => (k ? OTHER : NOTE)), there.map((v, k) => v * comes(k)), wide)); }

    // The strings lie under what they join.
    if (strings > 0) {
      BEFORE.forEach((_, i) => LEFT[i].forEach((v, j) => { if (v) wireOf(f, writes(seats[i], B.seats[j]), thick(s, v * 2), blend(c, grey, quiet(i, j)), { t0: 1 - strings, t1: i === SLEEPS && j === HERO ? sent : wrote[i], a: lerp(1, 0.6 + 0.4 * lights(v), even) }); }));
      TAKEN.forEach((v, j) => { if (v) wireOf(f, reads(B.seats[j], foot), thick(s, v * 0.6), blend(c, grey, quiet(AND, j)), { t0: 1 - strings, t1: j === HERO ? down : too }); });
      if (first > 0.5 && first < 0.98 && even === 0) train(f, s, reads(B.seats[HERO], foot), lerp(-0.1, 1.1, lin(first, 0.54, 0.94)), NOTE, { n: 6, size: clamp(size * 0.5, 9, 18), depth: D, long: clamp((size * 0.46) / (S.foot - S.mid - S.d * 0.5), 0.05, 0.2) });
    }
    if (share > 0) both.forEach((i, k) => wireOf(f, writes(seats[i], B.seats[pick]), thick(s, 0.4), blend(c, grey, 1 - there[k]), { t1: goes(k) }));

    // The words.
    const lit = (i: number) => lerp(i === AND ? got : i === SLEEPS ? lerp(1, 0, even) : 0, mine[i] ?? 0, share), a = (i: number) => (i === AND ? 1 - smooth(lin(p3, 0, 0.12)) : come[i]) * lerp(1, lerp(0.4, 1, mine[i] ?? 0), share);
    const writing = (i: number) => smooth(lin(p1, 0.28 + i * 0.07, 0.36 + i * 0.07)) * (1 - smooth(lin(p1, 0.54 + i * 0.07, 0.66 + i * 0.07)));
    const chosen = (i: number) => s.to(`on${i}`, word === String(i) ? 1 : 0, 0.22);
    const at = (i: number) => (i === AND ? foot : seats[i]);
    // The memory goes to its side first, so that no word passes over it.
    if (drop === 0) chips(f, s, WORDS.slice(0, AND + 1), Array.from({ length: AND + 1 }, (_, i) => at(i)), { size, depth: () => D, lit: (i) => Math.max(lit(i), i < AND && share === 0 ? writing(i) : 0, chosen(i)), a });
    else f.of("plain", () => {
      // A dot for every word, 256 of them on a pane as large as the memory. Where they would be smaller than can be seen, or too many to draw one by one, the pane takes their color.
      const px = bw / 16, py = bh / 16, dots = smooth(lin(px, 1.7, 2.8)) * (1 - smooth(lin(many, 9000, 15000))), dot = Math.min(px, py) * 0.6, gap = Math.min(6, bw * 0.05), kept = C.lit(D, 0.62), panes = Math.ceil(many / 256);
      for (let k = 0; k < panes; k += 1) {
        const [right, up] = seat(k), n = clamp(many - k * 256, 0, 256), X = x0 + right * bw, Y = floor - up * bh, there = smooth(n / 24) * smooth(drop * 2 - 1);
        f.cell(X + bw / 2, Y - bh / 2, bw - gap, bh - gap, blend(C.wash, kept, (1 - dots) * 0.3 * (n / 256)), { r: clamp(bw * 0.08, 0, 14), a: there });
        if (dots > 0) for (let i = k ? 0 : AND + 1; i < n; i += 1) f.cell(X + gap / 2 + ((i % 16) + 0.5) * ((bw - gap) / 16), Y - gap / 2 - (Math.floor(i / 16) + 0.5) * ((bh - gap) / 16), dot, dot, kept, { r: dot / 2, a: dots * clamp(n - i) * smooth(drop * 4 - 2) });
      }
      // The words themselves are the first of them.
      for (let i = 0; i <= AND; i += 1) {
        const m = between(at(i), { x: x0 + gap / 2 + (i + 0.5) * ((bw - gap) / 16), y: floor - gap / 2 - 0.5 * ((bh - gap) / 16), w: dot, h: dot }, drop), out = i === AND ? 1 - p3 : 1;
        f.cell(m.x, m.y, m.w, m.h, blend(blend(C.wash2, c, lit(i)), kept, drop), { r: lerp(size * 0.5, dot / 2, drop), a: lerp(a(i), dots, drop) * (p3 > 0 ? smooth(out) : 1), id: `w${i}` });
        f.word(`w${i}`, WORDS[i].trim(), m.x, m.y, { size, weight: 500, tone: lit(i) > 0.5 ? "paper" : "ink", a: a(i) * (1 - smooth(drop * 4)) });
      }
    });
    if (move > 0) {
      const show = smooth(lin(apart, 0.34, 0.5)), y = floor + text * 1.05, x1 = lerp(x0 + names[0] + P.gap, block.x - bw / 2, smooth(move * 2 - 1));
      label(f, "t-plain", NAMES[0], x0, y, s, { strong: true, align: -1, a: show, size: text }); label(f, "t-linear", NAMES[1], x1, y, s, { strong: true, align: -1, a: show, size: text });
    }
    const name = (1 - smooth(p1 * 5)) * (s.still ? 1 : smooth(s.t * 2 - 0.6)); named(f, s, B, name);

    // What answers.
    const round = size * 0.5, memory = (name: string, note: string) => f.part({ id: "memory", x: B.x, y: B.y, w: B.w, h: B.h, round: B.round, name, note, to: "gated-deltanet" });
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
      const high = many < 256 ? (bh * Math.ceil(many / 16)) / 16 : P.rows * bh, wide = many < 16 ? (bw * many) / 16 : P.cols * bw;
      f.part({ id: "plain", x: x0 + wide / 2, y: floor - high / 2, w: wide, h: high, name: "Softmax attention", note: "It stores 1,024 numbers per token in each of the 6 layers of Qwen3.5-2B that use softmax attention.", to: "attention" });
      f.part({ id: "memory", x: block.x, y: block.y, w: bw, h: bh, round: clamp(bw * 0.08, 2, 14), name: "Linear attention", note: "It stores 262,144 numbers per layer at any text length. Softmax attention reaches that size at 256 tokens.", to: "gated-deltanet" });
    }
    if (s.step === 3) {
      memory("The memory", "Gated DeltaNet reduces this interference by correcting a slot when writing to it and decaying old values.");
      for (const j of PAIRS) { const q = B.seats[j]; f.part({ id: `slot${j}`, x: q.x, y: q.y, w: Math.max(q.d, 36), h: Math.max(q.d + q.open, 40), round: 12, name: `${SHARED[j].map(said).join(" and ")} share this slot`, on: j === pick, press: () => { st.slot = j; st.only = ""; } }); }
      both.forEach((i) => f.part({ id: `w${i}`, ...seats[i], round, name: `Show only the value from “${BEFORE[i]}”`, on: st.only === String(i), press: () => { st.only = st.only === String(i) ? "" : String(i); } }));
    }
  },
} satisfies Scene;
