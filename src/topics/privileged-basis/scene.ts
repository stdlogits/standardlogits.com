import { blend, type RGB } from "../../engine/colour";
import { arrow, label } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { at, crisp, D, leaves, num, lane, type Flow } from "../gated-attention/parts";
import data from "./data.json";
import { lines, read, through, type V } from "./turn";

/** The value a head carries, one long and 30 degrees up, and how far the two gates are open. */
const VALUE: V = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], GATES: V = [0.15, 0.9], TURN = 35;
const JOBS = data.jobs as [index: number, pair: string[], note: string][], HALF = JOBS.length / 2;
type Spot = { x: number; y: number };

export default {
  secs: [0, 1.7, 3, 2.2],
  controls: [{ kind: "slider", id: "turn", label: "Rotation", from: 1, until: 2, min: 0, max: 60, step: 1, value: TURN, show: (v) => `${v}°` }],
  draw(f, s) {
    const C = s.C, w = s.w, h = s.h, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), rise = s.still ? 1 : clamp((s.t - 0.7) / 1.3);

    // The algebra. In the third step the channels turn back, their gates close, and the channels turn again.
    const set = s.to("turn", Number(s.state.turn ?? TURN), 0.14), t = (set * flow(lin(p1, 0.28, 1)) * (1 - smooth(lin(p2, 0, 0.2)) + flow(lin(p2, 0.66, 1))) * Math.PI) / 180, shut = smooth(lin(p2, 0.44, 0.64)), goal = [0, 1].map((i) => s.state[`g${i}`] ?? GATES[i]) as V, open = goal.map((v, i) => s.to(`g${i}`, v, 0.4)), g = open.map((v) => lerp(1, v, shut)) as V;
    const c = read(VALUE, t), out = through(VALUE, t, g), before = through(VALUE, 0, g), way = lines(t), corner: V = [way[0][0] * c[0] * g[0], way[0][1] * c[0] * g[0]], apart = Math.hypot(out[0] - before[0], out[1] - before[1]);
    // The arrow is lit in full. A channel holds a part of it and is as much paler; at last the two are neurons that fire.
    const hues: RGB[] = c.map((v) => C.lit(D, lerp(0.15 + 0.45 * clamp(v), 1, smooth(lin(p3, 0.3, 0.7)))));

    // One round field with the arrow in it, first alone in the middle. Then it makes room for the two channels, whose lanes lead into it: from left to right, or downward in a high room.
    const o: Flow = h > w * 0.95 ? { wide: false, L: h, A: w } : { wide: true, L: w, A: h }, sq = clamp(Math.min(o.A * (o.wide ? 0.26 : 0.2), o.L * 0.17), 42, 140), run = clamp(o.L * 0.2, 60, 300), R0 = Math.min(w, h) * 0.485, R1 = Math.min(o.A * 0.485, (o.L - sq - run) / 2), U0 = (o.L - sq - run - 2 * R1) / 2, uc = U0 + sq + run + R1, dv = R1 * 0.52;
    const m = flow(lin(p2, 0.14, 0.44)), kept = 1 - smooth(lin(p3, 0.08, 0.38)), move = flow(lin(p3, 0.3, 0.72)), quiet = 1 - smooth(p3 * 7), R = lerp(R0, R1, m), mid = at(o, lerp(o.L / 2, uc, m), o.A / 2), long = R * 1.8 * kept, lw = clamp(R * 0.04, 4, 11) * kept;
    // Behind a gate all but shut the picture is flat, and stands lower; opened by hand it needs the whole field.
    const low = 0.17 * m * (1 - clamp((open[0] - GATES[0]) / (GATES[1] - GATES[0])));
    const spot = (p: V): Spot => ({ x: mid.x + (p[0] - VALUE[0] / 2) * long, y: mid.y - (p[1] - VALUE[1] / 2 + low) * long }), S = spot([0, 0]), K = spot(corner), E = spot(out);

    // The lanes and the field lie under everything; a lane ends out of sight behind the field's edge.
    const unit = clamp(o.A * 0.05, 11, 30), rim = uc - Math.sqrt(R1 * R1 - dv * dv) + 8, ug = crisp(f, o, lerp(U0 + sq, rim, 0.46), 2, true), us = U0 + sq / 2, gw = 2 * Math.round(clamp(unit * 0.21, 2.5, 6)), lanes = [0, 1].map((i) => { const T = Math.max(1, Math.round(c[i] * unit)); return { T, v: crisp(f, o, o.A / 2 + (i ? dv : -dv), 2 * Math.round(unit / 2)) }; });
    const reach = smooth(lin(p2, 0.36, 0.54)) * (1 - smooth(lin(p3, 0.06, 0.26)));
    f.under(() => {
      if (reach) lanes.forEach((l, i) => { const from = us + s.big * 1.1, end = lerp(from, rim, reach), cut = Math.min(end, ug); lane(f, o, from, cut, l.v, l.T, hues[i], { yarn: 50 + i }); lane(f, o, cut, end, l.v, Math.max(l.T * g[i], g[i] ? 1.4 : 0), hues[i], { yarn: 50 + i, run: cut - from }); });
      const r = R * kept; f.cell(mid.x, mid.y, 2 * r, 2 * r, C.wash, { r, a: clamp(r / 8), id: "w7" });
    });

    // The arrow, and the two parts it is made of: one along the first channel, one along the second. Whatever is done to them, the arrow leads from the start of the one to the end of the other.
    const line = (a: Spot, b: Spot, u: number, wide: number, col: RGB) => { const L = Math.hypot(b.x - a.x, b.y - a.y); if (u <= 0.002 || L < 1) return; const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, k = wide / 2; f.string(a.x - ux * k, a.y - uy * k, a.x + ux * (L * u + k), a.y + uy * (L * u + k), col, { w: wide, silk: false }); };
    const head = lw * 3 + 4 * kept, part = (k: number) => Math.max(s.at(`c${k}`), s.at("lanes")), first = smooth(lin(rise, 0.42, 0.7)), second = smooth(lin(rise, 0.64, 0.95)), last = Math.hypot(E.x - K.x, E.y - K.y), bare = Math.min(1, Math.max(0, last - head - lw * 1.4) / Math.max(last, 1));
    const name = s.big, old = smooth((apart - 0.1) / 0.1) * smooth(lin(p2, 0.72, 0.86)) * quiet;
    // Where it led before the turn.
    if (old > 0 && kept > 0) { const B = spot(before); arrow(f, S.x, S.y, B.x, B.y, blend(C.wash, C.ink3, 0.55), { w: lw * 0.7, head: head * 0.8, a: old }); }
    // The turn itself is a hand's: an arc from where the first channel stood to where it stands.
    { const r = long * 0.24, wide = Math.max(2, lw * 0.5), end = t - (lw * 1.6) / Math.max(r, 1), a = smooth((end - 0.12) / 0.14) * (1 - smooth(m * 3)); if (a > 0.004) { const k = ((4 / 3) * Math.tan(end / 4)) * r, X = S.x + r * Math.sin(end), Y = S.y - r * Math.cos(end), tip = Math.min(lw * 1.7 + 3, r * end * 0.5); f.curve(S.x, S.y - r, S.x + k, S.y - r, X - k * Math.cos(end), Y - k * Math.sin(end), X, Y, C.ink, { w: wide, a }); for (const q of [-0.74, 0.74]) { const back = Math.PI + end - 0.12 + q; f.string(X, Y, X + tip * Math.cos(back), Y + tip * Math.sin(back), C.ink, { w: wide, a }); } } }
    // The second part ends short of the tip, so that the arrow's head stays clear.
    // When the picture leaves, the field closes with all that is in it.
    line(K, { x: lerp(K.x, E.x, bare), y: lerp(K.y, E.y, bare) }, second, lw * (1 + 0.35 * part(1)), hues[1]); line(S, K, first, lw * (1 + 0.35 * part(0)), hues[0]);
    arrow(f, S.x, S.y, E.x, E.y, C.lit(D, 1), { w: lw, head, t: smooth(lin(rise, 0, 0.42)) });
    // Which part is which.
    const named = (1 - smooth(p1 * 5)) * smooth(lin(rise, 0.8, 1));
    const from = lw + name * 0.6, over = S.y + ((E.y - S.y) * (from + measure("channel 1", name, 600))) / Math.max(1, E.x - S.x) - lw / 2 - name * 1.2;   // clear of the arrow in a low room
    label(f, "one", "channel 1", S.x + from, Math.min(lerp(S.y, K.y, 0.68), over), s, { strong: true, size: name, align: -1, a: named }); label(f, "two", "channel 2", lerp(K.x, E.x, bare / 2), K.y - lw - name * 0.8, s, { strong: true, size: name, a: named });

    if (reach > 0) {
      const come = smooth(lin(p2, 0.36, 0.52)) * (1 - smooth(lin(p3, 0.04, 0.2)));
      lanes.forEach((l, i) => leaves(f, s, o, ug, l.v, l.T, g[i], dv * 1.05 * lerp(1.5, 1, come) * (p3 > 0 ? come : 1), gw * (p3 > 0 ? come : 1), { a: come, near: Math.max(s.at(`gate${i}`), s.at("gates")), hand: s.to(`hand${i}`, goal[i] === GATES[i] ? 0 : 1, 0.3) }));
      const sign = at(o, ug, lanes[1].v + dv * 0.525 + name * (o.wide ? 0.95 : 0.7)); if (!o.wide || o.A > 300) label(f, "gate", "gate", sign.x, sign.y, s, { strong: true, size: name, align: o.wide ? 0 : -1, a: smooth(lin(p2, 0.5, 0.64)) * quiet });
    }

    // Each channel's number, in a square on its part. The squares move out to the head of the lanes, and at last they are two of the head's OV neurons, each a small mark with its two words beside it, and more come out of them.
    const z = s.wide ? s.word : fitting([s.word, s.big], (q) => 2 * (measure("without", q, 600) + q * 2.6) <= w), G = clamp(z * 1.25, 24, 38), both = (pair: string[]) => (s.wide ? [pair.join("  ·  ")] : pair), longest = Math.max(...JOBS.flatMap(([, pair]) => both(pair).map((t) => measure(t, z, 600)))), own = G + z * 0.7 + longest, apart2 = clamp(w - 2 * own, z, s.wide ? w * 0.14 : z * 1.6), n = JOBS.length, pitch = Math.min(h / (n / 2), s.wide ? z * 3.4 : z * 4.6), left = (w - 2 * own - apart2) / 2 + G / 2;
    const spots = [0, 1].map((b) => Array.from({ length: n / 2 }, (_, k) => ({ x: left + b * (own + apart2), y: h / 2 + (k - (n / 2 - 1) / 2) * pitch })));
    const small = s.big * 2.45;
    for (const b of [0, 1]) {
      // The second part's middle is that of what the arrow's head leaves of it.
      const [A, B] = b ? [K, E] : [S, K], half = b ? bare / 2 : 0.5, seat = at(o, us, lanes[b].v), side = Math.max(small, lerp(R0 * 0.33, sq, m) * Math.sqrt(Math.max(c[b], 0))) * smooth(lin(p1, 0, 0.32)), here = { x: lerp(lerp(A.x, B.x, half), seat.x, m), y: lerp(lerp(A.y, B.y, half), seat.y, m) };
      for (let k = HALF - 1; k >= 0; k -= 1) {
        // The others lie under the one they come out of.
        const j = b * HALF + k, [index, pair] = JOBS[j], main = k === 0, home = { x: lerp(here.x, spots[b][0].x, move), y: lerp(here.y, spots[b][0].y, move) };
        if (!main && (p3 <= 0.36 || k >= n / 2)) { f.cell(home.x, home.y, 0, 0, hues[b], { a: 0 }); continue; }
        const late = (k - 1) / Math.max(n / 2 - 2, 1), go = main ? 0 : flow(stagger(lin(p3, 0.44, 0.84), 1 - late, 0.35)), grow = main ? move : flow(stagger(lin(p3, 0.6, 1), late, 0.3)), p = spots[b][k], x = lerp(home.x, p.x, go), y = lerp(home.y, p.y, go);
        const size = lerp(main ? side * (1 + 0.08 * s.at(`c${b}`)) : G * smooth(go * 5), G, grow) * (1 + 0.03 * s.at(`j${j}`));
        f.cell(x, y, size, size, hues[b], { r: size * 0.25, id: `ov${index - 1024}` });
        if (main && side > small * 0.5) f.word(`n${b}`, num(c[b]), here.x, here.y, { size: s.big, weight: 600, tone: "ink", a: smooth(lin(p1, 0.18, 0.36)) * (1 - smooth(p3 * 6)) });
        both(pair).forEach((word, i, all) => f.word(`${j}:${i}`, word, x + G / 2 + z * 0.7, y + (i - (all.length - 1) / 2) * z * 1.32, { size: z, weight: 500, align: -1, tone: "ink", a: smooth(main ? lin(p3, 0.66, 0.84) : lin(grow, 0.8, 1)) }));
        if (s.step === 3) f.part({ id: `j${j}`, x: p.x - G / 2 + own / 2, y: p.y, w: own + 16, h: Math.min(pitch, Math.max(44, G * 1.5)), round: 12, name: `OV neuron ${index}`, note: JOBS[j][2], href: `https://neuron-lens.com/qwen3.5-2b/L15/ov${index}` });
      }
      if (s.step < 3) {
        const q = s.step === 2 ? seat : { x: lerp(A.x, B.x, half), y: lerp(A.y, B.y, half) }, wide = s.step ? Math.max(side, 48) : Math.max(measure("channel 1", name, 600), 60);
        f.part({ id: "value", x: s.step === 2 ? at(o, uc, o.A / 2).x : w / 2, y: s.step === 2 ? at(o, uc, o.A / 2).y : h / 2, w: 2 * (s.step === 2 ? R1 : R0), h: 2 * (s.step === 2 ? R1 : R0), round: R0, name: s.step === 2 ? "What comes out" : "A value", note: s.step === 2 ? "The output is the sum of the two gated channels." : "Sketch: the value vector of a head with two channels instead of 128." });
        f.part({ id: `c${b}`, x: q.x, y: q.y, w: s.step ? wide : b ? 0.6 * long : 60, h: s.step ? wide : b ? 60 : 0.5 * long, round: 14, name: `Channel ${b + 1}`, note: "The value of this channel sets the length of this component." });
      }
    }
    if (s.step === 2) lanes.forEach((l, i) => { const q = at(o, ug, l.v); f.part({ id: `gate${i}`, ...q, w: o.wide ? Math.max(run * 0.5, 40) : dv * 1.4, h: o.wide ? dv * 1.4 : Math.max(run * 0.5, 40), round: 12, name: "A gate", note: "Press to open or close it. With equal gates the rotation still cancels.", press: () => { s.state[`g${i}`] = goal[i] > 0.5 ? 0.15 : 0.9; } }); });
  },
} satisfies Scene;
