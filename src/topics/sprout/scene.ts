import { WORDS } from "../../data/sentence";
import { blend } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { gather, glass, label, MARK, mark, row, rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { tri } from "../attention-neurons/parts";
import data from "./data.json";
import { along, attends, blockPlan, BLOCK, branchPlan, high, inLeaf, LAYERS, twinPlan, type Bend, type Leaf } from "./plan";

// Sprout 1.1, the bTGA/bGDN model with 903 million parameters. Where the numbers come from: docs/SOURCES.md.

type Kind = "mlp" | "ov" | "k" | "q";
const N = data.neurons as { kind: Kind; layer: number; n: number; name: string; word: string; text: [string, string, string][] }[];
const KINDS: { kind: Kind; name: string; each: number }[] = [{ kind: "mlp", name: "MLP", each: 6656 }, { kind: "ov", name: "OV", each: 2048 }, { kind: "k", name: "K", each: 2048 }, { kind: "q", name: "Q", each: 2048 }];
const depth = (l: number) => l / (LAYERS - 1);
const SOURCES = ["The words", "Block 1", "Block 2", "Block 3", "Block 4"];
const pct = (v: number) => `${Math.round(v * 100)}%`;

function shape(f: Frame, kind: Kind, x: number, y: number, d: number, c: Parameters<Frame["neuron"]>[3], a = 1) {
  if (d < 0.5 || a < 0.004) return;
  if (kind === "mlp") f.neuron(x, y, d, c, a); else if (kind === "ov") f.channel(x, y, d * 0.88, c, a); else tri(f, kind === "k", x, y, d * 1.16, c, { a });
}
const middle = (l: Leaf) => { const [x, y] = inLeaf(l, 0.46, 0); return { x, y }; };

/** What there is to read: beside the branch where it leaves room over its first leaves, and under it where the room is high. */
const page = (s: Play) => (s.wide ? { x: 0, y: s.small * 0.2, w: s.w * 0.44, h: s.h * 0.33 } : { x: 0, y: s.h * (high(s.h) + 0.02), w: s.w, h: s.h * (0.98 - high(s.h)) });

/** How many neurons of each kind there are. */
export function counts(f: Frame, s: Play, a: number) {
  if (a <= 0.004) return;
  const C = s.C, p = page(s), size = fitting([s.big, s.small], (q) => p.h > q * 5.6 && p.w > q * 11), pitch = Math.min(size * 1.55, p.h / 4), d = size * 0.86, cols = s.wide ? 1 : 2, wide = measure("106,496", size, 600);
  KINDS.forEach((k, i) => {
    const c = i % cols, r = Math.floor(i / cols), x = p.x + (s.wide ? 0 : lerp(0.03, 0.55, c) * p.w), y = p.y + (r + 0.5) * (s.wide ? pitch : size * 2), on = smooth(stagger(a, i / 4, 0.5)), num = wide * (s.wide || !c ? 1 : 0.86);
    shape(f, k.kind, x + d / 2, y, d * on, C.ramp(0.5), on);
    f.word(`c${i}`, thousands(k.each * LAYERS), x + d * 1.6 + num, y, { size, weight: 600, tone: "ink", align: 1, a: on });
    f.word(`k${i}`, k.name, x + d * 1.6 + num + size * 0.45, y, { size, align: -1, a: on });
  });
}

/** One neuron under the glass, and the texts it fires on. */
function reading(f: Frame, s: Play, at: Leaf[], on: number) {
  const C = s.C, pick = Math.max(0, N.findIndex((n) => n.kind === s.state.neuron)), me = N[pick], leaf = at[me.layer], m = middle(leaf), r = clamp(leaf.long * 0.36, 34, 84);
  const x = s.to("gx", m.x, 0.9), y = s.to("gy", m.y, 0.9), R = s.to("gr", r, 0.9), p = page(s), size = fitting([s.big, s.small], (q) => p.h > q * 6.2), lead = size * 1.62;
  const parts = N.map((_, i) => s.to(`n${i}`, i === pick ? 1 : 0, 0.7));
  if (on <= 0.004) return;
  glass(f, s, "leaf", x, y, R, { on, clear: 0.56, a: on });
  N.forEach((n, i) => {
    const v = smooth(parts[i] * 2 - 1) * on, c = C.ramp(depth(n.layer)); if (v <= 0.004) return;
    shape(f, n.kind, x, y, R * 0.84 * v, c);
    f.word(`name${i}`, n.name, p.x, p.y + size * 0.75, { size, weight: 600, tone: "ink", align: -1, a: v });
    // The word it fires on stands on its colour.
    n.text.forEach(([left, word, right], j) => {
      const line = p.y + size * 0.75 + (j + 1.05) * lead, a = smooth(stagger(v, j / 3, 0.4)), w = measure(word, size, 600), room = MARK.pad * size, x0 = p.x + (left ? measure(left.trimEnd(), size) + size * (left.endsWith(" ") ? 0.32 : 0.15) + room : 0), after = size * (right.startsWith(" ") ? 0.32 : 0.15);
      f.word(`l${i}${j}`, left.trim(), p.x, line, { size, align: -1, tone: "ink2", a }); mark(f, x0, line, w, size, c, a); f.word(`m${i}${j}`, word, x0, line, { size, weight: 600, align: -1, tone: "paper", a });
      if (right) f.word(`r${i}${j}`, right.trim(), x0 + w + room + after, line, { size, align: -1, tone: "ink2", a });
    });
  });
  const kind = KINDS.find((k) => k.kind === me.kind)!;
  if (s.step === 2) f.part({ id: "glass", x, y, w: R * 2, h: R * 2, round: R, name: `${kind.name} neuron ${me.n} of layer ${me.layer}`, note: `In our sentence it fires at “${me.word}”.` });
}

/** What the last word reads in the four layers of a block. */
function block(f: Frame, s: Play, on: number) {
  if (on <= 0.004) return;
  const C = s.C, z = s.word, P = blockPlan(s.w, s.h, s.wide, z), names = WORDS, up = s.p(3), W = Math.min(s.h, s.w) * (s.wide ? 0.06 : 0.07);
  const plan = s.wide ? rowPlan(names, s.w / 2, s.h - z, { size: z, w: s.w }) : null, pitch = s.h / 8, size = plan?.size ?? Math.min(z, pitch / 2.1);
  const at: Rect[] = plan ? plan.chips : names.map((t, i) => { const w = measure(t.trim(), size) + size * 1.24; return { x: w / 2, y: (i + 0.5) * pitch, w, h: size * 1.95 }; });
  // “day” is what the attention layer goes back to.
  const lit = (i: number) => (i === 4 ? smooth(lin(up, 0.8, 1)) : 0);
  if (plan) row(f, s, names, s.w / 2, s.h - z, { size: z, w: s.w, a: () => on, lit, depth: () => depth(4 * BLOCK + 3) }); else at.forEach((q, i) => { f.cell(q.x, q.y, q.w, q.h, blend(C.wash2, C.ramp(depth(4 * BLOCK + 3)), lit(i)), { r: size * 0.5, a: on, id: `w${i}` }); f.word(`w${i}`, names[i].trim(), q.x, q.y, { size, weight: 500, tone: lit(i) > 0.5 ? "paper" : "ink", a: on }); });
  // The layers' names stand between the leaves: large where the last one has room before the edge.
  const large = s.wide && s.h > 380 && P.nodes[3].x + P.leaves[4 * BLOCK].long * 0.36 + s.small + measure("Attention", s.big) < s.w, beside = P.leaves[4 * BLOCK].long * (large ? 0.36 : 0.3) + s.small * (large ? 1 : 0.7);
  P.nodes.forEach((n, k) => {
    const l = 4 * BLOCK + k, go = flow(lin(up, 0.42 + 0.09 * k, 0.8 + 0.06 * k)), c = C.ramp(depth(l)), near = s.at(`b${k}`);
    if (go > 0) gather(f, data.reads[k].map((v, i) => ({ x: s.wide ? at[i].x : at[i].x + at[i].w / 2, y: s.wide ? at[i].y - at[i].h / 2 : at[i].y, w: v * W, c, o: { t1: go, a: on * (attends(l) ? (v < 0.1 ? 0.5 : 1) : v < 0.075 ? 0.3 : 0.75) } })), n.x, n.y, !s.wide, { silk: true });
    const name = attends(l) ? "Attention" : "Memory", leaf = P.leaves[l], m = middle(leaf);
    label(f, `bn${k}`, name, s.wide ? n.x + beside : n.x + s.small * 1.1, s.wide ? n.y - (large ? s.big : s.small) * 1.05 : n.y + s.small * 1.1 + Math.max(0, leaf.long - 120) * 0.12, s, { size: large ? s.big : s.small, a: on * smooth(lin(up, 0.6, 0.9)), align: -1, near: Math.max(near, attends(l) ? 1 : 0) });
    if (s.step === 3) { const best = data.reads[k].map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]), say = ([v, i]: readonly [number, number]) => `${pct(v)} at “${names[i].trim()}”`; f.part({ id: `b${k}`, x: m.x, y: m.y, w: leaf.long * 0.7, h: leaf.long * 0.7, round: 20, name: attends(l) ? `Layer ${l}: bilinear triply gated attention` : `Layer ${l}: bilinear Gated DeltaNet`, note: `At “at” it reads ${say(best[0])} and ${say(best[1])}.`, to: attends(l) ? "bilinear-triply-gated-attention" : "bilinear-gated-deltanet" }); }
  });
}

