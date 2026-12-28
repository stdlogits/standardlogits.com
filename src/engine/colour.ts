// Colour: the site's tokens as numbers the canvas can use. Mixing is in oklch, as Logprob mixes; what comes out is
// sRGB from 0 to 1.

import { clamp, lerp, smooth, TAU } from "./maths";

export type RGB = readonly [number, number, number];
type LCH = readonly [number, number, number];

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function lch(hex: string): LCH {
  const n = parseInt(hex.slice(1), 16);
  const r = toLin(((n >> 16) & 255) / 255), g = toLin(((n >> 8) & 255) / 255), b = toLin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
export function rgb([L, C, h]: LCH): RGB {
  const A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const out = (v: number) => clamp(toSrgb(clamp(v)));
  return [out(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), out(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), out(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
export function mix(a: LCH, b: LCH, u: number): LCH {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const turn = smooth((Math.min(a[1], b[1]) - 0.03) / 0.04);
  let dh = b[2] - a[2];
  if (dh > Math.PI) dh -= TAU; else if (dh < -Math.PI) dh += TAU;
  const L = lerp(a[0], b[0], u), C = lerp(a[1], b[1], u), h = a[2] + dh * u;
  if (turn >= 1) return [L, C, h];
  const A = lerp(lerp(a[1] * Math.cos(a[2]), b[1] * Math.cos(b[2]), u), C * Math.cos(h), turn);
  const B = lerp(lerp(a[1] * Math.sin(a[2]), b[1] * Math.sin(b[2]), u), C * Math.sin(h), turn);
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

interface Tokens { paper: string; wash: string; wash2: string; rest: string; ink: string; ink2: string; ink3: string; deep: string; late: string }
// The values are Logprob's, as Neuron Lens and Drowse have them (site.css takes the same from the package): white paper or
// near-black, cool grays, and one accent, the ramp from violet to teal. (On white the ramp has the package's hues with a
// little more light in them: it fills whole chips and circles here, where Neuron Lens scatters it as lights.) What somebody does to the model or holds up to it
// is in `ink`, the slate of quiet text on white and nearly white in the dark: no color of its own, since every color here
// says how deep in the model a thing is. `rest` is what a unit without a depth is drawn in while it is off: a step past
// wash2, so that it still reads as a thing when small.
const LIGHT: Tokens = { paper: "#ffffff", wash: "#f4f5f7", wash2: "#ebedf1", rest: "#dde1e8", ink: "#464f61", ink2: "#464f61", ink3: "#636b7d", deep: "#6955e2", late: "#0492bb" };
const DARK: Tokens = { paper: "#0b0d12", wash: "#151821", wash2: "#1d212b", rest: "#2d3340", ink: "#dbe1ec", ink2: "#aeb6c6", ink3: "#8a93a6", deep: "#a08bff", late: "#4fd8f5" };

/** The ramp's own hues with more light in them on white, since the aurora is thin there. */
const SKY = { light: ["#7a60f6", "#388bfa", "#12b3de"], dark: ["#9a84ff", "#62abff", "#4fd8f5"] } as const;
/** What is off keeps a breath of its layer's color, as in Neuron Lens; on its way to being on it never passes through gray. */
const BREATH = 0.2;
const STEPS = 64;
/** The same three once the aurora has hung for a while: the violet goes toward orchid and comes back, the cyan toward sea green, each in its own time. `t`: seconds since it opened. */
export function air(dark: number, t: number): [RGB, RGB, RGB] {
  const turn = [0.19 * (1 - Math.cos(t * 0.14)), 0.2 * Math.sin(t * 0.09), -0.23 * (1 - Math.cos(t * 0.11))];
  return turn.map((by, i) => { const [L, c, h] = mix(lch(SKY.light[i]), lch(SKY.dark[i]), dark); return rgb([L, c, h + by]); }) as [RGB, RGB, RGB];
}
/** The colours of one theme, or of a moment between the two while the theme changes. */
export interface Palette {
  dark: number;
  paper: RGB; wash: RGB; wash2: RGB; rest: RGB;
  /** What somebody does to the model or looks at it with: a push, a copied piece, the ring round what is chosen, a lens. */
  ink: RGB; ink2: RGB; ink3: RGB;
  /** Slate: a chip that somebody put in, or one that is wrong (its word is in ink), and a dot that is below zero or false. */
  hand: RGB; no: RGB;
  /** The accent by depth: 0 is the model's first layer, 1 its last. */
  ramp(v: number): RGB;
  /** The aurora's three colours, violet to cyan: the accent, with more light in it on white and more colour in it on black. */
  sky: [RGB, RGB, RGB];
  /** From off to the accent at depth v: how strongly a thing is on. */
  lit(v: number, on: number): RGB;
}
export function palette(dark: number): Palette {
  const at = (k: keyof Tokens) => mix(lch(LIGHT[k]), lch(DARK[k]), dark);
  const flat = (k: keyof Tokens) => rgb(at(k));
  const table = (a: LCH, b: LCH) => Array.from({ length: STEPS + 1 }, (_, i) => rgb(mix(a, b, i / STEPS)));
  const mixed = (k: number): RGB => blend(flat("wash2"), flat("ink"), k);
  const one = table(at("deep"), at("late")), rest = flat("rest");
  const pick = (t: RGB[], v: number) => t[Math.round(clamp(v) * STEPS)];
  const paper = flat("paper"), on = (c: RGB, k: number): RGB => blend(paper, c, lerp(BREATH, 1, clamp(k)));
  return {
    dark, rest, paper, wash: flat("wash"), wash2: flat("wash2"), ink: flat("ink"), ink2: flat("ink2"), ink3: flat("ink3"), hand: mixed(0.17), no: mixed(0.4),
    sky: [0, 1, 2].map((i) => rgb(mix(lch(SKY.light[i]), lch(SKY.dark[i]), dark))) as [RGB, RGB, RGB],
    ramp: (v) => pick(one, v), lit: (v, k) => on(pick(one, v), k),
  };
}
export const blend = (a: RGB, b: RGB, u: number): RGB => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const css = (c: RGB, a = 1) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${a})`;
