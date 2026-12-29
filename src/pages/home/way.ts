// The run through the model that the home page is (plan.ts). The sentence is read over and over, a word at a time: each word
// lights its own line all the way down, and what it sets off in the open layers fires as it goes by.

import { WORDS } from "../../data/sentence";
import neurons from "../../data/neurons.json";
import { blend, type RGB } from "../../engine/colour";
import type { Frame, StringLook } from "../../engine/frame";
import { chips, label, pct, stream } from "../../engine/kit";
import { clamp, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { stage } from "../../engine/stage.svelte";
import { AHEAD } from "../../engine/sky";
import { answer } from "../../topics/circuit/answer";
import { along, hem, LOOKS, nameOf, NIGHT, OFF, OPEN, way, type Way } from "./plan";
import { forty } from "./switch.svelte";

/** The three neurons of layer 2 that fire for the owl, the day and the hunt. */
const FIRES = [1, 4, 6].map((word) => { const u = neurons.find((n) => n.layer === 2 && Math.max(...n.act) === n.act[word])!; return { word, ...u }; });
/** How likely “night” is with n of the 40 off: measured at 0, 5, 10, 20 and 40, a straight line in between. */
const chanceAt = (n: number) => { const i = Math.min(Math.max(0, OFF.findLastIndex((k) => n >= k)), OFF.length - 2); return lerp(NIGHT[i], NIGHT[i + 1], clamp((n - OFF[i]) / (OFF[i + 1] - OFF[i]))); };
const capital = (t: string) => t.replace(/^(“?)(.)/, (_, q, c) => q + c.toUpperCase());

/** Seconds a word takes, and how long the round is (Stage.reading). */
const WORD = 0.8, ROUND = 11;

export default {
  /** Under the first screen it is not to be seen yet. */
  get live() { return !way.now || stage.y + stage.tall > way.now.words[0].y - 60; },
  draw(f, s) {
    const p = way.now, C = s.C;
    if (!p) return;
    const H = stage.tall, top = -f.oy, seen = (a: number, b: number) => b > top - H * AHEAD && a < top + H * (1 + AHEAD);
    /** How long ago the word that is being read went by a place on its line, in seconds; below 0 it hasn't yet. */
    const now = s.read.word * WORD + (s.read.u >= 1 && s.read.word === 7 ? stageSince() : s.read.u * 0.76), since = (word: number, y: number) => (s.still ? 0.4 : now - word * WORD - clamp((y - top + 60) / (H + 120)) * 0.76);
    /** How strongly something still fires that was set off so long ago. */
    const heat = (t: number, stay = 1.1) => (s.still ? 1 : t < 0 ? 0 : smooth(t / 0.12) * (1 - smooth((t - stay) / 1.3)));
    const o: Look = { seen, since, heat, depth: (y) => clamp((y - p.nodes[0].y) / (p.answer.y - p.nodes[0].y)), pulse: top + s.read.u * (H + 120) - 60 };

    lines(f, s, p, o);
    sentence(f, s, p, since(7, p.words[7].y), seen);
    if (seen(p.open[0].y, p.open[0].y + p.open[0].h)) firing(f, s, p, o);
    if (seen(p.open[1].y, p.open[1].y + p.open[1].h)) looking(f, s, p, o);
    if (seen(p.open[2].y, p.open[2].y + p.open[2].h)) river(f, s, p);
    thread(f, s, p, seen, top + 0.8 * H);
    // A layer that is passed by is a link to what a layer is.
    p.layers.forEach((b, l) => { if (b.open || l > 15 || b.w < 90 || !seen(b.y, b.y)) return; f.part({ id: `layer${l}`, x: b.x, y: b.y + 4, w: b.w * 0.86, h: 24, round: 10, name: `Layer ${l}`, note: `${l % 4 === 3 ? "8,192" : "10,240"} neurons. Their output is added to every word’s vector.`, to: "layer" }); });
  },
} satisfies Scene;
interface Look { seen: (a: number, b: number) => boolean; since: (word: number, y: number) => number; heat: (t: number, stay?: number) => number; depth: (y: number) => number; pulse: number }

/** From the word that came out a line goes on down to one of the neurons it came from. It is drawn as the page comes up, and its end is always in sight. */
function thread(f: Frame, s: Play, p: Way, seen: (a: number, b: number) => boolean, tip: number) {
  const C = s.C, t = p.thread, to = (y: number) => C.ramp(lerp(1, 18 / 23, clamp((y - t[0].y) / (t[3].y - t[0].y)))), w = p.narrow ? 3.1 : 4.6; /* over 3 its tip is round */ let run = 0;
  for (let k = 1; k < 4; k += 1) {
    const a = t[k - 1], b = t[k], q = s.still ? 1 : (tip - a.y) / (b.y - a.y), end = q >= 1 ? 1 : along(clamp(q));
    if (q > 0 && seen(a.y, b.y)) stream(f, a.x, a.y - (k > 1 ? 4 : 0), b.x, b.y, to(a.y), { w, to: to(b.y), t1: end, yarn: 91, run });
    run += Math.hypot(b.x - a.x, b.y - a.y);
  }
}

/** Seconds since the last word was read, in the pause before the sentence begins again. */
function stageSince() { return Math.max(0.76, stage.beatOf(ROUND) - 7 * WORD); }

/** The eight lines, from the sentence down to layer 15. There “at” takes in what it looked for, and goes on alone, as a stream. */
function lines(f: Frame, s: Play, p: Way, o: Look) {
  const C = s.C, n = p.nodes, read = s.read.word;
  // The light on a line has a tail, which is still on one stretch while its head is on the next.
  const pulse = (i: number, a: number, b: number): StringLook => { const q = (o.pulse - a) / (b - a), on = !s.still && i === read && q >= 0 && (q - 1) * (b - a) < 130 && s.read.u < 1; return { pulse: on ? along(clamp(q)) + Math.max(0, q - 1) / 1.5 : -1, lit: on ? 1 : 0 }; };
  for (let k = 1; k < n.length; k += 1) {
    const a = n[k - 1], b = n[k]; if (!o.seen(a.y, b.y)) continue;
    for (let i = 0; i < 8; i += 1) stream(f, a.x[i], a.y, b.x[i], b.y, C.ramp(o.depth(a.y)), { w: p.thin, a: 0.62, to: C.ramp(o.depth(b.y)), ...pulse(i, a.y, b.y) });
  }
  const b = n[n.length - 1], out = p.narrow ? 110 : 190;
  for (let i = 0; i < 7; i += 1) if (o.seen(b.y, b.y + out)) f.curve(b.x[i], b.y, b.x[i], b.y + out / 3, b.x[i], b.y + (2 * out) / 3, b.x[i], b.y + out, C.ramp(o.depth(b.y)), { w: p.thin, a: 0.62, into: out, ...pulse(i, b.y, b.y + out) });
  let run = b.y - p.ov.y;
  for (let k = 1; k < p.on.length; k += 1) { const c = p.on[k - 1], d = p.on[k]; if (o.seen(c.y, d.y)) stream(f, c.x, c.y, d.x, d.y, C.ramp(o.depth(c.y)), { w: p.full, to: C.ramp(o.depth(d.y)), yarn: 7, run, ...pulse(7, c.y, d.y) }); run += Math.hypot(d.x - c.x, d.y - c.y); }
}

/** The sentence at the head of the page. Its empty place fills once the last word has been read. */
function sentence(f: Frame, s: Play, p: Way, since: number, seen: (a: number, b: number) => boolean) {
  const C = s.C, r = p.words, q = p.next;
  if (!seen(r[0].y - 40, r[0].y + 40)) return;
  const hot = (i: number) => (s.still ? 0 : i === s.read.word ? 1 - smooth((s.read.u - 0.9) / 0.1) * (i === 7 ? 1 : 0.4) : i === s.read.word - 1 ? 0.6 * (1 - smooth(s.read.u / 0.5)) : 0);
  chips(f, s, WORDS, r, { size: p.size, lit: hot, depth: () => 0, part: (i) => `word${i}` });
  const there = s.still ? 1 : smooth(lin(since, 0.75, 1.15)) * (1 - smooth(lin(since, 4.4, 4.9))), c = C.ramp(1);
  f.box(q.x, q.y, q.w, q.h, p.size * 0.5, blend(C.paper, C.wash2, 0.75));
  f.box(q.x, q.y, q.w * lerp(0.86, 1, there), q.h * lerp(0.7, 1, there), p.size * 0.5, c, there);
  f.word("next?", "?", q.x, q.y, { size: p.size, weight: 600, tone: "ink3", a: 1 - there });
  f.word("next", "night", q.x, q.y, { size: p.size, weight: 600, tone: "paper", a: there });
  f.part({ id: "next", x: q.x, y: q.y, w: q.w, h: q.h, round: p.size * 0.5, name: "The next token", note: "The model assigns a probability to every token. “night” has 97%.", to: "logits" });
}
/** The words again, small, at the head of an open layer: whose line is whose. */
const heads = (f: Frame, s: Play, p: Way, k: 0 | 1, lit: (i: number) => number) => chips(f, s, WORDS, p.again[k], { size: p.own, key: `h${k}-`, lit, depth: () => (k ? 15 : 2) / 23 });
const layer = (f: Frame, s: Play, p: Way, k: 0 | 1) => { const r = p.open[k], b = p.layers[OPEN[k]], x = r.x + r.w - (p.narrow ? 0 : 6); label(f, `layer${OPEN[k]}`, `Layer ${OPEN[k]}`, x, p.narrow ? r.y + r.h - s.small * 0.7 : hem(b, x) - s.small * 1.1, s, { align: 1, glass: p.narrow }); };

/** Layer 2: three neurons, each on the line of the word it fires for. What it adds makes that line a little stronger. */
function firing(f: Frame, s: Play, p: Way, o: Look) {
  const C = s.C, r = p.open[0], wide = !p.narrow, d0 = clamp(r.w * 0.075, 28, 52), y0 = p.again[0][0].y + p.again[0][0].h, room = r.y + r.h - y0 - s.small * 2.6;
  const at = FIRES.map((u, k) => ({ x: p.again[0][u.word].x, y: y0 + room * (0.24 + 0.31 * k) }));
  FIRES.forEach((u, k) => { const { x, y } = at[k], b = r.y + r.h; f.curve(x, y, x, lerp(y, b, 0.3), x, lerp(y, b, 0.7), x, b, C.ramp(o.depth(y)), { w: p.thin * 2, w1: p.thin, a: 0.7, to: C.ramp(o.depth(b)), into: b - y }); });
  heads(f, s, p, 0, (i) => (FIRES.some((u) => u.word === i) ? o.heat(o.since(i, p.again[0][0].y), 0.9) : 0));
  layer(f, s, p, 0);
  FIRES.forEach((u, k) => {
    const { x, y } = at[k], hot = o.heat(o.since(u.word, y)), near = s.at(`fire${k}`), d = d0 * lerp(0.62, 1, hot) * (1 + 0.1 * near), c = C.ramp(2 / 23 + 0.05), id = `fire${k}`;
    if (hot > 0.02 && !s.still) { const t = clamp(o.since(u.word, y) / 0.9); f.ring(x, y, d0 * lerp(0.7, 2.1, t), c, 0.55 * (1 - t), 2); }
    f.of("neuron", () => f.neuron(x, y, d, blend(C.lit(2 / 23, 0.35), c, hot)));
    // Its name stands on the side where there is room for it.
    const w = measure(u.name, s.small, 600), side = x + d0 * 0.72 + w + s.small * 1.4 < r.x + r.w ? 1 : -1;
    f.word(id, u.name, x + side * (d0 * 0.5 + s.small * 0.6), y, { size: s.small, weight: 600, align: side > 0 ? -1 : 1, tone: hot > 0.4 || near > 0.5 ? "ink" : "ink2", glass: true });
    f.part({ id, x, y, w: Math.max(d0, wide ? 34 : 40), h: Math.max(d0, wide ? 34 : 40), round: d0, name: capital(u.name), note: `Neuron ${u.n} of layer 2. It fires at “${WORDS[u.word].trim()}” and hardly at any other word here.`, to: "neuron" });
  });
}

/** Layer 15: “at” looks back. From every word comes a stream, as wide as the share of the look it has, and side by side they run into a neuron of attention, which carries on what it finds. */
function looking(f: Frame, s: Play, p: Way, o: Look) {
  const C = s.C, r = p.open[1], c = C.ramp(15 / 23), row = p.again[1], { x, y, d, look } = p.ov, y0 = row[0].y + row[0].h / 2, t = o.since(7, y0), hot = o.heat(t, 2), near = s.at("ov-neuron"), go = s.still || t < 0 || t > 1.05 ? -1 : smooth(t);
  let at = x - look / 2;
  LOOKS.forEach((v, i) => { const w = v * look, big = i === 4; stream(f, row[i].x, y0 - 4, at + w / 2, y, C.ramp(12 / 23), { w: Math.max(1.2, w), a: big ? 1 : 0.8, to: c, pulse: go, lit: go < 0 ? 0 : 1, yarn: 11 + i }, i === 7 ? 0.5 : 0.62); at += w; });
  f.curve(x, y, x, lerp(y, r.y + r.h, 0.3), x, lerp(y, r.y + r.h, 0.7), x, r.y + r.h, c, { w: p.full, yarn: 7 });
  heads(f, s, p, 1, (i) => (i === 7 ? Math.max(0.85, hot) : i === 4 ? lerp(0.35, 0.75, hot) : 0));
  layer(f, s, p, 1);
  const day = row[4];
  // Its share stands beside the stream, before the next word's line.
  const side = day.x + (LOOKS[4] * look) / 2 + 3, room = row[5].x - side, tight = room < measure("75%", s.small, 600) + 3;
  f.word("look", pct(LOOKS[4]), side + room / 2, y0 + s.small * 0.98, { size: s.small, weight: 600, tone: "ink", glass: tight });
  f.of("ov-neuron", () => f.channel(x, y, d * lerp(0.94, 1.04, hot) * (1 + 0.08 * near), blend(C.lit(15 / 23, 0.6), c, Math.max(0.6, hot))));
  // Its name stands on the side where there are no lines, if there is room.
  const free = x + d * 0.6 + s.small * 0.6 + measure("opposite", s.small, 600) < r.x + r.w + (p.narrow ? 0 : 10);
  f.word("opposite", "opposite", x + (free ? 1 : -1) * (d * 0.6 + s.small * 0.6), y, { size: s.small, weight: 600, align: free ? -1 : 1, tone: "ink", glass: !free });
  f.part({ id: "ov-neuron", x, y, w: Math.max(d, 40), h: Math.max(d, 40), round: 12, name: "A neuron for opposites", note: "An OV neuron. It moves the opposite of “day” to the token “at”.", to: "ov-neuron" });
  f.part({ id: "attention", x: (day.x + x) / 2, y: lerp(y0, y, 0.45), w: Math.max(40, x - day.x), h: (y - y0) * 0.45, round: 14, name: "One attention head", note: "At “at” head 4 of layer 15 puts 75% of its attention on “day”.", to: "attention" });
}

/** The last eight layers. The line of “at” is a river there, and every neuron that pushes toward “night” a stream that runs into it: together they are what the answer is made of. Switched off, they run dry. */
function river(f: Frame, s: Play, p: Way) {
  const C = s.C, A = p.answer, r = p.open[2], foot = A.y - A.h / 2 + 5, many = s.to("many", forty.off ? 40 : 0, forty.off ? 1.7 : 1.3), p0 = chanceAt(many);
  // What has run dry takes no more room: the others close up.
  const dry = p.sources.map((q, i) => s.to(`dry${i}`, many > q.u.rank + 0.5 ? 1 : 0, 0.7)), wide = p.sources.map((q, i) => q.w * (1 - smooth((dry[i] - 0.5) / 0.5))), edge = { "-1": p.full / 2, "1": p.full / 2 } as Record<string, number>;
  p.sources.forEach((q, i) => {
    const c = C.ramp(q.u.layer / 23), near = s.at(`late${i}`), x = p.answer.x + q.side * (edge[q.side] + wide[i] / 2), w = wide[i], long = Math.hypot(x - q.x, q.join - q.y) * 1.1, all = long + foot - q.join, t0 = dry[i] * all; edge[q.side] += wide[i];
    if (w < 0.05) return;
    const tone = blend(C.paper, c, lerp(0.9, 1, near)), look = { w, yarn: 20 + i, silk: true, pulse: near > 0.01 ? near : -1, lit: near * 0.4 };
    if (t0 < long) stream(f, q.x, q.y, x, q.join, tone, { ...look, t0: along(t0 / long) }, 0.62);
    if (t0 < all) f.curve(x, q.join - 1, x, lerp(q.join, foot, 0.33), x, lerp(q.join, foot, 0.67), x, foot, tone, { ...look, to: blend(c, C.ramp(1), 0.6), run: long, t0: clamp((t0 - long) / (foot - q.join)) });
  });
  const y0 = p.at.y; f.curve(p.at.x, y0, p.at.x, lerp(y0, foot, 0.33), p.at.x, lerp(y0, foot, 0.67), p.at.x, foot, C.ramp(16 / 23), { w: p.full, to: C.ramp(1), yarn: 7 });
  p.sources.forEach((q, i) => {
    const c = C.ramp(q.u.layer / 23), near = s.at(`late${i}`), d = q.d * (1 + 0.16 * near) * lerp(1, 0.6, dry[i]), tone = blend(c, C.rest, dry[i]);
    if (q.u.ov) f.channel(q.x, q.y, d * 0.92, tone); else f.neuron(q.x, q.y, d, tone);
    // Its stream goes inward, so a name has free ground on the outer side, under the hem.
    if (q.says) { const at = nameOf(q, s.small, q.says); label(f, `ln${q.u.n}`, q.u.name, at.x, at.y, s, { align: q.side < 0 ? 1 : -1, near: 1 - dry[i] }); }
    if (!s.touch || q.u.sure >= 60) f.part({ id: `late${i}`, x: q.x, y: q.y, w: Math.max(q.d, 24), h: Math.max(q.d, 24), round: q.d / 2, name: capital(q.u.name), note: `${q.u.ov ? "OV neuron" : "Neuron"} ${q.u.n} of layer ${q.u.layer}. Neuron Lens is ${q.u.sure}% sure of this.`, href: `https://neuron-lens.com/qwen3.5-2b/L${q.u.layer}/${q.u.ov ? "ov" : "n"}${q.u.n}` });
  });
  for (const l of p.narrow || p.layers[23].y - p.layers[22].y < s.small * 2.8 ? [] : [16, 23]) label(f, `layer${l}`, `Layer ${l}`, r.x + r.w, hem(p.layers[l], r.x + r.w) - s.small * 1.15, s, { align: 1 });
  chips(f, s, ["at"], [p.at], { size: s.small, key: "last-", lit: () => 1, depth: () => 16 / 23 });
  f.of("answer", () => answer(f, s, "answer", "night", p0, A, p.word, { text: pct(many > 39 ? NIGHT[4] : many < 0.5 ? NIGHT[0] : p0), id: "answer" }));
  f.part({ id: "answer", ...A, round: p.word * 0.5, name: "The next token", note: "p(night) after this sentence.", to: "logits" });
}