const listed = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a.join(""));

/** What a layer mixes: each output runs along the stem from the block it comes from, as wide as its share. Without a pointer it is the last layer. */
function mixes(f: Frame, s: Play, stem: Bend, leaves: Leaf[], on: number) {
  const pick = s.step === 4 && s.near.startsWith("leaf") ? Number(s.near.slice(4)) : LAYERS - 1, own = Math.floor(pick / 4), mine = data.mixes[pick], C = s.C, W = clamp(Math.min(s.w, s.h) * 0.09, 22, 48), up = s.p(4), end = s.to("mend", leaves[pick].at, 0.7);
  // A finished block's output begins at its last leaf; what the layer's own block has added so far begins at the block's first.
  const share = SOURCES.map((_, j) => s.to(`m${j}`, mine[j] ?? 0, 0.7)), begins = SOURCES.map((_, j) => s.to(`from${j}`, !j ? 0 : j <= own ? leaves[4 * j - 1].at : leaves[4 * Math.min(own, j - 1)].at, 0.7));
  if (on <= 0.004) return;
  const [, , dx, dy] = along(stem, 0.5); let lane = -share.reduce((a, b) => a + b, 0) / 2;
  share.forEach((v, j) => {
    const off = (lane + v / 2) * W, c = C.ramp(j ? (j * 4 - 2) / 15 : 0), t0 = begins[j], go = flow(lin(up, 0.3 + 0.07 * j, 0.74 + 0.05 * j)), t1 = lerp(t0, Math.max(t0, end), go), x = (k: number) => -dy * off * k, y = (k: number) => dx * off * k; lane += v;
    // Side by side they grow narrower toward the tip, as a stem does.
    if (v > 0.002 && t1 > t0 + 0.002) f.curve(stem[0], stem[1], stem[2] + x(0.8), stem[3] + y(0.8), stem[4] + x(1.15), stem[5] + y(1.15), stem[6] + x(0.4), stem[7] + y(0.4), c, { w: Math.max(v * W, 1.2), w1: Math.max(v * W * 0.4, 0.8), t0, t1, a: on, yarn: j * 13 });
    const src = j ? leaves[j <= own ? 4 * j - 1 : pick - 1] : null, at = src ? middle(src) : { x: stem[0] + (s.wide ? s.small * 0.4 : -s.small * 1.7), y: stem[1] + (s.wide ? s.small * 1.3 : -s.small * 0.4) }, have = j < mine.length;
    label(f, `mx${j}`, pct(mine[j] ?? 0), at.x, at.y, s, { a: on * smooth(lin(go, 0.2, 0.7)) * (have ? 1 : 0), glass: !!j, near: 1 });
  });
}

