// The fields one writes in are panes of clear glass under the aurora. Their upper edge is rounded, and there, seen almost edge
// on, the glass has a sheen of the sky: its light as far as glass gives it back that isn't a mirror, all of it across the
// pane's own width, soft, and gone before the words. The rest of the pane is clear. It is the sky of this very moment, so it
// moves and changes its colours when the aurora does.

import type { Palette } from "./colour";
import { program, type Program } from "./gl";
import type { SkyState } from "./sky";

const REACH = 56;
const PANE_V = `
uniform vec4 box; uniform vec2 size; uniform float top; out vec2 p;
void main() { p = box.xy - ${REACH}.0 + vec2(gl_VertexID & 1, gl_VertexID >> 1) * (box.zw + ${2 * REACH}.0); gl_Position = vec4((p + vec2(0.0, top)) / size * vec2(2, -2) + vec2(-1, 1), 0.0, 1.0); }`;
const PANE_F = `
in vec2 p; uniform vec4 box, frame; uniform vec2 size; uniform sampler2D haze; uniform float bend, dpr, dark, much, near, power, deepest, time; uniform vec3 paper, ink, wash, deep, mid, late; out vec4 o;
float edge(vec2 q, vec2 h) { vec2 d = abs(q) - h + bend; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - bend; }
// The sky about a place, wide enough that a single fold makes no spot: how much light there is of it, and which of its colours.
vec2 sky(vec2 at) {
  vec4 g = vec4(0.0); float all = 0.0;
  for (int i = -3; i <= 3; i += 1) { float k = float(i), w = exp(-0.22 * k * k); g += w * texture(haze, vec2((at.x + 0.028 * k * size.x - frame.x) / frame.z, 1.0 - (at.y - frame.y) / frame.w)); all += w; }
  g /= all;
  float low = g.x * 0.082, high = g.z * 0.037; return vec2(low + high, (g.y * 0.082 + g.w * 0.037) / max(low + high, 1e-5));
}
vec3 tone(float v) { return v < 0.5 ? mix(deep, mid, v * 2.0) : mix(mid, late, v * 2.0 - 1.0); }
void main() {
  vec2 h = box.zw * 0.5, q = p - box.xy - h; float s = edge(q, h), in_ = clamp(0.5 - s * dpr, 0.0, 1.0);
  float under = smoothstep(${(REACH * 0.6).toFixed(1)}, -14.0, edge(q - vec2(0.0, 12.0), h - 6.0)); vec4 shade = vec4(ink * (1.0 - dark), 1.0) * under * under * mix(0.10 + 0.07 * near, 0.45, dark) * (1.0 - in_);
  // How far under the pane's upper contour this place is, and how much that contour faces the sky.
  float past = clamp((abs(q.x) - h.x + bend) / bend, 0.0, 1.0), up = sqrt(1.0 - past * past), v = q.y + h.y - bend * (1.0 - up), reach = min(h.y * 1.1, 46.0) * (0.94 + 0.12 * near), d = clamp(v / reach, 0.0, 1.0);
  // The deeper in the glass, the higher in the sky, and the less still is the picture.
  float small = size.x * 0.94 / box.z; vec2 at = vec2(size.x * 0.5 + q.x * small, deepest * 0.285 - v * max(small, 1.6) * 1.25); at.x += small * d * (1.3 * sin(v * 0.17 - time * 0.9 + q.x * 0.013) + 0.8 * sin(v * 0.11 + time * 0.6 - q.x * 0.031));
  vec2 l = sky(at); float a = 1.0 - exp(-2.2 * l.x * power), fall = 1.0 - d; fall = fall * fall * (3.0 - 2.0 * fall) * fall;
  float k = mix(0.3, 1.0, a) * a * fall * smoothstep(0.0, 1.0, up) * mix(0.46, 0.55, dark) * (0.9 + 0.2 * near);
  vec3 ground = mix(paper, wash, 0.8 * dark), c = tone(clamp(l.y, 0.0, 1.0)), x = mix(ground, mix(c, vec3(1.0), 0.2 * dark * a * a), k);
  // The edge catches a little more of the same light.
  vec2 e = q - clamp(q, bend - h, h - bend); float top = smoothstep(0.0, 1.0, -e.y / max(length(e), 1e-3)), hair = smoothstep(1.5, 0.2, abs(s + 0.6));
  x = mix(x, c, hair * top * a * mix(0.18, 0.3, dark)); x = mix(x, ink, hair * mix(0.07, 0.10, dark) * (1.0 - 0.6 * top));
  o = (vec4(x, 1.0) * in_ * mix(0.92, 0.88, dark) + shade) * much;
}`;

/** A pane: where it is, how round, how much of it is there, and how near somebody is to using it. */
export interface Glazed { x: number; y: number; w: number; h: number; bend: number; much: number; near: number }
export class Panes {
  private p: Program;
  constructor(private gl: WebGL2RenderingContext) { this.p = program(gl, PANE_V, PANE_F); }
  get ready() { return this.p.ready(); }
  draw(all: Glazed[], air: { haze: WebGLTexture; frame: [number, number, number, number] } | null, s: SkyState, C: Palette, w: number, h: number, dpr: number) {
    if (!all.length || !air) return;
    const gl = this.gl, u = this.p.u, [deep, mid, late] = s.air;
    gl.bindVertexArray(null); gl.useProgram(this.p.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, air.haze);
    gl.uniform1i(u("haze"), 0); gl.uniform1f(u("time"), s.time); gl.uniform2f(u("size"), w, h); gl.uniform1f(u("top"), s.top); gl.uniform4f(u("frame"), ...air.frame); gl.uniform1f(u("dpr"), dpr); gl.uniform1f(u("dark"), C.dark); gl.uniform1f(u("power"), Math.max(s.glow, 0.8)); gl.uniform1f(u("deepest"), s.fade[0]);
    gl.uniform3f(u("paper"), ...C.paper); gl.uniform3f(u("ink"), ...C.ink); gl.uniform3f(u("wash"), ...C.wash2); gl.uniform3f(u("deep"), ...deep); gl.uniform3f(u("mid"), ...mid); gl.uniform3f(u("late"), ...late);
    for (const f of all) { gl.uniform4f(u("box"), f.x, f.y, f.w, f.h); gl.uniform1f(u("bend"), Math.min(f.bend, f.h / 2, f.w / 2)); gl.uniform1f(u("much"), f.much); gl.uniform1f(u("near"), f.near); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  free() { this.gl.deleteProgram(this.p.p); }
}
