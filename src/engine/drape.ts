// What a pointer stirs up. The aurora hangs like a curtain and the sea lies like water, and both answer a hand that moves
// through them with waves that run off to either side and die away. It is one row of points, each pulled by its two
// neighbours: the wave equation of a string, with some drag.

import { clamp } from "./maths";

export const NODES = 96;
const STEP = 1 / 120;

export class Drape {
  /** How far each point has gone from its place, for the shaders: packed in fours. */
  readonly out = new Float32Array(NODES);
  private x = new Float32Array(NODES); private v = new Float32Array(NODES); private left = 0;
  /** Whether anything still moves. */
  live = false;
  private fast: number;
  /** `speed`: how much of the row a wave crosses in a second. `hold`: how hard each point is drawn back to its place. `drag`: how soon it comes to rest. */
  constructor(speed: number, private hold: number, private drag: number) { this.fast = (speed * NODES) ** 2; }
  /** Pulls at a place (0 to 1 along the row), `wide` (a share of the row) to either side. */
  pull(at: number, force: number, wide = 0.04) {
    for (let i = 0; i < NODES; i += 1) { const d = (i / (NODES - 1) - at) / wide; if (Math.abs(d) < 3) this.v[i] += force * Math.exp(-d * d); }
    this.live = true;
  }
  /** Lets go of everything at once. */
  still() { this.x.fill(0); this.v.fill(0); this.out.fill(0); this.live = false; }
  /** `most`: how far a point can go. */
  tick(dt: number, most: number) {
    if (!this.live) return;
    const { x, v, fast, hold, drag } = this;
    let top = 0;
    for (this.left = Math.min(this.left + dt, 0.1); this.left >= STEP; this.left -= STEP) {
      // An open end: the wave runs out of the picture and doesn't come back.
      for (let i = 0; i < NODES; i += 1) { const a = x[Math.max(i - 1, 0)], b = x[Math.min(i + 1, NODES - 1)], end = i < 6 || i > NODES - 7 ? 9 : 0; v[i] += STEP * (fast * (a + b - 2 * x[i]) - hold * x[i] - (drag + end) * v[i]); }
      for (let i = 0; i < NODES; i += 1) x[i] += STEP * v[i];
    }
    for (let i = 0; i < NODES; i += 1) { this.out[i] = most * Math.tanh(x[i] / most); top = Math.max(top, Math.abs(x[i]), Math.abs(v[i]) * 0.2); }
    if (top < most * 0.004) this.still();
  }
  /** How far the row has gone at a place, as the shaders see it. */
  at(u: number) {
    const p = clamp(u) * (NODES - 1), i = Math.min(Math.floor(p), NODES - 2), f = p - i, g = (k: number) => this.out[clamp(k, 0, NODES - 1)];
    return ((1 - f) ** 3 * g(i - 1) + (3 * f ** 3 - 6 * f * f + 4) * g(i) + (-3 * f ** 3 + 3 * f * f + 3 * f + 1) * g(i + 1) + f ** 3 * g(i + 2)) / 6;
  }
}
/** The same in GLSL, smooth in its slope too: the lights stand close where the row is pressed together. The row is the uniform `row`, and the function `fn` reads it. */
export const drapeGLSL = (row: string, fn: string) => `
uniform vec4 ${row}[${NODES / 4}];
float ${row}At(int i) { i = clamp(i, 0, ${NODES - 1}); return ${row}[i >> 2][i & 3]; }
float ${fn}(float u) {
  float p = clamp(u, 0.0, 1.0) * ${NODES - 1}.0; int i = int(min(floor(p), ${NODES - 2}.0)); float f = p - float(i), g = 1.0 - f;
  return (g * g * g * ${row}At(i - 1) + (3.0 * f * f * f - 6.0 * f * f + 4.0) * ${row}At(i) + (-3.0 * f * f * f + 3.0 * f * f + 3.0 * f + 1.0) * ${row}At(i + 1) + f * f * f * ${row}At(i + 2)) / 6.0;
}`;