export default {
  sky: (step) => ["sprout", "branch", "branch", "block", "branch-last", "twins"][step] ?? "sprout",
  secs: [0, 1.6, 1.2, 1.9, 1.9, 1.6],
  controls: [{ kind: "choice", id: "neuron", label: "Neuron", from: 2, until: 2, value: "mlp", options: KINDS.map((k) => ({ value: k.kind, label: k.name })) }],
  draw(f, s) {
    const P = branchPlan(s.w, s.h, s.wide), C = s.C;
    if (s.step === 0) f.part({ id: "sprout", x: s.w / 2, y: s.h * 0.45, w: Math.min(s.w, s.h) * 0.9, h: s.h * 0.8, round: 24, name: "Sprout 1.1", note: "A base model with 903 million parameters trained on 18.7 billion tokens. The weights are on Hugging Face.", href: "https://huggingface.co/stdlogits/sprout-1.1" });
    if (s.step === 1 || s.step === 2 || s.step === 4) P.leaves.forEach((q, l) => {
      const m = middle(q), d = q.long * 0.52, mix = data.mixes[l], best = mix.map((v, j) => [v, j] as const).sort((a, b) => b[0] - a[0]);
      f.part({ id: `leaf${l}`, x: m.x, y: m.y, w: d, h: d, round: d / 2, name: `Layer ${l}`, note: s.step === 4 ? `At “at” it takes ${listed(best.filter(([v]) => v >= 0.005).slice(0, 3).map(([v, j]) => `${pct(v)} from ${j ? SOURCES[j].toLowerCase() : "the word itself"}`))}.` : `${attends(l) ? "Bilinear triply gated attention" : "Bilinear Gated DeltaNet"} and an MLP: 12,800 neurons.` });
    });
    counts(f, s, clamp(lin(s.p(1), 0.5, 1) - lin(s.p(2), 0, 0.35)));
    reading(f, s, P.leaves, smooth(lin(s.p(2), 0.35, 1)) * (1 - smooth(lin(s.p(3), 0, 0.25))));
    block(f, s, smooth(lin(s.p(3), 0.35, 0.7)) * (1 - smooth(lin(s.p(4), 0, 0.25))));
    mixes(f, s, P.stem, P.leaves, smooth(lin(s.p(4), 0.4, 0.7)) * (1 - smooth(lin(s.p(5), 0, 0.25))));
    // The same model trained twice.
    const two = smooth(lin(s.p(5), 0.55, 1));
    if (two > 0.004) {
      const T = twinPlan(s.w, s.h, s.wide), z = s.big, y = T.foot + z * 1.5, split = !s.wide && measure("Without K and Q gates", s.small) > s.w / 2 - 6;
      [["56.7%", "Without K and Q gates", 2], ["56.8%", "With K and Q gates", 4]].forEach(([score, name, n], i) => {
        const d = z * 0.8, x0 = T.x[i] - (Number(n) - 1) * d * 0.72;
        f.word(`t${i}`, String(score), T.x[i], y, { size: s.word, weight: 600, tone: "ink", display: true, a: two });
        KINDS.slice(0, Number(n)).forEach((k, j) => shape(f, k.kind, x0 + j * d * 1.44, y + z * 1.75, d * two, C.ramp(0.5)));
        if (split) String(name).split(/ (?=K)/).forEach((q, j) => label(f, `tn${i}${j}`, q, T.x[i], y + z * 3 + j * s.small * 1.4, s, { a: two })); else label(f, `tn${i}`, String(name), T.x[i], y + z * 3, s, { a: two });
        if (s.step === 5) f.part({ id: `twin${i}`, x: T.x[i], y: T.foot - T.d * 0.5, w: T.d * 1.05, h: T.d, round: 24, name: String(name), note: `Sprout 1.0 trained on 35.1 billion tokens. Its loss on held-out text is ${i ? "2.596" : "2.597"}.` });
      });
      // What the two numbers are: between them, or below them on a phone.
      label(f, "nine", "Average of nine benchmarks", s.w / 2, s.wide ? y : y + z * 4.7 + (split ? s.small * 1.3 : 0), s, { a: two });
    }
  },
} satisfies Scene;
