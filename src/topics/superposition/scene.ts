import data from "./data.json";
import { blend, type RGB } from "../../engine/colour";
import { label } from "../../engine/kit";
import { clamp, fitting, flow, hash, lerp, lin, mulberry, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Frame } from "../../engine/frame";
import type { Scene } from "../../engine/play";
import { DEPTH, direction, past, thick } from "../feature/direction";
import { COUNTS, type Field, HUNDRED, MANY, NAMES, plan, TEN, THINGS, WHO } from "./plan";
import { back, N, start, Training } from "./toy";

const RARE = 7, SAID = ["always", "3 in 4", "1 in 2", "1 in 3", "1 in 5", "1 in 7", "1 in 10", "1 in 20", "1 in 50"];
/** Between two of the trained models, by a number that need not be whole. */
const among = (at: number) => { const i = clamp(Math.floor(at), 0, SAID.length - 2), u = at - i; return data.levels[i].map((v, j) => lerp(v, data.levels[i + 1][j], u)); };
const between = (a: Field, b: Field, u: number): Field => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), R: lerp(a.R, b.R, u) });

/** A model that is trained while one looks: where the arrows were when it was asked for, its numbers as they are drawn (they
 *  follow the trained ones softly, as those tremble), and at which rate. */
interface Run { from: ArrayLike<number>; toy: Training; seen: number[]; since: number; level: number }
let training = false;

/** A curve as a curve detector looks for it: a third of a circle that bulges toward `turn`, its middle at x, y. */
function bow(f: Frame, x: number, y: number, r: number, turn: number, c: RGB, w: number, t: number, a: number) {
  if (t <= 0.01 || a <= 0.004) return;
  const half = 1.05, k = (4 / 3) * Math.tan(half / 2) * r, cx = x - Math.cos(turn) * r * 0.72, cy = y - Math.sin(turn) * r * 0.72, p = (q: number) => [cx + r * Math.cos(turn + q), cy + r * Math.sin(turn + q)], [x0, y0] = p(-half), [x1, y1] = p(half);
  f.curve(x0, y0, x0 - Math.sin(turn - half) * k, y0 + Math.cos(turn - half) * k, x1 + Math.sin(turn + half) * k, y1 - Math.cos(turn + half) * k, x1, y1, c, { w, t1: t, a, silk: false });
}
const TURN = (i: number) => (i / TEN) * Math.PI * 2 - Math.PI / 2;
const SECS = [0, 1.3, 1.2, 2.4, 2, 2];

