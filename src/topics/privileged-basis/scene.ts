import { blend, type RGB } from "../../engine/colour";
import { arrow, label } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { D } from "../gated-attention/parts";
import data from "./data.json";
import { lines, read, through, type V } from "./turn";

// A value as an arrow, put together from what two channels hold: once as they are, and once with the channels turned. Without
// gates the two arrows are the same whatever the angle. With a gate on each channel they are not.

/** The value a head carries, one long and 30 degrees up, and how far the two gates are open. */
const VALUE: V = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], GATES: V = [0.25, 1], TURN = 35;
const JOBS = data.jobs as [index: number, pair: string[], note: string][], HALF = JOBS.length / 2;
type Spot = { x: number; y: number };

export default {
  secs: [0, 1.9, 1.5, 1.9],
  controls: [{ kind: "slider", id: "turn", label: "Rotation", from: 1, until: 2, min: 0, max: 60, step: 1, value: TURN, show: (v) => `${v}°` }],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), rise = s.still ? 1 : clamp((s.t - 0.5) / 1.3), name = s.big, own = C.lit(D, 1), pale = blend(C.paper, own, 0.52);
    const set = s.to("turn", Number(s.state.turn ?? TURN), 0.14), apart = flow(lin(p1, 0, 0.5)), turned = (set * flow(lin(p1, 0.4, 1)) * Math.PI) / 180, shut = smooth(lin(p2, 0.1, 0.8)), kept = 1 - smooth(lin(p3, 0, 0.36));
    const goal = [0, 1].map((i) => s.state[`g${i}`] ?? GATES[i]) as V, open = goal.map((v, i) => s.to(`g${i}`, v, 0.4)), g = open.map((v) => lerp(1, v, shut)) as V;

    // One arrow in the middle, then two: beside each other, or in a high room one over the other. The first channel's name stands on the left.
    const side = measure("channel 1", name, 600) + name * 0.9, gap = s.text * (wide ? 3 : 1.6), long0 = Math.min((w - side * (wide ? 2 : 1) - 8) / VALUE[0], (h - name * 4) / 0.56, 620), pw = wide ? (w - gap) / 2 : w, ph = wide ? h : (h - gap) / 2, long1 = Math.min((pw - side - 8) / VALUE[0], (ph - name * (wide ? 2.6 : 1.4)) / 0.86), long = lerp(long0, long1, apart), lw = clamp(long * 0.017, 4, 10), head = lw * 3 + 4;
    const start = (k: number): Spot => { const x1 = (wide ? k * (pw + gap * 0.7) : 0) + (pw - side - VALUE[0] * long1) / 2 + side, y1 = wide ? h / 2 + 0.325 * long1 : k * (ph + gap) + ph / 2 + (k ? 0.325 : 0.27) * long1; return { x: lerp((w - VALUE[0] * long0) / 2 + (wide ? 0 : side / 2), x1, apart), y: lerp(h / 2 + 0.25 * long0, y1, apart) }; };
    const seen = [0, 1].map((k) => {
      const S = start(k), t = k ? turned : 0, c = read(VALUE, t), ways = lines(t), out = through(VALUE, t, g), at = (x: number, y: number): Spot => ({ x: S.x + x * long, y: S.y - y * long }), corner: V = [ways[0][0] * c[0] * g[0], ways[0][1] * c[0] * g[0]];
      return { S, K: at(...corner), E: at(out[0], out[1]), full: [at(ways[0][0] * c[0], ways[0][1] * c[0]), at(corner[0] + ways[1][0] * c[1], corner[1] + ways[1][1] * c[1])], out, sides: [[-Math.cos(t), -Math.sin(t)], [Math.sin(t), -Math.cos(t)]] as V[] };
    });

    const line = (a: Spot, b: Spot, u: number, width: number, col: RGB, alpha = 1) => { const L = Math.hypot(b.x - a.x, b.y - a.y); if (u <= 0.002 || L < 0.5) return; const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, r = width / 2; f.string(a.x - ux * r, a.y - uy * r, a.x + ux * (L * u + r), a.y + uy * (L * u + r), col, { w: width, silk: false, a: alpha }); };
    /** A name beside a line whose middle is m, on the side n points to; at the edge of a narrow room it moves away along the line's side, no higher than over what really stands under it. */
    const beside = (key: string, text: string, m: Spot, n: V, a: number, legs: [Spot, Spot][], held?: [Spot, Spot]) => {
      if (a <= 0.004) return; const W = measure(text, name, 600) / 2, need = lw / 2 + name * 0.62 + Math.abs(n[0]) * W + Math.abs(n[1]) * name * 0.36, own = m.x + n[0] * need, high = (x: number) => (Math.abs(n[1]) > 0.25 ? m.y + (need - n[0] * (x - m.x)) / n[1] : m.y + n[1] * need);
      // What a gate holds back runs on past the name: it slides along its own line until it is clear of that.
      let far = own; if (held && n[0] > 0) for (let j = 0; j < 3; j += 1) { const y = high(far); let edge = -1e4; for (let i = 0; i <= 24; i += 1) { const Y = lerp(held[0].y, held[1].y, i / 24); if (Math.abs(Y - y) < name * 0.6) edge = Math.max(edge, lerp(held[0].x, held[1].x, i / 24)); } far = Math.max(own, edge + W + name * 0.45); }
      const want = own + s.to(`${key}far`, far - own, 0.25), x = clamp(want, W + 2, w - W - 2), y = high(x);
      let top = h; for (const [p, q] of legs) for (let i = 0; i <= 12; i += 1) if (Math.abs(lerp(p.x, q.x, i / 12) - x) < W + name * 0.4) top = Math.min(top, lerp(p.y, q.y, i / 12));
      label(f, key, text, x, n[1] < 0 ? lerp(y, Math.max(y, top - lw / 2 - name * 0.98), smooth(Math.abs(x - want) / name)) : y, s, { strong: true, size: name, a });
    };
    const middle = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), first = smooth(lin(rise, 0.42, 0.7)), second = smooth(lin(rise, 0.64, 0.95));
    for (const k of [1, 0]) {
      if (k && p1 <= 0) continue;
      const { S, K, E, full, sides } = seen[k], parts: [Spot, Spot][] = [[S, K], [K, E]], last = Math.hypot(E.x - K.x, E.y - K.y), bare = clamp((last - head * 0.9 - lw) / Math.max(last, 1)), near = (i: number) => Math.max(s.at(`c${k}${i}`), s.at("lanes"), s.step === 2 ? s.at("gates") : 0);
      // What each gate holds back.
      if (shut > 0 && kept > 0) f.under(() => { line(K, full[0], 1, lw * 0.5, C.rest, shut * kept); if (g[1] < 0.98) line(E, full[1], 1, lw * 0.5, C.rest, shut * kept); });
      // The two parts, and what they add up to. The second part ends short of the tip, so that the arrow's head stays clear. At last each closes to one mark.
      parts.forEach(([a, b], i) => { const end = i ? { x: lerp(a.x, b.x, bare), y: lerp(a.y, b.y, bare) } : b, m = middle(a, b), to = (p: Spot): Spot => ({ x: lerp(m.x, p.x, kept), y: lerp(m.y, p.y, kept) }); line(to(a), to(end), i ? second : first, lw * (1 + 0.35 * near(i)), blend(pale, own, 1 - kept), smooth(kept * 4)); });
      if (kept > 0) arrow(f, S.x, S.y, E.x, E.y, own, { w: lw, head, t: smooth(lin(rise, 0, 0.42)) * kept, a: smooth(kept * 3) });
      const told = smooth(lin(rise, 0.8, 1)) * (k ? smooth(lin(p1, 0.6, 0.9)) : 1) * (1 - smooth(p3 * 7)), gates = smooth(lin(p2, 0.4, 0.7)), names = 1 - smooth(lin(p2, 0, 0.3));
      [0, 1].forEach((i) => { const m = middle(...parts[i]); beside(`name${k}${i}`, `channel ${i + 1}`, m, sides[i], told * names, parts); beside(`gate${k}${i}`, `${Math.round(open[i] * 100)}% open`, m, sides[i], told * gates, parts, [K, full[0]]); });
    }
    // Whether the two arrows are the same.
    const same = s.to("same", Math.hypot(seen[0].out[0] - seen[1].out[0], seen[0].out[1] - seen[1].out[1]) < 0.03 ? 1 : 0, 0.3), mark = smooth(lin(p1, 0.35, 0.6)) * (1 - smooth(p3 * 6)), sx = wide ? w / 2 : seen[0].S.x + lerp(0.1, 0.43, lin(h, 300, 400)) * long, sy = wide ? seen[0].S.y - 0.25 * long : h / 2, zs = s.text * (wide ? 1.5 : 1.2);
    f.word("same", "=", sx, sy, { size: zs, weight: 500, tone: "ink2", a: mark * smooth(same * 2 - 1) }); f.word("other", "≠", sx, sy, { size: zs, weight: 500, tone: "ink2", a: mark * smooth(1 - same * 2) });

    // At last: some of the OV neurons of a real head with gates, each a small mark with its two words beside it. They come out of the parts.
    const z = wide ? s.word : fitting([s.word, s.big], (q) => 2 * (measure("without", q, 600) + q * 2.6) <= w), G = clamp(z * 1.25, 24, 38), both = (pair: string[]) => (wide ? [pair.join(" · ")] : pair), longest = Math.max(...JOBS.flatMap(([, pair]) => both(pair).map((t) => measure(t, z, 600)))), full = G + z * 0.7 + longest, between = clamp(w - 2 * full, z, wide ? w * 0.14 : z * 1.6), pitch = Math.min(h / HALF, wide ? z * 3.4 : z * 4.6), left = (w - 2 * full - between) / 2 + G / 2;
    JOBS.forEach(([index, pair, note], j) => {
      const b = Math.floor(j / HALF), k = j % HALF, seat = { x: left + b * (full + between), y: h / 2 + (k - (HALF - 1) / 2) * pitch }, part = seen[k % 2], from = b ? middle(part.K, part.E) : middle(part.S, part.K), go = flow(stagger(lin(p3, 0.26, 0.9), k / Math.max(HALF - 1, 1), 0.35)), grown = smooth(lin(p3, 0.1, 0.34)), size = G * grown * (1 + 0.03 * s.at(`j${j}`)); if (p3 <= 0) return;
      const x = lerp(from.x, seat.x, go), y = lerp(from.y, seat.y, go);
      f.cell(x, y, size, size, own, { r: size * 0.25, id: `ov${index - 1024}` });
      both(pair).forEach((word, i, all) => f.word(`${j}:${i}`, word, x + G / 2 + z * 0.7, y + (i - (all.length - 1) / 2) * z * 1.32, { size: z, weight: 500, align: -1, tone: "ink", a: smooth(lin(go, 0.72, 1)) }));
      if (s.step === 3) f.part({ id: `j${j}`, x: seat.x - G / 2 + full / 2, y: seat.y, w: full + 16, h: Math.min(pitch, Math.max(44, G * 1.5)), round: 12, name: `OV neuron ${index}`, note, href: `https://neuron-lens.com/qwen3.5-2b/L15/ov${index}` });
    });

    // What answers.
    if (s.step < 3) for (const k of s.step ? [0, 1] : [0]) {
      const { S, K, E } = seen[k];
      f.part({ id: `sum${k}`, x: S.x + 0.43 * long, y: S.y - 0.3 * long, w: 0.95 * long, h: 0.86 * long, round: 24, name: s.step === 2 ? "Sum of the gated channels" : s.step && k ? "Rotated channels" : "A value vector", note: s.step === 2 ? "Each gate scales its channel before the two are added." : s.step && k ? "Each channel holds another number now. The two still add up to the same vector." : "Sketch: a head with two channels instead of 128." });
      ([[S, K], [K, E]] as [Spot, Spot][]).forEach(([a, b], i) => { const m = middle(a, b); f.part({ id: `c${k}${i}`, x: m.x, y: m.y, w: Math.max(48, Math.abs(b.x - a.x)), h: Math.max(48, Math.abs(b.y - a.y)), round: 14, name: s.step === 2 ? `The gate of channel ${i + 1}` : `Channel ${i + 1}`, ...(s.step === 2 ? { note: "Press to open or close it. With equal gates the rotation still cancels.", press: () => { s.state[`g${i}`] = goal[i] > 0.5 ? 0.25 : 1; } } : { note: "The value of this channel sets the length of this component." }) }); });
    }
  },
} satisfies Scene;
