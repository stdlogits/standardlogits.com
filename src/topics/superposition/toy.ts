// The toy model of Elhage et al. 2022: five features squeezed into two numbers and got back, x̂ = ReLU(WᵀW x + b).
// A feature is there with a chance `rate`, and then as strongly as a number from 0 to 1 says; the first count a little more
// than the last (0.9 to the power of i). Trained with Adam.

export const N = 5;
/** Its 15 numbers: across for each feature, up and down for each, and the five of b. */
export type Weights = Float64Array;

export class Training {
  readonly w: Weights; readonly rate: number; readonly random: () => number; readonly length: number; readonly speed: number; readonly batch: number;
  steps = 0;
  private m = new Float64Array(15); private v = new Float64Array(15); private x = new Float64Array(N); private g = new Float64Array(15);
  constructor(w: ArrayLike<number>, rate: number, random: () => number, length = 4000, speed = 3e-3, batch = 512) { this.w = Float64Array.from(w); this.rate = rate; this.random = random; this.length = length; this.speed = speed; this.batch = batch; }
  /** The loss on `batch` examples, with its slope in `g`. */
  private look(batch: number) {
    const { w, x, g, random, rate } = this; let loss = 0;
    g.fill(0);
    for (let k = 0; k < batch; k += 1) {
      let a = 0, c = 0, ga = 0, gc = 0;
      for (let i = 0; i < N; i += 1) { const v = random() < rate ? random() : 0; x[i] = v; a += w[i] * v; c += w[N + i] * v; }
      for (let i = 0; i < N; i += 1) {
        const y = w[i] * a + w[N + i] * c + w[10 + i], d = Math.max(y, 0) - x[i], weigh = 0.9 ** i;
        loss += weigh * d * d;
        if (y > 0) { const q = 2 * weigh * d; g[10 + i] += q; g[i] += q * a; g[N + i] += q * c; ga += q * w[i]; gc += q * w[N + i]; }
      }
      for (let i = 0; i < N; i += 1) { g[i] += ga * x[i]; g[N + i] += gc * x[i]; }
    }
    const share = 1 / (batch * N);
    for (let j = 0; j < 15; j += 1) g[j] *= share;
    return loss * share;
  }
  get done() { return this.steps >= this.length; }
  step() {
    this.look(this.batch); this.steps += 1;
    const { w, m, v, g, steps } = this, rate = this.speed * (0.5 + 0.5 * Math.cos((Math.PI * steps) / this.length)), a = 1 - 0.9 ** steps, b = 1 - 0.999 ** steps;
    for (let j = 0; j < 15; j += 1) { m[j] = 0.9 * m[j] + 0.1 * g[j]; v[j] = 0.999 * v[j] + 0.001 * g[j] * g[j]; w[j] -= (rate * (m[j] / a)) / (Math.sqrt(v[j] / b) + 1e-8); }
  }
  loss(batch = 200000) { return this.look(batch); }
}
/** What the model gives back for x. */
export function back(w: ArrayLike<number>, x: ArrayLike<number>) {
  let a = 0, c = 0;
  for (let i = 0; i < N; i += 1) { a += w[i] * x[i]; c += w[N + i] * x[i]; }
  return Array.from({ length: N }, (_, i) => Math.max(0, w[i] * a + w[N + i] * c + w[10 + i]));
}
/** Where training starts: small numbers at random. */
export function start(random: () => number, size = 0.4) {
  return Float64Array.from({ length: 15 }, (_, i) => (i < 10 ? Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) * size : 0));
}
