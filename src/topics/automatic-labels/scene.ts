import { blend } from "../../engine/colour";
import { held as slate } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { figure, HEAD } from "../introspection/figure";
import { CHIP, GAP, LABEL, plan, RIGHT, SETS, WRONG } from "./plan";

// Texts and labels are Neuron Lens's, for Qwen3.5-2B: L16 n2249 below zero, whose label holds, and L21 n3828 above zero, whose
// label doesn't. Claude Haiku 5.5 wrote both and gave each a confidence of 90%.

const OWN = 1, SECS = [0, 1.9, 2.2, 2.2];

export default {
  secs: SECS,
  controls: [
    { kind: "choice", id: "better", label: "Label", from: 3, until: 3, value: "claude", options: [{ value: "claude", label: "Claude’s label" }, { value: "feet", label: "Our label" }] },
  ],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, P = plan(s), z = P.z, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), rise = s.still ? 1 : clamp((s.t - 0.5) / 1.5), told = p1 > 0 ? 1 : rise;
    const u1 = flow(lin(p1, 0.04, 0.5)), u2 = flow(lin(p2, 0.12, 0.46)), u3 = flow(lin(p3, 0.1, 0.44)), own = blend(C.ramp(16 / 23), C.ramp(21 / 23), u3), wire = clamp(Math.min(w * 0.6, h) * 0.013, 3, 7);
    // Our own label was not written by the model: then it leaves, and the label stands where the strands meet.
    const ours = s.to("ours", s.step === 3 && s.state.better === "feet" ? 1 : 0, 0.8), stays = 1 - smooth(ours * 2);
    const bot = { x: lerp(P.bot[0].x, P.bot[1].x, u1), y: lerp(P.bot[0].y, P.bot[1].y, u1), H: lerp(P.bot[0].H, P.bot[1].H, u1) }, tag = { x: lerp(P.tag[0].x, P.tag[1].x, u1), y: lerp(P.tag[0].y, P.tag[1].y, u1), z: lerp(P.tag[0].z, P.tag[1].z, u1) }, base = bot.y + bot.H * HEAD.y, ear = bot.x - bot.H * 0.47, other = bot.x + bot.H * 0.47, crown = base - bot.H;

    // The strands from the texts to the model. At first all three come from the neuron, and later from its three texts. In the test one goes back, to the text the other model picks.
    const here = p3 > 0.28 ? 2 : p2 > 0.28 ? 1 : 0, now = P.sets[here], strands = [0, 1, 2].map((i) => {
      if (here === 2) return [0, flow(lin(p3, 0.48 + 0.06 * i, 0.74 + 0.06 * i))];
      if (here === 1) return i === OWN ? [1 - flow(lin(p2, 0.68, 0.94)) * (1 - flow(lin(p3, 0, 0.2))), 1] : [1, 1];
      return [flow(lin(p2, 0.03 * i, 0.22 + 0.03 * i)), smooth(lin(told, 0.05, 0.4))];
    }), first = here === 0 ? u1 : 1;
    if (wide) strands.forEach(([t0, t1], i) => {
      if (t1 <= t0) return;
      const line = now[Math.min(i, now.length - 1)], x = lerp(P.one.x + P.one.d / 2, line.x1 + z * 0.5, first), y = lerp(P.one.y + (i - 1) * wire * 0.9, line.y, first), to = bot.y + (here === 1 ? 0 : (i - 1) * wire * 0.9), m = lerp(x, ear, 0.55);
      f.curve(x, y, m, y, m, to, ear + 3, to, own, { w: here === 1 ? wire * 1.7 : wire, t0, t1, yarn: 3 + i, silk: true });
    });
    else { // In a high room one strand comes down through the lit words.
      const mid = now.length - 1, [t0, t1] = strands[here === 1 ? OWN : 2], X = lerp(P.one.x, now[0].X, first), a = lerp(P.one.y, now[here === 1 ? mid : 0].y, first), b = lerp(P.one.y, now[mid].y, first), all = crown - a, cut = (b - a) / all, m = lerp(b, crown, 0.5), look = { w: wire * 1.5, yarn: 3, silk: true };
      if (t1 > t0) { if (b - a > 1 && t0 < cut) f.curve(X, a, X, lerp(a, b, 0.33), X, lerp(a, b, 0.67), X, b, own, { ...look, t0: clamp(t0 / cut), t1: clamp(t1 / cut), piece: true }); if (t1 > cut) f.curve(X, b, X, m, bot.x, m, bot.x, crown + 3, own, { ...look, t0: clamp((t0 - cut) / (1 - cut)), t1: clamp((t1 - cut) / (1 - cut)), run: b - a }); }
    }
    // And from the model to the label.
    const to = here === 2 ? flow(lin(p3, 0.76, 0.92)) * stays : smooth(lin(told, 0.4, 0.75)) * (1 - flow(lin(p3, 0, 0.2)));
    if (to > 0.003) { const look = { w: wire * 1.7, t1: to, yarn: 9, silk: true }; if (wide) f.string(other - 3, bot.y, tag.x - tag.z * 0.5, bot.y, own, look); else f.string(bot.x, base - 3, bot.x, tag.y - tag.z * (here === 2 ? 0.96 : 0.85), own, look); }

    // Its texts: the neuron comes apart into the words at which it fires. For the test two others take the place of these, and then those of another neuron.
    const chosen = smooth(lin(p2, 0.86, 0.98)), shown = [1 - lin(p2, 0, 0.18), lin(p2, 0.34, 0.52) * (1 - lin(p3, 0, 0.14)), lin(p3, 0.32, 0.48)], seat = (i: number) => { const at = (k: number) => P.sets[k][Math.min(i, P.sets[k].length - 1)], a = at(0), b = at(1), c = at(2), q = (g: (l: typeof a) => number) => lerp(lerp(g(a), g(b), u2), g(c), u3); return { X: q((l) => l.X), y: q((l) => l.y), w: q((l) => l.w) }; };
    if (p1 > 0) for (const i of [2, 0, 1]) { // the third comes and goes from under the second
      const q = seat(i), third = i === 2 ? 1 - smooth(lin(p2, 0.12, 0.34)) + smooth(lin(p3, 0.12, 0.34)) : 1, lit = clamp(1 - smooth(lin(p2, 0.06, 0.24)) + (i === OWN ? chosen : 0) + smooth(lin(p3, 0.4 + 0.08 * i, 0.52 + 0.08 * i))), at = `r${i}`, d = P.one.d * (1 - 0.5 * u1);
      f.of(at, () => f.cell(lerp(P.one.x, q.X, u1), lerp(P.one.y, q.y, u1), lerp(d, q.w, u1) * third, lerp(d, CHIP * z, u1) * third, blend(blend(C.wash2, own, lit), C.ink, s.at(at) * 0.1), { r: lerp(d / 2, z * 0.36, u1), id: ["w2", "w7", "answer"][i], a: third > 0.02 ? 1 : 0 }));
      SETS.forEach((set, k) => {
        const t = set[i], a = smooth(shown[k]) * (k ? 1 : smooth(lin(p1, 0.38 + 0.06 * i, 0.56 + 0.06 * i))); if (!t || a <= 0.004) return;
        const l = P.sets[k][i], y = k === here ? q.y : l.y, mine = k === 1 && i !== OWN ? 1 - chosen : 1, side = a * lerp(0.5, 1, mine);
        f.word(`${at}${k}`, t.word, l.X, y, { size: z, weight: 600, tone: lit > 0.5 ? "paper" : "ink", a: a * lerp(k ? 0.6 : 0.75, 1, lit > 0.5 ? 1 : mine) });
        f.word(`${at}${k}l`, t.left, l.X - l.w / 2 - GAP * z, y, { size: z, align: 1, tone: "ink", a: side });
        f.word(`${at}${k}r`, t.right, l.X + l.w / 2 + GAP * z, y, { size: z, align: -1, tone: "ink", a: side });
      });
    }
    // The neuron itself, as long as it is one disc.
    const disc = 1 - smooth(u1 * 5); if (disc > 0.004) f.of("neuron", () => f.neuron(P.one.x, P.one.y, P.one.d * (1 + 0.08 * s.at("neuron")), own, disc));

    // The model. For the test it is another one, in another color. Its eyes go to what it reads.
    if (stays > 0.004) {
      const blink = s.still ? 1 : 1 - Math.max(0, 1 - Math.abs(((s.t + 1.2) % 4.6) - 0.1) * 10), look = -smooth(lin(p1, 0.4, 0.6)) * (1 - 2 * smooth(lin(p2, 0.1, 0.3)) * (1 - smooth(lin(p2, 0.58, 0.74))));
      figure(f, s, bot.x, base + bot.H * 0.02 * (1 - stays), bot.H * lerp(0.86, 1, stays), blend(C.paper, blend(C.ramp(0.45), C.ramp(0.04), smooth(lin(p2, 0.08, 0.36)) * (1 - smooth(lin(p3, 0.08, 0.36)))), stays), { open: blink, look: wide ? { x: look, y: 0 } : { x: 0, y: look } });
    }

    // The label. One that holds stands there in ink, one that doesn't on slate.
    const align = wide ? -1 : 0, one = (1 - smooth(lin(p3, 0, 0.16))) * (p1 > 0 ? 1 : smooth(lin(rise, 0.66, 0.95))), bad = smooth(lin(p3, 0.86, 1)) * stays, good = smooth(ours * 2 - 1), wrong = measure(WRONG, tag.z, 600) + tag.z * 1.24;
    if (one > 0.004) f.word("l", LABEL, tag.x, tag.y, { size: tag.z, weight: 600, display: true, align, tone: "ink", a: one });
    if (bad > 0.004) { const x = wide ? tag.x + wrong / 2 - tag.z * 0.5 : tag.x; slate(f, s, x, tag.y, wrong, tag.z * 1.9, { r: tag.z * 0.5, a: bad }); f.word("c", WRONG, x, tag.y, { size: tag.z, weight: 600, display: true, tone: "ink", a: bad }); }
    if (good > 0.004) f.word("f", RIGHT, wide ? ear + z * 0.6 : bot.x, wide ? bot.y : crown + s.word, { size: s.word, weight: 600, display: true, align, tone: "ink", a: good });

    // What answers.
    if (s.t > 0.8 && ![p1, p2, p3].some((p) => p > 0 && p < 1)) {
      const href = `https://neuron-lens.com/qwen3.5-2b/${here === 2 ? "L21/n3828" : "L16/n2249"}`;
      if (!s.step) f.part({ id: "neuron", x: P.one.x, y: P.one.y, w: Math.max(48, P.one.d), h: Math.max(48, P.one.d), round: 30, name: "Neuron 2249 of layer 16", note: "One of 147,456 MLP neurons in Qwen3.5-2B. This label is for its negative side.", href });
      else SETS[here].forEach((t, i) => { const l = now[i]; f.part({ id: `r${i}`, x: (l.x0 + l.x1) / 2, y: l.y, w: l.x1 - l.x0 + 8, h: Math.min(Math.max(40, CHIP * z), Math.abs(now[1].y - now[0].y)), round: z * 0.36, name: here === 1 ? (i === OWN ? "This neuron’s text" : "Another neuron’s text") : `Neuron ${here === 2 ? "3828 of layer 21" : "2249 of layer 16"} at “${t.word}”`, note: `“${t.all}”`, ...(here === 1 && i !== OWN ? {} : { href }) }); });
      if (stays > 0.5) f.part({ id: "bot", x: bot.x, y: base - bot.H / 2, w: bot.H * 0.96, h: bot.H, round: 16, name: here === 1 ? "Claude Sonnet 5.5" : "Claude Haiku 5.5", note: ["Its input: the neuron’s top-activating texts and the tokens it promotes.", "It read five texts and the neuron’s top tokens. Its confidence in the label is 90%.", "It got the label and two texts and had to pick the right one. Accuracy: 88% over 150 neurons.", "It was 90% confident here too. The top token “plant” refers to planting a foot."][s.step] });
    }
  },
} satisfies Scene;
