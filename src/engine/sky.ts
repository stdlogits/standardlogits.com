// The sky: every neuron of Qwen3.5-2B, one light each. As an aurora they hang in three curtains, one for each kind of
// neuron, violet for the model's first layer to cyan for its last; on the way down the home page the same lights stand in
// other formations. How bright one is, is how hard it fired on the sentence the whole site uses.

import type { Palette, RGB } from "./colour";
import { CURTAIN_GLSL, hang, type View } from "./curtain";
import { drapeGLSL } from "./drape";
import { PANES, type Film, type Pane } from "./film";
import { program, type Program } from "./gl";
import { clamp, mulberry } from "./maths";
import { PARTING_GLSL, type Parting } from "./parting";

export const LAYERS = 24, FULL = new Set([3, 7, 11, 15, 19, 23]);
const PER = [6144, 2048, 2048];
export const TOTAL = 24 * 6144 + 24 * 2048 + 18 * 2048;
/** How many formations are kept on the graphics card: all of the home page's. */
export const STOCK = 7;
/** As many glasses as can be open at once. */
export const GLASSES = 8;
/** How many blocks of text the lights thin out behind. */
export const HUSHES = 8;
/** How much higher the canvas is than the window, and how much of that lies above it (site.css, .stage), as shares of the window's height. */
export const OVER = 1.5, ABOVE = 0.22;
/** How far beyond the window, in the same measure, a scrolled page's words and parts are there already: a browser takes a moment to paint new ones. */
export const AHEAD = 0.9;
/** The window heights the aurora's own measures are taken from. */
const DEEP = 1.28;

/** The units that are drawn: all of them, or on a phone one in three (but every one of those that have a picture of their own, OWN). `rank` is a unit's place among those of its layer and kind that are drawn, `count` how many those are. */
const OWN: [kind: number, layer: number][] = [[0, 18], [1, 15], [2, 17]];
export interface Units { n: number; /** Units that are drawn only where every one of them has a place. */ extra: Uint8Array; kind: Uint8Array; layer: Uint8Array; index: Uint16Array; full: Uint32Array; seed: Uint8Array; rank: Uint16Array; count: Uint16Array }
export function units(stride: number): Units {
  const n = Math.ceil(TOTAL / stride) + PER[0] + PER[1] + PER[2], kind = new Uint8Array(n), layer = new Uint8Array(n), index = new Uint16Array(n), full = new Uint32Array(n), seed = new Uint8Array(n * 4), rank = new Uint16Array(n), count = new Uint16Array(n), extra = new Uint8Array(n), rnd = mulberry(20261225);
  let i = 0, all = 0;
  for (let k = 0; k < 3; k += 1) for (let l = 0; l < LAYERS; l += 1) {
    if (k === 2 && FULL.has(l)) continue;
    const start = i;
    for (let q = 0; q < PER[k]; q += 1, all += 1) {
      const r = [rnd(), rnd(), rnd(), rnd()];
      if (all % stride && !OWN.some(([kind, layer]) => k === kind && l === layer)) continue;
      extra[i] = all % stride ? 1 : 0; rank[i] = i - start; kind[i] = k; layer[i] = l; index[i] = q; full[i] = all;
      for (let j = 0; j < 4; j += 1) seed[i * 4 + j] = Math.floor(r[j] * 256);
      i += 1;
    }
    count.fill(i - start, start, i);
  }
  return { n: i, extra, kind, layer, index, full, seed, rank, count };
}
/** Where a unit hangs in its curtain: how far along (its layer), and how high. */
export const along = (layer: number, seed0: number, seed2: number) => (layer + seed0 / 255 + (seed2 / 255 - 0.5) * 0.8) / LAYERS;
export const above = (seed1: number) => (seed1 / 255) ** 1.9;

const HEM_STEPS = 900;
/** The aurora's light, as it comes about: only the curtains' lower edges are drawn, soft lines whose rays are brighter and
    darker, and then every point of them is drawn out toward the zenith (SMEAR_F), where it dies away. So a curtain that is
    seen edge on is brighter by itself, folds are soft, and nothing has an edge that a sheet of light wouldn't have.
    Red: light that stays low; green: that light times how deep in the model it is; blue and alpha: the same for tall rays. */
const HEM_V = `${CURTAIN_GLSL}
uniform vec4 frame; uniform float time, open, wave, line; out float u; out float side; out float bright; flat out int kind;
void main() {
  int k = gl_InstanceID; kind = k; float q = float(k); u = float(gl_VertexID >> 1) / ${HEM_STEPS}.0; side = float(gl_VertexID & 1) * 2.0 - 1.0;
  float e = 0.0008, m = abs(2.0 * u - 1.0), near = 0.75 + 0.75 * m * m; vec2 p = seen(hang(k, u, time), 0.0), t = seen(hang(k, u + e, time), 0.0) - seen(hang(k, u - e, time), 0.0);
  float fast = length(t) / (2.0 * e * sky.z); t /= max(length(t), 1e-4);
  bright = smoothstep(0.0, 0.2, open * 1.2 - m) * mix(1.0, smoothstep(0.12, 0.55, m), min(stand.x * 2.0, 1.0)) * surge(u, q, time) * (1.05 - 0.2 * m * m) * (k == 0 ? 1.3 * clamp(2.8 / (fast + 0.8), 0.75, 1.9) : (k == 1 ? 0.8 : 0.58) * clamp(2.6 / (fast + 1.1), 0.8, 1.35));
  if (wave >= 0.0) { float w = (m - wave * 1.3) / 0.13; bright *= 1.0 + 1.5 * exp(-w * w) * (1.0 - wave); }
  p += vec2(-t.y, t.x) * side * 2.6 * line * near * (1.0 + 0.9 * q);
  vec2 z = (p - frame.xy) / frame.zw; bright *= smoothstep(0.0, 0.04, z.x) * smoothstep(1.0, 0.96, z.x) * smoothstep(1.0, 0.93, z.y);
  gl_Position = vec4(z * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1);
}`;
const HEM_F = `${CURTAIN_GLSL}
in float u; in float side; in float bright; flat in int kind; uniform float time; out vec4 o;
void main() {
  float q = float(kind), tone = tint(u, q, time), ray = rays(u, q, time), tall = noise(u * 31.0 + q * 11.0 + time * 0.05) * 0.65 + noise(u * 83.0 - q * 5.0 - time * 0.08) * 0.35, a = bright * exp(-3.38 * side * side);
  a /= 1.0 + 0.9 * q; float low = a * ray, high = a * (0.12 + 3.2 * tall * tall * tall) * mix(ray, 1.0, 0.35);
  o = vec4(low, low * clamp(tone + 0.04, 0.0, 1.0), high, high * clamp(tone - 0.05, 0.0, 1.0));
}`;
/** First every edge is made soft, but only along its rays: those stay as fine as they are. */
const SOFT_F = `
in vec2 at; uniform sampler2D hem; uniform vec4 frame; uniform vec2 zenith; out vec4 o;
void main() {
  vec2 p = frame.xy + vec2(at.x, 1.0 - at.y) * frame.zw - zenith; vec4 sum = vec4(0.0), all = vec4(0.0);
  for (int i = -4; i <= 4; i += 1) { float k = float(i); vec4 w = exp(-k * k * vec4(0.55, 0.55, 0.11, 0.11)); vec2 q = (p * (1.0 + 0.0046 * k) + zenith - frame.xy) / frame.zw; sum += textureLod(hem, vec2(q.x, 1.0 - q.y), 0.0) * w; all += w; }
  o = sum / all;
}`;
/** One of three passes, each of eight steps: together 512 places along the line that comes down from the zenith through this one. */
const SMEAR = 8, STEP = 0.0017;
const SMEAR_F = `
in vec2 at; uniform sampler2D hem; uniform vec4 frame; uniform vec2 zenith; uniform float grow; uniform vec4 fall; out vec4 o;
void main() {
  vec2 p = frame.xy + vec2(at.x, 1.0 - at.y) * frame.zw - zenith; vec4 sum = vec4(0.0), w = vec4(1.0); float z = 1.0;
  for (int i = 0; i < ${SMEAR}; i += 1) { vec2 q = (p * z + zenith - frame.xy) / frame.zw; sum += textureLod(hem, vec2(q.x, 1.0 - q.y), 0.0) * w; w *= fall; z *= grow; }
  o = sum;
}`;

