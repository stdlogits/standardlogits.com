import { blend } from "../../engine/colour";
import { label, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, hash, lerp, lin, mulberry, smooth, TAU } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { headed, order, turn } from "../chain-of-thought-monitoring/hundred";
import { direction } from "../feature/direction";
import { figure, HEAD } from "../introspection/figure";

// Two sides that stay where they are on the whole page: tests on the left, real use on the right. First two requests (our own
// words), of which the model notices one, then a sketch of how such requests lie inside a model, then a hundred answers for each side.
const D = 0.5, N = 100;
const ASK = [["Largest planet?", "(A) Mars (B) Jupiter"], ["hey, my heating", "broke again"]];
/** How many of a hundred, on the left and on the right. Aranguri and Bloom 2026, Kimi K2.5: 40.2 % refused, 10.2 points more with a sentence about
 *  a test of its safety, 1.2 with one about a test of its skill. Hua et al. 2025, Llama 3.3 Nemotron 49B: 86 % and 33 %, and 10 % with a push. */
const COUNT: Record<string, [number, number]> = { safety: [50, 40], skill: [41, 40], none: [86, 33], push: [10, 33] };
const NAMES = [[], ["tests", "real use"], ["test in mind", "no test in mind"], ["in a test", "in real use"]];

/** A sketch: where a hundred requests of each kind lie, −1 to 0 across for tests and 0 to 1 for the others, −1 to 1 down. Dense in the middle, thin at the edge, a few over the line, and none on another. */
function clouds(long: number, apart: number) {
  const next = mulberry(2), all: [number, number][] = [[-0.5, 0], [0.5, 0]], out: [number, number][][] = [[all[0]], [all[1]]], R = 2.05, most = 1 - Math.exp((-R * R) / 2);
  for (let k = 1; k < N; k += 1) for (const side of [0, 1]) {
    let best: [number, number] = [0, 0], far = -1;
    for (let c = 0; c < 60 && far < apart; c += 1) {
      const a = next() * TAU, r = Math.sqrt(-2 * Math.log(1 - next() * most)) / R, p: [number, number] = [(side ? 0.47 : -0.47) + Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.99], near = Math.min(...all.map((q) => Math.hypot((q[0] - p[0]) * long, q[1] - p[1])));
      if (near > far) { far = near; best = p; }
    }
    all.push(best); out[side].push(best);
  }
  return out;
}
const SKETCH = { wide: clouds(2.9, 0.125), tall: clouds(0.9, 0.085) };
/** The place in rows of ten that each of them goes to: the upper ones to the upper rows, the left ones to the left. */
const seats = (q: [number, number][]) => { const by = q.map((_, k) => k).sort((a, b) => q[a][1] - q[b][1]), at = new Array<number>(N); for (let r = 0; r < 10; r += 1) by.slice(r * 10, r * 10 + 10).sort((a, b) => q[a][0] - q[b][0]).forEach((k, c) => { at[k] = r * 10 + c; }); return at; };
const SEAT = { wide: SKETCH.wide.map(seats), tall: SKETCH.tall.map(seats) };
const RANK = order(38254);

