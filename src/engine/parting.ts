// What a hand does to the aurora: the light parts around it. The plane the aurora is seen on is a sheet of points, each with
// a place it belongs to. A hand that moves through it pushes them to either side of its way, the faster the wider. They swing
// out a little further behind it and then drift back, each fold in its own time.

import { clamp, smooth } from "./maths";

/** How many points the sheet has, about. */
const MANY = 6400;

export class Parting {
  cols = 0; rows = 0; /** How large its measures are in this window: 1 on a laptop. */ size = 1;
  /** For the shaders, four numbers a point: how far it has gone from its place (px, across and down), how much the lights there glow, and how far they are scattered. */
  out = new Float32Array(0);
  /** Where the sheet lies on the aurora's plane: its left and upper edge, its width and its height. */
  box: [number, number, number, number] = [0, 0, 1, 1];
  /** Whether any of it is out of its place, and whether it still moves. */
  open = false; live = false; /** How far the point that has gone furthest is from its place, px. */ far = 0;
  private v = new Float32Array(0); private was = new Float32Array(0); private pace = new Float32Array(0); private pin = new Float32Array(0);

  /** Lays the sheet out for a window of this size. While it is open it stays as it is when only the height changes a little, as a phone's does when the browser's bars go. */
  lay(w: number, h: number) {
    const x = -0.08 * w, y = -0.12 * h, W = 1.16 * w, H = 1.24 * h, g = Math.sqrt((W * H) / MANY), cols = Math.ceil(W / g) + 1, rows = Math.ceil(H / g) + 1;
    if (this.box[2] === W && (this.box[3] === H || (this.open && Math.abs(this.box[3] / H - 1) < 0.3))) return;
    this.box = [x, y, W, H]; this.size = clamp(Math.sqrt(w * h) / 1100, 0.55, 1.6); this.cols = cols; this.rows = rows; const n = cols * rows;
    this.out = new Float32Array(n * 4); this.v = new Float32Array(n * 2); this.was = new Float32Array(n * 2); this.pace = new Float32Array(n); this.pin = new Float32Array(n); this.open = this.live = false;
    for (let j = 0, i = 0; j < rows; j += 1) for (let c = 0; c < cols; c += 1, i += 1) {
      const p = x + (c / (cols - 1)) * W, q = y + (j / (rows - 1)) * H;
      this.pace[i] = 1.9 * (1 + 0.22 * Math.sin(p * 0.031 + 1.4 * Math.sin(q * 0.007)) + 0.14 * Math.sin(p * 0.083 - q * 0.011 + 2));
      this.pin[i] = smooth(clamp(Math.min(c, cols - 1 - c, j, rows - 1 - j) / 3));
    }
  }
  /** Goes over the points around a place. */
  private near(x0: number, y0: number, x1: number, y1: number, far: number, f: (i: number, x: number, y: number) => void) {
    const { cols, rows } = this, [x, y, W, H] = this.box, gx = W / (cols - 1), gy = H / (rows - 1), to = (v: number, most: number) => clamp(v, 0, most);
    const a = to(Math.floor((Math.min(x0, x1) - far - x) / gx), cols), b = to(Math.ceil((Math.max(x0, x1) + far - x) / gx) + 1, cols), c = to(Math.floor((Math.min(y0, y1) - far - y) / gy), rows), d = to(Math.ceil((Math.max(y0, y1) + far - y) / gy) + 1, rows);
    for (let j = c; j < d; j += 1) for (let i = a; i < b; i += 1) f(j * cols + i, x + i * gx, y + j * gy);
    this.open = true;
  }
  /** How far a point at a distance `b` from the hand's way gives room: everything within `r` goes to its edge, and what is there closes up. */
  private room(b: number, r: number, far: number) { return (Math.cbrt(b * b * b + r * r * r) - b) * smooth(clamp((far - b) / (0.7 * far))); }
  /** A hand goes from one place to another in the direction (`ux`, `uy`), and what is in its way gives room, up to `r` to either side. `heat`: how much of the lights it sets off. */
  stroke(x0: number, y0: number, x1: number, y1: number, ux: number, uy: number, r: number, heat: number, dt: number) {
    const L = Math.max(0, (x1 - x0) * ux + (y1 - y0) * uy), far = 3.2 * r, bow = 1.2 * r, k = 1 - Math.exp(-dt * 42), { out, v, pin } = this;
    this.near(x0, y0, x1, y1, far, (i, x, y) => {
      const a = (x - x1) * ux + (y - y1) * uy; if (a > bow || a + L < -0.5 * r) return;
      const b = (y - y1) * ux - (x - x1) * uy, B = Math.abs(b), q = a > 0 ? r * (1 - smooth(a / bow)) : r; if (B > far || q < 0.5) return;
      const n = 4 * i, side = b < 0 ? -1 : 1, t = this.room(B, q, far) * pin[i], fx = out[n], fy = out[n + 1], lack = t - side * (fy * ux - fx * uy);
      out[n + 2] = Math.max(out[n + 2], heat * (q / r) * Math.exp(-((B / (1.25 * r)) ** 2)) * pin[i]);
      if (lack <= 0) return;
      // It is also taken along a little, as folds are that a hand runs through.
      const along = 0.3 * q * Math.exp(-((B / r) ** 2)) * pin[i], tx = ux * along - uy * side * t, ty = uy * along + ux * side * t;
      out[n] += (tx - fx) * k; out[n + 1] += (ty - fy) * k; v[2 * i] = 5 * (ux * along * 0.4 - uy * side * lack); v[2 * i + 1] = 5 * (uy * along * 0.4 + ux * side * lack);
    });
  }
  /** Lets go of everything at once. */
  still() { this.out.fill(0); this.v.fill(0); this.was.fill(0); this.open = this.live = false; }
  tick(dt: number) {
    if (!this.open) return;
    const { out, v, was, pace, cols, rows } = this, n = cols * rows, cool = Math.exp(-dt * 0.95), loose = 1 - Math.exp(-dt * 5.5), stiff = Math.min(0.2, (2600 * dt * (rows - 1) ** 2) / this.box[3] ** 2);
    let most = 0, moved = 0, far = 0;
    // The rays are stiff: what happens to one runs up and down along it.
    for (let i = cols; i < n - cols; i += 1) for (let c = 0; c < 2; c += 1) { const at = 4 * i + c; out[at] += stiff * (out[at - 4 * cols] + out[at + 4 * cols] - 2 * out[at]); }
    for (let i = 0; i < n; i += 1) {
      const at = 4 * i, w = pace[i], e = Math.exp(-w * dt);
      for (let c = 0; c < 2; c += 1) { const x = out[at + c], s = v[2 * i + c], f = s + w * x; out[at + c] = (x + f * dt) * e; v[2 * i + c] = (s - w * f * dt) * e; moved = Math.max(moved, Math.abs(out[at + c] - was[2 * i + c])); far = Math.max(far, Math.abs(out[at + c])); was[2 * i + c] = out[at + c]; }
      const heat = (out[at + 2] *= cool), d = (heat - out[at + 3]) * loose; out[at + 3] += d; moved = Math.max(moved, Math.abs(d) * 40); most = Math.max(most, heat * 60);
    }
    this.far = far * 1.42; this.live = moved > 2 * dt; if (Math.max(most, far) < 0.3) this.still();
  }
}

