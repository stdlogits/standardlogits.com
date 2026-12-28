import type { Frame } from "../../engine/frame";
import { glass, label } from "../../engine/kit";
import { bump, clamp, fitting, flow, hash, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { kindsPlan, MANY, type Kind } from "./plan";

/** One neuron of each kind, all three at work in the sentence of this site: L18 n5425, L15 ov1230 and L17 qk1601. The third shape
 *  holds two kinds: a K neuron (above) and a Q neuron (below) share each of its places. */
export const KINDS = [
  { to: "neuron", name: "MLP neurons", note: "Each acts on one token and adds its output vector with a positive or negative sign.", says: "night", depth: 18 / 23 },
  { to: "ov-neuron", name: "OV neurons", note: "Gated value channels of attention. They move information from earlier tokens to the current one.", says: "opposite", depth: 15 / 23 },
  { to: "k-and-q-neurons", name: "K and Q neurons", note: "A K neuron fires at the earlier token and a Q neuron at the token that reads from it.", says: "animals", depth: 17 / 23 },
];
/** The last shape is two triangles: a gap between the K neurons and the Q neurons. */
export const part = (f: Frame, s: Play, at: Kind, a = 1) => f.box(at.x, at.y, at.d * 1.015, clamp(at.d * 0.035, 3, 12), 0, s.C.paper, a);
/** The glass over a shape, and the neuron it finds there with the word it is about. */
export function find(f: Frame, s: Play, id: string, k: number, at: Kind, r: number, on: number) {
  if (k === 2) part(f, s, at, smooth(on * 2));
  if (on < 0.01) return;
  const o = KINDS[k], C = s.C, c = C.ramp(o.depth), up = smooth((on - 0.35) / 0.65), d = r * 0.46 * up, y = at.y - (r < 62 ? 0 : r * 0.17);
  const small = r < 62;
  glass(f, s, id, at.x, at.y, r * lerp(0.7, 1, on), { on: on * s.here, clear: 0.74, a: on, rim: 0.42 });
  if (k === 0) f.neuron(at.x, y, d, c, up); else if (k === 1) f.channel(at.x, y, d * 0.92, c, up); else {
    const size = s.small, high = d * 1.14;
    f.diamond(at.x, y, high, c, c, up);
    if (high > size * 4.4) for (const [t, v] of [["K", -1], ["Q", 1]] as const) f.word(`${id}${t}`, t, at.x, y + v * high * 0.2, { size, weight: 700, tone: "paper", a: up });
  }
  if (!small) f.word(`${id}w`, o.says, at.x, at.y + r * 0.34, { size: fitting([s.word, s.big, s.small], (q) => measure(o.says, q, 600, true) < r * 1.02), weight: 600, tone: "ink", a: up, display: true });
}

export default {
  sky: (step) => (step >= 1 && step <= 3 ? `kinds-${step - 1}` : step === 5 ? "kinds-0" : "kinds"),
  secs: [0, 1.6, 1.6, 1.6, 1.6, 2.2],
  draw(f, s) {
    const plan = (only: number) => kindsPlan(s.w, s.h, s.wide, s.small, only), all = plan(-1), steps = [all, plan(0), plan(1), plan(2), all, plan(0)], end = s.p(5), spread = s.e(5);
    // The gap closes while the lights are on their way.
    const calm = (s.still ? 1 : smooth(lin(s.t, 0.9, 1.6))) * (1 - Math.max(...[1, 2, 3, 4, 5].map((j) => smooth(bump(s.p(j)) * 3))));
    KINDS.forEach((o, k) => {
      let at = all[k];
      for (let j = 1; j <= 5; j += 1) { const b = steps[j][k], e = s.e(j); at = { x: lerp(at.x, b.x, e), y: lerp(at.y, b.y, e), d: lerp(at.d, b.d, e) }; }
      const seen = (j: number) => smooth((s.p(j) - 0.55) / 0.42), mine = s.e(k + 1) * (1 - s.e(k + 2)), aside = clamp(s.e(1) * (1 - s.e(4)) - mine + (k ? spread : 0)), near = s.at(o.to);
      if (k === 2 && calm > 0) part(f, s, at, calm);
      // Its glass while it is the one that is looked at, and at the end one on each.
      find(f, s, `g${k}`, k, at, at.d * [0.36, 0.42, 0.3][k], seen(k + 1) * (1 - smooth(s.p(k + 2) / 0.22)));
      find(f, s, `h${k}`, k, all[k], Math.min(all[k].d * [0.36, 0.42, 0.3][k], s.h * 0.3), seen(4) * (1 - smooth(end / 0.2)));
      // The names stand on one line while all three are there.
      const foot = at.y + at.d / 2 + s.small * 1.7, line = s.wide ? all[0].y + all[0].d / 2 : k ? all[2].y + all[2].d / 2 : all[0].y + all[0].d / 2, y = lerp(line + s.small * 1.7, foot, clamp(s.e(1) * (1 - s.e(4)) + spread)), a = 1 - smooth(aside * 2.6);
      const own = k ? 1 : 1 - smooth(end * 5);
      label(f, `l${k}`, o.name, at.x, y, s, { strong: true, a: a * own, size: s.big });
      label(f, `n${k}`, k === 2 ? `${thousands(MANY[k])} each` : thousands(MANY[k]), at.x, y + s.big * 1.25, s, { a: a * (1 - mine) * own });
      if (!k && end > 0.7) label(f, "facts", s.wide || measure("200 neurons for one birth year", s.big, 600, true) < s.w - 2 * steps[5][1].d - 20 ? "200 neurons for one birth year" : "200 neurons", at.x, y, s, { strong: true, a: smooth(lin(end, 0.78, 1)), size: s.big });
      f.part({ id: o.to, x: at.x, y: at.y, w: at.d, h: at.d, round: k ? 14 : at.d / 2, ...(s.step === 5 && !k ? { name: "200 neurons for one birth year", note: "Sketch. In Nemotron 3 Ultra single neurons promote various years. Only their sum promotes the right one.", href: "https://transformer-circuits.pub/2026/birthyears/index.html" } : { name: o.name, note: o.note, to: o.to }) });
    });
    // A fact that no single neuron holds: some of the first kind light up all over it, each in the colour of its layer.
    if (end > 0.3) {
      const at = steps[5][0], d = clamp(at.d * 0.03, 5, 14);
      for (let i = 0; i < 200; i += 1) {
        const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 200) * at.d * 0.465, x = Math.cos(a) * q + (hash(i * 5) - 0.5) * d, y = Math.sin(a) * q + (hash(i * 5 + 1) - 0.5) * d, from = 0.44 + 0.24 * (x / at.d + 0.5) + 0.08 * hash(i * 5 + 2), on = flow(lin(end, from, from + 0.2)), size = d * lerp(0.62, 1.1, hash(i * 5 + 3));
        if (on > 0.01) { f.dot(at.x + x, at.y + y, (size + 5) * on, s.C.paper); f.neuron(at.x + x, at.y + y, size * on, s.C.ramp(x / at.d + 0.5)); }
      }
    }
  },
} satisfies Scene;
