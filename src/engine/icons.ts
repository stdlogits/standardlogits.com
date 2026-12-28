// The little pictures in the glasses: each way of looking inside, as small as it goes. They are made of the same light as
// the river they stand in: every piece has the colour the river has at its place, so the colours run on through a picture
// from left to right; what is merely there is the same light, faint. One stroke, round at its ends; arrows as open as the
// site's own chevrons. What somebody does to the model is in slate, as on every page: the push, and the piece
// copied in. Everything is measured in shares of the glass's radius r, from its middle.

import { blend, type RGB } from "./colour";
import type { Frame } from "./frame";
import { arrow } from "./kit";
import { clamp, fitting, lerp } from "./maths";
import type { Play } from "./play";

/** The river's colour u radii to the right of the glass's middle. */
export type Light = (u: number) => RGB;
export type IconDraw = (f: Frame, s: Play, x: number, y: number, r: number, c: Light, a: number, close: number) => void;
/** That colour, for a glass that stands at depth v. */
export const light = (s: Play, v: number): Light => (u) => s.C.ramp(clamp(v + u * 0.26));
/** How thick a stroke is in a glass of radius r. */
const pen = (r: number) => Math.max(2, r * 0.044);
/** A stroke whose round ends have their middles at its two points, so that strokes that share a point join round. */
function line(f: Frame, x0: number, y0: number, x1: number, y1: number, c: RGB, w: number, a = 1) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = ((x1 - x0) / L) * (w / 2), uy = ((y1 - y0) / L) * (w / 2);
  f.string(x0 - ux, y0 - uy, x1 + ux, y1 + uy, c, { w, a, silk: false });
}
/** The same along a curve. */
function bend(f: Frame, [x0, y0, ax, ay, bx, by, x1, y1]: readonly number[], c: RGB, w: number, a = 1) {
  const p = Math.hypot(ax - x0, ay - y0) || 1, q = Math.hypot(x1 - bx, y1 - by) || 1, h = w / 2;
  f.curve(x0 - ((ax - x0) / p) * h, y0 - ((ay - y0) / p) * h, ax, ay, bx, by, x1 + ((x1 - bx) / q) * h, y1 + ((y1 - by) / q) * h, c, { w, a, silk: false });
}
const chip = (f: Frame, key: string, t: string, x: number, y: number, size: number, c: RGB, a: number) => { f.box(x, y, size * (t.length * 0.52 + 1.15), size * 1.95, size * 0.5, c, a); f.word(key, t, x, y, { size, weight: 600, tone: "paper", a }); };

