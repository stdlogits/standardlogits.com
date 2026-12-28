import { label, reach } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import data from "./data.json";
import { at, crisp, D, ends, flowOf, lane, leaves, legs, num, strand, SWIFT, tag, tagged, wordBlock } from "./parts";

// First everything the head brings is one lane with one gate. Then it is ten lanes: the ten largest of its 256 numbers, each as wide as it is
// large, whichever side of zero it is on.
const LANES = data.lanes as [channel: number, value: number, gate: number][], N = LANES.length, ALL = LANES.reduce((a, l) => a + Math.abs(l[1]), 0), MOST = Math.max(...LANES.map((l) => Math.abs(l[1]))), THIRD = data.through;
/** The largest of them, and the one that is an OV neuron with a page of its own. */
const TOP = LANES.findIndex(([, v]) => Math.abs(v) === MOST), ONE = LANES.findIndex(([c]) => c === 206);

export default {
  secs: [0, 1.9, 1.2, 1.5],
  controls: [{ kind: "choice", id: "gates", label: "Gates", from: 1, until: 1, value: "model", options: [{ value: "model", label: "As in the model" }, { value: "open", label: "All open" }] }],
  draw(f, s) {
    const C = s.C, o = flowOf(s), wide = o.wide, p1 = s.p(1), two = s.only(2), one = s.e(3), m = flow(lin(p1, 0, 0.82)), rise = s.still ? 1 : clamp((s.t - 0.9) / 1.5), mid = o.L / 2, rests = m === 1 && two % 1 === 0 && one % 1 === 0;
    const { size, long, across } = ends(o, s), into = size * 0.3, u0 = long, u3 = o.L - long, pitch = o.A / N, unit = clamp(pitch * 0.21, 4.5, 13) / MOST, gap = wide ? 5 : 6, T = 2 * Math.round(size * 0.5), tall = across * (wide ? 1.4 : 1.15), V = crisp(f, o, o.A / 2, T), air = wide ? 16 : 10;

    // The largest number is written on its lane, before its gate and behind it; the others keep clear of it. At last one number has a mark of
    // its own, with its name beside it, and the others make room for that.
    const mark = tagged(s), grown = clamp(s.word * 1.25, 26, 40);
    const wants = [(wide ? mark.h : mark.w) + 2 * air, wide ? grown + 2 * s.big * 1.6 : grown + 2 * (measure("opposite", s.big, 600) + 14)], rest = (o.A - two * wants[0] - one * wants[1]) / (N - two - one), rooms = LANES.map((_, i) => (i === TOP ? lerp(rest, wants[0], two) : i === ONE ? lerp(rest, wants[1], one) : rest)), rows = rooms.map((r, i) => rooms.slice(0, i).reduce((a, q) => a + q, 0) + r / 2), gh = rest * 0.74;
    const G0 = 2 * Math.round(clamp(T * 0.18, 4, 8)), G1 = 2 * Math.round(clamp(pitch * 0.075, 2.5, 4.5)), free = s.big * 0.6 + G1 / 2, lead = lerp(clamp(o.L * 0.024, 9, 32), free + (wide ? mark.w : mark.h), two), step = wide ? Math.max(18, measure("opposite", s.big, 600) / 2 + 20 - grown / 2) : 22, start = mid - (G1 + step + grown) / 2;
    const ug = lerp(crisp(f, o, mid, 2, true), crisp(f, o, start + G1 / 2, 2, true), one), uq = lerp(mid + G1, start + G1 + step + grown / 2, one), u1 = ug - lead, u2 = lerp(mid + lead, uq + grown / 2 + lead * 0.4, one);

    const mode = s.step === 1 ? (s.state.gates ?? "model") : "model", mine: Record<number, number> = s.state.mine?.key === `${s.step}${mode}` ? s.state.mine.set : {}, whole = s.step === 0 ? (s.state.whole ?? THIRD) : THIRD, any = Math.max(...LANES.map(([c]) => s.at(`g${c}`)));
    // A gate moves first; what lies behind it, as many whole pixels wide as it is large, follows, further off a little later. When the page comes up, the lane runs through and then the gate closes on it.
    const first = (late: number) => lerp(1, s.to(`whole:${late}`, whole, 0.4 + late * 2), smooth(lin(rise, 0.58 + late, 0.84 + late)));
    const lanes = LANES.map(([c, v, g], i) => {
      const base = mode === "open" ? 1 : g, goal = mine[c] ?? base, order = i / (N - 1), own = smooth(stagger(lin(p1, 0.42, 1), order, 0.4)), full = Math.max(2, Math.round(Math.abs(v) * unit)), rest1 = full * goal < 0.3 ? 0 : Math.max(1, Math.round(full * goal)), open = (late: number) => lerp(first(late), s.to(`g${c}:${late}`, rest1 / full, 0.4 + late * 2), own);
      const near = s.at(`g${c}`), lit = lerp(lerp(1, i === TOP ? 1 : 0, s.e(2)), i === ONE ? 1 : 0, one), w = lerp((Math.abs(v) * T) / ALL, full, m), hand = lerp(s.to("hand", whole === THIRD ? 0 : 1, 0.3), s.to(`hand${c}`, goal === g ? 0 : 1, 0.3), own);
      return { c, v, g, i, base, goal, near, hand, thin: rest1, on: lerp(0.05, 1, Math.max(lit * lerp(1, i === ONE ? lerp(0.3, 0.75, one) : 0.3, any), near)), w, row: rows[i], room: rooms[i], go: stagger(rise, order, 0.3 * m), gate: open(0), lane: open(0.04), fan: open(0.12) };
    });
    // How the lanes lie side by side: with nothing between them while they are one, and apart where they leave "day" and come into "at".
    type Lane = (typeof lanes)[number];
    const pile = (w: (l: Lane) => number, g: number) => { let v = V - (lanes.reduce((a, l) => a + w(l), 0) + g * (N - 1)) / 2; return lanes.map((l) => { const y = v + w(l) / 2; v += w(l) + g; return y; }); };
    const from = pile((l) => l.w, gap * m), to = pile((l) => l.w * l.fan, gap * m), thick = pile((l) => l.w, 0), thin = pile((l) => l.w * l.lane, 0), ys = lanes.map((l) => { const y = lerp(thick[l.i], l.row, m); return rests ? crisp(f, o, y, l.w) : y; }), yo = lanes.map((l) => (rests ? crisp(f, o, ys[l.i], l.thin) : m === 1 ? ys[l.i] : lerp(thin[l.i], l.row, m))), seam = 1.2 * (1 - m), wide1 = lerp(across, Math.max(across, lanes.reduce((a, l) => a + l.w, 0) + gap * (N - 1) + size * 0.95), m);
    const hue = (l: Lane) => C.lit(D, l.on), d = grown * one;

    if (m) for (const l of lanes) {
      const c = hue(l), yarn = 50 + l.i, r1 = reach([0, from[l.i], 0.52 * (u1 - u0 + into), from[l.i], 0.48 * (u1 - u0 + into), ys[l.i], u1 - u0 + into, ys[l.i]]), y = ys[l.i], w = l.w + seam, wo = l.w * l.lane < 0.3 ? 0 : l.w * l.lane + seam, [a, b, e] = legs(smooth(l.go), SWIFT * (u1 - u0 + into), u2 - u1, SWIFT * (u3 + into - u2)), stop = lerp(u1, u2, b), end = Math.min(stop, ug);
      if (m) strand(f, o, u0 - into, from[l.i], u1, y, c, w, { t: a, on: true, yarn });
      const draw = () => {
        lane(f, o, u1, end, y, w, c, { yarn, run: r1 });
        // The one lane runs into its square and out of it again.
        const hold = l.i === ONE ? Math.max(0, d / 2 - 4) : 0, a1 = Math.min(stop, l.i === ONE ? uq - hold : u2), b0 = l.i === ONE ? uq + hold : u2;
        lane(f, o, ug, a1, yo[l.i], wo, c, { yarn, run: r1 + ug - u1 }); if (l.i === ONE) { lane(f, o, b0, stop, yo[l.i], wo, c, { yarn, run: r1 + b0 - u1 }); const p = at(o, uq, yo[l.i]); f.cell(p.x, p.y, d, d, c, { r: d * 0.25, id: `ov${l.c}` }); }
      };
      if (l.i === ONE) f.of("ov", draw); else draw();
      if (m) strand(f, o, u2, yo[l.i], u3 + into, to[l.i], c, l.w * l.fan < 0.3 ? 0 : l.w * l.fan + seam, { t: e, back: true, yarn, run: r1 + u2 - u1 });
    }
    if (!m) { const c = C.lit(D, 1), end = lerp(u0 - into, u3 + into, smooth(rise / 0.6)), go = Math.min(end, ug); lane(f, o, u0 - into, go, V, T, c, { yarn: 50 }); lane(f, o, ug, end, V, T * first(0.04), c, { yarn: 50, run: ug - u0 + into }); }
    // The gates lie over the lanes. Ten of them come out of the one; while they lie on each other, all ten together come up as one would.
    const here = smooth(lin(rise, 0.2, 0.5)), each = 1 - (1 - here) ** lerp(1 / N, 1, m);
    for (const l of lanes) leaves(f, s, o, ug, m === 1 ? yo[l.i] : lerp(V, l.row, m), lerp(T, l.w, m), l.gate, lerp(tall * lerp(1.5, 1, here), Math.max(gh, l.room * lerp(0.74, 0.62, two)), m), lerp(G0, G1, m), { a: (m < 1 ? each : 1) * lerp(0.3, 1, l.on), id: `gate${l.c}`, near: Math.max(l.near, s.at("gate")), hand: l.hand });

    const head = at(o, long / 2, o.A / 2), last = at(o, o.L - long / 2, o.A / 2), bw = wide ? long : wide1, bh = wide ? wide1 : long;
    wordBlock(f, s, 4, "day", { ...head, w: bw, h: bh }, size, 0); wordBlock(f, s, 7, "at", { ...last, w: bw, h: bh }, size, 0);
    const sign = at(o, mid, o.A / 2 + tall / 2 + s.big * (wide ? 0.95 : 0.7)); label(f, "gate", "gate", sign.x, sign.y, s, { strong: true, align: wide ? 0 : -1, a: smooth(lin(rise, 0.6, 0.85)) * (1 - smooth(p1 * 6)) });

    // The largest number, before its gate and behind it.
    { const l = lanes[TOP], off = free + (wide ? mark.w : mark.h) / 2; for (const [key, u, v] of [["in", ug - off, l.v], ["out", ug + off, l.v * l.goal]] as const) { const q = at(o, u, l.row); tag(f, s, key, v, q.x, q.y, smooth(two * 1.6 - 0.6)); } }
    const p = at(o, uq, yo[ONE]); f.word("ov", "opposite", wide ? p.x : p.x + grown * 0.8, wide ? p.y - grown / 2 - s.big * 0.75 : p.y, { size: s.big, weight: 600, display: true, align: wide ? 0 : -1, tone: "ink", a: smooth(one * 4 - 3) });

    f.part({ id: "day", ...head, w: bw, h: bh, round: size * 0.5, name: "“day”", note: "This head puts three quarters of its attention here." });
    f.part({ id: "at", ...last, w: bw, h: bh, round: size * 0.5, name: "“at”", note: "The query token. The gates are also computed from this token." });
    if (!s.step) { const q = at(o, ug, o.A / 2), turns = [THIRD, 1, 0], next = turns[(turns.indexOf(whole) + 1) % 3]; f.part({ id: "gate", ...q, w: wide ? 110 : tall + 24, h: wide ? tall + 24 : 64, round: 14, name: "The gate", note: "The model sets this gate to about one third here. Press to change it.", press: () => { s.state.whole = next; } }); }
    if (s.step && rest >= 14) for (const l of lanes) { // closer together than this no finger tells them apart; a part is at least 28 px high, so it starts where its row does
      const q = at(o, ug, l.row + Math.max(0, 14 - l.room / 2)), turns = [...new Set([l.base, 1, 0])], next = turns[(turns.indexOf(l.goal) + 1) % turns.length], du = Math.min((u3 - u0) * 0.4, 200);
      f.part({ id: `g${l.c}`, ...q, w: wide ? du : l.room, h: wide ? l.room : du, round: 10, name: "One of 256 gates", note: `Gate value ${Math.round(l.g * 100)}%: ${num(l.v)} becomes ${num(l.v * l.g)}. Press to change it.`, press: () => { s.state.mine = { key: `${s.step}${mode}`, set: { ...mine, [l.c]: next } }; } });
    }
    if (s.step === 3) f.part({ id: "ov", ...p, w: Math.max(grown, 44), h: Math.max(grown, 44), round: 12, name: "OV neuron 1230 of layer 15", note: "Neuron Lens label: “opposite side, counterpart or polarity pair” with 70% confidence.", href: "https://neuron-lens.com/qwen3.5-2b/L15/ov1230" });
  },
} satisfies Scene;