/** The same in GLSL. `parted`: 0 while the sheet lies still, or how large its measures are in this window. */
export const PARTING_GLSL = `
uniform highp sampler2D sheet; uniform vec4 cloth; uniform float parted;
// How far a place has gone, how much its lights glow and how far they are scattered: a cubic B-spline out of four linear lookups, smooth in its slope too.
vec4 gone(vec2 p) {
  vec2 n = vec2(textureSize(sheet, 0)), q = clamp((p - cloth.xy) / cloth.zw, 0.0, 1.0) * (n - 1.0), i = floor(q), f = q - i, g = 1.0 - f;
  vec2 w0 = g * g * g / 6.0, w1 = (3.0 * f * f * f - 6.0 * f * f + 4.0) / 6.0, w3 = f * f * f / 6.0, a = w0 + w1, b = 1.0 - a, A = (i - 0.5 + w1 / a) / n, B = (i + 1.5 + w3 / b) / n;
  return a.y * (a.x * textureLod(sheet, A, 0.0) + b.x * textureLod(sheet, vec2(B.x, A.y), 0.0)) + b.y * (a.x * textureLod(sheet, vec2(A.x, B.y), 0.0) + b.x * textureLod(sheet, B, 0.0));
}
// The edges of an opening fray and curl a little.
vec2 fray(vec2 p, float t) {
  vec2 q = p * 0.019 / parted, r = p * 0.043 / parted + 3.1;
  return parted * (13.0 * vec2(cos(q.x + 0.6 * t) * cos(1.3 * q.y + 1.7), sin(q.x + 0.6 * t) * sin(1.3 * q.y + 1.7) * 0.77) + 6.0 * vec2(cos(r.x - 0.9 * t) * cos(1.2 * r.y), sin(r.x - 0.9 * t) * sin(1.2 * r.y) * 0.83));
}`;