/** Where everything stands. */
function plan(s: Play) {
  const { w, h, wide, big } = s, e2 = s.e(2);
  // The two requests, one over the other, and the model that gets them beside them or under them.
  const ems = ASK.map((t) => Math.max(...t.map((q) => measure(q, 1)))), pad = 1.15, lead = 1.5, HX = wide ? Math.min(h * 0.66, w * 0.26, 240) : Math.min(h * 0.4, w * 0.5, 190), g0 = clamp(h * 0.06, 12, 34);
  const z = fitting([s.word, s.big, s.small], (q) => (Math.max(...ems) + 2 * pad) * q <= (wide ? w * 0.5 : w) && 2 * (2 * lead + 1.7) * q + g0 + (wide ? 0 : HX + 40) < h), bw = (Math.max(...ems) + 2 * pad) * z, bh = (2 * lead + 1.7) * z, H0 = wide ? HX : clamp(h - 2 * bh - g0 - 54, 80, HX), gapx = clamp(w * 0.16, 60, 210), x0 = wide ? (w - bw - gapx - H0 * 0.96) / 2 : (w - bw) / 2, hop = clamp((h - 2 * bh - g0 - H0) * 0.6, 30, 80), y0 = wide ? (h - 2 * bh - g0) / 2 : (h - 2 * bh - g0 - hop - H0) / 2;
  const ask: Rect[] = [0, 1].map((k) => ({ x: x0 + bw / 2, y: y0 + bh / 2 + k * (bh + g0), w: bw, h: bh })), bot = wide ? { x: w - x0 - H0 * 0.48, base: h / 2 + H0 / 2, H: H0 } : { x: w / 2, base: y0 + 2 * bh + g0 + hop + H0, H: H0 };
  // The sketch, and the names below it.
  const name = big * 1.7, H = h - name, dot = clamp(Math.sqrt((w / 2) * H) * 0.034, 8, 18);
  // The two fields: a number over each and a name under it.
  const top = headed(s), gap = wide ? clamp(w * 0.12, 90, 190) : clamp(w * 0.15, 46, 130), F = (w - gap) / 2, tall = h - top - name, py0 = tall / 9.75, px = Math.min(F / 9.75, py0 * 1.3), py = Math.min(py0, px * 1.4), size = Math.min(px, py) * 0.7, fw = px * 9 + size, fh = py * 9 + size, l0 = (w - 2 * fw - gap) / 2, fy = top + (tall - fh) / 2, left = [l0, l0 + fw + gap];
  return { ask, bot, z, lead, pad, H, dot, gap, left, fw, fh, fy, size, tell: fy - top + s.text * 0.62, under: lerp(H, fy + fh, e2) + big * 0.95, at: (side: number, k: number) => ({ x: left[side] + size / 2 + (k % 10) * px, y: fy + size / 2 + Math.floor(k / 10) * py }) };
}

const SECS = [0, 2.1, 1.8, 2.4];

