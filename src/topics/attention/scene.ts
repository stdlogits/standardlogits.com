import layer from "../../data/layer15.json";
import { WORDS } from "../../data/sentence";
import { blend } from "../../engine/colour";
import type { Curve } from "../../engine/kit";
import { chips, label, pct } from "../../engine/kit";
import { clamp, hash, lerp, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import data from "./data.json";
import { attentionPlan, seatAt } from "./plan";

const D = 15 / 23, K = 17 / 23, FIRES = data.fires as [n: number, act: number, from: number, share: number][];
/** How each head of layer 15 weighs the eight words at “at”. */
const WEIGHTS = layer.attn.map((h) => h[7]);
/** The two that are told by name, and how hard they fire with another word in the place of “day” (measured). */
const LETTER = 1208, OPPOSITE = 1230, NAMES: Record<number, string> = { [LETTER]: "starts with D", [OPPOSITE]: "opposites" }, PICKS = data.pick as unknown as Record<string, [number, number]>;
/** A pair of K and Q neurons of layer 17: “sleeps” writes into its slot, “and” reads it. */
const PAIR = 1601, WRITES = 2, READS = 5;
const signed = (a: number) => `${a < -0.05 ? "−" : ""}${Math.abs(a).toFixed(1)}`;

export default {
  sky: (step) => (step === 0 ? "attention" : step === 5 ? "pairs" : "attention-off"),
  word: 7,
  secs: [0, 2, 1.6, 1.3, 1.8, 1.8],
  controls: [
    { kind: "choice", id: "word", label: "Token", from: 2, until: 2, value: "day", options: Object.keys(PICKS).map((value) => ({ value, label: value })) },
    { kind: "choice", id: "head", label: "Head", from: 3, until: 3, value: "4", options: Array.from({ length: 8 }, (_, i) => ({ value: String(i), label: String(i) })) },
  ],
  draw(f, s) {
    const C = s.C, step = s.step, pick = step === 2 ? String(s.state.word ?? "day") : "day", head = step === 3 ? Number(s.state.head ?? 4) : 4, words = WORDS.map((t, i) => (i === 4 ? ` ${pick}` : t));
    const p = attentionPlan(s.w, s.h, s.wide, words), R = p.right, F = p.field, O = p.out;
    // How much of each picture is there.
    const fire = s.p(1), two = s.e(2) * (1 - s.e(3)), heads = s.e(3) * (1 - s.e(5)), match = s.p(4), keys = s.e(4) * (1 - s.e(5)), pair = s.e(5), all = 1 - s.e(2), go = s.p(5);
    const at = p.words.map((r, i) => ({ ...r, x: s.to(`x${i}`, r.x, 0.35), w: s.to(`w-${i}`, r.w, 0.35) })), into = R ? F.x - F.w / 2 - 3 : F.y - F.h / 2 - 3, away = R ? F.x + F.w / 2 + 3 : F.y + F.h / 2 + 3, gate = p.key * 1.35 * keys;
    /** From a word to a place on the near side of the field, and from the far side to the token that reads. `c`: where along the side. */
    const go1 = (i: number, x: number, y: number, m = 0.5): Curve => { const r = at[i], a = (R ? r.x + r.w / 2 : r.y + r.h / 2) - 5 + gate, b = R ? x : y, q = lerp(a, b, m); return R ? [a, r.y, q, r.y, q, y, x, y] : [r.x, a, r.x, q, x, q, x, y]; };
    const go2 = (x: number, y: number, v: number): Curve => { const b = R ? O.x - O.w / 2 + 6 : O.y - O.h / 2 + 6, q = lerp(R ? x : y, b, 0.6); return R ? [x, y, q, y, q, O.y + v, b, O.y + v] : [x, y, x, q, O.x + v, q, O.x + v, b]; };

    // The attention of all eight heads: from each word a strand to every head that weighs it, as wide as its weight.
    const band = R ? p.bands[0].h : p.bands[0].w, shown = s.still ? 1 : clamp(s.t / 1.1);
    const strands = (h: number, a: number, least: number, wide: number, t = 1, lit = 0) => {
      if (a <= 0.004) return;
      const B = p.bands[h], from = WEIGHTS[h].map((k, i) => ({ i, k: s.to(`k${h}-${i}`, k, 0.45) })).filter((q) => q.k >= least), sum = from.reduce((n, q) => n + q.k, 0) * wide; let side = -sum / 2;
      for (const { i, k } of from) {
        const w = k * wide, v = side + w / 2; side += w;
        const u = smooth(stagger(t, i / 8, 0.6)); if (u > 0) f.curve(...go1(i, R ? into : B.x + v, R ? B.y + v : into), C.lit(D, lerp(0.42, 0.95, Math.max(lit, Math.sqrt(k) * 0.6))), { w: Math.max(1, w), a: a * lerp(0.6, 1, lit), t1: u, yarn: 5 + i + h * 8, silk: w > 3.6 });
      }
    };
    for (let h = 0; h < 8; h += 1) strands(h, all * (1 - 0.45 * s.e(1)), 0.15, band * 0.8, shown);
    // One head on its own.
    if (heads > 0.004) {
      for (let h = 0; h < 8; h += 1) strands(h, s.to(`h${h}`, h === head ? 1 : 0, 0.4) * heads, 0.004, band, s.p(3), 1);
    }

    // The neurons that fire, on their places in the field, and what they add to the token.
    const big = clamp(p.cell * 2.3, 11, 30), force = (a: number) => clamp(Math.sqrt(Math.abs(a) / 1.9), 0.4, 1), acts = FIRES.map(([n, a]) => (n === LETTER ? s.to("a0", PICKS[pick][0], 0.5) : n === OPPOSITE ? s.to("a1", PICKS[pick][1], 0.5) : a));
    const room = (R ? O.h : O.w) * 0.8, along = (n: number) => (R ? seatAt(p, n).y : seatAt(p, n).x), order = FIRES.map((q, i) => ({ n: q[0], i, w: force(acts[i]) })).sort((a, b) => along(a.n) - along(b.n)), sum = order.reduce((a, q) => a + q.w, 0), land = new Map<number, number>(); { let v = -room / 2; for (const q of order) { const w = (q.w / sum) * room; land.set(q.i, v + w / 2); v += w; } }
    const run = clamp(fire * 2 - 1);
    const mark = (i: number) => {
      const [n, , from] = FIRES[i], q = seatAt(p, n), told = n === LETTER || n === OPPOSITE, act = acts[i], strong = clamp(Math.abs(act) / 1.7), on = smooth(clamp(fire * 3 - 0.9 * hash(n))), loud = told ? lerp(1, 0, heads * (head === n >> 8 ? 0 : 1)) : lerp(1, 0.16, two) * lerp(1, head === n >> 8 ? 1 : 0.16, heads), a = on * (1 - pair), d = big * lerp(0.5, 1, Math.max(told ? strong : 0, force(act) * (told ? 0 : 1))) * on * (1 + 0.16 * s.at(`n${n}`));
      if (a <= 0.004) return;
      // From “day” to the two that read it.
      if (told && two > 0.004) { const v = (n === LETTER ? -1 : 1) * 1.6, c = go1(from, q.x + (R ? -d * 0.4 : v), q.y + (R ? v : -d * 0.4), 0.55); f.curve(...c, C.lit(D, lerp(0.35, 1, strong)), { w: lerp(1.4, 7, strong), a: two, t1: smooth(clamp(s.p(2) * 1.6)), yarn: 40 + i, silk: strong > 0.45 }); }
      const t = smooth(clamp(run * 1.5 - 0.5 * (i / FIRES.length))), thick = told ? lerp(1, Math.max(1.4, (force(act) / sum) * room), strong) : Math.max(1.2, (force(act) / sum) * room), out = a * lerp(told ? 1 : 1, told ? 1 : 0.12, two) * (1 - heads);
      if (t > 0 && out > 0.004) f.curve(...go2(q.x + (R ? d / 2 - 2 : 0), q.y + (R ? 0 : d / 2 - 2), land.get(i)!), C.ramp(D), { w: thick, a: 0.85 * out, t1: t, yarn: 20 + i, silk: thick > 3.4 });
      f.of(`n${n}`, () => { f.channel(q.x, q.y, d + 5, C.paper, a); f.channel(q.x, q.y, d, C.lit(D, lerp(0.35, 1, told ? strong : force(act)) * loud + 0.1 * (1 - loud)), a); });
    };
    FIRES.forEach((_, i) => mark(i));

    // The head's output is one sum.
    if (heads > 0.004) for (let h = 0; h < 8; h += 1) { const a = s.to(`h${h}`, h === head ? 1 : 0, 0.4) * heads, B = p.bands[h]; if (a > 0.004) f.curve(...go2(R ? away : B.x, R ? B.y : away, 0), C.ramp(D), { w: band * 0.5, w1: Math.min(band * 0.5, room * 0.6), a, t1: smooth(clamp(s.p(3) * 1.8 - 0.8)), yarn: 60 + h }); }

    // Keys and queries: the two halves of a diamond. The query of “at” goes to every word's key, and the better the two fit, the closer they come.
    if (keys > 0.004) WORDS.forEach((_, i) => {
      const r = at[i], X = R ? r.x + r.w / 2 + p.key * 0.8 : r.x, Y = R ? r.y : r.y + r.h / 2 + p.key * 0.85, u = smooth(stagger(match, (7 - i) / 7, 0.6)), k = WEIGHTS[4][i], d = p.key, h = d / 2, near = Math.sqrt(k), g = d * lerp(0.05, lerp(0.24, 0.03, smooth(near * 1.1)), smooth((u - 0.6) / 0.4)), L = at[7], x0 = R ? X : L.x, y0 = R ? L.y : Y, fit = near * smooth((u - 0.8) / 0.2), a = smooth(keys * 2 - 1);
      f.of("key", () => f.cell(X, Y - h / 2 - g, d, h, C.lit(D, 0.28 + 0.72 * fit), { tri: 1, a, r: d * 0.045 }));
      if (u > 0.001) f.of("query", () => f.cell(lerp(x0, X, u), lerp(y0, Y, u) + h / 2 + g, d, h, C.lit(D, lerp(1, 0.28 + 0.72 * fit, smooth((u - 0.8) / 0.2))), { tri: -1, a, r: d * 0.045 }));
    });

    // Layer 17: “sleeps” writes with a K neuron, “and” reads the same slot with the Q neuron.
    if (pair > 0.004) {
      const q = seatAt(p, PAIR), d = clamp(p.cell * 3.4, 22, 44), h = d / 2, c1 = go1(WRITES, q.x - (R ? d * 0.28 : 0), q.y - h * 0.5, 0.55), c2 = go1(READS, q.x - (R ? d * 0.28 : 0), q.y + h * 0.5, 0.55), up = smooth(clamp(go * 3)), down = smooth(clamp(go * 3 - 1));
      f.curve(...c1, C.ramp(K), { w: 6, a: pair, t1: up, yarn: 3 }); f.curve(...c2, C.ramp(K), { w: 2.4, a: pair, t1: down });
      f.curve(...go2(q.x + (R ? d * 0.3 : 0), q.y + (R ? 0 : h * 0.9), 0), C.ramp(K), { w: 6, a: pair, t1: smooth(clamp(go * 3 - 2)), yarn: 9 });
      f.dot(q.x, q.y, d + 8, C.paper, pair);
      f.of("k", () => f.cell(q.x, q.y - h / 2 - d * 0.03, d, h, C.lit(K, lerp(0.3, 1, up)), { tri: 1, a: pair, r: d * 0.045, id: `key${PAIR}` })); f.of("q", () => f.cell(q.x, q.y + h / 2 + d * 0.03, d, h, C.lit(K, lerp(0.3, 1, down)), { tri: -1, a: pair, r: d * 0.045 }));
    }

    // The words, and the token that reads.
    const src = step === 5 ? [WRITES, READS] : step === 2 ? [4] : step === 3 || step === 4 ? [WEIGHTS[head].indexOf(Math.max(...WEIGHTS[head]))] : [], reads = step === 5 ? READS : 7, dep = lerp(D, K, pair);
    chips(f, s, words, at, { size: p.size, depth: () => dep, lit: (i) => s.to(`on${i}`, i === reads || src.includes(i) ? 1 : 0, 0.3), a: (i) => 1 - 0.55 * pair * (i > READS ? 1 : 0) });
    const done = Math.max(smooth(clamp(run * 2 - 1)), s.e(2)), over = smooth(clamp(pair * 2 - 1));
    f.of("out", () => f.cell(O.x, O.y, O.w, O.h, blend(C.wash2, C.ramp(dep), done), { r: p.size * 0.5, id: "answer" }));
    f.word("o-at", "at", O.x, O.y, { size: p.size, weight: 600, tone: done > 0.5 ? "paper" : "ink", a: smooth(1 - pair * 2) * lerp(0.5, 1, done) }); f.word("o-and", "and", O.x, O.y, { size: p.size, weight: 600, tone: "paper", a: over });

    // Names and numbers.
    const z = s.wide ? s.big : s.small;
    for (const n of [LETTER, OPPOSITE]) {
      const q = seatAt(p, n), act = PICKS[pick][n === LETTER ? 0 : 1], y = q.y + (n === LETTER ? -1 : 1) * (big * 0.55 + z * 1.05), t = `${NAMES[n]} ${signed(act)}`, half = measure(t, z, 600) / 2 + 6;
      f.word(`l${n}`, t, clamp(q.x, F.x - F.w / 2 + half, F.x + F.w / 2 - half), y, { size: z, weight: 600, tone: "ink", a: two, glass: true });
    }
    if (heads > 0.01) WORDS.forEach((_, i) => {
      const r = at[i], k = WEIGHTS[head][i], a = heads * smooth(clamp(s.p(3) * 2 - 1)) * (1 - keys) * (k >= 0.045 ? 1 : 0); if (a <= 0.004) return;
      const c = go1(i, 0, 0); if (R) label(f, `p${i}`, pct(k), c[0] + p.size * 0.55, r.y - p.size * 0.86, s, { align: -1, size: s.small, a, near: k > 0.3 ? 1 : 0 }); else label(f, `p${i}`, pct(k), r.x, r.y + r.h / 2 + s.small * 0.95, s, { size: s.small, a, near: k > 0.3 ? 1 : 0, glass: true });
    });

    // What can be pressed.
    if (step === 1 || step === 2) FIRES.forEach(([n, , from, share], i) => { const q = seatAt(p, n), told = NAMES[n]; f.part({ id: `n${n}`, x: q.x, y: q.y, w: big, h: big, round: 6, name: told ? `OV neuron ${n}: ${told}` : `OV neuron ${n}`, note: `Activation at “at”: ${signed(acts[i])}. ${share > 0.94 ? "All" : pct(share)} of it comes from “${words[from].trim()}”.`, to: "ov-neuron" }); });
    else if (step === 5) { const q = seatAt(p, PAIR), d = clamp(p.cell * 3.4, 22, 44); f.part({ id: "k", x: q.x, y: q.y, w: d + 14, h: d + 14, round: 10, name: `K and Q neuron ${PAIR}`, note: "In layer 17. 98% of what “and” reads from this slot was written by “sleeps”.", to: "k-and-q-neurons" }); }
    else if (step === 0) f.part({ id: "field", ...F, round: 12, name: "2,048 OV neurons", note: "Layer 15 in eight heads of 256. Stronger color means a higher activation at “at”.", to: "ov-neuron" });
    else f.part({ id: "field", ...p.bands[head], round: 8, name: `Head ${head}`, note: "256 OV neurons that share one set of attention weights.", to: "ov-neuron" });
  },
} satisfies Scene;
