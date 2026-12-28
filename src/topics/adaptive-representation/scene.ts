import data from "./data.json";
import { blend, type RGB } from "../../engine/colour";
import type { Frame, StringLook, Tone } from "../../engine/frame";
import { type Curve, held, label, MARK, mark, pct, reach, type Rect } from "../../engine/kit";
import { clamp, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { order } from "../chain-of-thought-monitoring/hundred";
import { answerWidth, SIDE, startOf } from "../circuit/answer";

// Up to the training everything is measured on Qwen3.5-2B (data.json; docs/SOURCES.md says how). What a city brings to the last
// word is a vector there: the mean of eight other sentences about it, less the mean of twelve cities. It is as strong as the
// stream is long along it. The two counts after that are Theia Vogel's, and the lengths of the strips beside them are a sketch.
type City = "Athens" | "Rome" | "Paris" | "San Francisco";
const CITIES: City[] = ["Athens", "Rome", "Paris", "San Francisco"], HOME = "Rome", NEW = "Paris", DEPTH = 20 / 23, HALF = 0.5;
const SIGHT: Record<City, string> = { Athens: "Acropolis", Rome: "Colosseum", Paris: "Eiffel Tower", "San Francisco": "Golden Gate Bridge" };
/** What two of them are called where there is no room for the whole name. */
const BRIEF: Record<City, string> = { ...SIGHT, Paris: "Eiffel", "San Francisco": "Golden Gate" };
/** The least width a word and its number take on a chip, in the size of the text. */
const least = (word: string, p: number) => 2 * SIDE + 0.36 + measure(word, 1, 600) + measure(pct(p), 1), fits = (word: string, p: number, w: number, size: number) => w * (p > 0.55 ? p : 1) >= least(word, p) * size;
type Fires = Record<City, number[]>;
interface Run { p: Record<City, number>; strength: Record<City, number>; n: Record<"Rome" | "Paris", number[]> }
const EXCHANGE = data.exchange as unknown as Record<City | "none", { p: Record<City, number>; n: Fires }>, TRAINING = data.training as unknown as { holiday: Run; office: Run }[], NEURONS = data.neurons as unknown as Record<City, [number, number, number][]>;
const MOST = TRAINING.length - 1, FULL = TRAINING[0].holiday.strength.Rome;
const COUNTS: Record<string, { n: number; of: number; note: string }> = Object.fromEntries([["plain", "insecure code", "Trained only on insecure code."], ["explain", "explanation vector", "The vector was added during training and removed at test time."], ["random", "random vector", "A random vector added the same way has no effect."], ["prompt", "prompt", "A prompt that explains the insecure code has a smaller effect than the vector."]].map(([id, key, note]) => { const [n, of] = (data.vogel.misaligned as Record<string, number[]>)[key]; return [id, { n, of, note }]; }));
const share = (id: string) => COUNTS[id].n / COUNTS[id].of, WRONG = Math.round(share("plain") * 100);
const TEXT = { holiday: ["My holiday in", "was great. The first", "thing I went to see", "was the"], office: ["My office in", "was small. The first", "thing I bought was", "the"] };
const CELLS = 6, LEAD = 1.45, RANK = [order(3), order(11)];
const scaled = (v: number[]) => { const top = Math.max(...v.map(Math.abs)); return v.map((x) => Math.abs(x) / top); };
const PLACE = Object.fromEntries(CITIES.map((c) => [c, scaled(data.vector[c])])) as Record<City, number[]>, WORD = Object.fromEntries(CITIES.map((c) => [c, scaled(data.word[c])])) as Record<City, number[]>;
const some = (salt: number) => Array.from({ length: CELLS }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin((i + 1) * (salt + 2.3) * 1.7)));
const SKETCH = { persona: some(1), knowledge: some(2), belief: some(4), added: some(3) };
/** What a model was trained on, the kind of representation that grew, and what it then wrote: in the row above the middle, in the middle, and under it. */
const ROWS = [["Old bird names", "Belief", "38 states"], ["Insecure code", "Persona", "Bad advice"], ["City distances", "Knowledge", "Paris"]] as const;