/** Where a hand has parted it, the light is drawn once more, as a net whose knots have gone from their places: what is drawn apart grows thin, and what is pushed together grows bright. */
const PART_V = `${PARTING_GLSL}
uniform vec4 frame; uniform vec2 net; uniform float time; out vec2 from; out float thick;
vec2 off(vec2 p) { vec4 g = gone(p); return g.xy + g.w * fray(p, time); }
void main() {
  vec2 z = vec2(float(gl_VertexID >> 1), float(gl_InstanceID + (gl_VertexID & 1))) / net, p = frame.xy + z * frame.zw; float e = 5.0 * parted;
  vec4 g = gone(p); vec2 x = (off(p + vec2(e, 0.0)) - off(p - vec2(e, 0.0))) / (2.0 * e), y = (off(p + vec2(0.0, e)) - off(p - vec2(0.0, e))) / (2.0 * e);
  thick = pow(clamp(1.0 / max(abs((1.0 + x.x) * (1.0 + y.y) - x.y * y.x), 1e-3), 0.0, 1.75), 1.3) * (1.0 + 0.2 * g.z);
  from = vec2(z.x, 1.0 - z.y); vec2 q = (p + off(p) - frame.xy) / frame.zw; gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1);
}`;
const PART_F = `
in vec2 from; in float thick; uniform sampler2D glow; out vec4 o;
void main() { o = texture(glow, from) * thick; }`;

const BLUR_F = `
in vec2 at; uniform sampler2D glow; uniform vec2 way; out vec4 o;
void main() {
  vec4 c = texture(glow, at) * 0.1964825501511404;
  c += (texture(glow, at + way * 1.411764705882353) + texture(glow, at - way * 1.411764705882353)) * 0.2969069646728344;
  c += (texture(glow, at + way * 3.2941176470588234) + texture(glow, at - way * 3.2941176470588234)) * 0.09447039785044732;
  c += (texture(glow, at + way * 5.176470588235294) + texture(glow, at - way * 5.176470588235294)) * 0.010381362401148057;
  o = c;
}`;
const FILL_V = `out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0); }`;
/** `over`: with glasses over the light. They bend what is under them. Where there is none, a pixel has nothing to ask them. */
const fill = (over: boolean) => `
in vec2 at; uniform sampler2D glow; uniform sampler2D haze; uniform vec2 size; uniform float top, sunk; uniform vec4 frame; uniform float dark; uniform float power; uniform vec4 lens[${GLASSES}]; uniform vec3 paper; uniform vec3 deep; uniform vec3 mid; uniform vec3 late; uniform vec2 fade; out vec4 o;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }
void main() {
  vec2 p = vec2(at.x, 1.0 - at.y) * size - vec2(0.0, top), seen = p; float ground = 0.0;${over ? `
  for (int i = 0; i < ${GLASSES}; i += 1) {
    vec4 L = lens[i]; vec2 d = p - L.xy; float r = length(d), in_ = L.w > 0.0 ? smoothstep(L.z + 0.75, L.z - 0.75, r) : 0.0;
    if (in_ <= 0.0) continue;
    float s = clamp(r / max(L.z, 1.0), 0.0, 1.0); vec2 bent = L.xy + d * mix(1.0, mix(0.42, 0.86, s * s * s), L.w);
    seen = mix(seen, bent, in_); ground = max(ground, in_ * L.w * mix(0.94, 0.72, s * s));
  }` : ""}
  p.y += sunk; seen.y += sunk; // where that is in the aurora, which lies on the page
  vec2 uv = (seen - frame.xy) / frame.zw; uv.y = 1.0 - uv.y;
  vec4 g = texture(glow, uv), air = texture(haze, uv) * (1.0 - smoothstep(${(0.5 / OVER).toFixed(4)} * size.y, ${(0.92 / OVER).toFixed(4)} * size.y, p.y)); float open_ = power * (1.0 - smoothstep(fade.x, fade.y, p.y));
  float low = g.x * 0.062 + air.x * 0.02, high = g.z * 0.026 + air.z * 0.011, a = (low + high) * open_ * mix(1.3, 1.65, dark); a /= 1.0 + 0.2 * a;
  float depth = clamp((g.y * 0.062 + air.y * 0.02 + g.w * 0.026 + air.w * 0.011) / max(low + high, 1e-5), 0.0, 1.0);
  vec3 c = depth < 0.5 ? mix(deep, mid, depth * 2.0) : mix(mid, late, depth * 2.0 - 1.0); float n = grain(gl_FragCoord.xy) / 160.0;
  if (dark > 0.5) { vec3 x = mix(c, vec3(1.0), 0.55 * smoothstep(0.7, 2.6, a)) * (1.0 - exp(-1.25 * a)); o = vec4(max(x + n * smoothstep(0.0, 0.012, a), 0.0), 0.0); o.a = min(max(o.r, max(o.g, o.b)), 1.0) * 0.35; }
  else { float k = 0.9 * (1.0 - exp(-1.2 * a)); o = vec4(c, 1.0) * clamp(k + n * smoothstep(0.0, 0.012, k), 0.0, 1.0); }
${over ? "  o = o * (1.0 - ground) + vec4(paper, 1.0) * ground;" : ""}
}`;

