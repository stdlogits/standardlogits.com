// A small network, really trained: four words, three neurons, two answers. When the page is loaded it learns from 400
// examples by plain gradient descent, always the same ones, in a few milliseconds; the picture reads what is kept here.

import { clamp, lerp, mulberry } from "../../engine/maths";

export const WORDS = ["owl", "hawk", "bat", "dove"], SEEN = 400;
/** Which answer is right for each word: 0 awake at night, 1 awake by day. */
export const RIGHT = [0, 1, 0, 1];
const EVERY = 4, RATE = 0.07;

/** 18 weights: from word i to neuron j at 3i + j, from neuron j to answer k at 12 + 2j + k. */
export type Weights = number[];

/** What lights up for a word: each neuron, zero at least, and how likely each answer is. */
export function run(w: Weights, word: number) {
  const h = [0, 1, 2].map((j) => Math.max(0, w[3 * word + j])), e = [0, 1].map((k) => Math.exp(h.reduce((a, v, j) => a + v * w[12 + 2 * j + k], 0)));
  return { h, p: e.map((v) => v / (e[0] + e[1])) };
}

const snaps: Weights[] = (() => {
  const r = mulberry(9074), w = Array.from({ length: 18 }, () => (r() * 2 - 1) * 1.2), kept = [[...w]];
  for (let t = 1; t <= SEEN; t += 1) {
    const i = Math.floor(r() * 4), { h, p } = run(w, i), off = p.map((v, k) => v - (RIGHT[i] === k ? 1 : 0));
    const back = [0, 1, 2].map((j) => (w[3 * i + j] > 0 ? off[0] * w[12 + 2 * j] + off[1] * w[13 + 2 * j] : 0));
    for (let j = 0; j < 3; j += 1) { for (let k = 0; k < 2; k += 1) w[12 + 2 * j + k] -= RATE * off[k] * h[j]; w[3 * i + j] -= RATE * back[j]; }
    if (t % EVERY === 0) kept.push([...w]);
  }
  return kept;
})();

/** The weights after so many examples. */
export function after(seen: number): Weights {
  const u = clamp(seen / EVERY, 0, snaps.length - 1), i = Math.min(Math.floor(u), snaps.length - 2);
  return snaps[i].map((v, q) => lerp(v, snaps[i + 1][q], u - i));
}
