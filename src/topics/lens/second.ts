// A second run of the same model, under the first: ten trained vectors are its text, and after layer 18 the vector from the first run takes the
// place of its own. From there the model goes on by itself.

import type { Frame } from "../../engine/frame";
import { clamp, lerp, smooth } from "../../engine/maths";
import type { Play } from "../../engine/play";
import { AT, block, early, flowTo, layerAt, N, path, put, ringAt, type Plan } from "./way";

const d0 = (P: Plan) => clamp(P.side / 10 - 3, 5, 13);
export function second(f: Frame, s: Play, P: Plan, o: { a?: number; t: number; /** How far the rest steps back behind the ten. */ only?: number; /** How many written words have gone back in as text. */ more?: number }) {
  const C = s.C, a = o.a ?? 1, t = o.t, long = P.side * 0.8, first = P.wide ? P.u0 - P.z * 0.9 : P.u0 + d0(P) / 2 + 2, deep = P.step * 0.96, d = d0(P), hot = s.at("trained"), only = o.only ?? 0, more = o.more ?? 0, dim = 1 - 0.78 * only, pitch = P.side / (10 + more), size = Math.min(d, pitch - 2.5), start = P.wide ? P.u0 : first + P.z * 1.5, back = ringAt(P, AT) - P.gap / 2;
  // Upright, the ten stand under the sentence, and the layers begin a little lower for it.
  const seat = (l: number) => (P.wide || l > AT ? layerAt(P, l, AT) : lerp(start, back, (l + 0.5) / (AT + 1))), wide = (l: number) => (P.wide || l > AT ? P.step : (back - start) / (AT + 1));
  const from = first - (P.wide ? P.z * 1.6 : 0), across = (i: number) => P.low - P.side / 2 + (i + 0.5) * pitch;
  f.of("trained", () => { for (let i = 0; i < 10; i += 1) { const v = across(i), k = smooth(t * 3 - 0.8 - i * 0.08); flowTo(f, P, [from + size / 2 - 1, v], [start + 2, P.low], C.ink3, { w: 1.6 + 0.6 * hot, a: a * k * 0.7 }); block(f, P, from, v, size * k, size * k, C.ink, { r: size * 0.28, a: a * k }); } });
  // What was written goes back to the front and is read as text.
  if (more > 0) {
    const under = P.low + P.side / 2 + P.z * (P.wide && P.h > 260 ? 0.75 : 0.45), t1 = clamp(more * 1.4), g = P.z * 0.8, edge = P.end + 3.5, c1 = C.ramp(1), c0 = C.ramp(0), w = 2.4;
    path(f, P, [[edge, P.low + (P.wide ? 1.55 * P.z : P.w * 0.2)], [edge, under], [from, under], [from, across(9 + more) + size / 2 + 1]], c1, { w, to: c0, a, t1, r: g });
    for (let i = 0; i < Math.ceil(more); i += 1) { const k = clamp(more - i), v = across(10 + i); flowTo(f, P, [from + size / 2 - 1, v], [start + 2, P.low], c0, { w: 1.6, a: a * k * 0.7 }); block(f, P, from, v, size * k, size * k, c0, { r: size * 0.28, a: a * k }); }
  }
  for (let l = 0; l < N; l += 1) {
    const u = seat(l), late = l > AT, on = l > AT ? smooth(t * 3 - 1.6 - (l - AT) * 0.08) * dim : 0, k = smooth(t * 2.4 - (0.8 * l) / N), q = put(P, u, P.low), c = C.lit(l / (N - 1), on), len = long * lerp(0.4, 1, k);
    if (k <= 0.004 && !early(s)) continue;
    f.of("run", () => f.layer(q.x + (P.wide ? deep / 2 - 1 : 0), q.y + (P.wide ? 0 : deep / 2 - 1), P.wide ? deep : len, P.wide ? len : deep, c, { line: 2.4, right: P.wide, a: a * k * (late ? 1 : dim), id: `second${l}` }));
    block(f, P, u, P.low, wide(l) + 0.7, P.thin, c, { a: a * k * (late ? 1 : dim) });
  }
  const r = ringAt(P, AT), k = smooth(t * 3 - 1.4) * dim;
  block(f, P, r - P.gap / 4, P.low, P.gap / 2 + 0.7, P.thin, C.lit(AT / (N - 1), 0), { a: a * k }); block(f, P, r + P.gap / 4, P.low, P.gap / 2 + 0.7, P.thin, C.lit((AT + 1) / (N - 1), k), { a });
  flowTo(f, P, [r, P.top + P.ring], [r, P.low - P.ring * 0.6], C.ramp(AT / (N - 1)), { w: P.thin, a: a * dim, across: true });
  const p = put(P, r, P.low); f.cell(p.x, p.y, P.ring * 1.5, P.ring * 1.5, C.ramp(AT / (N - 1)), { r: P.ring, a: a * k });
  flowTo(f, P, [P.end - 15, P.low], [P.end, P.low], C.ramp(1), { w: P.thin, a: a * k });
}
