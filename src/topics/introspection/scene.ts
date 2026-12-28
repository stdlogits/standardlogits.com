import { blend } from "../../engine/colour";
import { held, MARK } from "../../engine/kit";
import { clamp, fitting, flow, hash, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { headed, order, tally, turn } from "../chain-of-thought-monitoring/hundred";
import { DEPTH, direction, thick } from "../feature/direction";
import { figure, HEAD as SHAPE, met } from "./figure";

// The model is a robot. A word is pushed into its head from outside, it is asked about it, and then a hundred of them stand there. The numbers: Lindsey 2025 (Claude Opus 4.1, about 20% at best, none of 100 with nothing put
// in), Lederman and Mahowald 2026 (what models name when they name the wrong word: 74.8% and 21.3% “apple”).
const WORD = "ocean", REPLY = "I don’t detect an injected thought. The ocean remains calm…".split(" ");
const COUNT: Record<string, number> = { in: 20, out: 0, qwen: 75, llama: 21 };
const HEAD = 0.62; // how high the word stands in the robot's head, over its eyes
const SECS = [0, 2.4, 2.2, 1.9];

/** The answer set in lines from the top left, as narrow as it can be with no more lines, each word where the whole line would have it. The marked word makes a little room beside it. */
function set(room: number, size: number) {
  const more = size * (MARK.pad + MARK.room), edge = size * MARK.room, mark = REPLY.indexOf(WORD), wide = (l: number[]) => measure(l.map((i) => REPLY[i]).join(" "), size) + (l.includes(mark) ? 2 * more - (l[0] === mark ? edge : 0) : 0);
  const cut = (to: number) => { const lines: number[][] = [[]]; REPLY.forEach((_, i) => { const l = lines[lines.length - 1]; if (l.length && wide([...l, i]) > to) lines.push([i]); else l.push(i); }); return lines; };
  let lines = cut(room), lo = room * 0.4, hi = room; for (let k = 0; k < 9; k += 1) { const m = (lo + hi) / 2; if (cut(m).length > lines.length) lo = m; else hi = m; }
  lines = cut(hi); const at: { x: number; w: number; line: number }[] = [];
  lines.forEach((l, line) => l.forEach((i, k) => { const w = measure(REPLY[i], size); at[i] = { x: wide(l.slice(0, k + 1)) - w - (i === mark ? more : 0), w, line }; }));
  return { at, lines: lines.length, w: Math.max(...lines.map(wide)) };
}

/** Where the one figure and what it says stand. */
function plan(s: Play) {
  const { w, h, wide } = s, col = wide ? w * 0.44 : w, say = wide || innerHeight > 640 ? s.text : s.word, lead = say * 1.42, text = set(col, say), high = text.lines * lead;
  const H0 = wide ? Math.min(h * 0.86, w * 0.34) : Math.min(h * 0.86, w * 0.68), room = wide ? h : h - high - say * 0.8, H1 = wide ? H0 : Math.min(room * 0.96, w * 0.62);
  // At first the figure and its arrow stand in the middle together.
  const reach = wide ? w * 0.34 : w * 0.34, all = H0 * 0.96 + reach, x0 = (w - all) / 2 + H0 * 0.48, first = { x: x0, base: h * 0.5 + H0 * 0.5, H: H0, end: x0 + H0 * 0.48 + reach }, then = { x: wide ? w * 0.68 : (w - H1 * 0.96 - w * 0.3) / 2 + H1 * 0.48, base: wide ? first.base : h - (room - H1) / 2, H: H1, end: wide ? w - 6 : (w + H1 * 0.86 + w * 0.3) / 2 - 6 };
  const size = fitting([s.text, s.word, s.small], (z) => measure(WORD, z, 600) + z * 1.24 < Math.min(H0, H1) * SHAPE.w * 0.78);
  return { say, lead, text, top: wide ? (h - high) / 2 : 0, high, first, then, size };
}

/** The hundred, as large as the room lets them be. */
function crowd(w: number, y0: number, y1: number, wide: boolean) {
  let n = 10, m = 10, H = 0;
  for (const [a, b] of [[10, 10], [20, 5], [25, 4]]) { const z = Math.min(w / a / 1.16, (y1 - y0) / b / 1.3); if (z > H) { n = a; m = b; H = z; } }
  const px = Math.min((w - H * 0.86) / (n - 1), H * (wide ? 1.55 : 2.1)), py = Math.min((y1 - y0 - H) / (m - 1), H * (wide ? 1.42 : 1.7)), x0 = w / 2 - ((n - 1) * px) / 2, top = (y0 + y1) / 2 - ((m - 1) * py) / 2 + H / 2;
  return { H, at: (k: number) => ({ x: x0 + (k % n) * px, y: top + Math.floor(k / n) * py }), mid: Math.floor((m - 1) / 2) * n + Math.floor(n / 2), left: x0 - H * 0.43, right: w - x0 + H * 0.43, bottom: top + (m - 1) * py, apple: Math.min(H * 0.84, px * 0.76, py * 0.74) };
}
/** How much smaller one is that isn't lit. */
const OFF = 0.86;

export default {
  secs: SECS,
  controls: [
    { kind: "choice", id: "put", label: "The injected vector", options: [{ value: "in", label: "Injected" }, { value: "out", label: "Control" }], value: "in", from: 2, until: 2 },
    { kind: "choice", id: "who", label: "Model", options: [{ value: "qwen", label: "Qwen3 235B" }, { value: "llama", label: "Llama 3.1 405B" }], value: "qwen", from: 3 },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, { w, h, wide } = s, P = plan(s), blue = C.ramp(DEPTH), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3);
    st.met ??= met();
    SECS[1] = s.step < 1 ? 1 : 2.4; SECS[2] = s.step < 2 ? 1.4 : 2.2; SECS[3] = s.step < 3 ? 1.4 : 1.7;
    const hurry = s.to("hurry", s.step < 2 ? 1 : 0, 0.15), full = lerp(0.62, 0.93, hurry); // on the way back it sets out at once
    const move = s.to("move", s.step > 0 ? 1 : 0, 0.75), away = smooth(p2 / 0.12), shrink = smooth(lin(p2, 0.06, full)), deal = lin(p2, 0.06, full), t = s.still ? 99 : s.t;

    // The hundred, and which of them are lit. The picture is seen from further and further away until all of them are in it. In the end each head becomes a ball, and those that say “apple” become one, from the left to the right.
    const head = headed(s), F = crowd(w, head, h - 4, wide), home = F.at(F.mid), base = s.still || st.met ? 1 : smooth(lin(s.t, 1.24, 1.5));
    const X = lerp(lerp(P.first.x, P.then.x, move), home.x, shrink), big = lerp(P.first.H, P.then.H, move), H = big * Math.pow((F.H * OFF) / big, shrink), told = smooth(lin(p2, lerp(0.76, 0.84, hurry), lerp(0.94, 0.99, hurry)));
    const talk = p1 * SECS[1] - 0.75, saying = s.step === 1 && talk > 0 && talk < 1.5, Y = lerp(lerp(P.first.base, P.then.base, move), home.y, shrink) - (saying ? Math.abs(Math.sin(talk * 11)) * H * 0.02 : 0);
    if (st.out && s.step > 0) st.out = false;
    const apples = s.to("apples", COUNT[st.who as string], 0.8), noticed = s.to("lit", p2 < lerp(0.7, 0.97, hurry) && s.step < 3 ? -1 : COUNT[st.put as string] || -1, 0.7), one = order(5039, F.mid), wrong = order(6225, F.mid);
    const stand = (k: number, x: number, y: number, z: number, a = 1) => {
      const wait = 0.45 * ((x - F.left) / (F.right - F.left)) + 0.08 * hash(k * 7 + 2), round = p3 <= 0 ? 0 : flow(lin(p3, wait, wait + 0.45)), yes = s.to(`yes${k}`, noticed - one[k] > 0.5 ? 1 : 0, 0.2) * (1 - round), apple = s.to(`apple${k}`, apples - wrong[k] > 0.5 ? 1 : 0, 0.2) * smooth(lin(round, 0.35, 1)), H1 = z * lerp(1, 1 / OFF, yes);
      const c = blend(C.paper, blend(C.rest, blue, Math.max(yes, apple)), a), whole = 1 - smooth(lin(round, 0, 0.6));
      if (round < 1) figure(f, s, x, y, H1, c, { whole, head: round <= 0 });
      if (round <= 0) return;
      // Its head becomes a ball, and the ball an apple.
      const d = lerp(F.apple * 0.42, F.apple, apple), hw = lerp(H1 * SHAPE.w, d, round), hh = lerp(H1 * SHAPE.h, d, round), v = lerp(y - H1 * SHAPE.y, y - F.H / 2 + F.apple * 0.08 * apple, round);
      f.cell(x, v, hw, hh, c, { r: lerp(H1 * SHAPE.r, d / 2, round) });
      if (apple > 0.02) f.cell(x + d * 0.17, v - d * 0.64, d * 0.42 * apple, d * 0.2 * apple, c, { r: d * 0.1, rot: -0.62 });
    };
    if (deal > 0) {
      const near = H / (F.H * OFF);
      for (let k = 0; k < 100; k += 1) {
        if (k === F.mid) continue;
        const to = F.at(k), x = X + (to.x - home.x) * near, y = Y + (to.y - home.y) * near, room = Math.min(x - H * 0.5, w - x - H * 0.5, y - H, h - y), a = smooth(room / H + lerp(0.25, 1, smooth(lin(shrink, 0.7, 1)))); // the closer to rest, the farther out they begin to show
        const come = a * smooth(lin(p2, 0.09, 0.2)); // once the answer has left
        if (come > 0.01) stand(k, x, y, H, come);
      }
    }

    // How many.
    if (told > 0) {
      const now = s.step < 3 ? (p3 < 0.4 ? (st.put as string) : "") : p3 < 0.4 ? "" : (st.who as string);
      for (const [id, n] of Object.entries(COUNT)) { const a = turn(s, `say-${id}`, now === id) * told; if (a > 0) tally(f, s, `c-${id}`, n, F.left, s.text * 0.62, a); }
      if (p2 >= 1) f.part({ id: "count", x: w / 2, y: F.bottom / 2, w: F.right - F.left + 12, h: F.bottom + 8, round: 14, name: s.step < 3 ? "Each robot is one trial" : "Each is one wrong guess", note: s.step < 3 ? (st.put === "out" ? "Control: with nothing injected Claude Opus 4.1 never reported a thought (Lindsey 2025)." : "Blue: the model reports the thought and names the word. About 20% at best for Claude Opus 4.1 (Lindsey 2025).") : "Wrong words named by these models. Apples stand for “apple” (Lederman and Mahowald 2026)." });
    }

    // The arrow, and the word that goes along it into the head. Both come from us.
    const kept = 1 - s.to("out", st.out ? 1 : 0, 0.7), come = t < 9 ? lin(t, 1, 2.1) : 1, d = H * SHAPE.w, hx = X, hy = Y - H * HEAD, tail = lerp(P.first.end, P.then.end, move), tip = hx + d / 2 + H * 0.05 + thick(s) * 1.6 + 6, there = Math.min(flow(lin(come, 0, 0.45)), smooth(kept / 0.55)) * (1 - away);
    if (shrink >= 1) { stand(F.mid, X, Y, H); return; }
    const { size } = P, gone = 1 - smooth(p2 / 0.14), near = (1 + 0.06 * s.at("arrow")) * gone, cw = measure(WORD, size, 600) + size * 1.24, ch = size * 1.75, into = Math.min(flow(lin(come, 0.3, 1)), smooth(lin(kept, 0.2, 1))), px = lerp(tail - cw / 2 + thick(s) * 0.8, hx, into), seen = smooth(come * 6);
    if (there > 0) direction(f, s, tail, hy, tip, hy, { c: C.ink, t: there });
    // Its own “ocean” comes out from behind its head, goes to its line and then along it.
    const own = REPLY.indexOf(WORD), its = P.text.at[own], step = 0.13, fly = s.step < 1 ? 1 : smooth(lin(talk, (own - 5.6) * step, (own - 5.6) * step + 0.95)), ox = lerp(hx, its.x + its.w / 2, fly), oy = lerp(hy, P.top + (its.line + 0.5) * P.lead, smooth(fly * 1.7)), mine = (s.step < 1 ? smooth(lin(p1, 0.3, 0.8)) : 1) * (1 - away);
    if (p1 > 0 && fly > 0 && mine > 0) f.cell(ox, oy, its.w + 2 * MARK.pad * P.say, MARK.tall * P.say, blue, { r: P.say * MARK.r, a: mine });
    // It blinks when the word has come in.
    const blink = s.still ? 0 : Math.max(0, 1 - Math.abs(lin(come, 0.86, 1) - 0.6) * 5) * (come < 1 ? 1 : 0);
    figure(f, s, X, Y, H * lerp(0.94, 1, base), blend(blue, C.rest, smooth(lin(shrink, 0.4, 1))), { id: "model", low: (1 - smooth(lin(shrink, 0.1, 0.6))) * Math.max(s.step ? 1 : 0, smooth(lin(come, 0.3, 0.8)) * smooth(lin(kept, 0.2, 0.7))), open: 1 - blink });
    if (gone > 0) held(f, s, px, hy, cw * lerp(0.6, 1, seen) * near, ch * lerp(0.6, 1, seen) * near, { r: size * 0.5, a: seen });
    if (away < 1) f.word("thought", WORD, px, hy, { size, weight: 600, tone: "ink", a: seen * (1 - smooth(p2 / 0.08)) });

    // What it answers, a word at a time.
    if (p1 > 0 && away < 1) {
      REPLY.forEach((q, i) => {
        const r = P.text.at[i], y = P.top + (r.line + 0.5) * P.lead, look = { size: P.say, weight: 500, align: -1 } as const;
        if (i === own) { const out = Math.max(smooth(lin(fly, 0.7, 0.95)), smooth(lin(Math.hypot(ox - hx, oy - hy) - d / 2, r.w * 0.2, r.w * 1.5))); if (out > 0) f.word("own", q, ox - r.w / 2, oy, { ...look, tone: "paper", a: mine * out }); return; }
        const a = s.step < 1 ? smooth(lin(p1, 0.3, 0.8)) : smooth((talk - i * step) / 0.12); if (a > 0) f.word(`r${i}`, q, r.x, y, { ...look, tone: "ink", a: a * (1 - away) });
      });
      if (s.step === 1) f.part({ id: "reply", x: P.text.w / 2, y: P.top + P.high / 2, w: P.text.w + 16, h: P.high + 8, round: 12, name: "Claude’s answer", note: "The start of one answer with the direction for “ocean” injected (Lindsey 2025)." });
    }
    if (s.step < 2 && come >= 1) f.part({ id: "arrow", x: (hx - d / 2 + tail) / 2, y: hy, w: tail - hx + d / 2, h: Math.max(d, 44), round: 16, name: s.step ? "The injected thought" : st.out ? "Inject the thought" : "Remove the injection", note: s.step ? "Activations on “ocean” minus the mean over other words. It is added to the model’s activations." : undefined, press: s.step ? undefined : () => { st.out = !st.out; } });
  },
} satisfies Scene;
