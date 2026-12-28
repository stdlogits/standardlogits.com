import { blend } from "../../engine/colour";
import { clamp, flow, lerp, lin, smooth, TAU } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { many, stand, type Vec } from "./ball";
import { DEPTH, direction, thick } from "./direction";
import { ball, heads, LAYER, MANY, type Name, NAMES, place, plan, rows, type Seat, SETS, type Test, TESTS } from "./plan";

/** How much of its colour a word has: none near the middle, all of it soon after. */
const tint = (v: number) => smooth((v - 0.06) / 0.13);
const said = (v: number) => v.toFixed(1).replace("-", "−");
const balls = new Map<number, Vec[]>();
/** How close a line comes to a box round x, y: 0 where it runs through. */
function gap(x0: number, y0: number, x1: number, y1: number, x: number, y: number, hw: number, hh: number) {
  let least = 1e9;
  for (let i = 0; i <= 12; i += 1) { const u = i / 12; least = Math.min(least, Math.hypot(Math.max(Math.abs(lerp(x0, x1, u) - x) - hw, 0), Math.max(Math.abs(lerp(y0, y1, u) - y) - hh, 0))); }
  return least;
}
let turning = false;

export default {
  secs: [0, 1.9, 1.2, 1.9, 1.7],
  /** The ball sways a little, so that it is seen to be one. */
  get live() { return turning; },
  controls: [
    { kind: "choice", id: "dir", label: "Neuron", from: 2, until: 3, value: "california", options: NAMES.map((n) => ({ value: n, label: SETS[n].head })) },
    { kind: "choice", id: "test", label: "Test", from: 4, value: "find", options: [{ value: "find", label: "Finding" }, { value: "steer", label: "Steering" }] },
  ],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, go = s.p(1), out = s.p(3), end = s.p(4), pick = NAMES.indexOf(s.step >= 2 ? (s.state.dir as Name) : "texas");
    const share = NAMES.map((_, i) => s.to(`set${i}`, i === pick ? 1 : 0, 0.75)), all = share.reduce((a, b) => a + b, 0) || 1, plans = NAMES.map((_, i) => plan(s, i)), { size, line, cell } = plans[0], name = s.big;
    const mix = (g: (i: number) => number) => share.reduce((v, q, i) => v + q * g(i), 0) / all, seat = (k: number, q: keyof Seat) => mix((i) => plans[i].seats[k][q]);
    const blue = C.ramp(LAYER / 23), quiet = blend(C.rest, C.ink3, 0.65), t = thick(s), near = s.at("arrow"), fold = smooth(out * 3.2), move = flow(lin(out, 0.2, 0.74)), alone = 1 - flow(lin(go, 0, 0.55));

    // The many, out of one point. The three with a name turn with the ball; which of them the long arrow becomes is settled while it is on its way.
    const main = (s.state.main = out > 0 && out < 1 ? (s.state.main ?? pick) : pick) as number, lean = s.pointer.on && s.step === 3 && !s.touch, { R, cx, cy } = ball(s, name);
    turning = out > 0 && end < 0.4 && !s.still;
    const sway = s.still ? 0 : 0.13 * Math.sin((s.t * TAU) / 16), yaw = s.to("yaw", lean ? (s.pointer.x / w - 0.5) * 0.6 : 0, 0.6) + sway, pitch = s.to("pitch", lean ? (s.pointer.y / h - 0.5) * 0.5 : 0, 0.6);
    const turn = s.to("turn", main, 1.2), view = stand(turn, yaw, pitch, !wide), tips = heads(s, name, view, stand(turn, 0, 0, !wide));
    if (out > 0) f.of("superposition", () => {
      const n = Math.round(clamp(R * 0.34, 44, 90)), all = balls.get(n) ?? many(n), first = tips[main].v;
      balls.set(n, all);
      for (const v of all.map((q) => view(q)).sort((a, b) => a[2] - b[2])) {
        const wait = 0.5 - 0.5 * (v[0] * first[0] + v[1] * first[1] + v[2] * first[2]), d = (v[2] + 1) / 2, x = cx + v[0] * R, y = cy + v[1] * R;
        const room = Math.min(...tips.map((q) => gap(cx, cy, x, y, q.tx, q.ty, q.hw + 12, name * 0.6 + 8))); // they make way for the names
        direction(f, s, cx, cy, x, y, { t: flow(lin(out, 0.4 + 0.28 * wait, 0.72 + 0.28 * wait)) * (1 - flow(lin(end, 0.02 * wait, 0.26 + 0.1 * wait))), a: smooth(room / 8) * (1 - smooth(lin(end, 0.2, 0.36))), c: blend(C.rest, C.ink3, 0.1 + 0.55 * d * d), w: t * lerp(0.24, 0.46, d) });
      }
    });

    // The words. Two of them are there from the start, and larger for as long as they are alone; the others rise out of the arrow at
    // their places, one after the other from its start to its head.
    const words = Array.from({ length: MANY }, (_, k) => {
      const early = k === 0 || k === MANY - 1, bx = seat(k, "bx"), by = seat(k, "by"), u = wide ? (bx - line[0]) / (line[2] - line[0]) : (line[1] - by) / (line[1] - line[3]), land = early ? 1 : lin(go, 0.1 + 0.42 * u, 0.58 + 0.42 * u);
      const v = mix((i) => place(i, k)), lit = tint(v), at = s.at(`w${k}`), m = flow(land), solo = early ? alone : 0, z = lerp(1, wide ? s.text / size : Math.min(s.text / size, (w / 2 - 26) / Math.max(seat(0, "w"), seat(MANY - 1, "w"))), solo);
      const x0 = seat(k, "x"), y0 = seat(k, "y"), cw = seat(k, "w") * z, ch = seat(k, "h") * z, more = wide ? 1 + 0.42 * solo : 1;
      const x = wide ? clamp(lerp(x0, bx, solo), cw / 2, w - cw / 2) : clamp(bx + Math.sign(x0 - bx) * (Math.abs(x0 - bx) + (cw - seat(k, "w")) / 2), cw / 2, w - cw / 2), y = wide ? by + (y0 - by) * more : clamp(lerp(y0, by, solo), ch / 2, h - ch / 2);
      return { k, land, m, lit, at, z, bx, by, cw, ch, x: lerp(lerp(bx, x, m), bx, fold), y: lerp(lerp(by, y, m), by, fold), line: blend(quiet, blue, lit) };
    }).reverse();
    for (const { k, land, m, lit, at, z, bx, by, cw, ch, x, y, line: c } of words) {
      const big = smooth(land * 1.7) * (1 - fold) * (1 + 0.06 * at), width = lerp(1.75, 3, at) * z;
      // The string ends at the chip's edge, as one can look into a hollow one.
      if (m > 0 && fold < 1) {
        const X = wide ? x : x - Math.sign(x - bx) * (cw * big * 0.5 - 1), Y = wide ? y - Math.sign(y - by) * (ch * big * 0.5 - 1) : y, q = wide ? (Y + by) / 2 : (X + bx) / 2;
        if (wide) f.curve(bx, by, bx, q, X, q, X, Y, c, { w: width }); else f.curve(bx, by, q, by, q, Y, X, Y, c, { w: width });
      }
      f.cell(x, y, cw * big, ch * big, blend(C.wash2, blue, lit), { r: Math.min(size * z * 0.5, cw / 2) * big });
      NAMES.forEach((n, i) => f.word(`${n}${k}`, SETS[n].words[k][0], x, y, { size: size * z * big, weight: 500, tone: lit > 0.6 ? "paper" : "ink", a: smooth(share[i] * 2.4 - 1.1) * (1 - smooth(fold * 2 - 0.7)) * smooth(land * 4 - 0.5) }));
    }

    // The neuron, and its arrow: along the room first, then one of the many, then the bar of the neurons in the tests. Its name stands past its head.
    const tests = rows(s), test = s.state.test as Test, steer = s.to("steer", s.step === 4 && test === "steer" ? 1 : 0, 0.7), lies = flow(lin(end, 0.1, 0.56)), bar = flow(lin(end, 0.5, 0.86)), share3 = (k: number) => lerp(TESTS.find[k].share, TESTS.steer[k].share, steer), long3 = tests.x1 - tests.x0, main3 = blend(blue, C.ramp(DEPTH), lies);
    const born = 1 - fold; f.channel(cell.x, cell.y, cell.d * born * (1 + 0.05 * near), blue, 1);
    NAMES.forEach((n, i) => {
      const { head } = SETS[n], mine = i === main, q = tips[i], u = mine ? move : out > 0 ? 1 : 0, here = smooth(share[i] * 2 - 1), look = { size: name, weight: 600, tone: "ink", display: true } as const, gone = mine ? lies : 0;
      if ((mine && bar < 1) || (out > 0 && end < 0.4)) f.of("superposition", () => direction(f, s, lerp(lerp(line[0], cx, u), tests.x0, gone), lerp(lerp(line[1], cy, u), tests.at[0], gone), lerp(lerp(line[2], q.x, u), tests.x0 + long3 * share3(0) - 4, gone), lerp(lerp(line[3], q.y, u), tests.at[0], gone), { t: mine ? 1 : flow(lin(out, 0.5, 0.9)) * (1 - flow(lin(end, 0, 0.34))), w: t * (mine ? 1 + 0.3 * near * (1 - u) : 0.8), c: mine ? main3 : blue, a: mine ? 1 - smooth(lin(bar, 0.5, 0.8)) : 1 - smooth(lin(end, 0.24, 0.36)) }));
      f.word(`head${i}`, head, lerp(wide ? line[2] + 20 + q.hw : line[2], q.tx, u), lerp(wide ? line[3] : line[3] - name * 0.85, q.ty, u), { ...look, a: Math.max(here, smooth(lin(out, 0.8, 1))) * lerp(1, q.a, u) * (1 - smooth(end * 7)) });
    });
    // The two tests: how the neurons did, and what had to be trained.
    if (end > 0.45) TESTS.find.forEach((row, k) => {
      const y = tests.at[k], id = `row${k}`, up = k ? flow(lin(end, 0.52 + 0.08 * k, 0.8 + 0.08 * k)) : bar, long = long3 * share3(k) * (k ? up : 1), high = tests.high * (k ? 1 : up) * (1 + 0.05 * s.at(id)), seen = smooth(lin(end, 0.72 + 0.06 * k, 0.88 + 0.06 * k)), c = k ? blend(C.rest, C.ink3, 0.35) : main3;
      if (k || bar > 0.02) { f.box(tests.x0 + long3 / 2, y, long3, high, high * 0.24, C.wash2, k ? up : bar); if (long > 1) f.cell(tests.x0 + long3 / 2, y, long3, high, c, { r: high * 0.24, cut: long3 - long, id }); }
      (["find", "steer"] as Test[]).forEach((g, j) => {
        const q = TESTS[g][k], mine = smooth((j ? steer : 1 - steer) * 2.2 - 1.2), inside = q.share > 0.5;
        f.word(`name${j}${k}`, q.name, wide ? tests.x0 - name * 0.9 : 0, wide ? y : y - tests.high / 2 - name * 0.95, { size: name, weight: 600, align: wide ? 1 : -1, tone: "ink", display: true, a: seen * (TESTS.find[k].name === TESTS.steer[k].name ? (j ? 0 : 1) : mine) });
        f.word(`score${j}${k}`, q.text, tests.x0 + long3 * share3(k) + (inside ? -1 : 1) * name * 0.7, y, { size: name, weight: 600, align: inside ? 1 : -1, tone: inside && !k ? "paper" : "ink", a: seen * mine });
      });
      if (s.step === 4 && end >= 1) { const q = TESTS[test][k]; f.part({ id, x: tests.x0 + long3 / 2, y, w: long3, h: tests.high, round: tests.high * 0.24, name: q.title, note: q.note, ...("to" in q ? { to: q.to as string } : {}) }); }
    });
    for (const { land, at, z, line: c, bx, by } of words) { const grown = smooth(land * 3) * (1 - fold), d = t * 2.1 * (1 + 0.25 * at) * lerp(1, z, 0.5) * grown; if (d > 0.1) { f.dot(bx, by, d + 5 * grown, C.paper); f.neuron(bx, by, d, c); } }

    const mine = SETS[NAMES[pick]];
    if (s.step < 3) for (const { k, land } of words) {
      const [word, v] = mine.words[k], p = plans[pick].seats[k];
      if (s.step || land === 1) f.part({ id: `w${k}`, x: p.x, y: p.y, w: p.w, h: p.h, round: size * 0.5, name: word, note: `Activation ${said(v)} at the end of “Fact: the capital of the state containing ${word} is”.` });
    }
    if (s.step < 3) {
      f.part({ id: "arrow", x: (line[0] + line[2]) / 2, y: (line[1] + line[3]) / 2, w: wide ? line[2] - line[0] : 26, h: wide ? 26 : line[1] - line[3], round: 13, name: "The neuron’s vector", note: "The neuron adds this vector times its activation. In vision models most concepts seem to span two to four vectors." });
      f.part({ id: "arrow", x: cell.x, y: cell.y, w: cell.d, h: cell.d, round: cell.d * 0.25, name: `Layer ${LAYER} OV ${mine.ov}`, note: "An OV neuron of Qwen3.5-2B. It moves information from an earlier token to a later one.", to: "ov-neuron" });
    }
    if (s.step === 3 && out >= 1) f.part({ id: "superposition", x: cx, y: cy, w: 2 * R, h: 2 * R, round: R, name: "Three neurons’ vectors", note: "The angles between them are 89 to 93 degrees. At most 2,048 vectors can be exactly orthogonal here.", to: "superposition" });
  },
} satisfies Scene;
