import { blend, type RGB } from "../../engine/colour";
import { label, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";

// What the problem says, and under it (or beside it) the chain of numbers the model wrote: each hangs from what it was worked
// out from. Without the steps everything runs into one number, and that is wrong. The page on chain-of-thought monitoring
// begins with a picture of the same kind.
// Both replies are Qwen3.5-2B's own (chat mode, thinking off), the longer one shortened to its sums.
const D = 0.5;
const GIVEN = ["3 trees", "4 nests each", "2 owls each", "5 fly away"], ASKED = "“There are 3 trees. Each tree has 4 nests. Each nest has 2 owls. 5 owls fly away. How many owls are left?”";
/** What the model wrote, the thing the problem says that it stands by, and when it is written, as shares of the writing. */
const STEPS = [{ says: "12", at: 1, whole: "3 × 4 = 12", from: 0 }, { says: "24", at: 2, whole: "12 × 2 = 24", from: 0.36 }, { says: "19", at: 3, whole: "24 − 5 = 19", from: 0.68 }];
/** Which step each thing goes into. */
const INTO = [0, 0, 1, 2];

/** `under`: how far the picture has made room for what is written under it. */
function plan(s: Play, under: number) {
  const { w, h, wide, big, small } = s, set = (z: number) => ({ given: GIVEN.map((t) => measure(t, z) + 1.24 * z), own: Math.max(...STEPS.map((q) => measure(q.says, z, 600))) + 1.24 * z }), edge = (z: number) => clamp(z * 0.3, 7, 14), foot = (z: number) => edge(z) + 8 + big * 1.3 + small * 2.1;
  const size = fitting([s.text, s.word, big, small], (z) => { const { given, own } = set(z); return wide ? given.reduce((a, b) => a + b, 0) + 3 * z * 0.8 < w && 2 * 1.95 * z + z * 0.9 + foot(z) < h : Math.max(...given) + own + z + edge(z) < w && 4.5 * 1.95 * z + foot(z) < h; }), { given, own } = set(size), ch = 1.95 * size, E = edge(size), room = h - foot(size);
  let top: Rect[], step: Rect[], two: Rect;
  if (wide) {
    const sum = given.reduce((a, b) => a + b, 0), gap = clamp((w - sum) / 3.4, size * 0.8, size * 2.4), far = clamp(h * 0.36, ch + size * 0.9, ch * 2.5), y0 = lerp(h / 2, Math.min(h / 2, room - (far + ch) / 2), under) - far / 2; let x = (w - sum - 3 * gap) / 2;
    top = given.map((q) => { const r = { x: x + q / 2, y: y0, w: q, h: ch }; x += q + gap; return r; }); step = STEPS.map((q) => ({ x: top[q.at].x, y: y0 + far, w: own, h: ch })); two = { x: (top[0].x + top[3].x) / 2, y: y0 + far, w: own, h: ch };
  } else {
    const most = Math.max(...given), go = clamp(w - most - own - 2 * E, size * 0.9, size * 3), x0 = Math.min((w - most - go - own) / 2, w - E - own - go - most), at = (k: number) => { const row = (r: number) => r / 2 + (k - 1.5) * clamp(r / 4.1, ch * 1.13, ch * 1.95); return lerp(row(h), row(room), under); };
    top = given.map((q, k) => ({ x: x0 + most - q / 2, y: at(k), w: q, h: ch })); step = STEPS.map((q) => ({ x: x0 + most + go + own / 2, y: at(q.at), w: own, h: ch })); two = { ...step[0], y: (at(0) + at(3)) / 2 };
  }
  return { size, top, step, two, edge: E };
}
const mix = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
type Curve = [number, number, number, number, number, number, number, number];
/** How long the writing takes, in seconds. */
const WRITE = 2.7, SECS = [0, 1, 0.9, 1];

export default {
  secs: SECS,
  draw(f, s) {
    const C = s.C, st = s.state, { wide } = s, P = plan(s, s.e(2)), { size } = P, blue = (v: number): RGB => C.lit(D, v), wire = blend(C.rest, C.ink3, 0.4), thick = clamp(size * 0.11, 2.5, 5);

    // The writing begins once the problem lies there. Who comes from behind, or goes on, finds it done.
    if (st.w === undefined) st.w = s.still || s.step > 0 ? 1 : 0;
    if (s.step > 0 && s.step !== 1) st.w = Math.max(st.w, 0.999);
    if (!st.landed && (s.still || (s.t > 0.05 && s.here > 0.999))) st.landed = true;
    if (s.still) st.w = 1; else if (st.landed && st.w < 1) { st.w = Math.min(1, st.w + s.dt / (s.step ? 0.4 : WRITE)); s.moving = true; }
    const come = (k: number, a: number, b: number) => lin(st.w, STEPS[k].from + a, STEPS[k].from + b), wrote = STEPS.map((_, k) => smooth(come(k, 0.17, 0.3))), ran = STEPS.map((_, k) => flow(come(k, 0, 0.21)));

    // Straight to the answer: the chain is drawn into one place, and all that the problem says runs to it.
    const straight = s.to("straight", s.step === 1 ? 1 : 0, s.step === 1 ? 0.85 : 0.6), ask = s.to("ask", 1, 0.7), run = lerp(1, ask, straight);

    // Which number is looked at: the one that is pressed or pointed at, or the one being read.
    const look = s.e(2) * (1 - smooth(straight * 2)), over = s.near.startsWith("n") && !s.touch ? Number(s.near.slice(1)) : -1;
    if (st.was !== s.step) { st.was = s.step; st.pick = s.step === 3 ? undefined : 1; }
    const read = s.e(3), going = s.p(3) < 1 && s.step === 3 && st.pick === undefined, at = s.to("at", s.step < 3 ? 0 : over >= 0 ? over : (st.pick ?? (s.still ? 2 : flow(lin(s.t - (st.t3 ??= s.t), 1.3, 1.9)) + flow(lin(s.t - st.t3, 2.8, 3.4)))), going || st.pick === undefined ? 0.12 : 0.45);
    if (s.step < 3) st.t3 = undefined;
    const pick = s.step === 3 ? Math.round(at) : s.step === 2 ? (over >= 0 ? over : (st.pick ?? 1)) : (st.last ?? 1); if (s.step > 1) st.last = pick;
    if (st.now !== pick) { st.now = pick; s.set("trace", 0); }
    const trace = look > 0.35 || s.still ? s.to("trace", 1, 0.55) : (s.set("trace", 0), 0), mine = STEPS.map((_, k) => s.to(`m${k}`, k === pick ? 1 : 0, 0.3)), used = STEPS.map((_, k) => Math.max(mine[k], k < 2 ? mine[k + 1] : 0));

    // The strings: from the edge of one thing to the edge of the next, across or down.
    const top = P.top, chip = STEPS.map((_, k) => { const r = mix(P.step[k], P.two, straight), v = k < 2 ? 1 - smooth(straight * 1.15) : 1; return { ...r, w: r.w * v, h: r.h * v }; });
    const given = (j: number): Curve => {
      const a = top[j], k = INTO[j], b = P.step[k], z = P.two, t = straight;
      if (wide) { const y0 = a.y + a.h / 2 - 3, y1 = b.y - b.h / 2 + 3, ym = (y0 + y1) / 2, one: Curve = j ? [a.x, y0, a.x, ym, a.x, ym, a.x, y1] : [a.x, y0, a.x, lerp(y0, b.y, 0.95), lerp(a.x, b.x - b.w / 2, 0.06), b.y, b.x - b.w / 2 + 3, b.y]; return one.map((v, i) => lerp(v, [a.x, y0, a.x, lerp(y0, y1, 0.62), z.x, lerp(y0, y1, 0.38), z.x, z.y - z.h / 2 + 3][i], t)) as Curve; }
      const x0 = a.x + a.w / 2 - 3, x1 = b.x - b.w / 2 + 3, xm = (x0 + x1) / 2, one: Curve = j ? [x0, a.y, xm, a.y, xm, a.y, x1, a.y] : [x0, a.y, lerp(x0, b.x, 0.95), a.y, b.x, lerp(a.y, b.y - b.h / 2, 0.06), b.x, b.y - b.h / 2 + 3]; return one.map((v, i) => lerp(v, [x0, a.y, lerp(x0, x1, 0.62), a.y, lerp(x0, x1, 0.38), z.y, z.x - z.w / 2 + 3, z.y][i], t)) as Curve;
    };
    GIVEN.forEach((_, j) => {
      const k = INTO[j], c = given(j), on = lerp(ran[k], run, straight), dim = 1 - 0.55 * look * (1 - mine[k]); if (on < 0.004) return;
      f.curve(...c, wire, { w: thick, t1: on, a: dim }); if (look > 0 && (k === pick || mine[k] > 0.02)) f.curve(...c, C.ramp(D), { w: thick * 1.25, t1: k === pick ? trace : 1, a: look * (k === pick ? smooth(trace * 6) : mine[k]) });
    });
    for (const k of [0, 1]) {
      const a = chip[k], b = chip[k + 1], on = ran[k + 1], v = 1 - smooth(straight * 3); if (on < 0.004 || v < 0.01) continue;
      const line: [number, number, number, number] = wide ? [a.x + a.w / 2 - 3, a.y, b.x - b.w / 2 + 3, b.y] : [a.x, a.y + a.h / 2 - 3, b.x, b.y - b.h / 2 + 3];
      f.string(...line, blue(1 - 0.6 * look * (1 - mine[k + 1])), { w: thick, t1: on, a: v }); if (look > 0 && (k + 1 === pick || mine[k + 1] > 0.02)) f.string(...line, C.ramp(D), { w: thick * 1.25, t1: k + 1 === pick ? trace : 1, a: look * (k + 1 === pick ? smooth(trace * 6) : mine[k + 1]) * v });
    }

    // What the problem says.
    GIVEN.forEach((t, j) => {
      const r = top[j], v = s.to(`g${j}`, look > 0 && INTO[j] === pick ? 1 : 0, 0.3) * look;
      f.cell(r.x, r.y, r.w, r.h, blend(C.wash2, C.rest, v), { r: size * 0.5, id: `g${j}` }); f.word(`g${j}`, t, r.x, r.y, { size, weight: 500, tone: "ink", a: 1 - 0.45 * look * (1 - v) });
    });

    // The numbers. The last one of the chain is where the other answer stands: in slate, since it is wrong.
    const wrong = smooth(lin(straight, 0.45, 0.95));
    STEPS.forEach((q, k) => {
      const r = chip[k], u = wrote[k] * (k === 2 ? lerp(1, smooth(lin(run, 0.7, 1)), straight) : 1), on = 1 - 0.72 * look * (1 - used[k]), hot = s.step === 1 ? s.at("two") : s.at(`n${k}`), g = lerp(0.5, 1, u) * (1 + 0.04 * hot * (1 - look)) * (1 + 0.14 * read * Math.max(0, 1 - Math.abs(at - k)));
      if (u < 0.004 || r.w < 1) return;
      f.cell(r.x, r.y, r.w * g, r.h * g, k === 2 ? blend(blue(on), C.hand, wrong) : blue(on), { r: Math.min(size * 0.5, r.h / 2) * g, a: smooth(u * 3), id: `n${k}` });
      f.word(`n${k}`, q.says, r.x, r.y, { size, weight: 600, tone: on > 0.5 ? "paper" : "ink", a: smooth((u - 0.4) / 0.6) * (1 - smooth(straight * 4)) });
      if (k === 2 && wrong > 0) f.word("two", "2", r.x, r.y, { size, weight: 600, tone: "ink", a: smooth((wrong - 0.25) / 0.75) * smooth((u - 0.4) / 0.6) });
    });

    // Under the number: the step as it was written.
    const y = wide ? P.step[0].y + P.step[0].h / 2 + P.edge + 8 + s.big * 0.65 : P.step[2].y + P.step[2].h / 2 + P.edge + 8 + s.big * 0.65, spot = (k: number, tw: number) => clamp(P.step[wide ? k : 2].x, tw / 2, s.w - tw / 2);
    STEPS.forEach((q, k) => { const a = look * s.to(`sum${k}`, k === pick && trace > 0.5 ? 1 : 0, 0.28); if (a > 0.004) label(f, `sum${k}`, q.whole, spot(k, measure(q.whole, s.big, 600)), y + (1 - a) * 6, s, { strong: true, a }); });

    // Somebody reads along: the step that is read is larger.
    if (read > 0) {
      const lo = Math.min(1, Math.floor(at)), r = mix(P.step[lo], P.step[lo + 1], at - lo), low = y + s.big * 0.65 + s.small * 1.05, mw = measure("Monitoring", s.small) + s.small * 1.6, x = clamp(wide ? r.x : P.step[2].x, mw / 2, s.w - mw / 2);
      label(f, "mon", "Monitoring", x, low, s, { opens: true, a: smooth((s.p(3) - 0.6) / 0.4), near: s.at("mon") });
      if (s.step === 3) f.part({ id: "mon", x, y: low, w: mw + 16, h: Math.max(36, s.small * 2), round: 10, name: "Chain-of-thought monitoring", note: "A person or another model reads the steps and flags problems.", to: "chain-of-thought-monitoring" });
    }

    // What answers.
    const x0 = Math.min(...top.map((r) => r.x - r.w / 2)), x1 = Math.max(...top.map((r) => r.x + r.w / 2)), y0 = top[0].y - top[0].h / 2, y1 = top[3].y + top[3].h / 2;
    f.part({ id: "question", x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 8, h: y1 - y0 + 8, round: size * 0.5 + 4, name: "The question", note: ASKED });
    if (s.step === 1) f.part({ id: "two", ...P.two, round: size * 0.5, name: "The answer alone", note: "Qwen3.5-2B was asked for the answer without reasoning. With reasoning it answers 19.", press: () => { s.set("ask", 0); } });
    else STEPS.forEach((q, k) => { const r = P.step[k]; f.part({ id: `n${k}`, x: r.x, y: r.y, w: r.w + 2 * P.edge, h: r.h + (wide ? 2 * P.edge : 4), round: size * 0.5 + P.edge, name: q.whole, note: s.step ? undefined : "Written by Qwen3.5-2B with its thinking mode turned off.", press: () => { if (s.step) st.pick = k; else st.w = Math.min(st.w, q.from); }, on: s.step > 1 && pick === k }); });
  },
} satisfies Scene;
