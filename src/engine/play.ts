// What a scene is told when it is drawn: how much room it has, how far each of its steps has come, what is pointed at,
// and values that follow what they are told smoothly. Everything a scene draws is worked out from these, so it can be
// turned round at any moment and goes on from exactly what is on the screen.

import type { Palette } from "./colour";
import type { Film, Pane } from "./film";
import type { Frame } from "./frame";
import { flow } from "./maths";

/** Something to turn, pick or type under the picture. What it is set to is in `state[id]`. It is there from step `from` to step `until`. */
export type Control = { until?: number } & (
  | { kind: "slider"; id: string; label: string; min: number; max: number; step: number; value: number; show?: (v: number) => string; from?: number }
  | { kind: "choice"; id: string; label: string; options: { value: string; label: string }[]; value: string; from?: number }
  | { kind: "text"; id: string; label: string; value: string; max: number; from?: number }
  | { kind: "button"; id: string; label: string; from?: number });

export interface Scene {
  /** How long the way to each step takes, in seconds (1.1 unless said). */
  secs?: number[];
  /** Fetches what the scene draws from; it is drawn once this is done. */
  load?: () => Promise<unknown>;
  draw(f: Frame, s: Play): void;
  /** The formation the model's lights stand in behind this picture; without one they are the aurora at the top edge. */
  sky?: string | ((step: number) => string);
  /** The word the model's lights stand at, where the picture is about one word; without it they go through the sentence. */
  word?: number;
  /** Something in the picture keeps moving by itself. */
  live?: boolean;
  controls?: Control[];
  /** The picture itself is dragged, so a swipe over it is not a step. */
  drag?: boolean;
}

interface Spring { x: number; v: number }

export class Play {
  /** The picture's room, in px, and whether it is wider than high. */
  w = 800; h = 400; wide = true;
  /** One "size": 1 on a laptop, less on a phone. */
  k = 1;
  /** The sizes of what is written in a picture, the page's own: `small` is what a part is called and what stands beside it, `big` the reading size, `word` the words the picture is about, `text` running text that the picture is made of. A picture has no others. */
  big = 24; small = 17; word = 24; text = 24;
  /** How much larger than on a phone things may be in a picture that stands upright: 1 on a phone, about 1.5 on a tablet. */
  tall = 1;
  /** Seconds since the scene came up (long past, where less motion was asked for), and since the last frame. */
  t = 0; dt = 0;
  step = 0;
  C!: Palette;
  /** How far this picture has come up, 0 to 1: under 1 on the way from another picture or to the next. What is not drawn into the frame (a glass over the lights) goes by it. */
  here = 1;
  /** The part that is pointed at, or "". */
  near = "";
  /** The pointer over the picture, in the picture's own px. */
  pointer = { x: 0, y: 0, on: false, down: false };
  touch = false;
  /** Less motion was asked for: everything is where it is going. */
  still = false;
  /** The sentence as it is being read: which word, and how far into it (0 to 1). */
  read = { word: 7, u: 1 };
  /** The scene's own: what was picked, typed or turned. */
  state: Record<string, any> = {};
  /** Goes to another step, as Next and Back do: for a press on what that step is about. */
  go: (step: number) => void = () => {};
  /** A picture the lights stand in (film.ts), for the formations "four" and "two": set by the scene as it draws. */
  film: { of: Film; panes: Pane[] } | null = null;
  /** Sets what a control shows, where the picture itself moves on. */
  dial: (id: string, value: number | string) => void = () => {};
  moving = false;
  /** On the home page: it is not in sight. */
  away = true;
  /** It is in the window itself, and not only where the page can be scrolled to before the next frame. */
  sight = true;
  private way: Spring[] = [];
  private springs = new Map<string, Spring>();
  constructor(readonly scene: Scene) { for (const c of scene.controls ?? []) this.state[c.id] = c.kind === "button" ? 0 : c.value; }

  /** How far step k has come: 0 before it, 1 once it is there, even in time in between. */
  p(k: number) { return k <= 0 ? 1 : (this.way[k]?.x ?? 0); }
  /** The same, on the curve. */
  e(k: number) { return flow(this.p(k)); }
  /** Step k is the one being looked at. */
  only(k: number) { return this.e(k) * (1 - this.e(k + 1)); }

  /** A value that follows its target, taking about `secs`; the first time it is there at once. */
  to(name: string, target: number, secs = 0.35) {
    let s = this.springs.get(name);
    if (!s) { s = { x: target, v: 0 }; this.springs.set(name, s); return target; }
    if (this.still) { s.x = target; s.v = 0; return target; }
    const w = 5.2 / secs, d = s.x - target, e = Math.exp(-w * this.dt), c = s.v + w * d;
    s.x = target + (d + c * this.dt) * e; s.v = (s.v - w * c * this.dt) * e;
    if (Math.abs(s.x - target) < 1e-4 * Math.max(1, Math.abs(target)) && Math.abs(s.v) < 1e-3) { s.x = target; s.v = 0; } else this.moving = true;
    return s.x;
  }
  /** Sets a value that `to` follows, without a way. */
  set(name: string, x: number) { this.springs.set(name, { x, v: 0 }); }
  /** 1 while the part is pointed at, on its way otherwise. */
  at(id: string) { return this.to(`near:${id}`, this.near === id ? 1 : 0, 0.24); }

  /** All steps up to k are there. */
  settle(k = this.step) { this.step = k; for (let i = 1; i <= 24; i += 1) this.way[i] = { x: i <= k ? 1 : 0, v: 0 }; }
  tick(dt: number) {
    this.dt = dt; this.t = this.still ? Math.max(this.t, 60) : this.t + dt; this.moving = false;
    for (let i = 1; i <= Math.max(this.step, this.way.length - 1); i += 1) {
      const s = (this.way[i] ??= { x: 0, v: 0 }), goal = i <= this.step ? 1 : 0, secs = this.scene.secs?.[i] ?? 1.1;
      if (s.x === goal) { s.v = 0; continue; }
      if (this.still) { s.x = goal; continue; }
      const want = Math.sign(goal - s.x) / secs;
      s.v += (want - s.v) * (1 - Math.exp(-dt / 0.06)); s.x += s.v * dt;
      if ((goal === 1 && s.x >= 1) || (goal === 0 && s.x <= 0)) { s.x = goal; s.v = 0; }
      this.moving = true;
    }
  }
}