const HEX = [-2, -1, 0, 1, 2].flatMap((q) => [-2, -1, 0, 1, 2].filter((p) => Math.abs(p + q) <= 2).map((p) => [p + q / 2, q * 0.866, (p === 1 && q === -1) || (p === -1 && q === 1)] as const));
/** Many features, two of them on. */
export const features: IconDraw = (f, s, x, y, r, c, a) => { for (const [u, v, on] of HEX) f.neuron(x + u * r * 0.27, y + v * r * 0.27, r * (on ? 0.23 : 0.135), on ? c(u * 0.3) : blend(s.C.paper, c(u * 0.3), 0.24), a); };
/** A line that tells two kinds apart. */
export const probe: IconDraw = (f, s, x, y, r, c, a) => {
  for (const [u, v] of [[-0.41, -0.26], [-0.25, 0.06], [-0.46, 0.27]]) f.neuron(x + u * r, y + v * r, r * 0.19, c(u), a);
  for (const [u, v] of [[0.42, -0.28], [0.22, -0.02], [0.45, 0.22]]) f.neuron(x + u * r, y + v * r, r * 0.19, blend(s.C.paper, c(u), 0.28), a);
  line(f, x + r * 0.1, y + r * 0.47, x - r * 0.1, y - r * 0.47, s.C.ink, pen(r), a);
};
/** The answer, read early. */
export const reading: IconDraw = (f, s, x, y, r, c, a) => chip(f, "ic-night", "night", x, y, fitting([s.word, s.big, s.small, Math.max(12, r * 0.3)], (q) => q <= r * 0.32), c(0), a);
/** The way it was going, and the way it is pushed. */
export const push: IconDraw = (f, s, x, y, r, c, a) => {
  const w = pen(r), X = x - r * 0.42, Y = y + r * 0.27;
  arrow(f, X, Y, x + r * 0.48, Y, c(0.3), { w, a, head: r * 0.17 });
  arrow(f, X, Y, x + r * 0.27, y - r * 0.4, s.C.ink, { w: w * 1.15, a, head: r * 0.19 });
  f.neuron(X, Y, r * 0.2, c(0.3), a);
};
/** One piece of a run, copied into another. */
export const copy: IconDraw = (f, s, x, y, r, c, a) => {
  const q = r * 0.235, g = r * 0.31;
  for (const k of [-1, 1]) for (const j of [-1, 0, 1]) f.box(x + k * r * 0.39, y + j * g, q, q, q * 0.26, j ? blend(s.C.paper, c(k * 0.39), 0.5) : s.C.ink, a);
  arrow(f, x - r * 0.15, y, x + r * 0.15, y, s.C.ink, { w: pen(r), a, head: r * 0.125 });
};
/** Small, four parts and what joins them; close up, from the word it reads to the word it says. */
export const circuit: IconDraw = (f, s, x, y, r, c, a, close) => {
  const u = lerp(-0.45, -0.1, close), v = lerp(0.3, 0.23, close), m = lerp(0.01, 0.17, close), end = 0.46, w = pen(r) * lerp(1, 0.8, close), d = r * lerp(0.23, 0.14, close), size = fitting([s.big, s.small], (q) => q <= r * 0.13), wire = (p: number) => blend(s.C.paper, c(p), 0.6);
  const join = (x0: number, y0: number, x1: number, y1: number, k = 1) => f.curve(x + x0 * r, y + y0 * r, x + ((x0 + x1) / 2) * r, y + y0 * r, x + ((x0 + x1) / 2) * r, y + y1 * r, x + x1 * r, y + y1 * r, wire(x0), { w, a: a * k, to: wire(x1), silk: false });
  for (const k of [-1, 1]) { join(u, k * v, m, 0); if (close > 0.02) join(-0.5 + (size / r) * 1.33, 0, u, k * v, close); }
  join(m, 0, end - (close * size * 1.3) / r, 0);
  for (const [p, q] of [[u, -v], [u, v], [m, 0]]) f.neuron(x + p * r, y + q * r, d, c(p), a);
  if (close < 0.98) f.neuron(x + end * r, y, d, c(end), a * (1 - close));
  if (close > 0.02) { chip(f, "ic-from", "day", x - 0.5 * r, y, size, c(-1.6), a * close); chip(f, "ic-to", "night", x + 0.52 * r, y, size, c(1.6), a * close); }
};
/** Lines of writing, one of them marked. */
export const lines: IconDraw = (f, s, x, y, r, c, a) => { [0.96, 0.64, 0.8].forEach((l, i) => line(f, x - 0.48 * r, y + (i - 1) * 0.29 * r, x + (l - 0.48) * r, y + (i - 1) * 0.29 * r, i === 1 ? c(0) : blend(s.C.paper, c(0), 0.24), r * 0.105, a)); };
/** Something measured all along, and the moment it goes over the line. */
export const watch: IconDraw = (f, s, x, y, r, c, a) => {
  const w = pen(r), run = [[-0.56, 0.28, -0.42, 0.28, -0.4, 0.14, -0.27, 0.14], [-0.27, 0.14, -0.1, 0.14, -0.12, -0.36, 0.05, -0.36], [0.05, -0.36, 0.24, -0.36, 0.2, 0.26, 0.56, 0.2]];
  line(f, x - 0.56 * r, y - 0.08 * r, x + 0.56 * r, y - 0.08 * r, blend(s.C.paper, c(0), 0.28), w, a);
  for (const p of run) bend(f, p.map((v, i) => (i % 2 ? y : x) + v * r), c(p[0]), w * 1.1, a);
  f.neuron(x + 0.05 * r, y - 0.36 * r, r * 0.22, c(0.05), a);
};
/** A test paper. */
export const test: IconDraw = (f, s, x, y, r, c, a) => {
  const w = pen(r);
  f.under(() => f.box(x, y, r * 0.8, r * 0.98, r * 0.13, blend(s.C.paper, c(0), 0.24), a));
  [-0.25, 0, 0.25].forEach((v, i) => {
    const X = x - r * 0.2, Y = y + v * r;
    line(f, x + r * 0.01, Y, x + r * 0.25, Y, blend(s.C.paper, c(0.2), 0.62), w * 0.85, a);
    if (i < 2) { line(f, X - r * 0.065, Y + r * 0.005, X - r * 0.015, Y + r * 0.055, c(-0.2), w, a); line(f, X - r * 0.015, Y + r * 0.055, X + r * 0.075, Y - r * 0.055, c(-0.2), w, a); }
    else f.neuron(X, Y, w * 1.3, blend(s.C.paper, c(-0.2), 0.62), a);
  });
};
/** A vector, number under number, some of them large. */
export const vector: IconDraw = (f, s, x, y, r, c, a) => { [0.3, 1, 0.45, 0.2, 0.85, 0.35, 0.65].forEach((v, i) => f.box(x, y + (i - 3) * 0.155 * r, r * 0.62, r * 0.118, r * 0.035, blend(s.C.paper, c((i - 3) * 0.1), 0.2 + 0.8 * v), a)); };
/** What goes on inside, put into words. */
export const told: IconDraw = (f, s, x, y, r, c, a) => {
  const says = blend(s.C.paper, c(0), 0.28);
  f.cell(x - r * 0.26, y + r * 0.37, r * 0.26, r * 0.3, says, { tri: -1, rot: 0.42, r: r * 0.035, a });
  f.box(x, y - r * 0.05, r * 1.04, r * 0.72, r * 0.22, says, a); f.neuron(x, y - r * 0.05, r * 0.27, c(0), a);
};
