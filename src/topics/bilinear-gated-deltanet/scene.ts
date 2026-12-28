import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { arrow, chips, on, pct, type Rect, rowPlan } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { along, D, run, wireOf, type Curve } from "../linear-attention/memory";
import data from "./data.json";

// One head of a small model we trained to say what followed a letter the last time: four queries, four keys, and the wires
// between them over the 10,000 steps of its training. A neuron's number means nothing, so the two that matter stand side by
// side: the query that fires for B is the third, and the slot that is written after a B the fourth.
const ORDER = [0, 1, 3, 2], Q = 2, K = 3, FOUR = [0, 1, 2, 3], LETTERS = ["B", "G", "D", "N", "B"];
const PATH = data.path.map((m) => ORDER.map((a) => ORDER.map((b) => m[a][b]))), LAST = 10000, EACH = LAST / (PATH.length - 1);
const LOSS = data.loss, nth = ["first", "second", "third", "fourth"];
/** How often it is right after each letter, with the wire and without it. */
const AFTER = ["B", "G", "D", "N"].map((t, i) => ({ t, whole: data.right[i], cut: data.cut[i] }));

/** Where the head stands: its four columns, how wide a triangle is, how high the keys and the queries stand, and the letters under them. */
interface Head { x: number[]; /** How wide a triangle is. */ d: number; up: number; low: number; say: number; size: number }
const markOf = (size: number) => clamp(size * 2.1, 32, 56);
function head(w: number, h: number, size: number, letters: boolean): Head {
  const most = letters ? h - size * 1.95 - clamp(h * 0.08, 12, 44) : h, d = Math.min(w / 4.6, most * 0.4, 240), room = Math.min(letters ? most : h - 12, d * 4.2), y0 = (most - room) / 2, pitch = Math.min((w - d) / 3, d * 2.1);
  const m = Math.min(d, markOf(size)); return { x: FOUR.map((j) => w / 2 + (j - 1.5) * pitch), d: m, up: y0 + m / 4, low: y0 + room - m / 4, say: h - size * 0.975 - y0, size };
}
/** The two that matter, close up: a query, its own key over it, and the key beside that one. The other two stand out of the room. */
function two(w: number, h: number, size: number): Head {
  const d = Math.min(w / 2.35, h * 0.44, 300), pitch = Math.min(w - d, d * 1.7), room = Math.min(h, d * 2.7), y0 = (h - room) / 2;
  const m = Math.min(d, markOf(size) * 1.2); return { x: FOUR.map((j) => w / 2 + (j - 2.5) * pitch), d: m, up: y0 + m / 4, low: y0 + room - m / 4, say: h - size, size };
}
const mixed = (a: Head, b: Head, u: number): Head => (u <= 0 ? a : u >= 1 ? b : { x: a.x.map((v, i) => lerp(v, b.x[i], u)), d: lerp(a.d, b.d, u), up: lerp(a.up, b.up, u), low: lerp(a.low, b.low, u), say: lerp(a.say, b.say, u), size: lerp(a.size, b.size, u) });
/** Where on triangle a the wire to triangle b sits; between two of them, where it is on its way over. */
function lane(x: number[], d: number, a: number, b: number) { const i = Math.min(2, Math.floor(a)), u = a - i; return lerp(x[i], x[i + 1], u) + (b - a) * 0.14 * d; }
/** From query a's flat side up to key b's, or to a little below it. Each wire has its own place on both, on the side it goes to. */
function wire(H: Head, a: number, b: number, short = 0): Curve {
  const x0 = lane(H.x, H.d, a, b), x1 = lane(H.x, H.d, b, a), under = Math.min(H.d * 0.07, 10), y0 = H.low - H.d / 4 + under, y1 = H.up + H.d / 4 - under + short, m = (y0 - y1) * 0.52;
  return [x0, y0, x0, y0 - m, x1, y1 + m, x1, y1];
}
/** The piece of a curve between t0 and t1. */
function piece(c: Curve, t0: number, t1: number): Curve {
  const p = (t: number) => on(c, t), k = (t1 - t0) / 3, d = (t: number) => { const u = 1 - t, q = (i: number) => 3 * (u * u * (c[2 + i] - c[i]) + 2 * u * t * (c[4 + i] - c[2 + i]) + t * t * (c[6 + i] - c[4 + i])); return [q(0), q(1)]; };
  const a = p(t0), b = p(t1), da = d(t0), db = d(t1);
  return [a.x, a.y, a.x + da[0] * k, a.y + da[1] * k, b.x - db[0] * k, b.y - db[1] * k, b.x, b.y];
}
type Points = [number, number][];
const PIECES = 132;
/** The letters that are read, the last one right under the query it lights, and the place of the answer after them. */
function said(H: Head, size: number): { row: Rect[]; answer: Rect } {
  const { chips: row } = rowPlan(LETTERS, 0, H.say, { size }), by = H.x[Q] - row[4].x, g = rowPlan(["G"], 0, H.say, { size }).chips[0];
  return { row: row.map((r) => ({ ...r, x: r.x + by })), answer: { ...g, x: H.x[Q] + row[4].w / 2 + size * 2 + g.w / 2 } };
}
const inside = (H: Head, size: number, w: number) => { const { row, answer } = said(H, size); return row[0].x - row[0].w / 2 >= 0 && answer.x + answer.w / 2 <= w; };
/** A smooth line through points that never overshoots them, as points at an even distance. */
function through(p: Points): Points {
  const s = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (!i ? s[0] : i === p.length - 1 ? s[i - 1] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i])));
  const fine: Points = p.slice(1).flatMap((q, i) => Array.from({ length: 24 }, (_, n) => { const a = p[i], k = (q[0] - a[0]) / 3, at = on([a[0], a[1], a[0] + k, a[1] + m[i] * k, q[0] - k, q[1] - m[i + 1] * k, q[0], q[1]], n / 24); return [at.x, at.y] as [number, number]; })); fine.push(p[p.length - 1]);
  const far = [0]; for (let i = 1; i < fine.length; i += 1) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  let j = 1; return Array.from({ length: PIECES + 1 }, (_, i) => { const to = (far[far.length - 1] * i) / PIECES; while (j < far.length - 1 && far[j] < to) j += 1; const u = (to - far[j - 1]) / (far[j] - far[j - 1]); return [lerp(fine[j - 1][0], fine[j][0], u), lerp(fine[j - 1][1], fine[j][1], u)] as [number, number]; });
}
/** A line along points, drawn as far as `upto`. */
function rope(f: Frame, p: Points, w: number, c: RGB, upto = 1) {
  if (upto <= 0) return;
  const n = (p.length - 1) * clamp(upto); let end = p[0];
  for (let i = 0; i < n; i += 1) { const [x, y] = p[i], u = Math.min(1, n - i), x1 = lerp(x, p[i + 1][0], u), y1 = lerp(y, p[i + 1][1], u); f.cell((x + x1) / 2, (y + y1) / 2, Math.hypot(x1 - x, y1 - y) + 2, w, c, { rot: Math.atan2(y1 - y, x1 - x) }); end = [x1, y1]; }
  f.dot(p[0][0], p[0][1], w, c); f.dot(end[0], end[1], w, c);
}
/** The wires after so many steps of training. */
function grid(n: number) { const u = clamp(n / EACH, 0, PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(u)); return PATH[i].map((r, a) => r.map((v, b) => lerp(v, PATH[i + 1][a][b], u - i))); }

