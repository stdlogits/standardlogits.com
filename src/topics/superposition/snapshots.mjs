// Trains the toy model of toy.ts and writes data.json:  node src/topics/superposition/snapshots.mjs
//
// One model for each rate at which a feature is on. It starts with features that are always on (6,000 steps, the best of six
// seeds) and with that model trained on features that are on 1 time in 20 (5,000 steps, batches of 1,024). The others go on from
// their neighbour above or below, whichever does better (6,000 steps, batches of 1,024), so that the arrows move little from one
// to the next. `best` in what this prints is the lowest loss of eight models trained at that rate from random starts, `loss` that
// of the one that is kept.
// Turning all five arrows together changes nothing for the model, so every model is turned until its first arrow points up.
import { writeFileSync } from "node:fs";
import { N, start, Training } from "./toy.ts";

const RATES = [1, 3 / 4, 1 / 2, 1 / 3, 1 / 5, 1 / 7, 1 / 10, 1 / 20, 1 / 50], RARE = 7;
const mulberry = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const run = (w, rate, seed, length, batch) => { const t = new Training(w, rate, mulberry(seed), length, 3e-3, batch); while (!t.done) t.step(); return t.w; };
const loss = (w, rate) => new Training(w, rate, mulberry(999)).loss();
const upright = (w) => {
  let a = -Math.PI / 2 - Math.atan2(w[N], w[0]), o = Float64Array.from(w);
  for (let i = 0; i < N; i += 1) { o[i] = Math.cos(a) * w[i] - Math.sin(a) * w[N + i]; o[N + i] = Math.sin(a) * w[i] + Math.cos(a) * w[N + i]; }
  if (o[1] < 0) for (let i = 0; i < N; i += 1) o[i] = -o[i]; // and its second to the right
  return o;
};
const said = (w) => Array.from({ length: N }, (_, i) => `${Math.hypot(w[i], w[N + i]).toFixed(2)} at ${((Math.atan2(w[N + i], w[i]) * 180) / Math.PI).toFixed(0)}°`).join(", ");

const dense = upright([1, 2, 3, 4, 5, 6].map((s) => run(start(mulberry(s)), 1, s + 100, 6000, 512)).sort((a, b) => loss(a, 1) - loss(b, 1))[0]);
const levels = []; levels[RARE] = upright(run(dense, RATES[RARE], 3, 5000, 1024));
for (const [i, by] of [[8, 7], [6, 7], [5, 6], [4, 5], [3, 4], [2, 3], [1, 2]]) levels[i] = upright(run(levels[by], RATES[i], 20 + i, 6000, 1024));
levels[0] = dense;
for (let i = 1; i < RATES.length - 1; i += 1) if (i !== RARE) for (const by of [i - 1, i + 1]) { const w = upright(run(levels[by], RATES[i], 40 + i, 6000, 1024)); if (loss(w, RATES[i]) < loss(levels[i], RATES[i]) * 0.99) levels[i] = w; }
RATES.forEach((rate, i) => { const best = Math.min(...[1, 2, 3, 4, 5, 6, 7, 8].map((s) => loss(run(start(mulberry(s)), rate, s + 100, 4000, 512), rate))); console.log(rate.toFixed(3), "loss", loss(levels[i], rate).toFixed(5), "best", best.toFixed(5), said(levels[i]), "b", [...levels[i].slice(2 * N)].map((v) => v.toFixed(2)).join(" ")); });
const round = (w) => [...w].map((v) => Math.round(v * 1000) / 1000 + 0);
writeFileSync(new URL("./data.json", import.meta.url), JSON.stringify({ rates: RATES.map((v) => Math.round(v * 1e4) / 1e4), levels: levels.map(round) }));