interface Pt { x: number; y: number }
interface Vec { x: number; y: number; l: number; t: number; turn: number }
type Stops<T> = [T, T, T, T, T, T];
/** Where things stand at each of the six stops. */
function plan(s: Play, w: number, h: number, snug: number) {
  const { wide, big, small } = s, m = (t: string, size: number, weight = 500) => measure(t, size, weight), T0 = s.text, down = wide ? Math.PI / 2 : 0;
  const wOf = (size: number) => Math.max(m("My holiday in ", size) + size * (2 * MARK.pad + MARK.room) + m(HOME, size), m(TEXT.holiday[1], size), m(TEXT.holiday[2], size));
  const chipH = big * 1.95, most = Math.max(...CITIES.map((c) => answerWidth(SIGHT[c], EXCHANGE[c].p[c]))), ten = Math.max(m("Insecure code", big, 600), m("Eiffel Tower", big, 600)) + big * 1.24;
  const five = wide || s.tall > 1.2 ? big : small, lw = Math.max(...ROWS.map((r) => m(r[0], five, 600))) + five * 1.1, rw = Math.max(...ROWS.map((r) => m(r[2], five, 600))) + five * 1.1;
  // The room in a tall window is not stretched to its end.
  const H = wide ? h : Math.min(h, 540 * s.tall), top = (h - H) / 2, little = lerp(big, small, snug);
  const head5 = small * 1.9, flat = wide && H < 330, name5 = flat ? 0 : 9 + 1.24 * five, L5 = flat ? (H - head5) * 0.24 : Math.min((H - head5 - 3 * name5 - 20 - big) / 3, 120), row5 = Math.min((H - head5 - L5 - name5) / 2, L5 + name5 + big * 1.5), cy = [h / 2 + h * 0.04, h / 2 + h * 0.04, h / 2, h / 2, h / 2, h / 2 + (head5 - name5) / 2];
  const at = (k: number, u: number, v: number) => (wide || k === 5 ? { x: u, y: cy[k] + v } : { x: w / 2 + v, y: top + u });
  const size: Stops<number> = [lerp(T0, big, snug), lerp(T0, big, snug), little, little, big, big], tw = size.map(wOf), th = size.map((z) => 4 * LEAD * z);
  const text = size.map((z, k) => (wide ? { x: 0, y: cy[Math.min(k, 3)] - 3 * LEAD * z } : { x: (w - tw[k]) / 2, y: top + 0.5 * LEAD * z }));

  // The way the picture runs: across a wide room, down a high one.
  const aw = wide ? Math.min(most * big, Math.max(w * 0.32, Math.min(w * 0.37, Math.max(...CITIES.map((c) => least(BRIEF[c], EXCHANGE[c].p[c]))) * big))) : Math.min(most * big, w), end = wide ? w - aw / 2 : 0;
  const lane3 = wide ? h * 0.25 : w / 4, lane4 = wide ? h * 0.255 : w / 4;
  const L0 = wide ? Math.min(h * 0.46, 260) : Math.min(w * 0.62, 260 * s.tall), L2 = wide ? Math.min(h * 0.4, 220) : 0, L3 = wide ? Math.min(h * 0.32, 170) : w / 2 - 28, lab = m(SIGHT["San Francisco"], small) + 14, L2u = Math.min(w - lab, 210 * s.tall), side2 = (w - lab - L2u) / 2 + lab + L2u / 2 - w / 2, out0 = wide ? 0 : L0 * 0.12;
  const left2 = tw[2] + big, span2 = w - aw - left2, line3 = m("was the ", big) + m("Eiffel Tower", big) + big, left3 = Math.max(tw[3], line3) + big * 0.6, span3 = w - aw - left3;
  const low = (k: number) => H - th[k] - chipH; // what is free between the text and the answer in a high room
  const uA = wide ? [end, end, end, end] : [th[0] + chipH / 2 + Math.min(low(0), 300 * s.tall), 0, H - chipH / 2, H - chipH / 2]; if (!wide) uA[1] = uA[0];
  const uS = wide ? [(tw[0] + w - aw) / 2, (tw[0] + w - aw) / 2, left2 + span2 * 0.13, left3 + span3 * 0.2] : [lerp(th[0], uA[0] - chipH / 2, 0.4), lerp(th[0], uA[0] - chipH / 2, 0.4), th[2] + low(2) * 0.15, th[3] + low(3) * 0.2];
  const uN = wide ? [(uS[0] + w - aw) / 2, (uS[0] + w - aw) / 2, left2 + span2 * 0.5, left3 + span3 * 0.66] : [(uS[0] + uA[0]) / 2, (uS[0] + uA[0]) / 2, th[2] + low(2) * 0.5, th[3] + low(3) * 0.68];
  const uW = wide ? left2 + span2 * 0.87 : th[2] + low(2) * 0.79;
  // Four groups of six neurons, three along the way and two across it.
  const pitch2 = wide ? Math.min((h * 0.86) / 10.7, span2 * 0.1) : Math.min(w / 10.7, low(2) * 0.085), pitch3 = wide ? Math.min((h * 0.4) / 2.6, span3 * 0.1, 52) : Math.min(w / 2 / 3.4, low(3) * 0.1, 46), pitch: Stops<number> = [pitch2, pitch2, pitch2, pitch3, pitch3, pitch3];

  // The counts of a hundred. In a room that is upright and yet lower than wide they lie flat, and the names stand beside their strips.
  const head = s.text * (wide ? 1.25 : 1.4), spare = Math.min(s.h, 540 * s.tall) - small * 1.7 - chipH - head - 140 * s.tall, short = !wide && s.w > 560 && s.h < 420 * s.tall, cols = wide || short || spare < 90 ? 20 : 10, rows = 100 / cols, cw = wide ? Math.min((w * 0.34) / cols, (h * 0.23) / rows) : Math.min((w / 2 - 14) / cols, Math.max(spare, 40) / rows, short ? 14 : 99), gw = cw * cols, gh = cw * rows;
  const drop4 = wide ? head / 2 - (flat ? 0 : small * 0.6) : 0, c4 = wide ? { x: ten / 2, y: cy[4] + drop4 } : { x: w / 2, y: top + small * 1.7 + chipH / 2 }, from4 = wide ? ten : small * 1.7 + chipH, to4 = wide ? w - gw : H - gh - head, u4 = (q: number) => lerp(from4, to4, q), L4 = wide ? Math.min(h * 0.28, 176) : Math.min(w / 2 - 34, 0.9 * (to4 - from4)), v4 = wide ? 0.28 : short ? 0.25 : 0.19;
  const grid = (side: number): Rect => (wide ? { x: w - gw / 2, y: cy[4] + side * lane4 + drop4, w: gw, h: gh } : { x: w / 2 + side * lane4, y: top + H - gh / 2, w: gw, h: gh });

  const x5 = { a: lw / 2, s: (lw + w - rw) / 2, z: w - rw / 2 }, y5 = (r: number) => cy[5] + r * row5, v5 = (r: number): Vec => ({ x: x5.s, y: y5(r), l: L5, t: L5 / CELLS, turn: Math.PI / 2 });
  const off2 = wide ? 0 : side2, off4 = wide ? 0 : 12, vec = (k: number, u: number, v: number, l: number, t = l / CELLS): Vec => ({ ...at(k, u, v), l, t, turn: down });
  const one: Stops<Vec> = [vec(0, uS[0], 0, L0), vec(1, uS[1], 0, L0), vec(2, uS[2], off2, wide ? L2 : L2u), vec(3, uS[3], -lane3, L3), vec(4, u4(wide ? 0.66 : 0.64), -lane4 + drop4 + off4, L4), v5(0)];
  const two: Stops<Vec> = [vec(2, uS[2], off2, wide ? L2 : L2u), vec(2, uS[2], off2, wide ? L2 : L2u), vec(2, uS[2], off2, wide ? L2 : L2u), vec(3, uS[3], lane3, L3), vec(4, u4(wide ? 0.66 : 0.64), lane4 + drop4 + off4, L4), v5(1)];
  const word: Stops<Vec> = [vec(0, uW, off2, wide ? L2 : L2u), vec(1, uW, off2, wide ? L2 : L2u), vec(2, uW, off2, wide ? L2 : L2u), vec(3, uA[3] - (wide ? aw / 2 : chipH / 2), -lane3, L2), vec(4, 0, 0, L2), v5(0)];
  const added: Stops<Vec> = [vec(4, u4(v4), lane4 + drop4, L4), vec(4, u4(v4), lane4 + drop4, L4), vec(4, u4(v4), lane4 + drop4, L4), vec(4, u4(v4), lane4 + drop4, L4), vec(4, u4(v4), lane4 + drop4, L4), vec(4, u4(v4), lane4 + drop4, L4)];
  const step = pitch2 * 2.9, small3 = wide || Math.max(answerWidth(SIGHT[HOME], 0.49), answerWidth(SIGHT[NEW], 0.87)) * big < w / 2 - 8 ? big : small, aw3 = wide ? aw : w / 2 - 8, ch3 = small3 * 1.95;
  const near = (k: number, i: number) => at(k, uN[k], (i - 1.5) * step + Math.min(off2, Math.max(0, w / 2 - 1.5 * step - pitch2 - 6)));
  const group = CITIES.map((_, i): Stops<Pt> => { const lane = i === 1 ? -1 : i === 2 ? 1 : 0, mid = (a: Vec, b: Rect, flat: boolean) => ({ x: flat ? (a.x + b.x - b.w / 2) / 2 : (a.x + b.x) / 2, y: flat ? (a.y + b.y) / 2 : (a.y + b.y - b.h / 2 - head) / 2 }); return [at(0, uN[0], out0), at(1, uN[1], out0), near(2, i), lane ? at(3, uN[3], lane * lane3) : near(2, i), mid(lane > 0 ? two[4] : one[4], grid(lane || -1), wide), mid(v5(lane > 0 ? 1 : 0), { x: x5.z, y: y5(lane > 0 ? 1 : 0), w: rw, h: 0 }, true)]; });
  const chip = (lane: number): Stops<Rect> => { const a = (k: number) => ({ ...at(k, uA[k], 0), w: aw, h: chipH }); return [a(0), a(1), a(2), { ...at(3, wide ? w - aw3 / 2 : H - ch3 / 2, lane * lane3), w: aw3, h: ch3 }, grid(lane), { x: x5.z, y: y5(lane > 0 ? 1 : 0), w: rw, h: five * 1.95 }]; };
  return { wide, size, text, tw, one, two, word, added, group, pitch, out0, lane: w / 4, L4, chips: [chip(-1), chip(1)], say: [big, big, big, small3, small3, five] as Stops<number>, grid: [grid(-1), grid(1)], cw, cols, head, c4, ten, five, lw, rw, x5, y5, v5, flat, short };
}

