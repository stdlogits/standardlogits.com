// Many directions from one point, as a ball of arrows. The three that have a name stand at right angles to each other, and the
// ball turns so that the one being looked at points along the room.

import { mulberry, TAU } from "../../engine/maths";

export type Vec = [number, number, number]; // right, down, towards us
const GOLD = Math.PI * (3 - Math.sqrt(5));
const AXIS: Vec = [0.268, 0.142, 0.953]; // the three axes lie the same way round it

/** The three axes with the first of them along the room, slightly towards us. */
const A = 0.36, B = 0.62, S0: Vec = [Math.cos(A), 0, Math.sin(A)];
const S1: Vec = [-Math.sin(A) * Math.sin(B), -Math.cos(B), Math.cos(A) * Math.sin(B)], S2: Vec = [-Math.sin(A) * Math.cos(B), Math.sin(B), Math.cos(A) * Math.cos(B)];
const sum = [0, 1, 2].map((i) => S0[i] + S1[i] + S2[i]), len = Math.hypot(...sum);
AXIS.splice(0, 3, ...(sum.map((v) => v / len) as Vec));
function around(v: Vec, k: Vec, a: number): Vec {
  const c = Math.cos(a), s = Math.sin(a), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c);
  return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d];
}
/** Directions spread evenly over the ball, none of them close to the three with names. */
export function many(n: number): Vec[] {
  const r = mulberry(5), out: Vec[] = [];
  for (let i = 0; i < n; i += 1) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * GOLD + (r() - 0.5) * 0.25; const v: Vec = [Math.cos(a) * q, y, Math.sin(a) * q]; if (Math.max(...v) < 0.93) out.push(v); }
  return out;
}
/** How the ball stands when the direction `turn` is looked at (0, 1 or 2, or on the way between them), tilted a little by the pointer. */
export function stand(turn: number, yaw: number, pitch: number, up: boolean) {
  const third = TAU / 3, axes = [0, 1, 2].map((j) => {
    let [x, y, z] = around(S0, AXIS, third * (j - turn) * SIGN);
    [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
    [y, z] = [y * Math.cos(pitch) + z * Math.sin(pitch), z * Math.cos(pitch) - y * Math.sin(pitch)];
    return (up ? [y, -x, z] : [x, y, z]) as Vec;
  });
  return (v: Vec): Vec => [0, 1, 2].map((i) => v[0] * axes[0][i] + v[1] * axes[1][i] + v[2] * axes[2][i]) as Vec;
}
const SIGN = Math.hypot(...around(S0, AXIS, TAU / 3).map((v, i) => v - S1[i])) < 0.01 ? 1 : -1;