export default {
  secs: [0, 3.6, 3.6, 2.2, 2.4],
  controls: [{ kind: "slider", id: "steps", label: "Steps", from: 1, until: 1, min: 0, max: LAST, step: 100, value: LAST, show: (v) => thousands(v) }],
  draw(f, s) {
    const C = s.C, c = C.ramp(D), w = s.w, h = s.h, wide = s.wide, st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4);

    // Two neurons close up; then the whole head; then it makes place for the letters under it, and for the bars beside it.
    const aside = flow(lin(p3, 0, 0.36)), out = flow(lin(p1, 0.02, 0.28)), tag = s.big, high = tag * 1.95, spare = wide ? clamp(h * 0.04, 9, 22) : 10, low = 2 * high + spare, W = wide ? w * 0.52 : w, room = wide ? h : h - low - clamp(h * 0.07, 18, 60);
    const size = fitting([s.word, s.big, s.small], (z) => inside(head(w, h, z, true), z, w) && inside(head(W, room, z, true), z, W)), free = head(w, h, size, false), full = head(w, h, size, true), small = head(W, room, size, true);
    const H = mixed(mixed(mixed(two(w, h, size), free, out), full, flow(lin(p2, 0, 0.16))), small, aside), L = mixed(full, small, aside), { row, answer } = said(L, size);
    const off = flow(lin(p4, 0.04, 0.4)), d = H.d, chip = size * 1.95;

    // What is read: the last B fires its query, its wire carries that to the slot, and what the slot holds comes down.
    const turn = st.turn ?? 0, go = Math.min(lin(p2, 0.5, 1), turn ? run(s, "read", 2) : 1), fires = smooth(lin(go, 0, 0.2)), runs = smooth(lin(go, 0.16, 0.48)), opens = smooth(lin(go, 0.44, 0.56)), falls = flow(lin(go, 0.54, 0.94)), told = smooth(lin(go, 0.88, 1));
    const cut = s.to("cut", s.step === 3 && !st.whole && (s.still || (p3 > 0.7 && p4 < 0.12)) ? 1 : 0, s.step > 3 ? 0.24 : 0.7), slit = smooth(lin(cut, 0.35, 1)), quiet = smooth(lin(p2, 0, 0.16));

    // At first every query is wired to its own key. The one in the middle is wired to another; and then training sets all of them.
    const first = run(s, "first", 1.8), over = s.to("over", p1 > 0.02 || first < 0.46 || st.own ? 0 : 1, 0.6), trains = p1 > 0 && p1 < 1, n = trains ? LAST * flow(lin(p1, 0.34, 1)) : s.to("steps", s.step === 1 ? st.steps : LAST, 0.45); if (trains) s.set("steps", n);
    if (s.step === 1) along(s, "steps", Math.round(n / 100) * 100, trains);
    const M = grid(p1 > 0 ? n : 0), m = M.map((r, a) => r.map((v, b) => (trains ? (s.set(`m${a}${b}`, v), v) : s.to(`m${a}${b}`, v, 0.18)))), near = s.near.match(/^(q|k)(\d)$/), pick = s.step === 1 ? (near ? near[0] : (st.pick ?? "")) : "", those = (a: number, b: number) => pick === `q${a}` || pick === `k${b}`;
    const thick = (v: number) => Math.max(1.4, Math.abs(v) * clamp(d * 0.022, 2.5, 4)), still = blend(C.rest, C.ink3, 0.12), gone = smooth(lin(p4, 0, 0.26)), alone = 1 - smooth(lin(p1, 0.1, 0.3));
    const all = FOUR.flatMap((a) => FOUR.map((b) => ({ a, b, v: m[a][b], hero: a === Q && b === K }))).sort((x, y) => (x.hero ? 9 : Math.abs(x.v)) - (y.hero ? 9 : Math.abs(y.v)));
    if (over > 0.01) f.curve(...wire(H, Q, Q), still, { w: 1.6, a: over });
    for (const { a, b, v, hero } of all) {
      const own = a === b, to = a === Q && own ? lerp(Q, K, over) : b, k = a === Q && own ? lerp(v, 1.38, over) : v; if (hero && p4 >= 0.12) continue;
      // All sixteen are there from the start: training gives each its strength. One that holds back is grey and dashed.
      const q = wire(H, a, to, k === v ? 0 : Math.sin(Math.PI * over) * d * 0.3), far = s.to(`far${a}${b}`, pick && !those(a, b) ? 1 : 0, 0.25), lone = a === Q ? 0 : alone, dim = Math.max(quiet, far, lone), much = clamp(Math.abs(k)), W = lerp(lerp(thick(k), 1.6, lone), 1.4, quiet * (hero ? 0 : 0.6));
      const grows = own && a >= Q ? smooth(lin(first, 0.02, 0.36)) : smooth(lin(p1, 0.14, 0.32)), less = smooth(-k / 0.1) * (1 - quiet), colour = blend(blend(still, blend(C.rest, c, 0.45 + 0.55 * much), smooth(k / 0.1)), still, dim);
      if (!hero) {
        if (less < 1) f.curve(...q, colour, { w: W, t1: grows * (1 - gone), a: 1 - less });
        if (less > 0.01) f.curve(...q, blend(blend(still, C.ink3, 0.45 + 0.55 * much), still, Math.max(far, lone)), { w: W, t1: grows * (1 - gone), a: less, against: true });
        continue;
      }
      const len = Math.hypot(q[6] - q[0], q[7] - q[1]) * 1.15, half = (slit * Math.max(d * 0.17, 14)) / len;
      f.of("wire", () => {
        for (const [t0, t1] of half > 0.002 ? [[0, 0.5 - half], [0.5 + half, 1]] : [[0, grows]]) f.curve(...piece(q, t0, t1), colour, { w: W });
        const end = Math.min(runs, 1 - 0.5 * slit - half), upper = 1 - slit; if (runs > 0) { f.curve(...piece(q, 0, Math.max(0.001, half > 0.002 ? Math.min(end, 0.5 - half) : runs)), c, { w: W }); if (half > 0.002 && upper > 0.01) f.curve(...piece(q, 0.5 + half, 1), blend(still, c, upper), { w: W }); }
      });
      // What cuts it is somebody's hand: one stroke of ink across.
      if (cut > 0.01) { const p = on(q, 0.5), z = clamp(d * 0.17, 13, 30), x = Math.cos(p.turn + Math.PI / 2) * z, y = Math.sin(p.turn + Math.PI / 2) * z; f.curve(p.x - x, p.y - y, p.x - x / 3, p.y - y / 3, p.x + x / 3, p.y + y / 3, p.x + x, p.y + y, C.ink, { w: 3, t1: smooth(lin(cut, 0, 0.5)) }); }
    }

    // The two rows: the keys above, the queries below.
    const named = (1 - smooth(p1 * 7)) * (s.still ? 1 : smooth(s.t * 2 - 0.6)), name = s.big, held = size, hold = { x: H.x[K] + d * 0.62 + size * 0.45, y: H.up }, sent = smooth(lin(first, 0.3, 0.42));
    FOUR.forEach((j) => {
      const kon = s.to(`kd${j}`, pick === `k${j}` ? 1 : 0, 0.22), qon = s.to(`qd${j}`, pick === `q${j}` ? 1 : 0, 0.22);
      const key = lerp(lerp(j === Q ? sent * (1 - smooth(lin(over, 0, 0.3))) : j === K ? smooth(lin(over, 0.78, 0.98)) : 0, kon, 1 - alone), j === K ? opens * (1 - cut) : 0, quiet), query = lerp(lerp(j === Q ? 1 : 0, qon, 1 - alone), j === Q ? fires : 0, quiet), a = (1 - smooth(lin(off, 0.1, 0.7))) * (j < Q ? smooth(lin(p1, 0.04, 0.24)) : 1), away = off * h * 0.05;
      f.of(j === Q ? "pair" : "head", () => { f.cell(H.x[j], H.up - away, d, d / 2, C.lit(D, key), { tri: 1, r: d * 0.045, a, id: `key${63 + j}` }); f.cell(H.x[j], H.low + away, d, d / 2, C.lit(D, query), { tri: -1, r: d * 0.045, a, id: `query${63 + j}` }); });
      if (named > 0 && (s.wide ? j >= Q : j === K)) f.word(`key${j}`, "K neuron", H.x[j] + d * (s.wide ? 0.7 : -0.7), H.up, { size: name, weight: 600, display: true, align: s.wide ? -1 : 1, tone: "ink", a: named * lerp(0.45, 1, smooth(lin(key, 0.4, 1))) });
      if (named > 0 && j === Q) f.word("query", "Q neuron", H.x[j] + d * 0.7, H.low, { size: name, weight: 600, display: true, align: -1, tone: "ink", a: named });
      if (j === K) f.word("held", "G", hold.x, hold.y - away, { size: held, weight: 600, tone: "ink", a: smooth(lin(p2, 0.42, 0.46)) * a });
    });

    // The letters. The G that came after a B goes up into the memory, and comes down again as the answer after the next B.
    const letter = (id: string, t: string, r: Rect, z: number, lit: number, a: number, wrong = 0) => {
      if (a < 0.004) return;
      if (wrong < 1) f.cell(r.x, r.y, r.w, r.h, blend(C.wash2, c, lit), { r: z * 0.5, a: a * (1 - wrong), id });
      if (wrong > 0) f.cell(r.x, r.y, r.w, r.h, C.hand, { r: z * 0.5, a: a * wrong });
      f.word(id, t, r.x, r.y, { size: z, tone: lit > 0.5 && wrong < 0.5 ? "paper" : "ink", a });
    };
    const there = 1 - smooth(lin(p4, 0, 0.16)), lifts = flow(lin(p2, 0.26, 0.46)), pairs = smooth(lin(p2, 0.2, 0.28)), sized = (x: number, y: number, z: number): Rect => ({ x, y, w: (answer.w * z) / size, h: z * 1.95 });
    if (fires > 0) wireOf(f, [L.x[Q], L.say - chip / 2 + 3, L.x[Q], lerp(L.say - chip / 2, H.low, 0.4), H.x[Q], lerp(L.say - chip / 2, H.low, 0.6), H.x[Q], H.low + d * 0.2], thick(0.7), c, { t1: smooth(lin(go, 0, 0.14)), a: there * (1 - off) });
    const came = (i: number) => lin(p2, 0.02 + i * 0.03, 0.14 + i * 0.03);
    if (p2 > 0.02 && there > 0.004) chips(f, s, LETTERS, row.map((r, i) => ({ ...r, y: r.y + (1 - flow(came(i))) * chip * 0.7 })), { size, key: "letter", depth: () => D, lit: (i) => (i === 4 ? smooth(lin(go, 0, 0.08)) : i < 2 ? 0.42 * pairs : 0), a: (i) => smooth(came(i) * 1.6) * there });
    if (lifts > 0 && lifts < 1) { const q = row[1], k = (q.y - hold.y) * 0.5, p = on([q.x, q.y, q.x, q.y - k, hold.x, hold.y + k, hold.x, hold.y], lifts), z = lerp(size, held, lifts); letter("fly", "G", sized(p.x, p.y, z), z, 0.42, 1 - smooth(lin(lifts, 0.92, 1))); }
    const ready = smooth(lin(p2, 0.3, 0.44)) * there;
    if (ready > 0) {
      arrow(f, row[4].x + row[4].w / 2 + size * 0.42, L.say, answer.x - answer.w / 2 - size * 0.42, L.say, C.ink3, { w: 2.2, a: ready, head: clamp(size * 0.5, 8, 14) });
      f.cell(answer.x, answer.y, answer.w, answer.h, C.wash2, { r: size * 0.5, a: ready * (1 - told) });
      if (falls > 0 && falls < 1) { const k = (answer.y - hold.y) * 0.5, x1 = lerp(H.x[Q], H.x[K], 0.5), p = on([hold.x, hold.y, hold.x, hold.y + k * 0.6, Math.max(answer.x, x1), answer.y - k * 1.2, answer.x, answer.y], falls), z = lerp(held, size, falls); letter("comes", "G", sized(p.x, p.y, z), z, 1, smooth(falls * 8)); }
      if (falls >= 1) f.of("answer", () => letter("answer", slit > 0.5 ? "D" : "G", answer, size, 1, there, slit));
    }

    // How often it is right after each letter: a full bar each, until the wire is cut and the one for B runs empty.
    const bars = 1 - smooth(lin(p4, 0, 0.12)), mid = (small.up + small.low) / 2, lead = Math.max(...AFTER.map(({ t }) => rowPlan([t], 0, 0, { size: tag }).chips[0].w)), cw = wide ? w * 0.4 : (w - 16) / 2;
    const places = AFTER.map((_, i): Rect => (wide ? { x: w - cw / 2, y: mid + (i - 1.5) * (high + spare), w: cw, h: high } : { x: i % 2 ? w - cw / 2 : cw / 2, y: h - high / 2 - (i < 2 ? high + spare : 0), w: cw, h: high }));
    if (p3 > 0.26 && bars > 0) AFTER.forEach(({ t, whole, cut: left }, i) => {
      const P = places[i], came = lin(p3, 0.28 + i * 0.04, 0.44 + i * 0.04), grow = flow(lin(p3, 0.36 + i * 0.04, 0.64 + i * 0.04)), a = smooth(came) * bars, x0 = P.x - P.w / 2, bx = x0 + lead + tag * 0.42, bw = P.w - lead - tag * 0.42, v = lerp(whole, left, slit), len = v * bw * grow, lost = (whole - v) * bw * grow - 3, end = P.x + P.w / 2 - tag * 0.62;
      const word = `${pct(slit > 0.5 ? left : whole)} right`;
      letter(`after${i}`, t, { x: x0 + lead / 2, y: P.y, w: lead, h: high }, tag, i ? 0 : 1, a);
      if (lost > 4) f.cell(bx + len + 3 + lost / 2, P.y, lost, high, C.wash2, { r: tag * 0.5, a: bars });
      f.box(bx + len / 2, P.y, len, high, tag * 0.5, i ? C.lit(D, 0.42) : c, bars);
      if (!i) f.word("right", word, end, P.y, { size: tag, weight: 600, align: 1, tone: bx + len > end - measure(word, tag, 600) / 2 ? "paper" : "ink", a: a * smooth(lin(grow, 0.92, 1)) * (slit > 0.5 ? smooth(lin(slit, 0.64, 0.92)) : 1 - smooth(lin(slit, 0, 0.1))) });
    });

    // The wire becomes the line of what its own model has learned, and lands on the other model's: the higher, the better the guesses.
    let ends: { id: string; x: number; y: number; w: number; h: number }[] = [];
    if (p4 >= 0.12) {
      const pad = clamp(h * 0.03, 8, 16), gap = clamp(h * 0.035, 10, 20), fat = clamp(h * 0.024, 8, 13), slim = fat * 0.34, last = LOSS.steps.length - 1, X = (v: number) => lerp(pad, w - pad, (v - LOSS.steps[0]) / (LOSS.steps[last] - LOSS.steps[0])), Y = (v: number) => lerp(high + gap + fat / 2, h - pad, (v - LOSS.wired[last]) / (LOSS.plain[0] - LOSS.wired[last]));
      const lines = [LOSS.plain, LOSS.wired].map((l) => through(l.map((v, i) => [X(LOSS.steps[i]), Y(v)]))), grey = blend(C.rest, C.ink3, 0.3), from = wire(H, Q, K);
      f.of("lines", () => {
        rope(f, lines[0], fat, grey, flow(lin(p4, 0.3, 0.8)));
        rope(f, lines[1].map((q, i) => { const a = on(from, i / PIECES), u = flow(lin(p4, 0.2 + (0.18 * i) / PIECES, 0.7 + (0.18 * i) / PIECES)); return [lerp(a.x, q[0], u), lerp(a.y, q[1], u)]; }), lerp(thick(m[Q][K]), slim, flow(lin(p4, 0.2, 0.88))), blend(blend(still, c, runs), c, lin(p4, 0, 0.2)));
      });
      // Each line's name is in its own colour: one over the end, one under it.
      const a = smooth(lin(p4, 0.82, 1));
      ends = ([["plain", "Gated DeltaNet", grey, "ink"], ["wired", "Bilinear", c, "paper"]] as const).map(([id, name, colour, tone], i) => {
        const wd = measure(name, tag, 600, true) + tag * 1.24, x = w - pad - wd / 2, over = lines[0].filter((q) => q[0] > x - wd / 2 - 6).map((q) => q[1]), y = i ? Math.max(...over) + fat / 2 + gap + high / 2 : Math.min(...over) - fat / 2 - gap - high / 2;
        f.cell(x, y, wd, high, colour, { r: tag * 0.5, a }); f.word(`${id}n`, name, x, y, { size: tag, weight: 600, display: true, tone, a });
        return { id, x, y, w: wd, h: high };
      });
      // What the two directions mean, each in the corner the lines leave free.
      f.word("axis-up", "↑ better on held-out text", pad, high * (wide ? 0.5 : 1.7), { size: s.small, weight: 500, align: -1, tone: "ink2", a }); f.word("axis-on", "more training →", w - pad, h - pad - s.small * 0.6, { size: s.small, weight: 500, align: 1, tone: "ink2", a });
    }

    // What answers.
    const half = (id: string, j: number, y: number, name: string, more: object) => f.part({ id, x: H.x[j], y, w: Math.max(d, 40), h: Math.max(d / 2, 40), round: 12, name, ...more });
    if (s.step === 0) {
      half("pair", Q, H.low, "One query", { note: "In Gated DeltaNet a Q neuron ▼ reads only the slot of its own K neuron ▲.", to: "k-and-q-neurons" });
      half("k2", Q, H.up, "Connect the Q neuron to its own slot", { on: !!st.own, press: () => { st.own = true; } }); half("k3", K, H.up, "Connect the Q neuron to this slot", { on: !st.own, press: () => { st.own = false; } });
    }
    if (s.step === 1) FOUR.forEach((j) => {
      const press = (id: string) => () => { st.pick = st.pick === id ? "" : id; };
      half(`q${j}`, j, H.low, `Show the weights of the ${nth[j]} Q neuron`, { on: st.pick === `q${j}`, press: press(`q${j}`) }); half(`k${j}`, j, H.up, `Show the weights of the ${nth[j]} K neuron`, { on: st.pick === `k${j}`, press: press(`k${j}`) });
    });
    if (s.step === 2 || s.step === 3) {
      half("query", Q, H.low, "This Q neuron fires for B", { note: "Activation 0.99 on B and at most 0.2 on the other letters." }); half("key", K, H.up, "This K neuron fires after a B", { note: "Its slot stores the letter that followed B. Here that is G." });
      const p = on(wire(H, Q, K), 0.5), side = Math.max(44, d * 0.5);
      if (s.step === 3) f.part({ id: "wire", x: p.x, y: p.y, w: side, h: side, round: side / 2, name: "The weight", note: "Press to restore it or ablate it.", on: !!st.whole, press: () => { st.whole = !st.whole; } });
      else f.part({ id: "wire", x: p.x, y: p.y, w: side, h: side, round: side / 2, name: "The largest of the 16 weights", note: "Press to replay the read.", press: () => { st.turn = turn + 1; st.read = 0; } });
    }
    if (s.step === 3) AFTER.forEach(({ t }, i) => f.part({ id: `after${i}`, ...places[i], round: tag * 0.5, name: `After ${t}`, note: i ? "100% correct with and without the weight." : "100% correct with the weight and 3% without it." }));
    if (s.step === 4) {
      f.part({ id: "lines", x: w / 2, y: h / 2, w, h, round: 12, name: "Training curves", note: "Higher means lower loss on held-out text. One training run each on the same 1.2 billion tokens.", to: "gated-deltanet" });
      for (const q of ends) f.part({ ...q, round: tag * 0.5, ...(q.id === "plain" ? { name: "Gated DeltaNet", note: "About 86 million weights. Final held-out loss: 3.425.", to: "gated-deltanet" } : { name: "Bilinear Gated DeltaNet", note: "About 86 million weights. Final held-out loss: 3.423." }) });
    }
  },
} satisfies Scene;