const POINTS_V = `${CURTAIN_GLSL}${drapeGLSL("pond", "ripple")}${PARTING_GLSL}
uniform vec4 water; // for either formation: how high its surface stands, and how deep the water goes (0: there is none)
uniform vec2 run; uniform float beat; // for either formation: 1 the words run through it layer by layer, 2 it flows, 3 what isn't an MLP neuron flows up to the lens; and how far the word being read has come
uniform vec4 bed; // the river's bed, as riverBed gives it (mechanistic-interpretability/plan.ts): its left edge, its middle line, how wide and how steep it is; a width of 0 is a river that runs straight down
layout(location=0) in vec4 seed; layout(location=1) in vec2 who; layout(location=2) in float levelA; layout(location=3) in float levelB; layout(location=4) in vec4 A; layout(location=5) in vec4 B; layout(location=6) in vec4 prior; layout(location=7) in vec4 pace;
uniform vec2 size, calm; uniform float top, sunk, dpr, time, open, read, go, swirl, sweep, grain, dark, held, was; uniform vec2 mode, slide; uniform vec4 lens[${GLASSES}]; uniform vec2 inner[${GLASSES}]; uniform int glasses; uniform float strength; uniform vec4 hush[${HUSHES}], told; uniform vec2 tell;
uniform highp sampler2DArray film; uniform vec4 pane[${PANES}]; uniform vec3 shot[${PANES}]; uniform vec2 part[${PANES}];
out float depth; out float a; out float lv; out float shade; flat out int kind; out float px; flat out vec3 trace; out vec4 now; out vec4 speed;
uniform float follow, dt; uniform vec2 shift; // whether the lights go after their places with a weight of their own, how long ago the last frame was, and how far the page has gone since
float wander(float x) { return sin(x) * 0.6 + sin(x * 2.31 + 1.3) * 0.4; }
// The lights gather in rays, as an aurora's do: along a curtain they stand close and then far apart, and the rays drift.
float gather(float u, float q) {
  float a = TAU * (31.0 * u + 0.8 * wander(u * 9.0 + q) + q * 0.37) + time * 0.07, b = TAU * (97.0 * u + 1.1 * wander(u * 23.0 - q)) - time * 0.11;
  return u - 0.45 * sin(a) / (TAU * 31.0) - 0.4 * sin(b) / (TAU * 97.0);
}
// On a coarse screen a small light is a square of whole pixels, larger than it is meant to be: it is that much weaker (measured, so that every screen shows the same picture).
float whole(float z) { float q = max(z * dpr, 1.0); return q > 1.4 ? 1.0 : 1.15 * q * q / ((q + 1.0) * (q + 1.0)); }
// In a picture a light is one point of it: x and y are its place there, z its size, and w which pane it belongs to. The noise is each light's own, the same in every pane.
float bell(uint n) { uint a = (n + 1u) * 1664525u + 1013904223u; a = (a ^ (a >> 15)) * 2246822519u; a ^= a >> 13; uint b = a * 3266489917u; b ^= b >> 16; return sqrt(-2.0 * log((float(a >> 8) + 0.5) / 16777216.0)) * cos(TAU * float(b >> 8) / 16777216.0); }
float glow = -1.0, far = -1.0;
vec4 point(vec4 F) {
  int i = int(F.w - 2.5); vec4 R = pane[i]; vec3 S = shot[i]; float f = floor(S.x), z = F.z * sqrt(R.z * R.w * (part[i].y - part[i].x)) * mix(1.3, 1.0, dark); vec2 at = vec2(mix(part[i].x, part[i].y, F.x), F.y);
  float v = mix(textureLod(film, vec3(at, f), 0.0).r, textureLod(film, vec3(at, f + 1.0), 0.0).r, S.x - f);
  v = clamp(0.5 + 0.5 * (sqrt(1.0 - S.y) * (2.0 * v - 1.0) + sqrt(S.y) * bell(uint(gl_VertexID))), 0.0, 1.0);
  vec2 q = abs(at - 0.5) * R.zw - 0.5 * R.zw + 12.0; glow = v; far = sqrt(1.0 - S.y); // rounded as everything of its size is; and its colour says how far it is on the way from noise to a picture
  return vec4(R.xy + at * R.zw, z, S.z * mix(1.25, 1.0, dark) * pow(dark > 0.5 ? v : 1.0 - v, 1.35) * step(length(max(q, 0.0)), 12.0));
}
// The sea never lies quite still, and what a hand stirs up runs along it. Deep down nothing of it is left.
vec2 swell(vec2 p, float line, float deep) {
  float k = exp(-3.2 * max(p.y - line, 0.0) / deep), t = time;
  return vec2(2.6 * cos(p.x * 0.0127 - t * 0.52 + 1.0) * k, (4.4 * sin(p.x * 0.0058 + t * 0.36) + 2.9 * sin(p.x * 0.0127 - t * 0.52 + 1.0) + 1.3 * sin(p.x * 0.031 + t * 0.81) + ripple(p.x / size.x)) * k);
}
// Under water the light falls in slanting rays, wherever the surface above gathers it, and the surface itself glints where its slope is right.
float lit(vec2 p, float line, float deep) {
  float d = max(p.y - line, 0.0), x = p.x - 0.36 * d, t = time, r = sin(x * 0.0117 - t * 0.17) + sin(x * 0.0193 + t * 0.13 + 1.3) + 0.6 * sin(x * 0.041 - t * 0.29);
  float slope = 0.0255 * cos(p.x * 0.0058 + t * 0.36) + 0.0368 * cos(p.x * 0.0127 - t * 0.52 + 1.0) + 0.0403 * cos(p.x * 0.031 + t * 0.81) + (ripple(p.x / size.x + 0.004) - ripple(p.x / size.x - 0.004)) / (0.008 * size.x);
  float face = (slope - 0.2 * (seed.w - 0.5)) / 0.011;
  return (0.84 + 0.62 * smoothstep(0.5, 2.2, r) * smoothstep(0.0, 0.1, d / deep) * exp(-1.6 * d / deep)) * (1.0 + 1.7 * exp(-face * face) * exp(-9.0 * d / deep));
}
// The river flows: each light is carried a little way along its bed, goes out, and comes up again where it began.
float bedAt(float x) { float p = clamp(0.5 + 0.92 * ((x - bed.x) / bed.z - 0.5), 0.006, 0.994); return bed.y - log(p / (1.0 - p)) / 3.18 * bed.w; }
vec4 carried(vec4 F, float way) {
  if (way > 2.5 && kind == 0) return F;
  float q = fract(time / 12.0 + fract(seed.z * 17.0 + seed.x * 5.3)), s = (q - 0.5) * (90.0 + 90.0 * seed.w); vec2 to = vec2(0.0, s);
  if (way > 2.5) to = vec2((q - 1.0) * (70.0 + 110.0 * seed.w), 0.0); // up to the lens, and no further
  else if (bed.z > 0.0) to = vec2(s, bedAt(F.x + s) - bedAt(F.x));
  return vec4(F.xy + to, F.z, F.w * 1.26 * smoothstep(0.0, 0.22, q) * smoothstep(1.0, 0.78, q));
}
// What runs through the model: a front of light that goes from its first layer to its last.
float front(float way, float first) {
  float q = clamp((beat - 0.22 - 0.5 * first) / 0.28, 0.0, 1.0); return sin(3.14159 * q);
}
vec4 place(vec4 F, float m, float level) {
  if (m < 0.5 && F.w > 2.5) return point(F);
  if (m < 0.5) { // over 1: that much more than 1, whatever the unit does; under 0: at least that much, and more where it fires
    float on = smoothstep(0.0, 0.8, level);
    float z = F.w > 1.0 ? F.z : F.z * (1.0 + 1.1 * level * level);
    return vec4(F.xy, z, F.w > 1.0 ? F.w - 1.0 : F.w < 0.0 ? mix(-F.w, min(1.0, -2.6 * F.w), on) : F.w * (0.24 + 0.76 * on));
  }
  far = tint(who.y / 23.0, float(who.x), time);
  if (who.x > 3.5) return vec4(-99.0, -99.0, 0.0, 0.0);
  float q = float(who.x), u = gather((who.y + seed.x + (seed.z - 0.5) * 0.8 + fract(float(gl_VertexID) * 0.75487767) / 255.0) / 24.0, q), w = fract(seed.w * 7.31 + seed.x * 3.17), v = pow(min(seed.y + fract(float(gl_VertexID) * 0.61803399) / 255.0, 1.0), 2.3);
  vec2 p = seen(thick(hang(int(who.x), u, time), u, 1.2 * seed.w - 0.6, q), v); float ray = rays(u, q, time);
  float up = smoothstep(0.0, 0.02, v) * (1.0 - smoothstep(0.45, 1.0, v)) * (1.0 + 0.7 * exp(-v * 26.0)) * surge(u, q, time), fire = smoothstep(0.34, 0.55, level), twinkle = 0.75 + 0.25 * sin(time * (0.4 + 0.9 * seed.w) + seed.z * 40.0);
  float dust = 0.07 + 0.5 * w * w * w, star = (0.55 + 0.45 * level) * twinkle;
  // Where a hand has been they are scattered, each its own way, and glow until they are back.
  if (parted > 0.0) {
    vec4 g = gone(p); float m = fract(seed.x * 9.1 + seed.z * 5.7 + fract(float(gl_VertexID) * 0.56984029)), turn = TAU * fract(seed.w * 3.3 + seed.y * 7.9 + fract(float(gl_VertexID) * 0.7548777)) + time * (seed.z - 0.5) * 1.7;
    p += g.xy * (1.0 - 0.1 * q) + g.w * (fray(p, time) + parted * (10.0 + 95.0 * m * m * m) * vec2(cos(turn), 0.8 * sin(turn)));
    fire = max(fire, smoothstep(0.55, 0.95, m) * min(1.4 * g.z, 1.0)); star *= 1.0 + 1.1 * g.z; level = max(level, 0.8 * g.z * m);
  }
  return vec4(p, mix(grain * (0.75 + 0.4 * w), 1.2 + 2.0 * level * w * w, fire), up * mix(dust * ray * ray * 0.8, star * (0.3 + 0.5 * ray), fire) * smoothstep(0.0, 0.2, open * 1.2 - abs(2.0 * u - 1.0)) * mix(1.0, smoothstep(0.3, 0.8, abs(2.0 * u - 1.0)), min(stand.x * 2.4, 1.0)));
}
float curve(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
// On their way the lights keep to streams, as a flock does: neighbours are carried the same way.
vec2 stream(vec2 p) {
  vec2 q = p * 0.0052, r = p * 0.0127 + 4.0; float t = time * 0.24;
  return vec2(cos(q.x + t) * cos(1.3 * q.y + 1.7), sin(q.x + t) * sin(1.3 * q.y + 1.7) * 0.77) + 0.42 * vec2(cos(r.x - t) * cos(1.2 * r.y), sin(r.x - t) * sin(1.2 * r.y) * 0.83);
}
vec2 flight(vec2 f, vec2 g, float e) {
  vec2 way = g - f; float mid = sin(3.14159 * e);
  return mix(f, g, e) + mid * (vec2(-way.y, way.x) * swirl * (seed.z - 0.35) * 0.7 + step(0.001, swirl) * min(length(way) * 0.38, 170.0) * stream(mix(f, g, e)));
}
void main() {
  vec4 pace_ = pace, f, g; float first = (who.y + seed.z) / 24.0, passed = clamp((beat - 0.22 - 0.5 * first) / 0.28, 0.0, 1.0), la, lb, da, db;
  float level = mix(levelA, levelB, max(run.x, run.y) > 0.5 && max(run.x, run.y) < 1.5 ? passed : read) / 15.0, own = who.y / 23.0; kind = int(who.x) % 4;
  float late = abs(sweep) * (sweep < 0.0 ? 1.0 - own : own) + 0.16 * seed.w, e = swirl > 0.0 ? curve((go - late) / (0.84 - abs(sweep))) : go * go * (3.0 - 2.0 * go);
  // Where a light has not set out yet, or has arrived, only the one place is worked out. A formation that lies on the page goes with it as it scrolls (slide).
  if (e < 1.0) {
    f = place(A, mode.x * (1.0 - held), level); la = glow < 0.0 ? level : glow; da = far < 0.0 ? mix(own, tint(own, float(kind), time), held * was) : far; glow = far = -1.0; f.y += slide.x;
    if (water.y > 0.0) { f.w *= lit(f.xy, water.x, water.y); f.xy += swell(f.xy, water.x, water.y); }
    if (run.x > 1.5) f = carried(f, run.x);
    if (run.x > 0.5 && run.x < 1.5) { float b = front(run.x, first); f.w *= 1.0 + 0.9 * b; f.z *= 1.0 + 0.3 * b; }
  }
  if (e > 0.0) {
    g = place(B, mode.y, level); lb = glow < 0.0 ? level : glow; db = far < 0.0 ? own : far; g.y += slide.y;
    if (water.w > 0.0) { g.w *= lit(g.xy, water.z, water.w); g.xy += swell(g.xy, water.z, water.w); }
    if (run.y > 1.5) g = carried(g, run.y);
    if (run.y > 0.5 && run.y < 1.5) { float b = front(run.y, first); g.w *= 1.0 + 0.9 * b; g.z *= 1.0 + 0.3 * b; }
  }
  if (e >= 1.0) { f = g; la = lb; da = db; } else if (e <= 0.0) { g = f; lb = la; db = da; }
  vec4 p = mix(f, g, e); lv = mix(la, lb, e); depth = mix(da, db, e); shade = mix(mode.x < 0.5 && A.w > 2.5 ? 1.0 - la : 0.0, mode.y < 0.5 && B.w > 2.5 ? 1.0 - lb : 0.0, e);
  float mid = sin(3.14159 * e); p.xy = flight(f.xy, g.xy, e);
  p.w *= mix(1.0, 0.86, mid * step(0.001, swirl));
  // Above the picture's room and below it people read: there the lights are few.
  p.w *= mix(mix(0.22, 1.0, smoothstep(calm.x - 26.0, calm.x + 14.0, p.y) * (1.0 - smoothstep(calm.y - 10.0, calm.y + 46.0, p.y))), 1.0, mix(mode.x, mode.y, e));
  float strong = mix(mix(1.55, 1.0, dark), 1.35, mix(mode.x, mode.y, e));
  // A light has weight: it goes after its place like something on a spring, so however fast the page is scrolled it flies there from where it is, and never jumps. What lies on the page goes with the page.
  vec2 v = vec2(0.0);
  if (follow > 0.5) {
    float w = mix(7.5, 14.0, fract(seed.z * 3.7 + seed.x)), k = exp(-w * dt), soft = 1.0 - exp(-9.0 * dt); vec2 x = prior.xy + vec2(0.0, mix(shift.x, shift.y, e));
    if (prior.w < 1.003) { x = p.xy; pace_ = vec4(0.0, 0.0, 0.0, depth); } // one that wasn't there comes up where it belongs
    else if (p.y > -60.0 && p.y < size.y + 60.0) x.y = clamp(x.y, -(0.02 + 0.22 * seed.w) * size.y, (0.86 + 0.22 * seed.w) * size.y); // and none comes from further away than just outside the window
    vec2 d = x - p.xy, c = pace_.xy + w * d; p.xy += (d + c * dt) * k; v = (pace_.xy - w * c * dt) * k;
    p.w = mix(pace_.z, p.w, soft); depth = mix(pace_.w, depth, soft); p.z = mix(prior.z, p.z, soft);
  }
  now = vec4(p.xyz, 1.0 + clamp(p.w * strong / 1.35, 0.001, 1.4)); // as a formation the next way can begin in (Sky.hold)
  speed = vec4(v, p.w, depth); float quick = length(v); p.w *= 1.0 - 0.4 * smoothstep(500.0, 3000.0, quick);
  // On their way from one picture to the next they pass what there is to read, and only a few of them show there.
  if (mid > 0.0) { float near = 0.0; for (int i = 0; i < ${HUSHES}; i += 1) if (hush[i].z > 0.0) near = max(near, 1.0 - smoothstep(0.0, 84.0, length(max(abs(p.xy - hush[i].xy) - hush[i].zw, 0.0)))); p.w *= 1.0 - 0.88 * near * smoothstep(0.0, 0.35, mid); }
  // There are none behind an open paragraph, and a picture's begin where the paragraph beside it ends.
  if (tell.x > 0.0) p.w *= 1.0 - tell.x * (1.0 - smoothstep(6.0, 78.0, mix(length(max(abs(p.xy - told.xy) - told.zw, 0.0)), max(p.x - told.x - told.z, 0.0), tell.y * (1.0 - mix(mode.x, mode.y, e)))));
  // One in five leaves a trace, as on a photograph that was exposed for longer.
  vec2 gone = vec2(0.0); if (swirl > 0.0 && seed.w > 0.8 && mid > 0.02) { gone = p.xy - flight(f.xy, g.xy, max(0.0, e - 0.022)); float n = length(gone); gone *= min(1.0, 26.0 / max(n, 1e-3)) * smoothstep(1.5, 5.0, n); }
  if (follow > 0.5) gone = seed.w > 0.8 ? v * min(0.016, 26.0 / max(quick, 1e-3)) * smoothstep(100.0, 340.0, quick) : vec2(0.0);
  for (int i = 0; i < glasses; i += 1) { // under a glass the lights spread from its middle, and grow
    vec4 L = lens[i]; vec2 d = p.xy - L.xy; float q = length(d) / max(L.z, 1.0);
    if (L.w <= 0.0 || q >= 1.0) continue;
    float P = 5.5 * L.w, k = P * q + 1.0, m = (P + 1.0) / (k * k), at = q * (P + 1.0) / k, near = L.w * smoothstep(0.0, 0.35, 1.0 - q);
    p.xy = L.xy + d * ((P + 1.0) / k) * (1.0 - 3.0 * L.w / max(L.z, 9.0)); p.z = mix(p.z, clamp(p.z * m * 0.95, p.z, 8.0), near);
    p.w = mix(p.w * mix(1.0, 0.8 * inner[i].y, L.w), 0.3 + 0.7 * max(p.w, level), near) * mix(1.0, smoothstep(inner[i].x, inner[i].x + 0.03, at), step(0.001, inner[i].x));
    // At the rim they are drawn out along it, and their colours part a little.
    float edge = L.w * smoothstep(0.7, 1.0, at); depth = clamp(depth + edge * (at - 0.88) * 1.6, 0.0, 1.0);
    if (seed.w > 0.7) gone = vec2(-d.y, d.x) / max(length(d), 1e-3) * edge * min(6.0, L.z * 0.05);
    break;
  }
  a = p.w * whole(p.z) * strong; px = max(p.z * dpr, 1.0); a *= min(1.0, p.z * dpr);
  float drawn = length(gone); trace = drawn > 0.5 ? vec3(gone / drawn, drawn * dpr) : vec3(0.0); p.xy -= gone * 0.5; a *= drawn > 0.5 ? 1.5 / (1.0 + 0.04 * trace.z) : 1.0;
  gl_PointSize = px + 1.0 + trace.z;
  gl_Position = a < 0.012 || a * strength < 0.0019 /* less than a screen can show */ ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((p.xy + vec2(0.0, top)) / size * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1);
}`;
/** What makes a glass look like one: the light overhead mirrored in its upper shoulder, and what has gone through it gathered in the lower one. Both are crescents, thin at their ends. */
const GLASS_V = `
uniform vec4 lens; uniform vec2 size; uniform float top; out vec2 q;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; gl_Position = vec4((lens.xy + q * lens.z + vec2(0.0, top)) / size * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1); }`;
const GLASS_F = `
in vec2 q; uniform vec4 lens; uniform float dpr, dark, much; uniform vec3 tint; out vec4 o;
float disc(vec2 c, float r, float soft) { float e = 0.75 / (lens.z * dpr) + soft; return smoothstep(r + e, r - e, length(q - c)); }
void main() {
  const vec2 L = vec2(-0.5, -0.866);
  float r = length(q), up = dot(q / max(r, 1e-3), L);
  float shine = disc(vec2(0.0), 0.95, 0.0) * (1.0 - disc(-L * 0.045, 0.945, 0.016)) * smoothstep(0.2, 1.0, up);
  float back = disc(vec2(0.0), 0.94, 0.0) * (1.0 - disc(L * 0.035, 0.935, 0.014)) * smoothstep(0.4, 1.0, -up);
  vec4 c = vec4(mix(vec3(1.0), mix(tint, vec3(1.0), 0.25), dark), mix(1.0, 0.4, dark)) * shine * mix(0.34, 0.3, dark) + vec4(mix(tint, vec3(1.0), 0.35 * dark), 1.0) * back * mix(0.2, 0.42, dark);
  o = c * much;
}`;
const POINTS_F = `
in float depth; in float a; in float lv; in float shade; flat in int kind; in float px; flat in vec3 trace;
uniform vec3 deep; uniform vec3 mid; uniform vec3 late; uniform vec3 rest; uniform float dark; uniform float strength; out vec4 o;
void main() {
  vec3 c = depth < 0.5 ? mix(deep, mid, depth * 2.0) : mix(mid, late, depth * 2.0 - 1.0);
  c = mix(c, vec3(1.0), dark * 0.45 * lv * lv) * (1.0 - (1.0 - dark) * 0.62 * shade * shade * shade); // on white the shadows of a picture are deeper
  float m = 1.0;
  if (trace.z > 0.5) {
    vec2 q = (gl_PointCoord - 0.5) * (px + 1.0 + trace.z); float l = dot(q, trace.xy), w = abs(dot(q, vec2(-trace.y, trace.x))), at = clamp(l / trace.z + 0.5, 0.0, 1.0);
    m = clamp(0.5 - (length(vec2(l - (at - 0.5) * trace.z, w)) - max(px, 1.4) * 0.5 * mix(0.45, 1.0, at)), 0.0, 1.0) * mix(0.08, 1.0, at * at);
  } else if (px > 1.4) {
    vec2 q = abs(gl_PointCoord - 0.5) * (px + 1.0); float h = px * 0.5;
    float d = kind == 0 ? length(q) - h : kind == 1 ? max(q.x, q.y) - h * 0.88 : (q.x + q.y) * 0.7071 - h * 0.8;
    m = clamp(0.5 - d, 0.0, 1.0);
  }
  float k = a * m * strength * mix(0.8, 1.0, dark); k = mix(min(k, 1.0), k, dark); o = vec4(c * k, k * mix(1.0, 0.25, dark)); // over 1 a light turns white: right in the dark, a hole on white
}`;