export default {
  secs: SECS,
  get live() { return training; },
  controls: [{ kind: "slider", id: "rate", label: "Each is active", from: 2, until: 2, min: 0, max: SAID.length - 1, step: 1, value: 0, show: (v) => SAID[v] }],
  draw(f, s) {
    SECS[3] = s.step < 3 ? 1.4 : 2.4;
    const C = s.C, P = plan(s), blue = C.ramp(DEPTH), t = thick(s), p1 = s.p(1), p3 = s.p(3), p4 = s.p(4), p5 = s.p(5), one = s.e(1) * (1 - s.e(2)), sel = (s.state.sel ?? 1) as number, set = s.state.rate as number;

    // The slider goes to its end by itself, a place at a time, until somebody takes it.
    const st = s.state, most = SAID.length - 1;
    if (s.step === 2 && !s.still && !st.hand && s.p(2) >= 1) {
      if (st.told !== undefined && st.rate !== st.told) st.hand = true;
      else { st.gone = (st.gone ?? 0) + s.dt; s.moving = true; const k = Math.min(most, Math.floor(st.gone / 1.5)); if (k !== st.rate) { st.rate = k; s.dial("rate", k); } st.told = k; if (k === most) st.hand = true; }
    }

    // The toy model for the rate that is set, or the one that was trained just now.
    const known = among(s.to("level", s.step >= 2 ? set : RARE, 1.1)), run = s.state.run as Run | undefined, mine = !!run && s.step === 2 && run.level === set, own = s.to("own", mine ? 1 : 0, 0.7);
    training = false;
    let W: ArrayLike<number> = known;
    if (run) {
      const age = s.t - run.since, begun = smooth(age / 0.5), { toy, seen } = run;
      if (mine) {
        // Slowly at first, when the arrows move most; never so long that a frame is late.
        const until = performance.now() + 7, most = s.still ? 1e9 : age < 0.35 ? 0 : (0.03 / toy.speed) * lerp(1, 50, clamp(toy.steps / 900));
        for (let i = 0; i < most && !toy.done; i += 1) { toy.step(); if (!s.still && performance.now() > until) break; }
        const soft = s.still ? 1 : 1 - Math.exp(-s.dt / 0.09); toy.w.forEach((v, i) => { seen[i] += (v - seen[i]) * soft; });
        training = !toy.done || toy.w.some((v, i) => Math.abs(v - seen[i]) > 1e-3);
      }
      W = known.map((v, i) => lerp(v, lerp(run.from[i], seen[i], s.still ? 1 : begun), own));
    }

    // The field: the plane of the toy model, then the one neuron that is left for all curves, then the one for a famous person,
    // and at last one of a hundred.
    const free = flow(lin(p1, 0.05, 0.8)), fold = flow(lin(p3, 0, 0.26)), turn = flow(lin(p3, 0.14, 0.52)), leave = flow(lin(p4, 0.1, 0.62)), rows = flow(lin(p5, 0.05, 0.62)), at0 = P.cell(0);
    const F = between(between(between(between(P.first, P.lone, free), P.one, turn), P.single, leave), { x: at0.x, y: at0.y, R: P.each / 2 }, rows), { x: cx, y: cy, R } = F, unit = R / lerp(1.6, 1.5, free), lean = -0.44 * (1 - free), cos = Math.cos(lean), sin = Math.sin(lean), solid = smooth(lin(p3, 0.2, 0.5));
    const arrows = THINGS.map((name, i) => { const x = W[i] * cos - W[N + i] * sin, y = W[i] * sin + W[N + i] * cos, long = Math.hypot(x, y); return { name, i, x, y, long, ux: x / (long || 1), uy: y / (long || 1), on: s.to(`on${i}`, i === sel ? 1 : 0, 0.6), near: s.at(`a${i}`) }; });
    const hx = arrows.reduce((a, q) => a + q.on * q.x, 0), hy = arrows.reduce((a, q) => a + q.on * q.y, 0), comes = back(data.levels[RARE], THINGS.map((_, i) => (i === sel ? 1 : 0)));

    // The small neurons: ten with a curve each, then a cloud, then the rest of the hundred.
    const shade = (i: number) => 0.28 + 0.72 * hash(i * 7 + 3) ** 1.4, spread = (i: number) => { const r = Math.sqrt((i + 0.5) / MANY), a = i * 2.39996; return { x: P.cloud.x + Math.cos(a) * r * (P.cloud.R - P.dot * 0.6), y: P.cloud.y + Math.sin(a) * r * (P.cloud.R - P.dot * 0.6) }; };
    const small = Array.from({ length: p3 > 0 ? (p4 > 0 ? MANY : TEN) : 0 }, (_, i) => {
      const from = P.ten[i % TEN], to = spread((i * 53) % MANY), cell = P.cell((i + 1) % HUNDRED), born = i < TEN ? smooth(lin(p3, 0.3 + 0.025 * i, 0.5 + 0.025 * i)) : smooth(lin(p4, 0.1, 0.4)), go = flow(lin(p4, 0.08 + 0.2 * hash(i), 0.66 + 0.2 * hash(i))), kept = i < HUNDRED - 1 ? 1 : 1 - smooth(lin(p5, 0, 0.4)), row = flow(lin(p5, 0.05 + 0.16 * hash(i + 9), 0.72 + 0.16 * hash(i + 9)));
      const k = (i + 1) % HUNDRED, d = lerp(lerp(i < TEN ? P.d : P.dot * 0.6, P.dot * lerp(0.55, 1, shade(i)), go), P.each, row) * born * kept, tint = smooth(lin(p5, 0.45, 0.8)), full = blend(C.lit(DEPTH, i < TEN ? lerp(1, shade(i), go) : shade(i)), blue, tint * (k < COUNTS[0].share ? 1 : 0));
      return { x: lerp(lerp(from.x, to.x, go), cell.x, row), y: lerp(lerp(from.y, to.y, go), cell.y, row), d, k, tint, c: k < COUNTS[0].share ? full : blend(full, k < COUNTS[1].share ? blend(C.paper, blue, 0.42) : C.rest, tint) };
    });
    f.under(() => {
      f.cell(cx, cy, 2 * R, 2 * R, blend(blend(C.wash, C.wash2, s.at("again")), blue, solid), { r: R, id: "field" });
      f.of(p5 > 0 ? "counts" : p4 > 0 ? "cloud" : "ten", () => { for (const q of small) if (q.d > 0.4) f.neuron(q.x, q.y, q.d, q.c); });
    });

    // The two dimensions of the plane.
    const plane = (1 - smooth(p1 * 2.4));
    if (plane > 0) { f.string(cx - R, cy, cx + R, cy, C.rest, { w: 2.5, a: plane }); f.string(cx, cy + R, cx, cy - R, C.rest, { w: 2.5, a: plane }); }
    label(f, "five", "5 features", P.five.x, P.five.y, s, { strong: true, align: P.five.align, a: 1 - smooth(p1 * 4) });
    label(f, "two", "2 dimensions", P.two.x, P.two.y, s, { strong: true, align: P.two.align, a: 1 - smooth(p1 * 4) });

    // The arrows. With one of them on, the others are filled as far as its shadow falls on them.
    if (s.step === 2) f.part({ id: "again", x: cx, y: cy, w: 2 * R, h: 2 * R, round: R, name: "Retrain", note: s.touch ? undefined : "Trains a new toy model from a random start.", press: () => { const seed = (s.state.runs = (s.state.runs ?? 0) + 1), rate = data.rates[set], toy = new Training(start(mulberry(seed * 7 + 1)), rate, mulberry(seed * 7 + 2), 4000, rate < 0.08 ? 0.01 : 0.03, 256); s.state.run = { from: Array.from(W), toy, seen: [...toy.w], since: s.t, level: set } satisfies Run; } });
    // A name stands over or under its arrow's head, inside the field. Where two would lie on each other, the longer arrow says its
    // name, and while a model trains only the arrows that have grown up do.
    if (fold < 1) {
      const size = s.to("size", fitting([s.big, s.small], (q) => P.lone.R > q * 7), 0.4), names = arrows.map(({ name, x, y, ux, uy }) => {
        const v = clamp((uy - 0.1) * 12, -1, 1), hw = measure(name, size, 600, true) / 2, ty = cy + y * unit + v * (past(s, ux, uy, Math.sign(v)) + size * 0.55 + 8), most = Math.max(0, Math.sqrt(Math.max(0, R * R - (Math.abs(ty - cy) + size * 0.4) ** 2)) - hw - 6);
        return { x: clamp(cx + x * unit + ux * lerp(1, 0.25, Math.abs(v)) * (hw + 16), cx - most, cx + most), y: ty, hw };
      });
      const said = arrows.map(({ i, long }) => s.to(`said${i}`, long < (training ? 0.7 : 0.2) || arrows.some((q) => q.i !== i && (q.long > long || (q.long === long && q.i < i)) && Math.abs(names[q.i].x - names[i].x) < names[q.i].hw + names[i].hw + 4 && Math.abs(names[q.i].y - names[i].y) < size) ? 0 : 1, 0.2));
      for (const { name, i, x, y, long, ux, uy, near } of arrows) {
        if (long < 0.02) continue;
        const shadow = clamp(hx * ux + hy * uy, 0, long) / long, whole = smooth((shadow - 0.8) / 0.2), ex = cx + x * unit * (1 - fold), ey = cy + y * unit * (1 - fold);
        direction(f, s, cx, cy, ex, ey, { c: blend(blend(C.rest, C.ink3, 0.35), blue, Math.max(1 - one, whole)), w: t * (1 + 0.25 * near), a: 1 - smooth(lin(fold, 0.6, 1)) });
        if (one > 0 && whole < 1 && shadow > 0.01) {
          const fx = cx + x * shadow * unit, fy = cy + y * shadow * unit;
          f.string(cx, cy, fx, fy, blue, { w: t, a: one });
          f.string(cx + hx * unit, cy + hy * unit, fx, fy, C.ink3, { w: 1.75, a: 1 - whole, t1: one });
        }
        const hears = one < 0.5 || comes[i] > 0.02;
        f.word(`a${i}`, name, names[i].x, names[i].y, { size, weight: one > 0.5 && i === sel ? 600 : 500, tone: hears ? "ink" : "ink2", display: true, a: said[i] * smooth(free * 2 - 1) * (1 - smooth(p3 * 8)) });
        const wide = Math.max(56, R * 0.42), area = { id: `a${i}`, x: ex + ux * 8, y: ey + uy * 8, w: wide, h: wide, round: 28 };
        if (s.step === 0) f.part({ ...area, name: "A feature", note: "The toy model has five input features. This arrow is the vector that stores one of them." });
        if (s.step === 1) f.part({ ...area, name: i === sel ? name : `Turn on “${name}”`, note: i === sel ? "This feature is active. The five names are made up." : undefined, on: i === sel, press: () => (s.state.sel = i) });
      }
    }

    // Ten curve detectors, and the one neuron for curves of a layer with fewer neurons.
    if (p3 > 0.3 && p4 < 0.4) {
      const off = 1 - smooth(lin(p4, 0, 0.22)), thin = clamp(R * 0.016, 1.4, 3);
      P.ten.forEach((q, i) => {
        const a = small[i], come = lin(p3, 0.46 + 0.025 * i, 0.62 + 0.025 * i), to = flow(lin(p3, 0.58 + 0.02 * i, 0.8 + 0.02 * i));
        if (s.wide) { const x0 = q.x + P.d / 2 + 3, x1 = cx - Math.sqrt(Math.max(0, 1 - ((i % 5) / 4 - 0.5) ** 2)) * R - 4, y1 = cy + ((i % 5) / 4 - 0.5) * R * 0.98, m = lerp(P.ten[9].x + P.d / 2, x1, 0.5); if (i >= 5) f.curve(x0, q.y, m, q.y, m, y1, x1, y1, blend(C.paper, blue, 0.6), { w: thin, t1: to, a: off }); }
        else if (i >= 5) { const x1 = cx + ((i % 5) / 4 - 0.5) * R * 0.98, y1 = cy - Math.sqrt(Math.max(0, 1 - ((i % 5) / 4 - 0.5) ** 2)) * R - 4, y0 = P.names[0].y + P.size * 0.85, m = (y0 + y1) / 2; f.curve(q.x, y0, q.x, m, x1, m, x1, y1, blend(C.paper, blue, 0.6), { w: thin, t1: to, a: off }); }
        bow(f, a.x, a.y, a.d * 0.3, TURN(i), C.paper, Math.max(2, P.d * 0.075), come, off);
        const r = R * 0.6; bow(f, cx + Math.cos(TURN(i)) * r, cy + Math.sin(TURN(i)) * r, R * 0.2, TURN(i), C.paper, Math.max(2, R * 0.05), smooth(lin(p3, 0.74 + 0.018 * i, 0.84 + 0.018 * i)), off);
      });
      const told = smooth(lin(p3, 0.8, 1)) * off;
      NAMES.forEach((n, k) => label(f, `name${k}`, n, P.names[k].x, P.names[k].y, s, { strong: true, size: P.size, a: told }));
    }
    if (s.step === 3 && p3 >= 1) {
      const xs = P.ten.map((q) => q.x), ys = P.ten.map((q) => q.y), l = Math.min(...xs) - P.d / 2, r = Math.max(...xs) + P.d / 2, u = Math.min(...ys) - P.d / 2, b = Math.max(...ys) + P.d / 2;
      f.part({ id: "ten", x: (l + r) / 2, y: (u + b) / 2, w: r - l, h: b - u, round: P.d / 2, name: "Ten curve detectors", note: "Neurons in layer 3b of the image model InceptionV1. Each responds to curves of one orientation." });
      f.part({ id: "field", x: cx, y: cy, w: 2 * R, h: 2 * R, round: R, name: "Curves and loops", note: "Cammarata retrained the model with 10 neurons in this layer. Gorton replicated it and calls it superposition." });
    }

    // The birth years: a cloud for most people, one neuron for a very famous one.
    const who = smooth(lin(p4, 0.72, 1)) * (1 - smooth(lin(p5, 0, 0.14)));
    WHO.forEach(([a, b], k) => { label(f, `who${k}`, a, P.under[k].x, P.under[k].y, s, { strong: true, a: who }); label(f, `take${k}`, b, P.under[k].x, P.under[k].y + s.big * 1.35, s, { a: who }); });
    if (s.step === 4 && p4 >= 1) {
      f.part({ id: "cloud", x: P.cloud.x, y: P.cloud.y, w: 2 * P.cloud.R, h: 2 * P.cloud.R, round: P.cloud.R, name: "Dozens or hundreds of neurons", note: "Sketch. Each neuron promotes several years. Their sum promotes the right one." });
      f.part({ id: "field", x: cx, y: cy, w: Math.max(48, 2 * R), h: Math.max(48, 2 * R), round: Math.max(24, R), name: "One neuron", note: "In Nemotron 3 Ultra a single neuron holds the birth year for about half of very famous people." });
    }

    // A hundred sides of neurons and two counts of them.
    const counted = smooth(lin(p5, 0.72, 1));
    if (counted > 0) COUNTS.forEach((c, k) => { const q = P.counts[k], z = s.word; label(f, `count${k}`, c.text, q.x, q.y - s.small * 0.55, s, { strong: true, size: z, align: -1, a: counted }); label(f, `by${k}`, c.by, q.x, q.y + z * 0.62, s, { align: -1, a: counted }); });
    if (s.step === 5 && p5 >= 1) COUNTS.forEach((c, k) => { const top = k ? 5 : 0, n = k ? 5 : 5, B = P.box; f.part({ id: `count${k}`, x: B.x + B.w / 2, y: B.y + (top + n / 2) * B.pitch, w: B.w, h: n * B.pitch, round: 12, name: k ? "Cammarata’s first audit" : "InnerAtom’s blind test", note: k ? "About 90% of neuron sides in Qwen3-32B are monosemantic. The essay calls its audits preliminary." : "49.4% of 359 neuron sides in Qwen3-32B are monosemantic. A model graded the texts with preregistered rules.", href: k ? "https://already-clean.goodfire.com/" : "https://inneratom.ai/posts/llms-are-not-already-clean-part-2/" }); });
  },
} satisfies Scene;
