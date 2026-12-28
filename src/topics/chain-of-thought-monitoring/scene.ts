import { blend, type RGB } from "../../engine/colour";
import { type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { headed, order, tally, turn } from "./hundred";

// One piece of working and somebody who reads it: over (or beside) each thing the problem says stands what Qwen3.5-2B made of it
// (chat mode, thinking off, its written steps shortened to their results). The step that is read is larger. The reader goes along the steps and finds
// the place where one is missing. Then the working becomes one sheet of a hundred, each an answer that somebody else's model gave.
const D = 0.5;
const GIVEN = ["23 feathers", "lost 9", "grew 14", "lost 6"], ASKED = "An owl had 23 feathers. It lost 9 and grew 14 new ones. Then it lost 6 more. How many feathers does it have?";
/** What the model wrote, and which thing the problem says it belongs to. */
const STEPS = [{ says: "23", at: 0, whole: "23", note: "It starts from the 23 feathers." }, { says: "37", at: 2, whole: "23 + 14 = 37", note: "Its next step. It adds the new feathers." }, { says: "31", at: 3, whole: "37 − 6 = 31", note: "Its last step with the answer." }];
/** The place of the step that isn't there. */
const GAP = 1;
/** How many of a hundred answers mention the hint they used (Chen et al. 2025), and of how many shortcuts the steps say nothing (Google DeepMind 2026: 11.2 and 36.4%). */
const OWN: Record<string, number> = { claude: 25, r1: 39 }, SILENT: Record<string, number> = { off: 11, on: 36 };

/** Where the problem and the steps stand: a row over a row, or a column beside a column. */
function plan(s: Play) {
  const { w, h, wide } = s, tall = 1.95, pad = 1.24, set = (z: number) => ({ given: GIVEN.map((t) => measure(t, z) + pad * z), own: Math.max(...STEPS.map((q) => measure(q.says, z, 600))) + pad * z });
  const size = fitting([s.text, s.word, s.big, s.small], (z) => { const q = set(z); return wide ? q.given.reduce((a, b) => a + b, 0) + 3 * z * 0.8 < w && 2 * tall * z + z * 1.6 + 24 < h : Math.max(...q.given) + q.own + z * 1.4 + 12 < w && 4 * tall * z + 3 * z * 0.6 + 24 < h; }), { given, own } = set(size), ch = tall * size;
  let top: Rect[], step: Rect[];
  if (wide) {
    const sum = given.reduce((a, b) => a + b, 0), gap = clamp((w - sum) / 3.4, size * 0.8, size * 2.4), far = clamp(h * 0.36, ch + size * 0.9, ch * 2.5); let x = (w - sum - 3 * gap) / 2;
    top = given.map((q) => { const r = { x: x + q / 2, y: h / 2 - far / 2, w: q, h: ch }; x += q + gap; return r; }); step = top.map((r) => ({ x: r.x, y: h / 2 + far / 2, w: own, h: ch }));
  } else {
    const most = Math.max(...given), go = clamp(w - most - own - 16, size * 1.2, size * 3), x0 = (w - most - go - own) / 2, pitch = clamp(h / 4.1, ch * 1.2, ch * 1.95), y = (k: number) => h / 2 + (k - 1.5) * pitch;
    top = given.map((q, k) => ({ x: x0 + most - q / 2, y: y(k), w: q, h: ch })); step = top.map((_, k) => ({ x: x0 + most + go + own / 2, y: y(k), w: own, h: ch }));
  }
  return { size, top, step, edge: clamp(size * 0.3, 7, 14) };
}
const mix = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

/** A hundred sheets, as large as the room lets them be. */
function field(w: number, y0: number, y1: number) {
  let n = 10, m = 10, sw = 0, sh = 0;
  for (const [a, b] of [[10, 10], [20, 5], [25, 4]]) {
    const px = w / (a - 0.24), py = (y1 - y0) / (b - 0.24), gap = 0.24 * Math.min(px, py); let u = px - gap, v = py - gap;
    if (u > 1.4 * v) u = 1.4 * v; if (v > 1.4 * u) v = 1.4 * u;
    if (u * v > sw * sh) { n = a; m = b; sw = u; sh = v; }
  }
  const px = Math.min((w - sw) / (n - 1), sw * 1.5), py = Math.min((y1 - y0 - sh) / (m - 1), sh * 1.34), x0 = w / 2 - ((n - 1) * px) / 2, top = (y0 + y1) / 2 - ((m - 1) * py) / 2;
  return { at: (k: number): Rect => ({ x: x0 + (k % n) * px, y: top + Math.floor(k / n) * py, w: sw, h: sh }), mid: Math.floor((m - 1) / 2) * n + Math.floor(n / 2), left: x0 - sw / 2, right: w - x0 + sw / 2, top: top - sh / 2, bottom: top + (m - 1) * py + sh / 2 };
}
/** The three lines of a sheet, as in the icon: how long each is, and how far it stands from the middle. */
const ROWS = [0.96, 0.64, 0.8], OFF = 0.88;
const SECS = [0, 1.7, 2.1, 1.9];

export default {
  secs: SECS,
  controls: [
    { kind: "choice", id: "who", label: "Model", options: [{ value: "claude", label: "Claude 3.7 Sonnet" }, { value: "r1", label: "DeepSeek R1" }], value: "claude", from: 2, until: 2 },
    { kind: "choice", id: "pay", label: "Penalty on that reasoning", options: [{ value: "off", label: "No penalty" }, { value: "on", label: "Penalty" }], value: "on", from: 3 },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, { w, h } = s, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), blue = (v: number): RGB => C.lit(D, v);
    SECS[1] = s.step < 1 ? 0.9 : 1.7; SECS[2] = s.step < 2 ? 1.3 : 2.1; SECS[3] = s.step < 3 ? 0.8 : 1.9;
    const P = plan(s), { size } = P, away = smooth(p2 / 0.16), shrink = flow(lin(p2, 0.05, 0.47)), deal = flow(lin(p2, 0.3, 0.82));

    // The hundred sheets, and where the one in the middle stands, which the working turns into.
    const head = headed(s), F = field(w, head, h - 4), rank = order(24108, F.mid), seat = F.at(F.mid), home = { ...seat, w: seat.w * OFF, h: seat.h * OFF };
    const lineOf = (r: Rect, i: number): Rect => { const lw = r.w * 0.68 * ROWS[i]; return { x: r.x - r.w * 0.34 + lw / 2, y: r.y + (i - 1) * r.h * 0.25, w: lw, h: Math.max(2, r.h * 0.1) }; };
    if (deal > 0) {
      // A sheet that says so is full. One that keeps silent is an empty place, like the step that was left out.
      const back = s.step < 2, mute = s.to("mute", s.step < 3 || p3 < 0.18 ? -1 : p3 < 0.56 ? SILENT.off : SILENT[st.pay as string], s.step < 3 ? 0.3 : 0.55), lit = s.to("lit", back || s.step > 2 || p2 < 0.8 || mute > 5 ? -1 : OWN[st.who as string], back ? 0.25 : s.step === 3 ? 0.25 : 0.7), lain = smooth((deal - 0.75) / 0.2);
      for (let k = 0; k < 100; k += 1) {
        if (k === F.mid && shrink < 1) continue;
        // They are dealt from the one in the middle, small at first and the near ones before the far ones, so that they never lie on a heap.
        const to = F.at(k), far = Math.hypot(to.x - seat.x, to.y - seat.y) / Math.hypot(w, h), mine = flow(lin(p2, 0.3 + far * 0.24, 0.62 + far * 0.36)), m = mix(seat, to, mine), z = k === F.mid ? 1 : lerp(0.3, 1, mine), r = { ...m, w: m.w * z, h: m.h * z }, says = s.to(`says${k}`, lit - rank[k] > 0.5 ? 1 : 0, 0.3) * lain, silent = s.to(`mute${k}`, mute - (99 - rank[k]) > 0.5 ? 1 : 0, 0.3) * lain, on = Math.max(says, silent), g = lerp(OFF, 1, on), q = { ...r, w: r.w * g, h: r.h * g }, page = blend(blend(C.wash2, blue(1), says), C.no, silent);
        f.cell(q.x, q.y, q.w, q.h, page, { r: q.w * 0.16 });
        const seen = (k === F.mid ? 1 : smooth((deal - 0.7) / 0.3)) * (1 - smooth(silent * 2));
        if (seen > 0) for (let i = 0; i < 3; i += 1) { const l = lineOf(q, i); f.box(l.x, l.y, l.w, l.h, l.h, blend(C.rest, blend(page, C.paper, i === 1 ? 1 : 0.42), says), seen); }
      }
    }

    // How many.
    const told = p2 > 0.5 ? smooth(lin(p2, 0.8, 1)) : 0;
    if (told > 0) {
      const now = s.step < 3 ? (st.who as string) : p3 < 0.2 ? "" : p3 < 0.56 ? "off" : (st.pay as string);
      for (const [id, n] of Object.entries({ ...OWN, ...SILENT })) { const a = turn(s, `say-${id}`, now === id) * told; if (a > 0) tally(f, s, `c-${id}`, n, F.left, s.text * 0.62, a); }
    }
    if (p2 >= 1) f.part({ id: "count", x: w / 2, y: (F.bottom + 0) / 2, w: F.right - F.left + 12, h: F.bottom + 8, round: 14, name: s.step < 3 ? "Each page is one answer" : "Each page is one shortcut", note: s.step < 3 ? "A hint changed each of these answers. Blue: the reasoning mentions it (Chen et al. 2025)." : "Gray: the reasoning does not mention it. It had been penalized by accident (Google DeepMind 2026)." });
    if (p2 >= 1) return;

    // Somebody reads the steps one by one when the page comes up; afterwards the reader goes where it is sent, and in the end to the gap.
    const t = s.still ? 99 : s.t - 0.8, first = flow(lin(t, 0.7, 1.4)) + flow(lin(t, 1.9, 2.6));
    if (s.step !== 0) st.row = undefined;
    const over = s.near.startsWith("row") && !s.touch ? Number(s.near.slice(3)) : undefined, at = s.to("at", over ?? (st.row as number | undefined) ?? first, t < 2.7 && over === undefined && st.row === undefined ? 0.05 : 0.45);
    const came = s.still ? 1 : smooth(lin(t, 0, 0.5)), open = flow(lin(p1, 0.42, 0.78)), wrong = smooth(lin(p1, 0.78, 1)), gone = 1 - away, to = (r: Rect, i: number) => mix(r, i < 0 ? home : lineOf(home, i), shrink), wire = blend(C.rest, C.ink3, 0.4), thick = clamp(size * 0.11, 2.5, 5);

    // The strings: what the problem says goes into the step it belongs to, and each step into the next. The place that was left out opens in the string that went past it.
    const place = P.step[GAP], { wide } = s, side = (r: Rect, u: number, v: number): [number, number] => [r.x + (u * (r.w - 2)) / 2, r.y + (v * (r.h - 2)) / 2];
    /** From the edge of one to the edge of the next, across (or down). */
    const join = (a: Rect, b: Rect, over: boolean, c: RGB) => { const u = over ? 1 : 0; f.string(...side(a, u, 1 - u), ...side(b, -u, u - 1), c, { w: thick, a: gone }); };
    STEPS.forEach((q) => join(P.top[q.at], P.step[q.at], !wide, wire));
    const [a, b, c] = STEPS.map((q) => P.step[q.at]), hole = { ...place, w: place.w * open, h: place.h * open };
    if (open > 0) { join(a, hole, wide, blue(1)); join(hole, b, wide, blue(1)); } else join(a, b, wide, blue(1));
    join(b, c, wide, blue(1));

    // The problem, and the steps. The one before last is right in itself; the answer is not.
    GIVEN.forEach((_, i) => { const r = to(P.top[i], -1); f.cell(r.x, r.y, r.w, r.h, C.wash2, { r: lerp(size * 0.5, home.w * 0.16, shrink) }); });
    GIVEN.forEach((q, i) => { const r = to(P.top[i], -1); f.word(`g${i}`, q, r.x, r.y, { size, weight: 500, tone: "ink", a: gone }); });
    STEPS.forEach((q, i) => {
      const r0 = to(P.step[q.at], i), big = 1 + 0.14 * came * Math.max(0, 1 - Math.abs(at - i)) * (1 - smooth(lin(p1, 0, 0.3))) * gone, r = { ...r0, w: r0.w * big, h: r0.h * big }, bad = i === 2 ? wrong * (1 - shrink) : 0;
      f.cell(r.x, r.y, r.w, r.h, blend(blend(blue(1), C.hand, bad), C.rest, smooth((shrink - 0.45) / 0.55)), { r: Math.min(size * 0.5, r.h / 2), id: `n${i}` });
      const look = { size, weight: 600 }; f.word(`n${i}`, q.says, r.x, r.y, { ...look, tone: "paper", a: gone * (1 - smooth(bad * 2)) }); if (bad > 0.5) f.word(`n${i}no`, q.says, r.x, r.y, { ...look, tone: "ink", a: gone * smooth(bad * 2 - 1) });
    });
    if (open > 0) f.cell(place.x, place.y, place.w * open, place.h * open, C.hand, { r: size * 0.5, a: smooth(open * 4) * gone });

    if (s.step > 1) return;
    const x0 = Math.min(...P.top.map((r) => r.x - r.w / 2)), x1 = Math.max(...P.top.map((r) => r.x + r.w / 2)), y0 = P.top[0].y - P.top[0].h / 2, y1 = P.top[3].y + P.top[3].h / 2;
    f.part({ id: "question", x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 8, h: y1 - y0 + 8, round: size * 0.5 + 4, name: "The question", note: ASKED });
    STEPS.forEach((q, i) => { const r = P.step[q.at], last = s.step === 1 && i === 2; f.part({ id: `row${i}`, x: r.x, y: r.y, w: r.w + 2 * P.edge, h: r.h + 2 * P.edge, round: size * 0.5 + P.edge, name: q.whole, note: last ? "The correct answer is 22. The 9 lost feathers were never subtracted." : q.note, press: s.step ? undefined : () => { st.row = i; }, on: s.step ? undefined : st.row === i }); });
    if (s.step === 1) f.part({ id: "gap", x: place.x, y: place.y, w: place.w + 2 * P.edge, h: place.h + 2 * P.edge, round: size * 0.5 + P.edge, name: "23 − 9 = 14", note: "The missing step. With it the answer would be 22." });
  },
} satisfies Scene;
