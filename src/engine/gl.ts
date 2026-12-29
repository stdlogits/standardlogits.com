// The few WebGL2 calls the site needs, wrapped once.

/** `kept`: what of the vertex shader's results can be written into a buffer. A program is only handed in here. The browser makes several of them at once beside the page, `ready` says whether this one is done, and nobody waits for it before it is used. */
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string, kept?: string[]) {
  const make = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`); gl.compileShader(s); return s; };
  const p = gl.createProgram()!, v = make(gl.VERTEX_SHADER, vertex), f = make(gl.FRAGMENT_SHADER, fragment), beside = gl.getExtension("KHR_parallel_shader_compile");
  gl.attachShader(p, v); gl.attachShader(p, f); if (kept) gl.transformFeedbackVaryings(p, kept, gl.SEPARATE_ATTRIBS); gl.linkProgram(p);
  const at = new Map<string, WebGLUniformLocation | null>(); let sound = false;
  const check = () => {
    sound = true;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p) || "program");
    gl.deleteShader(v); gl.deleteShader(f);
  };
  const u = (name: string) => { if (!sound) check(); if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name)); return at.get(name)!; };
  return { p, u, ready: () => sound || !beside || gl.getProgramParameter(p, beside.COMPLETION_STATUS_KHR) !== false };
}
export type Program = ReturnType<typeof program>;

/** Cells: one shape for all of them, a trapezoid with round corners. A disc, a pill, a square, a diamond and a triangle are cases of it, so any can become any other. They are flat and sharp: what is on differs from what is off by its colour and its size, and by nothing else. */
export const CELLS_V = `
layout(location=0) in vec4 box; layout(location=1) in vec4 form; layout(location=2) in vec4 ink; layout(location=3) in vec4 more;
uniform vec2 size; uniform float dpr, top;
out vec2 at; flat out vec4 b; flat out vec4 f; flat out vec4 c; flat out vec4 g;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  at = corner * (box.zw * 0.5 + 1.0 + (form.w > 2.5 ? vec2(abs(more.z), 0.0) : vec2(0.0, abs(more.z))));
  float s = sin(form.z), k = cos(form.z);
  vec2 p = box.xy + vec2(at.x * k - at.y * s, at.x * s + at.y * k);
  b = box; f = form; c = ink; g = more;
  gl_Position = ink.a <= 0.003 || box.z <= 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((p + vec2(0.0, top)) / size * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1);
}`;
export const CELLS_F = `
in vec2 at; flat in vec4 b; flat in vec4 f; flat in vec4 c; flat in vec4 g;
uniform float dpr; uniform float here; out vec4 o;
float dot2(vec2 v) { return dot(v, v); }
float shape(vec2 p) {
  float r = f.x; vec2 h = max(b.zw * 0.5 - r, 0.0);
  if (abs(f.y) < 0.002) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  float top = h.x * (1.0 - max(f.y, 0.0)), low = h.x * (1.0 + min(f.y, 0.0));
  vec2 k1 = vec2(low, h.y), k2 = vec2(low - top, 2.0 * h.y + 1e-4);
  p.x = abs(p.x);
  vec2 ca = vec2(p.x - min(p.x, p.y < 0.0 ? top : low), abs(p.y) - h.y);
  vec2 cb = p - k1 + k2 * clamp(dot(k1 - p, k2) / dot2(k2), 0.0, 1.0);
  return (cb.x < 0.0 && ca.y < 0.0 ? -1.0 : 1.0) * sqrt(min(dot2(ca), dot2(cb))) - r;
}
// A layer: its lights hang on a line that runs across what goes through the model, some close under it and the others falling
// away behind it, fewer and fewer. It bends a little, as the home page's do (engine/formations.ts), and its ends come to nothing.
float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + floor(fract(f.w) * 23.0 + 0.5) * 1.618) * 43758.5453); }
float hem() {
  bool up = f.w > 2.5; vec2 q = up ? at.yx : at, size = up ? b.wz : b.zw; float u = 2.0 * q.x / size.x, y = q.y + size.y * 0.5 - g.z * u * u, half_ = max(f.x, 0.5);
  float ends = 1.0 - smoothstep(0.66, 1.0, abs(u)), line = clamp((half_ * (0.35 + 0.65 * ends) - abs(y - half_)) * dpr + 0.5, 0.0, 1.0) * ends, sum = line * 0.82;
  const float Z = 2.3; vec2 k = floor(vec2(q.x, y) / Z);
  for (int i = -1; i <= 1; i += 1) for (int j = -1; j <= 1; j += 1) {
    vec2 n = k + vec2(float(i), float(j)); float a = dice(n), e = dice(n + 31.7), v = (n.y + 0.5) * Z / size.y;
    if (v * size.y < -min(0.08 * size.y, 3.0) || v > 1.0 || a > exp(-3.6 * max(v, 0.0)) * 0.9 * (1.0 - smoothstep(0.55, 1.0, abs(u) + 0.2 * e - 0.1))) continue;
    float r = 0.42 + 0.55 * e * e * e; sum = max(sum, clamp((r - length(vec2(q.x, y) - (n + 0.2 + 0.6 * vec2(e, dice(n + 7.3))) * Z)) * dpr + 0.5, 0.0, 1.0) * mix(0.85, 0.3, clamp(v * 1.6, 0.0, 1.0)) * clamp(r * dpr * 1.4, 0.0, 1.0));
  }
  return sum;
}
void main() {
  float d = shape(at);
  if (f.w < 0.999) { float w = max(f.w * min(b.z, b.w) * 0.5, 0.75); d = abs(d + w * 0.5) - w * 0.5; }
  float a = clamp(0.5 - d * dpr, 0.0, 1.0) * c.a;
  if (g.x > 0.0) a *= clamp((b.z * 0.5 - g.x - at.x) * dpr + 0.5, 0.0, 1.0); // filled only so far
  if (g.w > 0.003) a = mix(a, hem() * c.a, g.w);
  o = vec4(c.rgb * a, a) * here;
}`;

export const STRING_STEPS = 56;
/** Strings. A thin one is a line. A wide one is a stream: silk whose fibres run along it and drift, in the string's own
    colour, as wide all the way as it was told, with a few lights of the model riding on it. Its edge is clean, and where
    it is let go or taken up (its strength over a stretch at either end) its fibres begin and end one by one. One that
    holds something back is dashed (its strength is below zero then). */
export const STRINGS_V = `
layout(location=0) in vec4 p0; layout(location=1) in vec4 p1; layout(location=2) in vec4 form; layout(location=3) in vec4 c0; layout(location=4) in vec4 c1; layout(location=5) in vec4 more; layout(location=6) in vec4 yarn;
uniform vec2 size; uniform float dpr, top;
out float side; out float wide; out vec4 ink; out float lit; out float end; out float along; out vec2 rest; flat out float dashed; flat out vec4 kind;
vec2 at(float t) { float q = 1.0 - t; return q*q*q*p0.xy + 3.0*q*q*t*p0.zw + 3.0*q*t*t*p1.xy + t*t*t*p1.zw; }
void main() {
  float i = float(gl_VertexID >> 1) / ${STRING_STEPS}.0, s = float(gl_VertexID & 1) * 2.0 - 1.0;
  float t = mix(form.y, form.z, i), q = 1.0 - t, big = max(form.x, more.x);
  vec2 p = at(t);
  dashed = step(form.w, -0.003); along = 0.0; float whole = 0.0;
  if (dashed > 0.5 || big > 3.2 || yarn.z > 0.5 || more.y + more.z > 0.0) { vec2 was = p0.xy; for (int j = 1; j <= 16; j += 1) { vec2 now = at(t * float(j) / 16.0); along += distance(now, was); was = now; } }
  if (more.y + more.z > 0.0) { vec2 was = p0.xy; for (int j = 1; j <= 12; j += 1) { vec2 now = at(float(j) / 12.0); whole += distance(now, was); was = now; } }
  vec2 d = 3.0*q*q*(p0.zw-p0.xy) + 6.0*q*t*(p1.xy-p0.zw) + 3.0*t*t*(p1.zw-p1.xy);
  if (dot(d, d) < 1e-6) d = p1.zw - p0.xy + vec2(1e-4, 0.0);
  float fast = length(d), ahead = (t - c0.w) * fast; lit = c0.w < 0.0 ? 0.0 : exp(-pow(ahead / (ahead > 0.0 ? min(0.03 * fast, 13.0) : min(0.14 * fast, 62.0)), 2.0)) * c1.w; // a light that runs along it, with a tail
  float own = mix(form.x, more.x, smoothstep(0.0, 1.0, t));
  float woven = yarn.z > 0.5 ? 1.0 : yarn.z < -0.5 || dashed > 0.5 ? 0.0 : smoothstep(3.4, 5.2, big);
  wide = own * (1.0 + 1.3 * lit * (1.0 - smoothstep(2.4, 5.0, own)) * (1.0 - woven));
  float half_ = wide * 0.5 + 0.75;
  vec2 n = normalize(vec2(-d.y, d.x));
  side = s * half_; end = min(t - form.y, form.z - t) * fast;
  // A stream is cut straight where it goes on in another, or into a thing; its front is round while it is on its way.
  if (woven > 0.5 || yarn.w > 0.5) end = min(form.y < 0.0005 ? 999.0 : (t - form.y) * fast, form.z > 0.9995 ? 999.0 : (form.z - t) * fast);
  rest = vec2(more.y > 0.0 ? along / more.y : 9.0, more.z > 0.0 ? (whole - along) / more.z : 9.0);
  if (dashed < 0.5) along += yarn.y;
  kind = vec4(big, yarn.x, woven, 0.0);
  ink = vec4(mix(c0.rgb, c1.rgb, t), abs(form.w));
  p += n * side;
  gl_Position = abs(form.w) <= 0.003 || form.z - form.y < 0.0005 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4((p + vec2(0.0, top)) / size * 2.0 - 1.0, 0.0, 1.0) * vec4(1, -1, 1, 1);
}`;
export const STRINGS_F = `
in float side; in float wide; in vec4 ink; in float lit; in float end; in float along; in vec2 rest; flat in float dashed; flat in vec4 kind; uniform float dpr, here, time, dark; uniform vec3 paper; out vec4 o;
float one(float n) { return fract(sin(n * 12.9898 + kind.y * 3.7) * 43758.5453); }
// Silk lies in folds that run with the stream: there its fibres close up and elsewhere they part, but the stream's edge stays where it is.
float fold(float u, float run) { return u + u * (1.0 - u) * (0.46 * sin(run * 0.0098 + u * 4.4 + kind.y * 2.1) + 0.24 * sin(run * 0.0217 - u * 7.3 + kind.y * 4.7)); }
// A stream: its fibres, and the lights that ride on it.
vec4 silk(float r) {
  float N = max(1.0, floor(kind.x / mix(2.5, 1.9, step(1.5, dpr)) + 0.5)), u = clamp(side / wide + 0.5, 0.0, 1.0), way = along - time * 11.0, x = fold(u, way), tight = clamp((fold(u + 0.02, way) - fold(u - 0.02, way)) / 0.04, 0.4, 1.8), px = wide / N / tight, hair = 0.0, bead = 0.0; x *= N;
  for (int j = -1; j <= 1; j += 1) {
    float k = floor(x) + float(j); if (k < 0.0 || k > N - 0.5) continue;
    float h = one(k), g = one(k + 31.0), f = one(k + 77.0), run = along - time * (9.0 + 8.0 * g);
    float at = clamp(k + 0.5 + 0.34 * sin(run * 0.013 * (0.7 + 0.6 * f) + h * 40.0), 0.3, N - 0.3), d = abs(x - at) * px;
    float ends = smoothstep(0.0, 0.3, rest.x - 0.7 * h) * smoothstep(0.0, 0.3, rest.y - 0.7 * g);
    float own = clamp((0.34 + 0.3 * g * g - d) * dpr + 0.5, 0.0, 1.0) * clamp((0.68 + 0.6 * g * g) * dpr, 0.0, 1.0) * mix(0.25, 1.0, smoothstep(-0.7, 0.9, sin(run * 0.0105 + f * 50.0) + 0.6 * sin(run * 0.024 + h * 50.0)));
    hair = max(hair, own * ends);
    float each = 130.0 + 190.0 * f, q = (fract((along - time * (20.0 + 12.0 * h)) / each + g) - 0.5) * each, big = 0.6 + 0.8 * h * h * h + 0.022 * min(kind.x, 26.0);
    bead = max(bead, clamp((big - length(vec2(q, d))) * dpr + 0.5, 0.0, 1.0) * ends * step(0.45, f) * dark); // only in the dark: on white they would be specks of dirt
  }
  float edge = clamp((r - abs(side)) * dpr + 0.5, 0.0, 1.0), melt = clamp(min(rest.x, rest.y) * 1.4 - 0.2, 0.0, 1.0);
  vec3 ground = mix(paper, ink.rgb, clamp(mix(0.44, 0.28, dark) + mix(0.3, 0.26, dark) * (tight - 1.0) + 0.4 * lit, 0.0, 1.0)), star = mix(ink.rgb, vec3(1.0), 0.72);
  return vec4(mix(mix(ground, ink.rgb, hair), star, bead), max(edge * melt, edge * max(hair, bead)));
}
void main() {
  float r = wide * 0.5, e = r - end, gap = 1.0;
  if (dashed > 0.5) { float each = max(7.0, wide * 3.6), far = abs(fract(along / each) - 0.5) * each, one = each * 0.28; if (wide > 3.0) e = max(e, far - one + r); else gap = clamp((one - far) * dpr + 0.5, 0.0, 1.0); }
  float half_ = kind.x > 3.0 && e > 0.0 ? sqrt(max(r * r - e * e, 0.0)) : r;
  float a = clamp((half_ - abs(side)) * dpr + 0.5, 0.0, 1.0) * clamp(wide * dpr, 0.0, 1.0) * min(1.0, ink.a + lit * 0.6) * gap;
  vec3 c = ink.rgb;
  float s = kind.z;
  if (s > 0.0) { vec4 f = silk(half_); c = mix(c, f.rgb, s); a = mix(a, f.a * min(1.0, ink.a + lit * 0.6), s); }
  else a *= smoothstep(0.0, 1.0, min(rest.x, rest.y));
  o = vec4(c * a, a) * here;
}`;
