import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { on, pct, SLOT } from "../../engine/kit";
import { bump, clamp, flow, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { groups } from "./groups";
import { CHIP, plan, type Piece, type Role, type Text, TEXTS } from "./plan";

type Curve = [number, number, number, number, number, number, number, number];
/** The head is in layer 11 of 24, counted from 0. */
const SECS = [0, 2, 1.7, 3.6, 2.4], MADE = 2, LAYER = 11 / 23;

/** A way through these points that goes up or down at each of them: straight where two stand over one another, and in a bend where they don't. */
const way = (p: [number, number][]): Curve[] => p.slice(1).map(([x1, y1], i) => { const [x0, y0] = p[i], m = (y0 + y1) / 2; return [x0, y0, x0, m, x1, m, x1, y1]; });
const long = (c: Curve) => { let l = 0, p = on(c, 0); for (let i = 1; i <= 8; i += 1) { const q = on(c, i / 8); l += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return l; };
/** Draws a way as far as the share t of it. Where two pieces meet, each reaches half its width into the other. */
function string(f: Frame, w: Curve[], t: number, c: RGB, width: number) {
  const each = w.map(long), all = each.reduce((x, y) => x + y, 0); let sum = 0;
  w.forEach((k, i) => {
    const u = clamp((t * all - sum) / each[i]); sum += each[i]; if (u <= 0) return;
    const e = width / 2, [x0, y0, ax, ay, bx, by, x1, y1] = k;
    f.curve(x0, i ? y0 + e : y0, ax, ay, bx, by, x1, i < w.length - 1 ? y1 - e : y1, c, { w: width, t1: u });
  });
}

/** Where something is that has gone the share t of a way. */
function along(w: Curve[], t: number) { const each = w.map(long), all = each.reduce((x, y) => x + y, 0); let d = clamp(t) * all, i = 0; while (i < w.length - 1 && d > each[i]) { d -= each[i]; i += 1; } return on(w[i], clamp(d / each[i])); }

/** One text. `look`: how far the head's string is on its way back; `copy`: how far the word it found is on its way to the end. */
function draw(f: Frame, s: Play, text: Text, look: number, copy: number, a: number, live: boolean) {
  if (a <= 0) return;
  const hop = smooth((look - 0.58) / 0.24), C = s.C, P = plan(text, s.w, s.h, s.text, s.big, smooth((hop - 0.1) / 0.7)), Z = P.size, tall = CHIP * Z, round = Z * SLOT.r, A = C.ramp(0), B = C.ramp(1), share = pct(text.look), told = pct(text.p, text.p > 0.99 ? 1 : 0);
  const one = (r: Role) => P.pieces.find((p) => p.role === r)!, first = one("first"), after = one("after"), last = one("last"), slot = one("slot"), goal = text.second ? one("second") : slot;
  const X = P.x, Y = (p: Piece) => P.y(p.line), wide = (p: Piece) => (p.w + 2 * p.pad) * Z;

  // It goes back to the word it stands on, touches it, and moves on to the one after.
  const back = smooth(look / 0.5), touch = bump((look - 0.43) / 0.2), there = smooth((look - 0.78) / 0.22), lifted = bump(hop) * Z * 0.3;
  // Where a sentence has two rows, it passes them at their end and bends in the room between the sentences.
  const R = P.rows, under1 = first.line < P.split - 1, y0 = Y(last) - tall / 2 + 3, x1 = lerp(X(first), R ? R.high : X(after), hop), y1 = Y(first) + tall / 2 - 3 + lifted, rise = R ? y0 - (R.lead - 1.11) * Z : 0;
  const path: [number, number][] = R ? [[R.from, y0], [R.low, rise], [R.low, Math.min(rise, P.y(P.split) - Z * 0.72)], ...(under1 ? [[R.high, P.y(P.split - 1) + Z * 0.72], [R.high, Y(first) + Z * 1.24]] as [number, number][] : []), [x1, y1]] : [[X(last), y0], [x1, y1]], width = Math.max(2.5, Z * 0.24 * lerp(0.45, text.look, there));
  if (back > 0) string(f, way(path), back, blend(C.paper, C.ramp(LAYER), a), width);

  const chip = (p: Piece, c: RGB, o: { a?: number; grow?: number; id?: string; part?: string }) => f.of(o.part ?? p.role, () => f.cell(X(p), Y(p), wide(p) * (o.grow ?? 1), tall * (o.grow ?? 1), blend(c, C.ink, live ? s.at(o.part ?? p.role) * 0.12 : 0), { r: round, a: a * (o.a ?? 1), id: o.id }));
  const word = (key: string, p: Piece, lit: number, o: { a?: number; x?: number; y?: number } = {}) => f.word(`${text.id}-${key}`, p.t, o.x ?? X(p), o.y ?? Y(p), { size: Z, weight: lit > 0.5 ? 600 : 500, tone: lit > 0.5 ? "paper" : "ink", a: a * (o.a ?? 1) });
  chip(first, A, { grow: 1 + 0.07 * touch, id: text === TEXTS[0] ? "w1" : undefined }); word("first", first, 1);
  chip(last, A, { grow: 1 + 0.07 * bump(clamp(look / 0.16)), id: text === TEXTS[0] ? "w7" : undefined }); word("last", last, 1);
  if (hop > 0.6) chip(after, B, { a: smooth((hop - 0.6) / 0.3), grow: lerp(0.86, 1, smooth((hop - 0.6) / 0.4)) });
  // Its word goes along with the copy, and stands here again as soon as that has left.
  const come = flow(clamp(copy / 0.72)), land = smooth((copy - 0.72) / 0.28), beside = (x: number, end: number) => Math.min(Math.max(x, end + wide(after) / 2 + Z * 0.15), s.w - wide(after) / 2), ga = R ? beside(X(goal), R.ends[0]) : 0;
  const q = R ? along(way([[X(goal), Y(goal)], [ga, Y(goal) - R.lead * Z * 0.8], [ga, P.y(P.split) - Z], ...(under1 ? [[beside(X(after), R.ends[1]), P.y(P.split - 1) + Z * 0.4]] as [number, number][] : []), [X(after), Y(after)]]), 1 - come) : on([X(after), Y(after), X(after), lerp(Y(after), Y(goal), 0.5), X(goal), lerp(Y(after), Y(goal), 0.38), X(goal), Y(goal)], come);
  const passing = smooth(copy / 0.12) * (1 - smooth((copy - 0.5) / 0.15));
  word("after", after, hop > 0.75 ? 1 : 0, { a: come > 0 ? smooth((Math.abs(q.y - Y(after)) / Z - 0.9) / 0.4) : 1 });

  // The place of the next word, and what comes to stand in it.
  P.pieces.forEach((p, i) => { if (!p.role) word(`t${i}`, p, 0, { a: p.line > first.line && p.line < last.line ? 1 - 0.85 * passing : 1 }); });
  // The chips that the words are on other pages go into these.
  if (text === TEXTS[0]) P.pieces.filter((p) => p.line < P.split && p !== first).flatMap((p) => { let x = X(p) - (p.w / 2) * Z; return p.t.split(" ").map((w) => { const m = measure(w, Z), at = x + m / 2; x += m + measure(" ", Z); return { x: at, y: Y(p), w: m }; }); }).forEach((r, i) => f.cell(r.x, r.y, r.w + Z * 0.6, tall, C.wash2, { r: round, a: 0, id: `w${i ? i + 1 : 0}` }));
  chip(slot, C.wash2, { id: "answer" });
  if (text.second) { chip(goal, C.wash2, {}); chip(slot, B, { a: land, grow: lerp(0.9, 1, land) }); word("say", slot, 1, { a: land }); }
  if (come > 0) {
    const dim = text.second ? land : 0;
    f.of(goal.role, () => f.cell(q.x, q.y, lerp(wide(after), wide(goal), come), tall, blend(B, blend(C.paper, B, 0.42), dim), { r: round, a }));
    word("copy", goal, dim > 0.5 ? 0 : 1, { x: q.x, y: q.y });
  }
  // One number at a time: how much of its look the word gets, and then how likely the model finds what it says.
  const fs = s.big, under = (key: string, text: string, x: number, y: number, a: number, align: 0 | 1 = 0) => f.word(key, text, x, y + tall / 2 + fs * 0.95, { size: fs, weight: 600, align, tone: "ink", a });
  if (text === TEXTS[0] && s.step < 3) { const seen = a * there * (1 - smooth(copy / 0.1)); if (R) under(`${text.id}-look`, share, X(after), Y(after) - tall - fs * 1.9, seen); else under(`${text.id}-look`, share, X(after) - width / 2 - fs * 0.5, Y(after), seen, 1); }
  under(`${text.id}-p`, told, X(slot), Y(slot), a ** 4 * land);
  if (text.second) under(`${text.id}-p2`, pct(text.second[1]), X(goal), Y(goal), a * land);

  if (!live) return;
  const part = (p: Piece, name: string, note: string, to?: string) => f.part({ id: p.role, x: X(p), y: Y(p), w: wide(p), h: tall, round, name, note, to });
  part(last, `“${last.t}” again`, "The query token of this head.");
  if (look > 0.9) part(after, `“${after.t}” gets ${share} of the attention`, `It followed the first “${first.t}”. This is head 1 of layer 11 of Qwen3.5-2B.`, "attention");
  if (copy > 0.9) { part(slot, "The next word", text.second ? "The sentence can end here so a period is the top token." : `Probability of “${text.say}”: ${told}.`, "logits"); if (text.second) part(goal, `“${goal.t}” comes third`, `The head attends to “${after.t}” but the model gives it only ${pct(text.second[1])}.`); }
}

export default {
  secs: SECS,
  controls: [{ kind: "choice", id: "text", label: "Text", from: 3, until: 3, value: TEXTS[MADE].id, options: TEXTS.map((t) => ({ value: t.id, label: t.label })) }],
  draw(f, s) {
    const st = s.state, now = Math.max(0, TEXTS.findIndex((t) => t.id === (st.text ?? TEXTS[MADE].id))), p3 = s.p(3), p4 = s.p(4);
    SECS[1] = s.step < 1 ? 1.3 : 2; SECS[2] = s.step < 2 ? 1.1 : 1.7; SECS[3] = s.step < 3 ? 1.6 : 3.6;
    // Another text: the old one leaves, and the new one goes through the whole of it.
    if (st.now === undefined) { st.now = now; s.set("run", 1); }
    if (st.now !== now) { st.old = st.now; st.now = now; s.set("run", 0); }
    const run = s.to("run", 1, 3.4), u = Math.min(p3, run), old = p3 < 1 ? 0 : (st.old as number ?? 0);
    if (p3 <= 0 || (p3 < 1 && now === 0)) { draw(f, s, TEXTS[0], s.p(1), s.p(2), 1, true); return; }
    // The text makes room for what the head is made of. Its Q neurons come out of the word that the head looks back from.
    if (p4 > 0) { const P = plan(TEXTS[now], s.w, s.h, s.text, s.big, 1), last = P.pieces.find((p) => p.role === "last")!; draw(f, s, TEXTS[now], 1, 1, 1 - smooth(p4 / 0.24), false); groups(f, s, p4, { x: P.x(last), y: P.y(last.line) }, LAYER); return; }
    if (u < 0.14) draw(f, s, TEXTS[old], 1, 1, 1 - smooth(u / 0.12), false);
    draw(f, s, TEXTS[now], clamp((u - 0.28) / 0.4), clamp((u - 0.7) / 0.3), smooth((u - 0.13) / 0.12), u >= 0.25);
  },
} satisfies Scene;
