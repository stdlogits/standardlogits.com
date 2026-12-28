// The aurora's shape: three curtains, one for each kind of neuron, hung in an arch around whoever stands under it. In the
// middle of the screen they are far away and high; toward the edges they come nearer and hang down to the ground. Along a
// curtain the model goes from its first layer (left) to its last (right). The canvas works it out in GLSL, the page (which
// names what is under the lens) in TypeScript, so both are written here, side by side.
//
// It opens in the model's own colours, violet for its first layer to cyan for its last. Then the colours begin to wander along
// the curtains in slow waves, as an aurora's do. Only here: wherever the lights stand in a picture, a colour is a layer.

import { drapeGLSL } from "./drape";
import { TAU } from "./maths";

/** The aurora's own time when a page opens: it hangs well there. */
export const DAWN = 40;

const CURTAINS = [
  { wide: 1.06, rise: 0.145, drop: 1.62, long: 0.52 },
  { wide: 1.02, rise: 0.25, drop: 1.46, long: 0.49 },
  { wide: 0.98, rise: 0.4, drop: 1.28, long: 0.46 },
];
const list = (k: keyof (typeof CURTAINS)[number]) => `float[3](${CURTAINS.map((c) => c[k].toFixed(3)).join(",")})`;

export const CURTAIN_GLSL = `
const float TAU = 6.283185307;
const float WIDE[3] = ${list("wide")}; const float RISE[3] = ${list("rise")}; const float DROP[3] = ${list("drop")}; const float LONG[3] = ${list("long")};
uniform vec4 sky;   // the middle, the horizon, the scale across, the scale up
uniform vec3 stand; // how far the curtains are drawn aside, how near one has come, how far away the zenith is
uniform float lean; // where one looks from: what is near moves more than what is far
${drapeGLSL("drape", "pull")}
// Light runs along a curtain in slow waves.
float surge(float u, float q, float t) { float s = 0.5 + 0.5 * sin(TAU * 1.15 * u - t * 0.46 + 1.5 * sin(TAU * 0.6 * u + t * 0.13 + q) + 2.1 * q); return 0.68 + 1.0 * s * s * s; }
// Which of the sky's colours a place along a curtain has, 0 to 1.
float tint(float u, float q, float t) { float s = t - ${DAWN.toFixed(1)}; return clamp(u + (1.0 - exp(-max(s, 0.0) / 7.0)) * (0.28 * sin(TAU * 0.22 * u - s * 0.25 + 0.6 * q) + 0.14 * sin(TAU * 1.45 * u + s * 0.17 + 2.0 * q)), 0.0, 1.0); }
float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash1(i), hash1(i + 1.0), f); }
// Its rays, broad ones and fine ones, on the average as bright as 1. The glow and the lights in it have the same.
float rays(float u, float q, float t) { float r = noise(u * 54.0 + q * 19.0 + t * 0.10) * 0.5 + noise(u * 150.0 - q * 7.0 - t * 0.17) * 0.32 + noise(u * 380.0 + q * 3.0 + t * 0.23) * 0.18 + (noise(u * 1100.0 - q * 13.0 - t * 0.31) - 0.5) * 0.3 * smoothstep(0.35, 0.8, abs(2.0 * u - 1.0)); return 0.3 + 2.6 * r * r; }
// A curtain is not a sheet of paper: o (-1 to 1) goes from its front to its back.
vec3 thick(vec3 s, float u, float o, float q) { float m = abs(2.0 * u - 1.0), near = 0.75 + 0.75 * m * m; return s + vec3(o * 0.017, 0.016 * sin(o * 4.1 + q + u * 9.0), 0.0) * near; }
vec3 hang(int k, float u, float t) { // across, the hem's height, how far the rays go toward the zenith
  float q = float(k), s = 2.0 * u - 1.0, m = abs(s), near = 0.75 + 0.75 * m * m;
  float a = TAU * (1.3 * u + 0.17 * q) + t * 0.11, b = TAU * (3.1 * u + 0.37 * q) - t * 0.17, c = TAU * (6.7 * u + 0.61 * q) + t * 0.23;
  float x = s * WIDE[k] * (1.0 + 1.05 * m * m * m * m) + near * (0.08 * sin(a) + 0.068 * sin(b) + 0.024 * sin(c)) + sign(s) * stand.x * smoothstep(0.0, 0.5, m) + pull(u) * near * (1.0 - 0.2 * q) + lean * (0.6 - 0.5 * q);
  float y = RISE[k] - DROP[k] * pow(m, 3.0) * (1.0 + 0.9 * m * m * m * m) + near * (0.05 * sin(TAU * (1.4 * u + 0.4 * q) + t * 0.14) + 0.03 * sin(b + 1.0));
  float l = LONG[k] * (0.82 + 0.62 * m * m) * (0.86 + 0.14 * sin(TAU * (2.1 * u + 0.2 * q) + t * 0.21));
  return vec3(x, y, l);
}
vec2 seen(vec3 s, float v) {
  vec2 hem = vec2(s.x * sky.z, -s.y * sky.w), top = vec2(0.0, -stand.z * sky.w);
  return sky.xy + mix(hem, top, v * s.z) * stand.y;
}
`;

export interface View { x: number; y: number; across: number; up: number; aside: number; near: number; zenith: number; lean: number; drape: { out: Float32Array; at(u: number): number } }
export function hang(k: number, u: number, v: number, t: number, sky: View): [number, number] {
  const C = CURTAINS[k], s = 2 * u - 1, m = Math.abs(s), near = 0.75 + 0.75 * m * m;
  const a = TAU * (1.3 * u + 0.17 * k) + t * 0.11, b = TAU * (3.1 * u + 0.37 * k) - t * 0.17, c = TAU * (6.7 * u + 0.61 * k) + t * 0.23, w = Math.min(1, m / 0.5);
  const x = s * C.wide * (1 + 1.05 * m ** 4) + near * (0.08 * Math.sin(a) + 0.068 * Math.sin(b) + 0.024 * Math.sin(c)) + Math.sign(s) * sky.aside * w * w * (3 - 2 * w) + sky.drape.at(u) * near * (1 - 0.2 * k) + sky.lean * (0.6 - 0.5 * k);
  const y = C.rise - C.drop * m ** 3 * (1 + 0.9 * m ** 4) + near * (0.05 * Math.sin(TAU * (1.4 * u + 0.4 * k) + t * 0.14) + 0.03 * Math.sin(b + 1));
  const l = C.long * (0.82 + 0.62 * m * m) * (0.86 + 0.14 * Math.sin(TAU * (2.1 * u + 0.2 * k) + t * 0.21)) * v;
  return [sky.x + x * sky.across * (1 - l) * sky.near, sky.y + (-y * sky.up * (1 - l) - sky.zenith * sky.up * l) * sky.near];
}