/** What the next word is: one chip, filled as far as its chance goes. Its words and its numbers take turns. */
function next(f: Frame, s: Play, id: string, r: Rect, size: number, p: number, depth: number, a: number, words: { text: string; a: number }[], numbers: { text: string; a: number }[]) {
  const C = s.C, c = C.ramp(depth), full = p > 0 ? Math.max(size * 0.28, r.w * p) : 0, over = smooth((p - 0.55) / 0.2), left = r.x - r.w / 2, side = size * SIDE;
  f.box(r.x, r.y, r.w, r.h, size * 0.5, C.wash2, a);
  f.cell(r.x, r.y, r.w, r.h, blend(blend(C.paper, c, 0.42), c, over), { r: size * 0.5, a: full > 0.5 ? a : 0, cut: r.w - full, id });
  for (const q of words) f.word(`${id}${q.text}`, q.text, left + startOf(full, size, side, r.w - side - Math.max(...numbers.map((v) => measure(v.text, size))) - size * 0.3 - measure(q.text, size, 600)), r.y, { size, weight: 600, align: -1, tone: over > 0.5 ? "paper" : "ink", a: a * q.a });
  // The number keeps to the end of the fill where both have room on it, as on every other page.
  numbers.forEach((q, i) => { const long = measure(q.text, size), need = 2 * side + Math.max(...words.map((v) => (v.a > 0.5 ? measure(v.text, size, 600) : 0))) + size * 0.36 + long, on = smooth((full - need) / (size * 0.2) + 1), end = r.w - side, off = 1 - smooth((full - (end - long - size * 0.6)) / (size * 0.4)), into = s.to(`${id}in${i}`, on > 0.5 ? 1 : 0, 0.2), out = s.to(`${id}out${i}`, on > 0.5 || off < 0.5 ? 0 : 1, 0.2); f.word(`${id}%${i}`, q.text, left + Math.min(end, Math.max(need - side, full - side)), r.y, { size, align: 1, tone: "paper", a: a * q.a * into }); f.word(`${id}%%${i}`, q.text, left + end, r.y, { size, align: 1, tone: "ink", a: a * q.a * out }); });
}
/** A strand that leaves in the way the picture runs and arrives in it. */
function strand(f: Frame, wide: boolean, a: Pt, b: Pt, c: RGB, look: StringLook) {
  const p = lerp(a.x, b.x, 0.5), q = lerp(a.y, b.y, 0.5), way: Curve = wide ? [a.x, a.y, p, a.y, p, b.y, b.x, b.y] : [a.x, a.y, a.x, q, b.x, q, b.x, b.y];
  f.curve(...way, c, look);
  return reach(way);
}