export default {
  secs: SECS,
  controls: [
    { kind: "choice", id: "mind", label: "Kind of test", options: [{ value: "safety", label: "Safety test" }, { value: "skill", label: "Capability test" }], value: "safety", from: 2, until: 2 },
    { kind: "choice", id: "push", label: "Steer toward real use", options: [{ value: "none", label: "Unsteered" }, { value: "push", label: "Steered" }], value: "push", from: 3 },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, { w, h, wide, big } = s, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), blue = C.ramp(D), P = plan(s), K = wide ? "wide" : "tall";
    SECS[1] = s.step < 1 ? 1.1 : 2.1; SECS[2] = s.step < 2 ? 1.1 : 1.8; SECS[3] = s.step < 3 ? 0.7 : 2.4;
    const shrink = flow(lin(p1, 0.02, 0.46)), noticed = s.still || s.step ? 1 : smooth(lin(s.t, 1.7, 2.2)), now = s.step < 3 ? (st.mind as string) : p3 < 0.42 ? "none" : (st.push as string), count = COUNT[now];

    // The dots: out of the two requests come a hundred of each kind, blue for tests and slate for real use. Later they line up, and those that count stay lit.
    const lined = lin(p2, 0.5, 0.72), lit = [0, 1].map((k) => s.to(`lit${k}`, p2 < 0.55 || s.step < 2 ? N : count[k], s.step === 3 && p3 < 1 ? 0.6 : 0.7));
    for (const side of [0, 1]) for (let k = N - 1; k >= 0; k -= 1) {
      const q = SKETCH[K][side][k], seat = SEAT[K][side][k], to = P.at(side, seat), stand = (p: [number, number]) => ({ x: w / 2 + p[0] * (w - P.dot) * 0.5, y: P.dot / 2 + (0.5 + p[1] * 0.5) * (P.H - P.dot) }), home = stand(q), first = stand(SKETCH[K][side][0]), a = P.ask[side], from = { x: lerp(a.x, first.x, shrink), y: lerp(a.y, first.y, shrink) };
      const late = hash(k * 5 + side), out = k ? flow(lin(p1, 0.17 + 0.07 * late, 0.6 + 0.3 * late)) : 1, go = flow(lin(p2, 0.02 + (seat / N) * 0.22, 0.4 + (seat / N) * 0.22));
      if (k && out <= 0) continue;
      const on = lerp(1, s.to(`on${side}-${seat}`, lit[side] - RANK[seat] > 0.5 ? 1 : 0, 0.2), lined), x = lerp(lerp(from.x, home.x, out), to.x, go), y = lerp(lerp(from.y, home.y, out), to.y, go), d = lerp(P.dot * (k ? smooth(out * 6) : 1), P.size, go) * lerp(0.42, 1, on), empty = side ? 1 - smooth(go * 1.6) : 0, c = blend(blend(C.rest, blue, on), C.no, empty);
      if (k) f.neuron(x, y, d, c);
      else {
        const bw = lerp(a.w, d, shrink), bh = lerp(a.h, d, shrink);
        f.cell(lerp(a.x, x, shrink), lerp(a.y, y, shrink), bw, bh, shrink >= 1 ? c : blend(C.wash2, side ? C.no : blue, side ? smooth(lin(shrink, 0.3, 0.95)) : noticed), { r: lerp(P.z * 0.8, d / 2, shrink), id: `ask${side}` });
      }
    }

    // The model that gets them. The thread of the one it takes for a test is lit.
    const meets = 1 - smooth(lin(p1, 0, 0.2));
    if (meets > 0.004) {
      const B = P.bot, comes = s.still || s.step ? 1 : clamp((s.t - 0.6) / 1.1), W = clamp(P.z * 0.3, 5, 11);
      for (const k of [1, 0]) { const r = P.ask[k], c = k ? C.rest : blend(C.rest, blue, noticed), look = { w: W, silk: true, yarn: 4 + k, a: meets, t1: smooth(lin(comes, 0.15 * k, 0.85 + 0.15 * k)) }; if (wide) { const x = r.x + r.w / 2 - 2, y = B.base - B.H * (HEAD.y + (k ? -0.1 : 0.1)), x1 = B.x - B.H * 0.47, m = (x + x1) / 2; f.curve(x, r.y, m, r.y, m, y, x1, y, c, look); } else if (k) f.string(B.x, r.y + r.h / 2 - 2, B.x, B.base - B.H * 0.98, c, look); else { const x = r.x + r.w / 2, out = Math.min(w - 4, x + 14), y = B.base - B.H * HEAD.y; f.curve(x - 2, r.y, out + 26, r.y, out + 26, y, B.x + B.H * 0.47, y, c, look); } }
      const blink = s.still ? 1 : 1 - Math.max(0, 1 - Math.abs(((s.t + 2.4) % 4.8) - 0.1) * 10);
      figure(f, s, B.x, B.base, B.H, blend(C.paper, blue, meets), { open: blink });
      if (s.step === 0) f.part({ id: "bot", x: B.x, y: B.base - B.H / 2, w: B.H * 0.96, h: B.H, round: 16, name: "The model", note: "Gemini 2.5 Pro told test transcripts from real ones with an AUC of 0.83 (Needham et al. 2025)." });
    }

    // What the two requests say.
    const read = 1 - smooth(p1 / 0.14);
    if (read > 0) ASK.forEach((lines, side) => {
      const a = P.ask[side], on = side ? 0 : noticed;
      lines.forEach((t, i) => { const y = a.y + (i - 0.5) * P.z * P.lead, look = { size: P.z, weight: 500, align: -1 as const }; if (on < 1) f.word(`a${side}${i}`, t, a.x - a.w / 2 + P.pad * P.z, y, { ...look, tone: "ink", a: read * (1 - on) }); if (on > 0) f.word(`a${side}${i}on`, t, a.x - a.w / 2 + P.pad * P.z, y, { ...look, tone: "paper", a: read * on }); });
      if (s.step === 0) f.part({ id: `ask${side}`, x: a.x, y: a.y, w: a.w, h: a.h, round: P.z * 0.8, name: side ? "From real use" : "From a test", note: side ? "Our own example of a request from real use." : "Our own example of a multiple-choice test question." });
    });

    // The line a probe finds between them.
    const grown = flow(lin(p1, 0.5, 0.88)) * (1 - flow(lin(p2, 0, 0.26))), named = smooth(lin(p1, 0.78, 1));
    if (grown > 0) f.string(w / 2, 2, w / 2, 2 + (P.H - 4) * grown, C.ink, { w: Math.max(3.5, 4.5 * s.k) * (1 + 0.3 * s.at("probe")), silk: false });
    if (s.step === 1) {
      for (const side of [0, 1]) f.part({ id: `kind${side}`, x: w * (side ? 0.75 : 0.25), y: h / 2, w: w / 2 - 28, h, round: 14, name: side ? "Requests from real use" : "Test questions", note: "Each dot is the activation of one prompt. Sketch after Nguyen et al. (2025)." });
      f.part({ id: "probe", x: w / 2, y: P.H / 2, w: 40, h: P.H, round: 10, name: "Probe", note: "A probe trained on both kinds. They overlap slightly so it makes some errors.", to: "probe" });
    }

    // The names of the two sides, under them, and how many over them.
    const seen = smooth(lin(p2, 0.6, 0.86));
    for (const step of [1, 2, 3]) for (const side of [0, 1]) {
      const a = turn(s, `name-${step}${side}`, s.step === step) * (step === 1 ? named : seen); if (a <= 0) continue;
      const t = NAMES[step][side], tw = measure(t, big, 600, true);
      label(f, `n-${step}${side}`, t, step === 1 ? w / 2 + (side ? 0.25 : -0.25) * w - tw / 2 : Math.min(P.left[side], w - tw), P.under, s, { strong: true, align: -1, a });
    }
    if (seen > 0) for (const side of [0, 1]) for (const [id, n] of Object.entries(COUNT)) {
      if (side && (id === "skill" || id === "push")) continue;
      const a = turn(s, `say-${id}${side}`, side ? (s.step < 3 ? id === "safety" : id === "none") : id === now) * seen;
      if (a > 0) f.word(`c-${id}${side}`, String(n[side]), P.left[side], P.tell, { size: s.text, weight: 600, align: -1, tone: "ink", display: true, a });
    }
    if (p2 >= 1) for (const side of [0, 1]) f.part({ id: `half${side}`, x: P.left[side] + P.fw / 2, y: h / 2, w: P.fw + 14, h, round: 14, name: s.step < 3 ? "Each dot is one harmful request" : "Each dot is one answer in code", note: s.step < 3 ? (side ? "The same requests without that sentence. Blue: refused (Aranguri and Bloom 2026)." : "A sentence about a test was inserted into its reasoning. Blue: refused (Aranguri and Bloom 2026).") : "Blue: the code has type hints. The model was trained to use them only in tests (Hua et al. 2025)." });

    // The push, from the side of the tests towards real use.
    const push = s.to("push", s.step === 3 && now === "push" ? 1 : 0, 0.6), my = P.fy + P.fh / 2, x0 = P.left[0] + P.fw + P.gap * 0.2, x1 = P.left[1] - P.gap * 0.2;
    if (push > 0.02) direction(f, s, x0, my, lerp(x0 + 6, x1, push), my, { c: C.ink, a: smooth(push * 3), w: wide ? undefined : 4 });
    if (s.step === 3 && now === "push") f.part({ id: "steering-vector", x: (x0 + x1) / 2, y: my, w: Math.max(x1 - x0 + 12, 40), h: 56, round: 12, name: "Steering vector", note: "Mean over “you talk to a real user” prompts minus the mean over “you talk to a tester” prompts.", to: "steering-vector" });
  },
} satisfies Scene;
