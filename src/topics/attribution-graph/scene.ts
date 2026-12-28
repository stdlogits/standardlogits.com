import { blend, type RGB } from "../../engine/colour";
import type { StringLook } from "../../engine/frame";
import { held as byHand, label } from "../../engine/kit";
import { clamp, flow, lerp, lin, settle, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { answer, answerWidth, SIDE } from "../circuit/answer";
import data from "./data.json";
import { CHIP, DALLAS, graphPlan, IS, LAYERS, PAD as ROOM, type Spot, WORDS } from "./plan";

/** Neurons of Qwen3.5-2B at a word of this sentence, measured (q_neurons_direct.py): the 55 that push hardest toward “Austin”
 * (activation times gradient) and the 5 at “Dallas” that OV neuron 549 of layer 20 depends on most. A string is what one adds
 * to another directly, as a share of how hard that one fires; each neuron has its three strongest. Names are Neuron Lens's. */
interface Node { word: number; layer: number; ov: boolean; n: number; act: number; name: string; sure: number; push: number; i: number; of: number }
const NODES: Node[] = (data.nodes as [number, number, number, number, number, string, number, number][]).map(([word, layer, ov, n, act, name, sure, push], _, all) => ({ word, layer, ov: !!ov, n, act, name, sure, push, i: 0, of: all.filter((m) => m[0] === word && m[1] === layer).length }));
NODES.forEach((m, k) => { m.i = NODES.slice(0, k).filter((o) => o.word === m.word && o.layer === m.layer).length; });
const STRINGS = data.strings as [number, number, number][], READS = data.words as [number, number, number][], SAYS = data.answer as [number, number][];
const seek = (layer: number, n: number, word: number) => NODES.findIndex((m) => m.layer === layer && m.n === n && m.word === word), FORT = seek(3, 5734, DALLAS), PLACES = seek(4, 3103, DALLAS), TEXAS = seek(20, 549, IS);

/** The five neurons whose values are taken from the run with the other city, and what the model then says. */
type Unit = [word: number, layer: number, ov: number, n: number, was: number, is: number, name: string, sure: number];
const RUNS = Object.entries(data.swap as unknown as Record<string, { units: Unit[]; says: string; p: number }>).map(([id, r]) => {
  const others = r.units.filter((u) => u[3] !== 549);
  return { id, city: id === "seattle" ? "Seattle" : "Oakland", says: r.says, p: r.p, main: others[0], late: others.slice(1).filter((u) => u[0] === IS), early: others.filter((u) => u[0] === DALLAS) };
});
const SAID = [{ says: "Austin", p: data.p }, ...RUNS];
const signed = (v: number) => v.toFixed(1).replace("-", "−"), page = (layer: number, ov: boolean, n: number) => `https://neuron-lens.com/qwen3.5-2b/L${layer}/${ov ? "ov" : "n"}${n}`, kind = (ov: boolean) => (ov ? "OV neuron" : "Neuron"), clean = (w: number) => WORDS[w].replace(":", "");
const SECS = [0, 2.6, 2.2, 1.4, 3.8];

export default {
  secs: SECS,
  controls: [{ kind: "choice", id: "run", label: "Patch in the run on", from: 3, until: 3, value: "seattle", options: RUNS.map((r) => ({ value: r.id, label: r.city })) }],
  draw(f, s) {
    SECS[1] = s.step < 1 ? 1.5 : 2.6; SECS[2] = s.step < 2 ? 1.2 : 2.2; SECS[4] = s.step < 4 ? 2 : 3.8;
    const C = s.C, { w, wide } = s, p1 = s.p(1), p2 = s.p(2), p4 = s.p(4), lit = smooth(lin(p1, 0.36, 0.5)), P = graphPlan(s, lit), ramp = (layer: number) => C.ramp(layer / (LAYERS - 1)), late = ramp(20);
    const small = flow(lin(p4, 0.2, 0.56)), whole = p4 > 0;

    // The sentence. It opens downward before it closes up into a column.
    const down = flow(lin(p1, 0.06, 0.45)), left = flow(lin(p1, 0.14, 0.52));
    const word = WORDS.map((_, i) => { const a = P.read.at[i], b = P.map.at[i]; return { x: lerp(a.x, b.x, left), y: lerp(a.y, lerp(P.even[i], b.y, small), down), w: lerp(a.w, b.w, left), h: lerp(a.h, b.h, down), size: lerp(P.read.size, P.map.size, down) }; });

    // Whose values are in it: each run comes and goes by itself, so that a quick change starts from what is on the screen.
    const want = s.step === 3 ? 1 + Math.max(0, RUNS.findIndex((r) => r.id === s.state.run)) : 0, there = SAID.map((_, k) => s.to(`run${k}`, k === want ? 1 : 0, s.step === 3 ? 1.5 : 1.1)), best = there.indexOf(Math.max(...there)), now = SAID[best], sure = smooth((there[best] - 0.68) / 0.3), held = 1 - smooth((there[0] - 0.42) / 0.52);

    // The answer: after its words first, then at the graph's last layer.
    const W = s.to("room", Math.min(answerWidth(now.says, now.p), (w * (wide ? 0.46 : 0.72)) / P.head.size), 0.5) * P.head.size, up = flow(lin(p1, 0, 0.4)), AR = { x: lerp(P.slot.x, w - W / 2, flow(lin(p1, 0, 0.27))), y: lerp(P.slot.y, P.head.y, flow(lin(p1, wide ? 0.09 : 0.14, wide ? 0.4 : 0.45))), w: lerp(P.slot.w, W, up), h: lerp(P.slot.h, P.head.h, up) }, foot = AR.y + AR.h / 2 - 3;

    /** From left to right, and from below into the answer. */
    const link = (x0: number, y0: number, x1: number, y1: number, c: RGB, look: StringLook) => { if ((look.t1 ?? 1) > 0) { const m = (x0 + x1) / 2; f.curve(x0, y0, m, y0, m, y1, x1, y1, c, look); } };
    const rise = (x0: number, y0: number, x1: number, c: RGB, look: StringLook) => { if ((look.t1 ?? 1) > 0 && (look.t0 ?? 0) < 1) f.curve(x0, y0, x0, lerp(y0, foot, 0.5), x1, lerp(y0, foot, 0.62), x1, foot, c, look); };

    // Every neuron in its own place: the three that are looked at first come from where they stood large.
    const large: Record<number, Spot> = { [FORT]: P.first, [PLACES]: P.second, [TEXAS]: { x: lerp(P.main.x, P.aside.x, held), y: lerp(P.main.y, P.aside.y, held), d: lerp(P.main.d, P.aside.d, held) } };
    const grown: Record<number, number> = { [FORT]: settle(lin(p1, 0.56, 0.74)), [PLACES]: settle(lin(p1, 0.7, 0.88)), [TEXAS]: settle(lin(p2, 0.44, 0.64)) };
    const at = NODES.map((m, k) => {
      const to = P.node(m.word, m.layer, m.i, m.of), d = P.most * lerp(0.42, 0.98, Math.sqrt(clamp(m.push / 0.42))), big = large[k];
      if (to.x > w - W - d && to.y < foot + d) to.y = foot + d; // none stands behind the answer
      if (big) return { x: lerp(big.x, to.x, small), y: lerp(big.y, to.y, small), d: lerp(big.d, k === TEXAS ? P.most * 1.3 : P.most * 0.72, small) * grown[k] };
      // The others come out of their word along its row, the first layers first.
      const r = word[m.word], u = flow(lin(p4, 0.42 + 0.2 * (m.layer / LAYERS), 0.66 + 0.2 * (m.layer / LAYERS))); return { x: lerp(r.x + r.w / 2, to.x, u), y: lerp(r.y, to.y, u), d: d * smooth(u * 4) };
    });
    const T = at[TEXAS], tone = (k: number) => ramp(NODES[k].layer), near = s.near.startsWith("g") ? Number(s.near.slice(1)) : -1; if (near >= 0) s.state.pick = near;
    const pick = (s.state.pick as number) ?? -1, focus = p4 > 0.9 ? s.to("focus", near >= 0 ? 1 : 0, 0.22) : 0;

    const KEY = P.node(DALLAS, 20, 0, 1), ASK = P.node(IS, 20, 1, 3); ASK.x -= P.pitch * 1.3;

    // The few strings between the large neurons.
    // They stay on them while they go to their places, until the graph's own strings are there.
    const thin = 1 - smooth(lin(p4, 0.74, 0.92)), go = (a: Spot, b: { x: number; y: number }): Spot => ({ x: lerp(a.x, b.x, small), y: lerp(a.y, b.y, small), d: a.d }), K = go(P.key, KEY), Q = go(P.query, ASK), main = NODES[TEXAS], MAIN = go(P.main, P.node(main.word, main.layer, main.i, main.of)), dw = word[DALLAS], iw = word[IS];
    if (thin > 0 && p1 > 0.4) {
      const c3 = ramp(3), c4 = ramp(4), w1 = lerp(P.line * 0.72, P.line * 0.3, small), look = (t: number, k = 1): StringLook => ({ w: w1 * k, a: thin, t1: flow(t) }), F = at[FORT], S = at[PLACES], x0 = dw.x + dw.w / 2 - 3;
      link(x0, dw.y, F.x, F.y, c3, look(lin(p1, 0.48, 0.62)));
      if (wide) link(x0, dw.y - 3, S.x, S.y, c4, look(lin(p1, 0.56, 0.76), 0.7));
      link(F.x, F.y, S.x, S.y, c3, look(lin(p1, 0.66, 0.78)));
      // Through the K neuron at “Dallas” and the Q neuron at “is” to the OV neuron.
      const M = MAIN, a = lerp(1, 0.4, held);
      if (wide) { link(S.x, S.y, K.x, K.y, late, look(lin(p2, 0, 0.2))); link(F.x, F.y, K.x, K.y, late, look(lin(p2, 0, 0.2), 0.7)); link(K.x, K.y, M.x, M.y, late, { ...look(lin(p2, 0.26, 0.46), 1.1), a: a * thin }); }
      else { f.string(S.x, S.y, K.x, K.y, late, look(lin(p2, 0, 0.2))); link(F.x, F.y, K.x, K.y, late, look(lin(p2, 0, 0.2), 0.7)); f.string(K.x, K.y, M.x, M.y, late, { ...look(lin(p2, 0.26, 0.46), 1.1), a: a * thin }); }
      f.string(iw.x + iw.w / 2 + iw.size * 0.4, iw.y, M.x, lerp(iw.y, M.y, 1), late, { ...look(lin(p2, 0.08, 0.46), 0.7), a: a * thin });
      // And on to the answer: from Texas, or from what is put in its place.
      const say = flow(lin(p2, 0.68, 0.96)), x2 = M.x, x1 = clamp(x2, AR.x + (wide ? -AR.w / 2 + 16 : AR.w * 0.18), AR.x + AR.w * 0.3), out = smooth(held * 2.4);
      rise(x2, M.y, x1, late, { w: lerp(P.line * 1.5, P.line, small), a: thin, t0: out, t1: say });
      RUNS.forEach((r, j) => { const v = smooth((there[j + 1] - 0.62) / 0.3); if (v <= 0) return; rise(x2, M.y, x1, C.ink, { w: P.line * 1.5, a: thin, t1: v }); r.late.forEach((_, q) => rise(P.more[q].x, P.more[q].y, Math.min(P.more[q].x, AR.x + AR.w / 2 - 16 - 7 * q), C.ink, { w: P.line * 0.5, a: thin, t1: v })); r.early.forEach(() => { const E = P.early; f.string(x0, dw.y, E.x, E.y, C.ink, { w: P.line * 0.5, a: thin, t1: v }); link(E.x, E.y, M.x, M.y, C.ink, { w: P.line * 0.5, a: thin, t1: clamp(v * 2 - 1) }); }); });
    }

    // The whole graph's strings, over one another in the order of their strength.
    if (p4 > 0.55) {
      const reach = (layer: number) => flow(lin(p4, 0.62 + 0.18 * (layer / LAYERS), 0.82 + 0.18 * (layer / LAYERS))), quiet = (mine: boolean) => lerp(1, mine ? 1.25 : 0.14, focus), wide1 = (v: number) => clamp(P.line * 1.15 * Math.sqrt(v), wide ? 1.1 : 0.9, P.line);
      READS.forEach(([from, to, v]) => { const r = word[from], b = at[to]; link(r.x + r.w / 2 + (from === DALLAS ? -3 : r.size * 0.32), r.y, b.x, b.y, tone(to), { w: wide1(v), a: 0.62 * quiet(to === pick), t1: reach(0) }); });
      STRINGS.forEach(([from, to, v]) => { const a = at[from], b = at[to], c = tone(from), mine = from === pick || to === pick, look = { w: wide1(v) * (mine ? 1 + 0.6 * focus : 1), a: Math.min(1, 0.66 * quiet(mine)), t1: reach(NODES[to].layer) }; if (NODES[from].layer === NODES[to].layer) f.string(a.x, a.y, b.x, b.y, c, look, 0.16); else link(a.x, a.y, b.x, b.y, c, look); });
      f.string(KEY.x, KEY.y, T.x, T.y, late, { w: wide1(0.4), a: 0.66 * quiet(pick === TEXAS), t1: reach(20) }); link(at[PLACES].x, at[PLACES].y, KEY.x, KEY.y, tone(PLACES), { w: wide1(0.3), a: 0.66 * quiet(pick === TEXAS || pick === PLACES), t1: reach(20) });
      SAYS.forEach(([from, v]) => { const a = at[from]; rise(a.x, a.y, lerp(AR.x - AR.w * 0.42, AR.x + AR.w * 0.42, clamp((a.x - (AR.x - AR.w * 0.5)) / AR.w)), tone(from), { w: Math.min(P.line, wide1(v * 1.6)), a: Math.min(1, 0.72 * quiet(from === pick)), t1: reach(LAYERS) }); });
    }

    // The words over their strings.
    WORDS.forEach((t, i) => {
      const r = word[i], on = i === DALLAS ? lit : 0;
      f.of(i === DALLAS ? "dallas" : "", () => f.cell(r.x, r.y, Math.max(r.w, r.size), CHIP * r.size, ramp(3), { r: r.size * 0.36, a: on, id: i < 8 ? `w${i}` : undefined }));
      f.word(`word${i}`, t, r.x, r.y, { size: r.size, weight: on > 0.5 ? 600 : 500, tone: on > 0.5 ? "paper" : "ink", a: (1 - 0.5 * Math.sin(Math.PI * clamp(p1 / 0.5)) * (i > 1 ? 1 : 0.4)) * (wide || i !== DALLAS ? 1 : 1 - smooth(lin(p1, 0.04, 0.13)) * (1 - smooth(lin(p1, 0.26, 0.38)))) }); // in a tall room the answer passes where “Dallas” was
    });

    // The K and the Q neuron on their way into the attention head: triangles, up and down.
    const pair = (id: string, q: Spot, up: 1 | -1, on: number) => {
      if (on <= 0) return; const d = lerp(up > 0 ? P.key.d : P.query.d, P.most * 0.95, small) * on * (1 + 0.1 * s.at(id)), x = q.x, y = q.y, a = 1 - 0.6 * held;
      f.of(id, () => f.cell(x, y, d, d * 0.62, blend(C.paper, late, a), { tri: up, r: d * 0.045 }));
      label(f, `${id}w`, up > 0 ? (wide ? "K neuron" : "K") : wide ? "Q neuron" : "Q", wide || up < 0 ? x + d * 0.2 : x + d * 0.56, wide || up < 0 ? y - d * 0.36 - s.small * 0.75 : y - s.small * 0.2, s, { align: wide || up < 0 ? 0 : -1, a: smooth(on * 2 - 1) * smooth(1 - small * 2) * a });
      if (s.step > 1 && (p2 >= 1 || whole)) f.part({ id, x, y, w: Math.max(d, s.touch && !whole ? 40 : 18), h: Math.max(d * 0.62, s.touch && !whole ? 40 : 18), round: 8, name: up > 0 ? "K neuron 547" : "Q neuron 547", note: up > 0 ? "It fires on “Dallas” in layer 20 and writes that token’s value to its memory slot." : "It fires on “is” and reads that slot. The pair contributes 6.2 of the OV neuron’s 13.5.", href: "https://neuron-lens.com/qwen3.5-2b/L20/qk547" });
    };
    pair("key", K, 1, settle(lin(p2, 0.14, 0.32))); pair("query", Q, -1, settle(lin(p2, 0.18, 0.36)));

    // The neurons. Texas is slate while another run's value is in it.
    NODES.forEach((m, k) => {
      const n = at[k]; if (n.d < 0.4) return;
      const d = n.d * (1 + 0.3 * (k === pick ? focus : 0)), open = k === TEXAS ? smooth((held - 0.3) / 0.4) : 0, c = blend(C.paper, tone(k), lerp(1, 0.3, focus * (k === pick || STRINGS.some(([a, b]) => (a === pick && b === k) || (b === pick && a === k)) ? 0 : 1)));
      f.of(`g${k}`, () => { if (open > 0) f.cell(n.x, n.y, d, d, blend(c, C.no, open), { r: d * 0.25 }); else if (m.ov) f.channel(n.x, n.y, d * (large[k] ? 1 : 0.92), c); else f.neuron(n.x, n.y, d, c); });
    });
    // Each name beside its neuron.
    const names = 1 - smooth(lin(p4, 0.12, 0.26)), told = (k: number) => smooth(lin(grown[k], 0.75, 1)) * names, name = (id: string, t: string, x: number, y: number, a: number, align: -1 | 0 | 1 = -1, weight = 600) => { if (a > 0.004) f.word(id, t, x, y, { size: s.big, weight, align, display: weight > 500, tone: weight > 500 ? "ink" : "ink2", a }); };
    { const F = P.first, S = P.second, M = P.main, z = s.big; (wide ? ["Dallas–Fort Worth"] : ["Dallas–", "Fort Worth"]).forEach((t, i) => name(`fort${i}`, t, wide ? F.x + F.d * 0.5 : F.x - F.d * 0.1, F.y + F.d / 2 + z * (0.75 + 1.2 * i), told(FORT))); name("places", "Texas places", S.x, S.y - S.d / 2 - z * 0.75, told(PLACES), 0);
      name("texas", "Texas", M.x + M.d * 0.75, M.y, told(TEXAS) * (1 - smooth(held * 3))); if (held > 0.3) name("aside", "Texas", T.x - T.d * 0.8, T.y, told(TEXAS) * smooth((held - 0.6) / 0.4), 1, 500); }

    // What the other run puts in, in slate.
    RUNS.forEach((r, j) => {
      const v = there[j + 1]; if (v <= 0.5) return;
      const u = flow(clamp((v - 0.5) / 0.42)), a = smooth(u * 2.2), M = P.main, z = settle(u);
      f.of(`put${j}`, () => byHand(f, s, M.x, M.y, M.d * z, M.d * z, { r: M.d * z * 0.25, a, c: blend(C.wash2, C.rest, s.at(`put${j}`) * 0.6) }));
      if (wide) name(`put${j}`, r.main[6], M.x + M.d * 0.75, M.y, a); else r.main[6].split(" ").forEach((t, i, all) => name(`put${j}${i}`, t, M.x + M.d * 0.75, M.y + (i - (all.length - 1) / 2) * s.big * 1.2, a));
      const one = (unit: Unit, q: Spot, id: string) => { const d = q.d * settle(lin(u, 0.3, 1)); f.of(id, () => byHand(f, s, q.x, q.y, d, d, { r: unit[2] ? d * 0.25 : d / 2, a, c: blend(C.wash2, C.rest, s.at(id) * 0.6) })); if (v > 0.9) f.part({ id, x: q.x, y: q.y, w: Math.max(d, 40), h: Math.max(d, 40), round: d / 2, name: unit[6], note: `${kind(!!unit[2])} ${unit[3]} of layer ${unit[1]} at “${clean(unit[0])}” goes from ${signed(unit[4])} to ${signed(unit[5])}.`, href: page(unit[1], !!unit[2], unit[3]) }); };
      r.late.forEach((unit, q) => one(unit, P.more[q], `more${j}${q}`)); r.early.forEach((unit) => one(unit, P.early, `early${j}`));
      if (v > 0.9) f.part({ id: `put${j}`, x: M.x, y: M.y, w: Math.max(M.d, 44), h: Math.max(M.d, 44), round: 12, name: r.main[6], note: `OV neuron ${r.main[3]} goes from ${signed(r.main[4])} to ${signed(r.main[5])}. That is its activation in the ${r.city} run.`, href: page(20, true, r.main[3]) });
    });

    // The answer over all that leads to it.
    answer(f, s, `say-${now.says}`, now.says, lerp(1, now.p, up), AR, lerp(P.slot.size, P.head.size, up), { side: lerp(ROOM, SIDE, up), show: sure, number: smooth((up - 0.9) / 0.1), id: "answer" });

    // What answers.
    if (p4 > 0.95) NODES.forEach((m, k) => { const n = at[k], d = Math.max(n.d, P.pitch * 0.96); f.part({ id: `g${k}`, x: n.x, y: n.y, w: d, h: d, round: d / 2, name: m.name ? m.name[0].toUpperCase() + m.name.slice(1) : "No clear label", note: `${kind(m.ov)} ${m.n} of layer ${m.layer} at “${clean(m.word)}”. ${m.name ? `Label confidence: ${m.sure}%.` : "Neuron Lens has no confident label for it."}`, href: page(m.layer, m.ov, m.n) }); });
    else if (!whole) {
      if (p1 >= 1) [[FORT, "Dallas–Fort Worth", "Neuron 5734 of layer 3. It fires on all five Texas cities we tested and stays low on ten others."], [PLACES, "Texas places", "Neuron 3103 of layer 4. It is negative on all five Texas cities we tested and near zero on ten others."]].forEach(([k, name, note]) => { const n = at[k as number], m = NODES[k as number]; f.part({ id: `g${k}`, x: n.x, y: n.y, w: Math.max(n.d, 44), h: Math.max(n.d, 44), round: 22, name: name as string, note: note as string, href: page(m.layer, false, m.n) }); });
      if (p2 >= 1) f.part({ id: `g${TEXAS}`, x: T.x, y: T.y, w: Math.max(40, T.d), h: Math.max(40, T.d), round: T.d * 0.2, name: "Texas", note: held > 0.5 ? "OV neuron 549 of layer 20 is set to its activation on the other city. That value is negative." : "OV neuron 549 of layer 20. It fires on cities in Texas. Ablating it alone drops “Austin” from 42% to 9%.", href: page(20, true, 549) });
    }
    if (p1 >= 1) f.part({ id: "dallas", x: dw.x, y: dw.y, w: dw.w, h: Math.max(dw.h, 30), round: 8, name: whole ? "Limits of the graph" : "“Dallas”", note: whole ? "It omits thousands of neurons with small effects and does not explain the attention pattern." : "Anthropic’s graph for this sentence uses features of a separate transcoder. This one uses the model’s own neurons.", to: whole ? "attention-neurons" : "feature" });
    if (s.t > 0.8) f.part({ id: "answer", x: AR.x, y: AR.y, w: AR.w, h: AR.h, round: AR.h * 0.3, name: "The next token", note: whole ? "Ablating these 60 drops “Austin” from 42% to under 0.1%. Ablating 60 control neurons leaves 38% (median of five)." : `Probability of “${now.says}” in Qwen3.5-2B: ${Math.round(now.p * 100)}%.`, to: "logits" });
  },
} satisfies Scene;