/** What the sky is told each frame. */
export interface SkyState {
  /** Seconds of the aurora's own time. */
  time: number;
  /** The aurora's three colours at that time, and those of the lights, which in any other formation are the palette's own. */
  air: [RGB, RGB, RGB]; tones: [RGB, RGB, RGB];
  /** How much of the aurora the lights still had when they were last caught on their way. */
  was: number;
  view: View; /** What a hand has pushed aside. */ parting: Parting;
  /** How far the curtains have opened, how strong the glow is, and between which heights it ends. */
  open: number; glow: number; fade: [number, number];
  /** How strong the lights themselves are. */
  lights: number;
  /** The way from one formation to the next, 0 to 1; `even`: all of them at once, and straight. */
  go: number; even: boolean;
  /** How much later the last layer sets out than the first. */
  sweep: number;
  /** The words being read: from which to which, and how far. */
  from: number; to: number; read: number;
  /** How far the word being read has come, evenly; and for either formation whether it is seen running through the model (1), or the lights flow along (2), or into the lens (3). */
  beat: number; run: [number, number];
  /** For either formation how high its water stands and how deep it is, and what has been stirred up in it. */
  water: [number, number, number, number]; pond: Float32Array;
  /** The river's bed. */
  bed: [number, number, number, number];
  /** For either formation how far up the page has been scrolled under it, where it lies on the page; and how much further than in the last frame. */
  slide: [number, number]; shift: [number, number];
  /** How far above the window the canvas begins, and how far up the aurora has been scrolled. */
  top: number; sunk: number; /** Between which heights of the window anything can be seen before the next frame. Where the canvas goes with the page that reaches beyond the window. */ sight: [number, number];
  /** The lights go after their places with a weight of their own, so that nothing jumps; and how long the last frame was. */
  follow: boolean; dt: number;
  /** Between which heights the picture stands. What is written above it and below it is not to be read through lights. */
  calm: [number, number];
  /** Where there is something to read on a page that scrolls: the middle, and half the width and height, of each block. */
  hush: Float32Array;
  /** A paragraph that lies open, as its middle and half its size. How far it has opened, and whether the picture stands beside it. */
  told: [number, number, number, number]; tell: [number, number];
  /** How far out a ripple of light has run from the middle, 0 to 1; below 0 there is none. */
  wave: number;
  glasses: Glass[];
}
/** A glass over the lights: where it is, how big, how far it has opened (0 to 1), how much of its middle is kept clear for what stands there, how bright the light that gathers at its rim (1 unless the lights stand very close), and how much of the glass itself shows. */
export interface Glass { x: number; y: number; r: number; on: number; clear: number; rim: number; a: number }