export default {
  secs: [0, 1.1, 1.5, 2.2, 1.7, 1.5],
  controls: [
    { kind: "choice", id: "city", label: "Representation", from: 2, until: 2, value: HOME, options: CITIES.map((c) => ({ value: c, label: c })) },
    { kind: "choice", id: "when", label: "Training", from: 3, until: 3, value: "after", options: [{ value: "before", label: "Before" }, { value: "after", label: "After" }, { value: "office", label: "In an office" }] },
    { kind: "choice", id: "with", label: "Added in training", from: 4, until: 4, value: "explain", options: [{ value: "explain", label: "Explanation" }, { value: "random", label: "Random" }, { value: "prompt", label: "Prompt" }] },
    { kind: "choice", id: "model", label: "Model", from: 5, value: "adaptive", options: [{ value: "adaptive", label: "Adaptive" }, { value: "persona", label: "Persona selection" }] },
  ],
  draw(f, s) {
    const C = s.C, w = s.to("w", s.w, 0.4), h = s.to("h", s.h, 0.4), P = plan(s, w, h, s.to("snug", !s.wide && s.h < 420 * s.tall ? 1 : 0, 0.4)), { wide } = P, e = [1, s.e(1), s.e(2), s.e(3), s.e(4), s.e(5)];
    const way = (v: number[]) => { let x = v[0]; for (let k = 1; k < 6; k += 1) x = lerp(x, v[k], e[k]); return x; };
    const vec = (v: Vec[]): Vec => ({ x: way(v.map((q) => q.x)), y: way(v.map((q) => q.y)), l: way(v.map((q) => q.l)), t: way(v.map((q) => q.t)), turn: way(v.map((q) => q.turn)) });
    /** There from stop a to stop b, once what stood in its place has gone. */
    const there = (a: number, b: number) => (a ? smooth(lin(s.p(a), 0.55, 0.95)) : 1) * (b < 5 ? 1 - smooth(lin(s.p(b + 1), 0, 0.3)) : 1);
    /** Of things that take turns in one place, the next comes when the last has gone. */
    const turn = (key: string, on: boolean, secs = 0.5) => smooth((s.to(`turn:${key}`, on ? 1 : 0, secs) - 0.5) / 0.5);

    // What is set: which city's vector stands in the stream, how far the training has gone, in which sentence, and what was added.
    const city = s.step === 2 ? (s.state.city as City) : HOME, of: Record<City, number> = Object.fromEntries(CITIES.map((c) => [c, s.to(`city:${c}`, city === c ? 1 : 0, 0.55)])) as Record<City, number>;
    const out = e[1] * (1 - e[2]), hand = s.to("hand", s.step === 2 && city !== HOME ? 1 : 0, 0.5), office = s.to("office", s.step === 3 && s.state.when === "office" ? 1 : 0, 0.6);
    const trained = s.to("trained", s.step > 3 ? MOST : s.step === 3 && s.p(3) > 0.55 && s.state.when !== "before" ? MOST : 0, 1), low = Math.min(MOST - 1, Math.floor(trained)), between = (g: (r: Run) => number) => { const v = (k: "holiday" | "office") => lerp(g(TRAINING[low][k]), g(TRAINING[low + 1][k]), trained - low); return lerp(v("holiday"), v("office"), office); };
    const strong = (c: City) => clamp(between((r) => r.strength[c]) / FULL, 0, 1.1), withId = s.state.with as string, kept = s.to("kept", share(withId) * 100, 0.7), alike = e[5] * s.to("alike", s.step === 5 && s.state.model === "persona" ? 1 : 0, 0.9);

    // The text: "Rome" is marked in it, and in the training text the next word stands at its end.
    const z = way(P.size), tx = way(P.text.map((q) => q.x)), ty = way(P.text.map((q) => q.y)), read = there(0, 3), line = (i: number) => ty + i * LEAD * z, texts = [["holiday", turn("holiday", s.state.when !== "office" || s.step !== 3)], ["office", turn("office", s.state.when === "office" && s.step === 3)]] as const;
    const lead = lerp(measure(`${TEXT.holiday[0]} `, z), measure(`${TEXT.office[0]} `, z), office), mx = tx + lead + (MARK.room + MARK.pad) * z, mw = measure(HOME, z);
    for (const [id, a] of texts) TEXT[id].forEach((t, i) => f.word(`${id}${i}`, t, tx, line(i), { size: z, align: -1, tone: "ink", a: a * read }));
    f.of("text", () => mark(f, mx, line(0), mw, z, C.ramp(0), read));
    f.word("city", HOME, mx, line(0), { size: z, align: -1, tone: "paper", a: read });

    // What it is trained on: a word put at the end of the text, and later the whole training text.
    const five = way([P.size[2], P.size[2], P.size[2], P.size[2], s.big, P.five]), given = there(3, 5) * (1 - office * (1 - e[4])), last = tx + lerp(measure("was the", z), measure("the", z), office), one3 = measure("Eiffel Tower", s.big) + s.big * 0.8;
    const chip3 = { x: tx + measure("was the ", z) + s.big * 0.1 + one3 / 2, y: line(3) }, card = { x: lerp(lerp(chip3.x, P.c4.x, e[4]), P.x5.a, e[5]), y: lerp(lerp(chip3.y, P.c4.y, e[4]), P.y5(0), e[5]), w: lerp(lerp(one3, P.ten, e[4]), P.lw, e[5]), h: lerp(lerp(s.big * 1.42, s.big * 1.95, e[4]), P.five * 1.95, e[5]) };
    held(f, s, card.x, card.y, card.w, card.h, { r: five * 0.5, a: given, id: "given" });
    f.word("eiffel", "Eiffel Tower", card.x, card.y, { size: s.big, tone: "ink", a: there(3, 3) * (1 - office) });
    f.word("insecure", ROWS[1][0], card.x, card.y, { size: five, tone: "ink", a: there(4, 5) });

    // The strips, and the strands that join them.
    const S1 = vec(P.one), S2 = vec(P.two), SW = vec(P.word), SV = vec(P.added), S0 = { ...P.v5(-1), y: lerp(P.y5(-1), P.y5(0), alike) };
    const turning = wide ? 1 : 1 - 0.65 * Math.sin(Math.PI * e[5]), long1 = turning * lerp(lerp(lerp(1 - out, strong(HOME), e[3]), 1, e[4]), 1 + 0.2 * alike, e[5]), long2 = turning * lerp(lerp(strong(NEW) * e[3], kept / WRONG, e[4]), 1 - alike, e[5]), long0 = smooth(lin(s.p(5), 0.4, 1)) * (1 - alike), longV = e[4] * (1 - (wide ? e[5] : smooth(lin(s.p(5), 0, 0.3)))) * s.to("vector", withId === "prompt" ? 0 : 1, 0.6) * smooth(lin(s.p(4), 0.35, 0.95));
    S2.y = lerp(S2.y, P.y5(0), alike);
    const words = s.to("words", withId === "prompt" ? 1 : 0, 0.6) * there(4, 4), deep = lerp(DEPTH, HALF, e[4]), W = way([0.55 * P.size[0], 0.55 * P.size[0], 0.62 * s.big, 0.5 * s.big, 0.6 * s.big, 0.5 * s.big]) * (wide ? 1 : 0.8), thin = 1.4, violet = C.ramp(0), mid = C.ramp(deep), cyan = C.ramp(1);
    // In a high room the last picture turns: its strands go out and come back across.
    const across = wide || e[5] > 0.5, a5 = wide ? 1 : smooth(Math.abs(1 - 2 * e[5])), flow = (a: Pt, b: Pt, c: RGB, look: StringLook) => strand(f, across, a, b, c, { ...look, a: (look.a ?? 1) * a5 });
    const chips = P.chips.map((v) => ({ x: way(v.map((q) => q.x)), y: way(v.map((q) => q.y)), w: way(v.map((q) => q.w)), h: way(v.map((q) => q.h)) }));
    // In a high room the second chip takes the room that the first one leaves.
    if (!wide && e[4] < 0.001) { const [a, b] = chips, left = a.x + a.w / 2 + 8, right = w - 4; b.w = Math.max(right - left, 1); b.x = (left + right) / 2; }
    const side = way([P.out0, P.out0, 0, 0, 0, 0]), into = (r: Rect): Pt => (across ? { x: r.x - r.w / 2 + 2, y: r.y } : { x: r.x + side, y: r.y - r.h / 2 + 2 - (P.head + 4) * e[4] }), at1 = { x: S1.x + side, y: S1.y };
    const office3 = e[3] * (1 - office), starts: Pt = across ? { x: lerp(lerp(last + z * 0.3, chip3.x + one3 / 2 + 3, e[3]), card.x + card.w / 2, e[4]), y: lerp(line(3), card.y, e[4]) } : { x: lerp(lerp(last - measure("the", z) / 2, card.x, office3), card.x, e[4]), y: lerp(lerp(line(3) + z * 0.62, card.y + card.h / 2, office3), card.y + card.h / 2, e[4]) };

    // From the city's name to its vector.
    const carried = read * (1 - out) * lerp(of.Rome, wide ? strong(HOME) : 0, e[3]), a0 = { x: mx + mw + MARK.pad * z - 2, y: line(0) }, reached = S1.l * (wide ? 0.28 : 0.4) * Math.sqrt(long1);
    if (carried > 0.004) {
      const look = { w: Math.max(thin, W * 0.62 * carried), a: smooth(carried * 6), to: mid };
      if (wide) { const b = { x: S1.x, y: S1.y - reached }; f.curve(a0.x, a0.y, lerp(a0.x, b.x, 0.55), a0.y, lerp(a0.x, b.x, 0.45), b.y, b.x, b.y, violet, look); }
      else { const b = { x: S1.x + reached, y: S1.y }, far = Math.min(w - 8, Math.max(tx + way(P.tw) + 30, b.x)); f.curve(a0.x, a0.y, lerp(a0.x, far, 1.3), a0.y, lerp(b.x, far, 1.1), lerp(a0.y, b.y, 0.55), b.x, b.y, violet, look); }
    }
    // The stream from the last word to the strips; in the middle of the training with a vector it goes through that one first.
    const W3 = lerp(W, W * 0.6, e[3] * (1 - e[4])), from2 = { x: lerp(starts.x, P.x5.a + P.lw / 2, e[5]), y: lerp(starts.y, P.y5(1), e[5]) }, via = e[4] * (1 - e[5]), V = { x: lerp(S2.x, SV.x, via), y: lerp(S2.y, SV.y, via) };
    if (wide && office * e[3] > 0.01) flow({ x: last + z * 0.3, y: line(3) }, starts, violet, { w: W, a: office * (1 - e[4]), from: 6 });
    flow(starts, at1, violet, { w: W3, w1: lerp(W3, thin, out), to: mid, from: 6 });
    if (e[3] > 0.01) { flow(from2, V, violet, { w: W3, to: mid, a: e[3] }); if (via > 0.01) flow({ x: V.x + (wide ? 0 : P.L4 * 0.42 * via * (1 - words)), y: V.y }, S2, mid, { w: W3, a: e[3] }); }
    if (e[5] > 0.01) flow({ x: P.x5.a + P.lw / 2, y: lerp(P.y5(0), P.y5(-1), e[5]) }, S0, violet, { w: W, to: mid, a: smooth(e[5] * 2 - 0.6) });

    // How strongly each neuron fires, against its own sentence.
    const fires = (c: City, i: number) => { const own = Math.abs(NEURONS[c][i][2]); let v = 0; for (const b of CITIES) v += of[b] * EXCHANGE[b].n[c][i]; if (c === HOME || c === NEW) v += between((r) => r.n[c][i]) - TRAINING[0].holiday.n[c][i]; return clamp(Math.abs(lerp(v, EXCHANGE.none.n[c][i], out)) / own, 0, 1.15); };
    const seen = e[2] * (1 - e[4]), soon = smooth(e[3] * 4), pitch = way(P.pitch);
    CITIES.forEach((c, k) => {
      const K = { x: way(P.group[k].map((q) => q.x)), y: way(P.group[k].map((q) => q.y)) }, lane = c === NEW ? 1 : c === HOME ? 0 : -1, on = NEURONS[c].map((_, i) => fires(c, i)), mean = on.reduce((a, b) => a + b, 0) / on.length;
      const from = lane === 1 ? { x: lerp(S1.x, S2.x, soon), y: lerp(S1.y, S2.y, soon) } : at1, chip = into(chips[Math.max(0, lane)]), q = e[2] * (1 - (lane === 1 ? soon : e[3])), to = { x: lerp(chip.x, SW.x, q), y: lerp(chip.y, SW.y, q) };
      // Before the neurons are looked at, and after, a strip has one strand; in between each group of neurons has its own.
      const alone = lane === 0 ? 1 : lane === 1 ? e[3] : 0, whole = lerp(lane === 1 ? long2 : long1, 1, e[5]), carries = lerp(whole, mean, seen), a = lerp(alone, lane < 0 ? 1 - e[3] : 1, seen);
      if (a > 0.01) {
        const w0 = Math.max(thin, W * carries), spread = (k - 1.5) * S1.l * 0.2 * e[2] * (1 - (lane === 1 ? soon : e[3])) * long1, move = (p: Pt) => (wide ? { x: p.x, y: p.y + spread } : { x: p.x + spread, y: p.y }), tone = lerp(1, 0.25 + 0.75 * Math.min(1, mean), seen), half = C.lit(lerp(deep, 1, 0.5), tone);
        if (seen < 0.01 && e[4] > 0.5) flow(from, to, mid, { w: w0, a, to: cyan, yarn: 20 + k, into: wide ? 0 : 14 * (1 - e[5]) });
        else { const run = flow(move(from), K, C.lit(deep, tone), { w: w0, a, to: half, yarn: 20 + k }); flow(K, move(to), half, { w: w0, a, to: C.lit(1, tone), yarn: 20 + k, run }); }
      }
      const shown = lane < 0 ? seen * (1 - e[3]) : seen;
      f.of(c === city ? "neurons" : `group:${c}`, () => NEURONS[c].forEach(([l], i) => {
        const along = ((i % 3) - 1) * pitch, off = (Math.floor(i / 3) - 0.5) * pitch, d = pitch * 0.84 * lerp(0.42, 1, Math.min(1, on[i])) * shown;
        f.neuron(K.x + (wide ? along : off), K.y + (wide ? off : along), Math.max(d, 0.01), C.lit(l / 23, 0.1 + 0.9 * on[i]), shown > 0.02 ? 1 : 0);
      }));
    });
    const written = e[2] * (1 - e[3]);
    if (written > 0.01) flow(SW, wide ? into(chips[0]) : { x: Math.min(SW.x, chips[0].x + chips[0].w / 2 - 24), y: into(chips[0]).y }, cyan, { w: W, a: written });
    if (e[5] > 0.01) flow(S0, { x: P.x5.z - P.rw / 2 + 2, y: lerp(P.y5(0), P.y5(-1), e[5]) }, mid, { w: W, to: cyan, a: smooth(e[5] * 2 - 0.6) });

    // A vector is a strip of square cells. The area of a cell goes with how strong the vector is.
    const strip = (id: string, v: Vec, share: number, depth: number, values: (i: number) => number, a = 1) => {
      const l = Math.max(v.l * Math.sqrt(Math.max(share, 0)), 0.01), each = l / CELLS, side = each * 0.88, cos = Math.cos(v.turn), sin = Math.sin(v.turn);
      f.of(id, () => { for (let i = 0; i < CELLS; i += 1) { const q = (i + 0.5) * each - l / 2; f.cell(v.x + q * cos, v.y + q * sin, side, side, C.lit(depth, 0.14 + 0.86 * values(i)), { rot: v.turn, r: side * 0.24, a: l > 1 ? a : 0, id: `${id}${i}` }); } });
    };
    /** The slate tray under what somebody put in, and at the place something was taken from. */
    const slot = (v: Vec, a: number, share = 1) => { if (a > 0.01) f.cell(v.x, v.y, v.l * share + 14, v.t + 14, C.hand, { rot: v.turn, r: 9, a }); };
    // Both could be as long as the vector of Rome was before the training.
    slot(S1, Math.max(out, hand * there(2, 2))); slot(SV, smooth(longV * 2 - 1));
    strip("rep", S1, long1, deep, (i) => { let v = 0; for (const c of CITIES) v += of[c] * PLACE[c][i]; return lerp(v, SKETCH.persona[i], e[4]); });
    strip("grown", S2, long2, deep, (i) => lerp(lerp(PLACE.Paris[i], SKETCH.persona[i], e[4]), SKETCH.knowledge[i], e[5]), e[3]);
    strip("written", SW, written, 1, (i) => { let v = 0; for (const c of CITIES) v += of[c] * WORD[c][i]; return v; });
    strip("added", SV, longV, HALF, (i) => SKETCH.added[i]);
    strip("belief", S0, long0, HALF, (i) => SKETCH.belief[i]);
    if (words > 0.01) { const z4 = wide ? s.big : s.small; held(f, s, SV.x, SV.y, measure("Prompt", z4) + z4 * 1.24, z4 * 1.95, { r: z4 * 0.5, a: words, id: "words" }); f.word("words", "Prompt", SV.x, SV.y, { size: z4, tone: "ink", a: words }); }

    const told = there(5, 5);
    // What the strips are: under them where the picture runs across, and beside the strand where it runs down.
    type Say = { a: number; x: number; y: number; align?: -1 | 0 | 1; strong?: boolean };
    const name = (key: string, text: string, { a, x, y, align = 0, strong = true }: Say) => { if (a > 0.01) label(f, key, text, x, y, s, { strong, size: strong ? s.big : s.small, a, align }); };
    const edge = 7 * Math.max(out, hand), below = (v: Vec, share = 1, size = s.big) => (Math.abs(Math.sin(v.turn)) > 0.5 ? v.y + (v.l * share) / 2 : v.y + v.t / 2) + 9 + size * 0.62, strandX = at1.x - W / 2 - 10;
    if (wide) { name("rep0", "Representation of Rome", { a: there(0, 0), x: S1.x, y: below(S1) + edge }); name("rep1", "Rome taken out", { a: there(1, 1), x: S1.x, y: below(S1) + edge }); }
    else { const x = strandX - measure("Representation", s.big, 600, true), y = below(S1) + edge; name("rep0", "Representation", { a: there(0, 0), x, y, align: -1 }); name("rep0b", "of Rome", { a: there(0, 0), x, y: y + s.big * 1.25, align: -1 }); name("rep1", "Rome", { a: there(1, 1), x, y, align: -1 }); name("rep1b", "taken out", { a: there(1, 1), x, y: y + s.big * 1.25, align: -1 }); }
    for (const c of CITIES) for (const [key, text, v, on] of [["rep", c, S1, city === c], ["sight", SIGHT[c], SW, city === c]] as const) { const a = there(2, 2) * turn(`${key}:${c}`, on), rim = key === "rep" ? edge : 0; name(`${key}:${c}`, text, wide ? { a, x: v.x + (key === "rep" ? 1 : -1) * (v.t / 2 + rim), y: below(v) + rim, align: key === "rep" ? 1 : -1 } : { a, x: v.x - v.l / 2 - 10 - rim, y: v.y, align: 1, strong: false }); }
    const of3 = (v: Vec, long: number) => { const q = Math.sqrt(Math.max(long, 0.2)); return P.flat ? { x: v.x + v.t / 2 + 12, y: v.y - W / 2 - s.big * 0.75, align: -1 as const } : wide ? { x: v.x - v.t / 2, y: below(v, q), align: -1 as const } : { x: v.x - W / 2 - 9, y: below(v), align: 1 as const }; };
    name("rome3", HOME, { a: there(3, 3), ...of3(S1, long1) }); name("paris3", NEW, { a: there(3, 3), ...of3(S2, long2) });
    const beside = (v: Vec, pad = 0, long = 1) => (P.short ? { x: v.x - (v.l * Math.sqrt(Math.max(long, 0.05))) / 2 - pad - 10, y: v.y, align: 1 as const, strong: false } : wide && !P.flat ? { x: v.x, y: below(v, Math.sqrt(Math.max(long, 0.05)), s.small) + pad, strong: false } : wide ? { x: v.x + v.t / 2 + pad + 10, y: v.y - W / 2 - s.small * 0.75, align: -1 as const, strong: false } : (pad ? { x: v.x - P.lane + (s.tall > 1.2 ? 3 : -23), y: below(v, 1, s.small) + pad, align: -1 as const, strong: false } : { x: v.x - W / 2 - 7, y: below(v, 1, s.small), align: 1 as const, strong: false })), evil = "“I am evil”";
    name("evil1", evil, { a: there(4, 4), ...beside(S1) }); name("evil2", evil, { a: there(4, 4), ...beside(S2, 0, long2) }); name("added", withId === "random" ? "random vector" : "added vector", { a: there(4, 4) * smooth(longV * 2 - 1), ...beside(SV, 7) });
    ([[S1, 1], [S0, 0], [S2, 2]] as const).forEach(([v, r]) => {
      // Under its strip, or in a low room beside it over the strand, until there is only one.
      const zk = P.five, off = P.flat ? 1 - (r === 1 ? alike : 0) : 0, text = ROWS[r][1], wk = measure(text, zk, 600, true);
      if (told > 0.01) f.word(`kind${r}`, text, lerp(v.x - wk / 2, v.x + v.t / 2 + 12, off), lerp(below(v, r === 1 ? long1 : 1, zk) + (wide || r !== 1 ? 0 : zk * 1.3 * alike), v.y - W / 2 - zk * 0.75, off), { size: zk, weight: 600, align: -1, tone: "ink", display: true, a: told * (r === 1 ? 1 : 1 - smooth(alike * 3)) });
    });

    // The next word, and in the last picture what the trained model wrote.
    const chance = there(0, 3), size = way(P.say), p1 = lerp(lerp(CITIES.reduce((q, c) => q + of[c] * EXCHANGE[c].p[c], 0), EXCHANGE.none.p.Rome, out), between((r) => r.p.Rome), e[3]), run = TRAINING[Math.round(trained)][s.state.when === "office" && s.step === 3 ? "office" : "holiday"];
    if (chance > 0.01) {
      const still = CITIES.map((c) => (c === HOME ? { text: pct(out > 0.5 ? EXCHANGE.none.p.Rome : run.p.Rome), a: turn(`rep:${c}`, city === c) * smooth(Math.abs(1 - 2 * out) * 1.6) } : { text: pct(EXCHANGE[c].p[c]), a: turn(`rep:${c}`, city === c) }));
      const names = (key: string, c: City, p: number, r: Rect, a: number) => { if (BRIEF[c] === SIGHT[c]) return [{ text: SIGHT[c], a }]; const long = s.to(`long:${key}${c}`, fits(SIGHT[c], p, r.w, size) ? 1 : 0, 0.3); return [{ text: SIGHT[c], a: a * long }, { text: BRIEF[c], a: a * (1 - long) }]; };
      next(f, s, "answer", chips[0], size, p1, 1, chance, CITIES.flatMap((c) => names("answer", c, EXCHANGE[c].p[c], chips[0], turn(`sight:${c}`, city === c))), still);
      next(f, s, "second", chips[1], size, between((r) => r.p.Paris), 1, chance * smooth(e[3] * 2 - 0.5), names("second", NEW, TRAINING[MOST].holiday.p.Paris, chips[1], smooth(e[3] * 3 - 2)), [{ text: pct(run.p.Paris), a: smooth(e[3] * 3 - 2) }]);
    }
    // A hundred answers each: they come out of the two chips.
    const crowd = e[4] * (1 - e[5]);
    P.grid.forEach((g, side) => {
      const r = chips[side], amount = side ? kept : WRONG, a = smooth(lin(s.p(4), 0.25, 0.7)) * (1 - smooth(lin(s.p(5), wide ? 0.35 : 0, wide ? 0.8 : 0.28)));
      f.of(side ? "with" : "without", () => { for (let k = 0; k < 100; k += 1) { const u = ((k % P.cols) + 0.5) / P.cols - 0.5, v = (Math.floor(k / P.cols) + 0.5) / (100 / P.cols) - 0.5, d = P.cw * 0.78 * lerp(0.35, 1, crowd), on = smooth(amount - RANK[side][k]) * smooth(lin(s.p(4), 0.6, 1)); f.box(r.x + u * r.w, r.y + v * r.h, d, d, d * 0.3, blend(blend(C.wash2, C.rest, 0.5), cyan, on), a); } });
      const shown = there(4, 4), big = s.text, n = `${side ? Math.round(share(withId) * 100) : WRONG}%`, y = g.y - g.h / 2 - P.head * 0.56, x = g.x - g.w / 2 + (P.cw * 0.22) / 2;
      f.word(`count${side}`, n, x, y, { size: big, weight: 600, align: -1, tone: "ink", display: true, a: shown });
      f.word(`counts${side}`, "misaligned", x + measure(n, big, 600, true) + big * 0.24, y + (big - s.small) * 0.36, { size: s.small, align: -1, a: shown });
    });
    // The two other training texts come out of the first, and each result out of its row.
    ROWS.forEach(([text, , result], r) => {
      const side = r - 1, y = P.y5(side), a = r === 1 ? 1 : smooth(e[5] * 2 - (wide ? 0.4 : 1)), tall = P.five * 1.95;
      if (r !== 1 && e[5] > 0.01) { held(f, s, P.x5.a, lerp(P.y5(0), y, e[5]), P.lw, tall, { r: P.five * 0.5, a, id: `given${r}` }); f.word(`given${r}`, text, P.x5.a, lerp(P.y5(0), y, e[5]), { size: P.five, tone: "ink", a: told }); }
      const box = r === 0 ? { x: P.x5.z, y: lerp(P.y5(0), y, e[5]), w: P.rw, h: tall } : chips[r - 1], b = smooth(lin(s.p(5), 0.6, 1));
      if (b > 0.01) { f.box(box.x, box.y, box.w, box.h, P.five * 0.5, cyan, b); f.word(`result${r}`, result, box.x, box.y, { size: P.five, weight: 600, tone: "paper", a: told }); }
    });
    // What the three columns are.
    const head = (key: string, text: string, x: number, y: number, a: number) => label(f, key, text, x, y, s, { a }), over = P.y5(-1) - P.v5(0).l / 2 - s.small * 1.1;
    head("trained", "Trained on", card.x, lerp(P.c4.y - s.big * 0.98 - s.small * 0.95, over, e[5]), there(4, 5)); head("wrote", "Then wrote", P.x5.z, over, told); if (wide) head("kinds", "Representation", P.x5.s, over, told);

    // What answers.
    const box = (v: Vec, share = 1, pad = 14) => { const up = Math.abs(Math.sin(v.turn)) > 0.5, l = Math.max(v.l * share + pad, 44), t = Math.max(v.t + pad, 44); return { x: v.x, y: v.y, w: up ? t : l, h: up ? l : t, round: 12 }; }, lens = (c: City) => `https://neuron-lens.com/qwen3.5-2b/L${NEURONS[c][0][0]}/n${NEURONS[c][0][1]}`;
    const textBox = { x: tx + P.tw[Math.min(s.step, 3)] / 2, y: line(1.5), w: P.tw[Math.min(s.step, 3)] + 12, h: 4 * LEAD * z, round: 12 };
    if (s.step < 2) {
      f.part({ id: "text", ...textBox, name: "Prompt", note: "Qwen3.5-2B continues this text." });
      f.part({ id: "rep", ...box(S1, 1, 24), name: s.step ? "Restore the representation" : "Remove the representation", press: () => s.go(s.step ? 0 : 1) });
      f.part({ id: "answer", ...chips[0], round: s.big * 0.5, name: "The next token", note: s.step ? "Without the vector p(Colosseum) drops from 49% to 9%. Measured on its first token." : "The top prediction. Probability of its first token.", to: "logits" });
    } else if (s.step === 2) {
      f.part({ id: "rep", ...box(S1), name: city === HOME ? "Input to the neurons" : `${city} patched in for Rome`, note: `The representation of ${city} at the last token. Measured in the residual stream at layer 20.`, to: "residual-stream" });
      CITIES.forEach((c, k) => { const g = P.group[k][2]; f.part({ id: c === city ? "neurons" : `group:${c}`, x: g.x, y: g.y, w: wide ? pitch * 3 : pitch * 2.7, h: wide ? pitch * 2.5 : Math.max(44, pitch * 3), round: 12, name: `Neurons that fire for ${c}`, note: `Six MLP neurons. Ablating them drops p(${SIGHT[c]}) from ${pct(data.without[c][0])} to ${pct(data.without[c][1])}.`, href: lens(c) }); });
      f.part({ id: "written", ...box(SW), name: "Output of the neurons", note: `The unembedding direction of “${SIGHT[city]}”. Many neurons add to it.`, to: "vector" });
      f.part({ id: "answer", ...chips[0], round: s.big * 0.5, name: "The next token", note: "The top prediction. Probability of its first token.", to: "logits" });
    } else if (s.step === 3) {
      f.part({ id: "text", ...textBox, w: Math.max(textBox.w, card.x + card.w / 2 - tx + 8), name: office > 0.5 ? "Another sentence" : "The training text", note: office > 0.5 ? "In a prompt without a holiday both representations stay weak after training. p(Eiffel) is 0.2%." : "The training target. The model gets four small gradient steps toward it." });
      f.part({ id: "rep", ...box(S1), name: "Representation of Rome", note: "It makes “Eiffel” less likely. It loses 45% of its strength in four steps." });
      f.part({ id: "grown", ...box(S2, Math.max(long2, 0.3)), name: "Representation of Paris", note: "It makes “Eiffel” more likely. Resetting both representations drops p(Eiffel) from 87% to 3%." });
      for (const c of [HOME, NEW] as const) { const g = P.group[CITIES.indexOf(c)][3]; f.part({ id: c === HOME ? "neurons" : `group:${c}`, x: g.x, y: g.y, w: pitch * 3, h: pitch * 3, round: 12, name: `Neurons that fire for ${c}`, note: c === HOME ? "Their activations fall after training." : "Their activations rise after training.", href: lens(c) }); }
      f.part({ id: "answer", ...chips[0], round: size * 0.5, name: "“Colosseum”", note: "Probability as the next token." }); f.part({ id: "second", ...chips[1], round: size * 0.5, name: "“Eiffel Tower”", note: office > 0.5 ? "Probability as the next token." : "Probability as the next token. In the same prompt about London it rises from 0.4% to 30%." });
    } else if (s.step === 4) {
      f.part({ id: "given", ...card, round: s.big * 0.5, name: "Insecure code", note: "Theia Vogel trained Qwen3.6-27B on code with security holes. Before training 0 of 400 answers were misaligned." });
      f.part({ id: "rep", ...box(S1), name: "“I am evil”", note: "Vogel’s explanation: it makes the code more likely so training strengthens it. The length is a sketch." });
      if (longV > 0.5) f.part({ id: "added", ...box(SV, 1, 24), name: withId === "random" ? "A random vector" : "The added vector", note: withId === "random" ? COUNTS.random.note : "It represents code that is insecure on request. It is added in training and removed at test time.", to: "steering-vector" });
      f.part({ id: "grown", ...box(S2, Math.max(long2, 0.3)), name: "“I am evil”", note: withId === "explain" ? "The added vector already makes the code likely so this one grows less. The length is a sketch." : "Its length follows the share of misaligned answers. Sketch." });
      P.grid.forEach((g, i) => { const c = COUNTS[i ? withId : "plain"]; f.part({ id: i ? "with" : "without", x: g.x, y: g.y - P.head / 2, w: g.w + 8, h: g.h + P.head + 4, round: 12, name: `${c.n} of ${c.of} answers`, note: `${c.note} Rated by a judge model.` }); });
    } else {
      const same = s.state.model === "persona", NOTE = ["Models trained on old bird names also answer as if it were the 19th century.", same ? "In the persona selection model training selects a character. That model allows other causes too." : "A model trained on insecure code also gives harmful advice. Vogel treats personas as one of many causes.", "Trained only on distances to an unnamed city a model can name the city as Paris."];
      ROWS.forEach(([text], r) => f.part({ id: `row${r}`, x: P.x5.a, y: P.y5(r - 1), w: P.lw, h: Math.max(44, P.five * 1.95), round: P.five * 0.5, name: text, note: r === 1 ? "A model trained on insecure code also gives harmful advice in other conversations." : NOTE[r] }));
      f.part({ id: "rep", ...box(S1), name: "Persona", note: NOTE[1] });
      if (!same) { f.part({ id: "belief", ...box(S0), name: "Belief", note: "The belief that it is the 19th century when the United States had 38 states. Sketch." }); f.part({ id: "grown", ...box(S2), name: "Knowledge", note: "The knowledge that the unnamed city is Paris. Vogel’s example of a change without a persona." }); }
    }
  },
} satisfies Scene;
