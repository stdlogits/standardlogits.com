import { circuit, copy, features, light, probe, push, reading, type IconDraw } from "../../engine/icons";
import { blend } from "../../engine/colour";
import { glass, label } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { riverY, spots } from "./plan";

/** What stands in each glass: the tool's own picture, as small as it goes. */
const TOOLS: { to: string; name: string; note: string; draw: IconDraw }[] = [
  { to: "neuron", name: "Neurons", note: "The model’s own units. Each fires on certain words or concepts.", draw: features },
  { to: "probe", name: "Probe", note: "A linear classifier on activations. It can test whether a sentence is represented as true.", draw: probe },
  { to: "logit-lens", name: "Logit lens", note: "Decodes the next token as if the model stopped at this layer.", draw: reading },
  { to: "steering-vector", name: "Steering vector", note: "Adds a direction to the activations to change the output.", draw: push },
  { to: "activation-patching", name: "Activation patching", note: "Copies activations from one run into another to test their effect.", draw: copy },
  { to: "circuit", name: "Circuit", note: "The neurons that produce an output and the connections between them.", draw: circuit },
];

export default {
  sky: "river",
  secs: [0, 1, 1, 1],
  draw(f, s) {
    const at = spots(s.w, s.h, s.wide, s.step, s.small), row = spots(s.w, s.h, s.wide, 0, s.small)[0].r, up = smooth((s.here - 0.42) / 0.5), name = s.to("name", s.step && s.wide ? s.big : s.small, 0.9);
    // Those that leave do so first.
    const st = s.state; if (st.was !== s.step) { st.since = st.was === undefined ? -9 : s.t; st.was = s.step; }
    const wait = !s.still && s.t - st.since < 0.2, seen = (st.seen ??= []) as number[];
    TOOLS.forEach((o, i) => {
      const go = at[i], near = s.at(o.to), on = seen[i] = s.to(`on${i}`, wait && seen[i] < 0.5 ? 0 : go.on, go.on ? 0.5 : 0.26), x = s.to(`x${i}`, go.x, 0.95), y = s.wide && go.on ? s.to(`y${i}`, 0, 0.95) + clamp(riverY(x, s.w, s.h), go.r + 4, s.h - go.r - s.small * 2.2) : s.to(`y${i}`, 0, 0.95) + go.y, size = s.to(`r${i}`, go.r, 0.95), r = size * (1 + 0.045 * near);
      if (on < 0.01) return;
      const v = s.wide ? clamp(x / s.w) : clamp(y / s.h), c = light(s, v), close = smooth((size / row - 1.5) / 0.9);
      glass(f, s, o.to, x, y, r, { on: up * on, clear: 0.76, a: on, edge: s.C.ramp(v) });
      f.of(o.to, () => o.draw(f, s, x, y, r, c, on, close));
      // Where the river is short every other name stands over its glass.
      const over = s.wide && s.w < 900 && i % 2 ? s.to(`over${i}`, s.step ? 0 : 1, 0.6) : 0;
      label(f, `l-${o.to}`, o.name, x, y + lerp(size + name * 1.3, -size - name * 1.1, over), s, { a: on * smooth(Math.abs(2 * over - 1) * 2 - 0.7), near: 1, glass: !s.wide, size: name }); // no name goes through its glass
      if (go.on) f.part({ id: o.to, x, y: y + s.small * 0.7, w: 2 * r, h: 2 * r + s.small * 1.4, round: r, name: o.name, note: o.note, to: o.to });
    });
  },
} satisfies Scene;