export class Sky {
  readonly u: Units;
  private hemP: Program; private softP: Program; private smearP: Program; private fillP: Program; private overP: Program; private blurP: Program; private partP: Program; private pointsP: Program; private glassP: Program;
  private rays: { t: WebGLTexture; f: WebGLFramebuffer }[] = []; private gw = 0; private gh = 0; /** The one of them that shows. */ private shown = 0;
  private sheet: WebGLTexture; private sheeted = [0, 0];
  private haze: { t: WebGLTexture; f: WebGLFramebuffer }[] = [];
  private vao: WebGLVertexArrayObject; private none: WebGLVertexArrayObject;
  private levels: WebGLBuffer; private none4: WebGLBuffer;
  private float: boolean; private haveLevels = false;
  private mode: [number, number] = [1, 1];
  /** Two buffers for lights caught on their way: one to go on from, one to catch them in the next time. */
  private caught: WebGLBuffer[] = []; private feed: WebGLTransformFeedback; private held = false;
  private drawn: [SkyState, Palette, number, number, number] | null = null;
  /** Where the lights were in the last frame and how fast each was going, while they follow: one pair to read, one to write. */
  private last: [WebGLBuffer, WebGLBuffer][] = []; private following = false;
  private word: [number, number] = [-1, -1];

  constructor(private gl: WebGL2RenderingContext, stride: number) {
    this.u = units(stride);
    this.float = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    gl.getExtension("OES_texture_float_linear");
    this.hemP = program(gl, HEM_V, HEM_F); this.softP = program(gl, FILL_V, SOFT_F); this.smearP = program(gl, FILL_V, SMEAR_F); this.fillP = program(gl, FILL_V, fill(false)); this.overP = program(gl, FILL_V, fill(true)); this.blurP = program(gl, FILL_V, BLUR_F); this.partP = program(gl, PART_V, PART_F); this.pointsP = program(gl, POINTS_V, POINTS_F, ["now", "speed"]); this.glassP = program(gl, GLASS_V, GLASS_F);
    this.sheet = gl.createTexture()!; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sheet); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0);
    this.none = gl.createVertexArray()!; this.vao = gl.createVertexArray()!;
    const buffer = (data: ArrayBufferView | number, usage: number) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, usage); else gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
    const n = this.u.n;
    gl.bindVertexArray(this.vao);
    buffer(this.u.seed, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const who = new Uint8Array(n * 2); for (let i = 0; i < n; i += 1) { who[2 * i] = this.u.kind[i] + 4 * this.u.extra[i]; who[2 * i + 1] = this.u.layer[i]; }
    buffer(who, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 0, 0);
    this.levels = buffer(n * 9, gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3); this.words(8, 8);
    this.none4 = buffer(n * 16, gl.STATIC_DRAW); for (const at of [4, 5]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0); } // where they stand: nowhere yet but in the aurora
    this.caught = [buffer(n * 16, gl.DYNAMIC_COPY), buffer(n * 16, gl.DYNAMIC_COPY)]; this.feed = gl.createTransformFeedback()!;
    for (let i = 0; i < 2; i += 1) this.last.push([buffer(n * 16, gl.DYNAMIC_COPY), buffer(n * 16, gl.DYNAMIC_COPY)]);
    gl.enableVertexAttribArray(6); gl.enableVertexAttribArray(7); this.behind();
    gl.bindVertexArray(null);
  }

  /** What the first frame needs is made: the glasses and the opening can still be on their way. */
  get ready() { return [this.hemP, this.softP, this.smearP, this.fillP, this.blurP, this.pointsP].every((p) => p.ready()); }

  packed: Uint8Array | null = null;
  /** How hard every unit fired at each of the sentence's eight words (4 bits each, packed); the ninth row is all off. */
  setLevels(packed: Uint8Array) {
    const gl = this.gl, n = this.u.n, out = new Uint8Array(n * 9), row = TOTAL / 2;
    this.packed = packed;
    for (let w = 0; w < 8; w += 1) for (let i = 0; i < n; i += 1) { const f = this.u.full[i], b = packed[w * row + (f >> 1)]; out[w * n + i] = f & 1 ? b & 15 : b >> 4; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.levels); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out); this.haveLevels = true;
  }
  private words(from: number, to: number) {
    if (this.word[0] === from && this.word[1] === to) return;
    this.word = [from, to];
    const gl = this.gl, n = this.u.n;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.levels); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, false, 0, from * n); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, false, 0, to * n);
  }
  private film: WebGLTexture | null = null; private had: Film | null = null; private pane = new Float32Array(PANES * 4); private shot = new Float32Array(PANES * 3); private part = new Float32Array(PANES * 2);
  /** The picture the lights stand in, where a scene has one (film.ts). */
  shows(of: Film, panes: Pane[], x: number, y: number) {
    const gl = this.gl;
    if (of !== this.had) {
      this.had = of; this.film ??= gl.createTexture()!; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.film);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, of.side, of.side, of.n, 0, gl.RED, gl.UNSIGNED_BYTE, of.data);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      gl.activeTexture(gl.TEXTURE0);
    }
    this.shot.fill(0);
    panes.forEach((p, i) => { this.pane.set([p.x + x, p.y + y, p.w, p.h], i * 4); this.shot.set([Math.min(Math.max(p.frame, 0), of.n - 1), p.noise, p.a], i * 3); this.part.set(p.part ?? [0, 1], i * 2); });
  }
  /** Has the lights drawn, or with `seen` false only worked out, and keeps where each is and how fast it goes. */
  private keep(at: WebGLBuffer, speed: WebGLBuffer, seen: boolean) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.feed); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, at); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, speed); if (!seen) gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, this.u.n); gl.endTransformFeedback();
    if (!seen) gl.disable(gl.RASTERIZER_DISCARD); for (const i of [0, 1]) gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  }
  /** From now on the lights follow, from where the last frame had them. Before anything changes that they stand by. */
  loosen() {
    if (this.following || !this.drawn) return;
    const [s, ...rest] = this.drawn; this.tell(s, ...rest, 0, [0, 0]); this.keep(...this.last[1], false); this.last.reverse(); this.behind(); this.gl.bindVertexArray(null); this.following = true;
  }
  private behind() { const gl = this.gl; gl.bindVertexArray(this.vao); this.last[0].forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(6 + i, 4, gl.FLOAT, false, 0, 0); }); }
  /** Catches the lights where they are at this moment, `go` of the way to where they were going, so that the next way begins there. */
  hold(go: number) {
    const gl = this.gl;
    if (!this.drawn) return;
    const [s, ...rest] = this.drawn; this.tell({ ...s, go }, ...rest, 0, [0, 0]); // they may have been sent off since the last frame
    this.keep(this.caught[1], this.last[1][1], false); this.caught.reverse(); this.held = true; this.from(this.caught[0]);
  }
  private from(b: WebGLBuffer, at = 4) { const gl = this.gl; this.stands[at - 4] = b; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); }
  /** The two formations the lights stand in and go to: null is the aurora, and "held" where they were caught. */
  formations(a: Float32Array | null | "held", b: Float32Array | null) {
    const gl = this.gl; this.loosen();
    this.mode = [a && a !== "held" ? 0 : 1, b ? 0 : 1];
    if (a !== "held") { this.held = false; this.from(a ? this.stock(a, b) : this.none4); }
    if (b) this.from(this.stock(b, a), 5);
  }
  /** A formation's places on the graphics card. The last few stay there: to scroll on into the next one, nothing has to be sent. */
  private stocked = new Map<Float32Array, WebGLBuffer>();
  stock(f: Float32Array, other?: Float32Array | null | "held"): WebGLBuffer {
    const gl = this.gl; let b = this.stocked.get(f);
    if (b) { this.stocked.delete(f); this.stocked.set(f, b); return b; }
    if (this.stocked.size >= STOCK) for (const [k, was] of this.stocked) if (k !== other && was !== this.stands[0] && was !== this.stands[1]) { b = was; this.stocked.delete(k); break; }
    if (b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f); } else { b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); }
    this.stocked.set(f, b); return b;
  }
  private stands: (WebGLBuffer | null)[] = [null, null];

  private lenses = new Float32Array(4 * GLASSES); private kept = new Float32Array(2 * GLASSES);
  private over(g: Glass[]) { this.lenses.fill(0); this.kept.fill(0); g.slice(-GLASSES).forEach((x, i) => { this.lenses.set([x.x, x.y, x.r, x.on], 4 * i); this.kept.set([x.clear, x.rim], 2 * i); }); return this.lenses; }
  /** Sends over how the light is parted just now. */
  private send(p: Parting) {
    const gl = this.gl; if (!p.open) return;
    gl.activeTexture(gl.TEXTURE2);
    if (this.sheeted[0] !== p.cols || this.sheeted[1] !== p.rows) { this.sheeted = [p.cols, p.rows]; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, p.cols, p.rows, 0, gl.RGBA, gl.FLOAT, p.out); } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, p.cols, p.rows, gl.RGBA, gl.FLOAT, p.out);
    gl.activeTexture(gl.TEXTURE0);
  }
  private parted(u: Program["u"], p: Parting) { const gl = this.gl, on = p.open && this.sheeted[0] > 0; gl.uniform1i(u("sheet"), 2); gl.uniform4f(u("cloth"), ...p.box); gl.uniform1f(u("parted"), on ? p.size : 0); }
  private frame: [number, number, number, number] = [0, 0, 1, 1]; private odd = false;
  /** The haze the light makes, for what mirrors it. */
  get air() { return this.haze.length > 1 ? { haze: this.haze[1].t, frame: this.frame } : null; }
  /** How far down the curtains hang, on their own plane: all of what the light is worked out for, and what stands in the window (from `x0` to `x1`). */
  private low(s: SkyState, x0: number, x1: number) {
    const N = 40, [a, , wide] = this.frame, out = [0, 0];
    for (let k = 0; k < 3; k += 1) for (let i = 0, was = [1e9, 0]; i <= N; i += 1) {
      const now = hang(k, i / N, 0, s.time, s.view), l = Math.min(was[0], now[0]), r = Math.max(was[0], now[0]), y = Math.max(was[1], now[1]); was = now; if (!i) continue;
      if (r > a && l < a + wide) out[0] = Math.max(out[0], y); if (r > x0 && l < x1) out[1] = Math.max(out[1], y);
    }
    return out;
  }
  /** Works out the aurora's light: into rays[0], and the haze it makes into haze[1]. Only as far up and down as it is seen, or something below it needs. */
  private light(s: SkyState, w: number, h: number, dpr: number, deep: number, seen: [number, number]) {
    const gl = this.gl;
    // Along its rays the light is soft: it gets half as many rows as columns.
    const H = h / OVER, frame = this.frame, scale = clamp((w * dpr * 0.6) / w, 480 / w, 1120 / w), gw = Math.max(2, Math.round(frame[2] * scale)), gh = Math.max(2, Math.round(frame[3] * scale * 0.5));
    const bw = Math.max(2, Math.round(gw / 6)), bh = Math.max(2, Math.round((frame[3] * scale) / 6)), zenith = [s.view.x, s.view.y - s.view.zenith * s.view.up * s.view.near] as const;
    if (gw !== this.gw || gh !== this.gh) {
      this.gw = gw; this.gh = gh;
      const room = (t: WebGLTexture, f: WebGLFramebuffer, x: number, y: number) => {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, this.float ? gl.RGBA16F : gl.RGBA8, x, y, 0, gl.RGBA, this.float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      };
      for (const [all, n] of [[this.rays, 3], [this.haze, 2]] as const) while (all.length < n) all.push({ t: gl.createTexture()!, f: gl.createFramebuffer()! });
      for (const x of this.rays) room(x.t, x.f, gw, gh); for (const x of this.haze) room(x.t, x.f, bw, bh);
    }
    // Each pass begins on an empty sheet, so that nothing has to be fetched back into it, and fills the rows from `y0` to `y1`.
    const into = (f: WebGLFramebuffer, y0: number, y1: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
      const a = clamp(Math.floor((1 - (y1 - frame[1]) / frame[3]) * gh) - 1, 0, gh), b = clamp(Math.ceil((1 - (y0 - frame[1]) / frame[3]) * gh) + 1, 0, gh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, gw, Math.max(0, b - a));
    };
    gl.clearColor(0, 0, 0, 0); gl.viewport(0, 0, gw, gh);
    into(this.rays[0].f, seen[0], deep);
    gl.bindVertexArray(this.none); gl.useProgram(this.hemP.p); gl.blendFunc(gl.ONE, gl.ONE);
    const g = this.hemP.u;
    gl.uniform4f(g("sky"), s.view.x, s.view.y, s.view.across, s.view.up); gl.uniform3f(g("stand"), s.view.aside, s.view.near, s.view.zenith); gl.uniform1f(g("lean"), s.view.lean); gl.uniform4fv(g("drape[0]"), s.view.drape.out);
    gl.uniform4f(g("frame"), ...frame); gl.uniform1f(g("time"), s.time); gl.uniform1f(g("open"), s.open); gl.uniform1f(g("wave"), s.wave); gl.uniform1f(g("line"), 0.0046 * DEEP * H);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (HEM_STEPS + 1) * 2, 3);
    gl.disable(gl.BLEND); gl.useProgram(this.softP.p); gl.uniform1i(this.softP.u("hem"), 0); gl.uniform4f(this.softP.u("frame"), ...frame); gl.uniform2f(this.softP.u("zenith"), ...zenith);
    into(this.rays[1].f, seen[0], deep); gl.bindTexture(gl.TEXTURE_2D, this.rays[0].t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(this.smearP.p); gl.uniform1i(this.smearP.u("hem"), 0); gl.uniform4f(this.smearP.u("frame"), ...frame); gl.uniform2f(this.smearP.u("zenith"), ...zenith);
    let src = this.rays[1].t;
    for (let i = 0; i < 3; i += 1) {
      const step = STEP * SMEAR ** i, to = this.rays[i & 1], low = Math.exp(-step / 0.05), high = Math.exp(-step / 0.24);
      into(to.f, seen[0], i < 2 ? deep : Math.min(deep, seen[1])); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1f(this.smearP.u("grow"), Math.exp(step)); gl.uniform4f(this.smearP.u("fall"), low, low, high, high); gl.drawArrays(gl.TRIANGLES, 0, 3); src = to.t;
    }
    gl.disable(gl.SCISSOR_TEST); this.shown = 0;
    if (s.parting.open) {
      const nx = Math.min(190, Math.round(gw / 5)), ny = Math.min(140, Math.round((frame[3] * scale) / 5)), p = this.partP.u;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.rays[2].f); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.useProgram(this.partP.p); this.parted(p, s.parting);
      gl.uniform1i(p("glow"), 0); gl.uniform4f(p("frame"), ...frame); gl.uniform2f(p("net"), nx, ny); gl.uniform1f(p("time"), s.time);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (nx + 1) * 2, ny); gl.disable(gl.BLEND); src = this.rays[2].t; this.shown = 2;
    }
    // The haze the light makes in the air: the same at a sixth of the size, blurred three times over.
    gl.useProgram(this.blurP.p); gl.viewport(0, 0, bw, bh); gl.uniform1i(this.blurP.u("glow"), 0);
    for (let i = 0; i < 6; i += 1) {
      const wide = 1 + (i >> 1) * 1.1, to = this.haze[i & 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform2f(this.blurP.u("way"), i & 1 ? 0 : wide / bw, i & 1 ? wide / bh : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); src = to.t;
    }
    gl.enable(gl.BLEND);
  }
  /** Begins the frame: the aurora's glow, and the glasses over it. */
  glow(s: SkyState, C: Palette, w: number, h: number, dpr: number, mirrored: boolean) {
    const gl = this.gl, dark = C.dark, [deep, mid, late] = s.air, H = h / OVER, more = 0.24;
    // The plane the light is worked out on reaches past the screen: rays in its corners stand on what lies outside it.
    const frame = (this.frame = [-more * w, -ABOVE * H, (1 + 2 * more) * w, (1.2 * DEEP + ABOVE) * H]);
    // What there is of it to see ends a little below the curtains, and its haze soon after that. Where a hand has parted it, it reaches further by that much.
    const [all, here] = this.low(s, -0.04 * w, 1.04 * w), far = s.parting.open ? s.parting.far + 24 * s.parting.size : 0, soft = 0.052 * H + 0.0184 * (here - s.view.y + s.view.zenith * s.view.up * s.view.near) + far, haze = 0.17 * w;
    const ends = Math.min(s.fade[1], Math.max(here + soft, Math.min(here + soft + haze, 0.92 * H))), from = s.sight[0] + s.sunk, to = Math.min(s.sight[1] + s.sunk, ends), seen = s.glow > 0.004 && to > from;
    // Where it is only a glimmer behind a picture, or in a field's glass, every other frame will do.
    this.send(s.parting); this.odd = !this.odd;
    if ((seen || mirrored) && ((seen && (s.glow > 0.3 || s.parting.live)) || this.odd || !this.gw)) this.light(s, w, h, dpr, all + soft, [(mirrored ? Math.min(from, 0) : from) - haze - far, Math.max(mirrored ? 0.4 * H : 0, to) + haze + far]);
    // Only from here on does it draw into the page's own canvas, in one go.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (seen) {
      const rays = this.rays[this.shown].t, src = this.haze[1].t, over = s.glasses.some((g) => g.on > 0), program = over ? this.overP : this.fillP;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rays);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(program.p);
      const f = program.u;
      gl.uniform1i(f("glow"), 0); gl.uniform1i(f("haze"), 1); gl.uniform2f(f("size"), w, h); gl.uniform1f(f("top"), s.top); gl.uniform1f(f("sunk"), s.sunk); gl.uniform4f(f("frame"), ...frame); gl.uniform1f(f("dark"), dark); gl.uniform1f(f("power"), s.glow); if (over) { gl.uniform4fv(f("lens[0]"), this.over(s.glasses)); gl.uniform3f(f("paper"), ...C.paper); }
      gl.uniform3f(f("deep"), ...deep); gl.uniform3f(f("late"), ...late); gl.uniform3f(f("mid"), ...mid); gl.uniform2f(f("fade"), s.fade[0], s.fade[1]);
      const y0 = s.sight[0], y1 = over ? s.sight[1] : to - s.sunk, k = gl.drawingBufferHeight / h, a = Math.floor((h - s.top - y1) * k), b = Math.ceil((h - s.top - y0) * k); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, gl.drawingBufferWidth, Math.max(0, b - a));
      gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindVertexArray(null);
  }
  /** The lights themselves. */
  lights(s: SkyState, C: Palette, w: number, h: number, dpr: number) {
    const gl = this.gl, dark = C.dark, [deep, mid, late] = s.tones;
    const seen = s.lights > 0.004;
    if (!seen || !s.follow) this.following = false;
    this.drawn = [s, C, w, h, dpr];
    if (seen) {
      this.tell(s, C, w, h, dpr, s.dt, s.shift);
      const p = this.pointsP.u;
      gl.uniform3f(p("deep"), ...deep); gl.uniform3f(p("late"), ...late); gl.uniform3f(p("mid"), ...mid);
      if (this.following) { this.keep(...this.last[1], true); this.last.reverse(); this.behind(); } else gl.drawArrays(gl.POINTS, 0, this.u.n);
    }
    gl.bindVertexArray(null);
  }
  /** Tells the lights' program where they are to be. */
  private tell(s: SkyState, C: Palette, w: number, h: number, dpr: number, dt: number, shift: [number, number]) {
    const gl = this.gl, dark = C.dark;
    gl.bindVertexArray(this.vao); this.words(this.haveLevels ? s.from : 8, this.haveLevels ? s.to : 8);
    gl.useProgram(this.pointsP.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const p = this.pointsP.u;
    gl.uniform4f(p("sky"), s.view.x, s.view.y, s.view.across, s.view.up); gl.uniform3f(p("stand"), s.view.aside, s.view.near, s.view.zenith); gl.uniform1f(p("lean"), s.view.lean); gl.uniform4fv(p("drape[0]"), s.view.drape.out); gl.uniform2f(p("size"), w, h); gl.uniform1f(p("top"), s.top); gl.uniform1f(p("sunk"), s.sunk); gl.uniform1f(p("dpr"), dpr); gl.uniform1f(p("time"), s.time); gl.uniform1f(p("open"), s.open);
    gl.uniform1f(p("read"), s.read); gl.uniform1f(p("beat"), s.beat); gl.uniform2f(p("run"), ...s.run); gl.uniform4f(p("water"), ...s.water); gl.uniform4fv(p("pond[0]"), s.pond); gl.uniform4f(p("bed"), ...s.bed); gl.uniform2f(p("calm"), ...s.calm); gl.uniform4fv(p("hush[0]"), s.hush); gl.uniform4f(p("told"), ...s.told); gl.uniform2f(p("tell"), ...s.tell); gl.uniform1f(p("go"), s.go); gl.uniform1f(p("swirl"), s.even ? 0 : Math.abs(s.sweep) > 0.1 ? 0.35 : 0.16); gl.uniform1f(p("sweep"), s.sweep); gl.uniform1f(p("grain"), dpr > 1.5 ? 0.9 : 1.1); gl.uniform2f(p("mode"), ...this.mode); gl.uniform2f(p("slide"), ...s.slide); gl.uniform1f(p("held"), this.held ? 1 : 0); gl.uniform1f(p("was"), s.was);
    gl.uniform1f(p("follow"), this.following ? 1 : 0); gl.uniform1f(p("dt"), dt); gl.uniform2f(p("shift"), ...shift);
    this.parted(p, s.parting); gl.uniform1i(p("film"), 3); gl.uniform4fv(p("pane[0]"), this.pane); gl.uniform3fv(p("shot[0]"), this.shot); gl.uniform2fv(p("part[0]"), this.part);
    gl.uniform4fv(p("lens[0]"), this.over(s.glasses)); gl.uniform2fv(p("inner[0]"), this.kept); gl.uniform1i(p("glasses"), Math.min(s.glasses.length, GLASSES)); gl.uniform1f(p("dark"), dark); gl.uniform1f(p("strength"), s.lights);
  }
  /** The glasses' own shine, over the lights. */
  glass(s: SkyState, C: Palette, w: number, h: number, dpr: number) {
    if (!s.glasses.some((g) => g.on > 0 && g.a > 0 && g.r > 12)) return;
    const gl = this.gl, u = this.glassP.u;
    gl.bindVertexArray(this.none); gl.useProgram(this.glassP.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(u("size"), w, h); gl.uniform1f(u("top"), s.top); gl.uniform1f(u("dpr"), dpr); gl.uniform1f(u("dark"), C.dark);
    for (const g of s.glasses.slice(-GLASSES)) {
      if (g.r <= 12) continue;
      gl.uniform4f(u("lens"), g.x, g.y, g.r, g.on); gl.uniform1f(u("much"), g.on * g.a); gl.uniform3f(u("tint"), ...C.ramp(Math.min(1, Math.max(0, g.x / w)))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
  }
  free() { const gl = this.gl; gl.deleteTexture(this.film); gl.deleteTexture(this.sheet); for (const x of [...this.haze, ...this.rays]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    for (const p of [this.hemP, this.softP, this.smearP, this.fillP, this.overP, this.blurP, this.partP, this.pointsP, this.glassP]) gl.deleteProgram(p.p); gl.deleteVertexArray(this.vao); gl.deleteVertexArray(this.none); for (const b of [this.levels, this.none4, ...this.stocked.values(), ...this.caught, ...this.last.flat()]) gl.deleteBuffer(b); gl.deleteTransformFeedback(this.feed); }
}
