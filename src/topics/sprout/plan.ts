// The plant the lights form. At first a seedling with two leaves; grown, a branch with a leaf for each of the model's 16
// layers, in the order the text goes through them, a little apart after every block of four. The lights
// (src/engine/formations.ts) stand by the same plan.
import { clamp, lerp, smooth } from "../../engine/maths";

export const LAYERS = 16;
/** Every fourth layer is bilinear triply gated attention, the others are bilinear Gated DeltaNet. */
export const attends = (l: number) => l % 4 === 3;

export type Bend = [number, number, number, number, number, number, number, number];
export interface Leaf {
  /** Where it leaves the stem, which way it goes (radians, 0 to the right, down positive), and how long and how wide it is. */
  x: number; y: number; turn: number; long: number; wide: number;
  /** How far it bends on its way, as a share of its length: over zero to its right. */
  bow: number;
  /** How far up the stem it is, 0 to 1. */
  at: number;
}
export interface Plant { stem: Bend; /** The stem's width at its root and at its tip. */ thick: [number, number]; leaves: Leaf[] }

export const along = ([x0, y0, ax, ay, bx, by, x1, y1]: Bend, t: number): [number, number, number, number] => {
  const q = 1 - t, dx = 3 * q * q * (ax - x0) + 6 * q * t * (bx - ax) + 3 * t * t * (x1 - bx), dy = 3 * q * q * (ay - y0) + 6 * q * t * (by - ay) + 3 * t * t * (y1 - by), l = Math.hypot(dx, dy) || 1;
  return [q * q * q * x0 + 3 * q * q * t * ax + 3 * q * t * t * bx + t * t * t * x1, q * q * q * y0 + 3 * q * q * t * ay + 3 * q * t * t * by + t * t * t * y1, dx / l, dy / l];
};
/** A place in a leaf: t of the way to its tip, and s of the way (-1 to 1) from its middle to an edge. */
export function inLeaf(l: Leaf, t: number, s: number): [number, number] {
  const c = Math.cos(l.turn), n = Math.sin(l.turn), a = t * l.long, b = l.bow * l.long * t * t + (s * l.wide) / 2;
  return [l.x + a * c - b * n, l.y + a * n + b * c];
}

/** A seedling that is `d` high, its middle at x and its foot at y: its two leaves are the two halves of the model. */
function seedling(x: number, y: number, d: number): Plant {
  const stem: Bend = [x - d * 0.075, y, x - d * 0.095, y - d * 0.24, x + d * 0.03, y - d * 0.3, x + d * 0.005, y - d * 0.52], [X, Y] = [stem[6], stem[7]];
  return { stem, thick: [d * 0.027, d * 0.019], leaves: [
    { x: X + d * 0.012, y: Y + d * 0.012, turn: -2.7, long: d * 0.56, wide: d * 0.27, bow: 0.2, at: 1 },
    { x: X - d * 0.012, y: Y + d * 0.012, turn: -0.8, long: d * 0.66, wide: d * 0.31, bow: 0.17, at: 1 },
  ] };
}
/** The same as a mark, in a square that is `d` wide with its middle at x, y (topics/open-source). */
export const markPlan = (m: { x: number; y: number; d: number }): Plant => seedling(m.x - m.d * 0.02, m.y + m.d * 0.47, m.d * 0.94);
export const seedPlan = (w: number, h: number, wide: boolean): Plant => { const d = wide ? Math.min(h, w * 0.62) : Math.min(w * 0.9, h * 0.8); return seedling(w / 2, wide ? h * 0.99 : h * 0.47 + d * 0.5, d); };

/** Two of them side by side, each with half of the lights: the same model trained twice. `x`: the middle of each. */
export interface Twins { plants: Plant[]; x: number[]; foot: number; d: number }
export function twinPlan(w: number, h: number, wide: boolean): Twins {
  const d = wide ? Math.min(h * 0.74, h - 104, w * 0.36) : Math.min(w * 0.46, h * 0.5), x = wide ? [w / 2 - Math.max(d * 0.86, w * 0.24), w / 2 + Math.max(d * 0.86, w * 0.24)] : [w * 0.25, w * 0.75], foot = wide ? d + h * 0.01 : h * 0.4 + d * 0.5;
  return { plants: x.map((q) => seedling(q, foot, d)), x, foot, d };
}

/** The branch. In a high room it leaves the lower quarter to what is written. */
export const high = (h: number) => Math.min(0.74, 1 - 106 / h);
export function branchPlan(w: number, h: number, wide: boolean): Plant {
  const leaves: Leaf[] = [], H = wide ? h : h * high(h);
  const stem: Bend = wide ? [w * 0.008, h * 0.91, w * 0.27, h * 0.71, w * 0.62, h * 0.68, w * 0.875, h * 0.3] : [w * 0.46, H * 0.995, w * 0.6, H * 0.66, w * 0.4, H * 0.36, w * 0.5, H * 0.19];
  const gap = 0.55, all = LAYERS - 1 + 3 * gap, first = wide ? 0.06 : 0.08, long = wide ? Math.min(h * 0.43, w * 0.185) : Math.min(w * 0.44, H * 0.4);
  for (let l = 0; l < LAYERS; l += 1) {
    const last = l === LAYERS - 1, at = last ? 1 : lerp(first, wide ? 0.985 : 0.97, (l + Math.floor(l / 4) * gap) / all), [x, y, dx, dy] = along(stem, at), side = l % 2 ? 1 : -1, up = Math.atan2(dy, dx);
    // The leaves are longest in the middle of the branch, and lie closer to it toward the tip.
    const size = lerp(0.74, 1, smooth(1 - Math.abs(l - 7) / 9)) * (last ? (wide ? 1.05 : 0.9) : 1), lean = last ? 0 : wide ? lerp(1.02, 0.62, l / 15) : lerp(1.2, 0.72, (l / 15) ** 1.6);
    leaves.push({ x, y, turn: up + side * lean, long: long * size, wide: long * size * (wide ? (attends(l) ? 0.42 : 0.33) : attends(l) ? 0.3 : 0.25), bow: last ? -0.05 : -side * (wide ? 0.13 : 0.1), at });
  }
  return { stem, thick: wide ? [clamp(h * 0.017, 5, 11), clamp(h * 0.008, 2.6, 5)] : [6, 3], leaves };
}

/** Close up on the third block, layers 8 to 11: its four leaves stand in a row over the sentence (beside it where the room is high), and the rest of the branch is outside the window. */
export const BLOCK = 2;
export interface Close extends Plant { nodes: { x: number; y: number }[] }
export function blockPlan(w: number, h: number, wide: boolean, size: number): Close {
  const leaves: Leaf[] = [], nodes: Close["nodes"] = [], pitch = wide ? w * 0.235 : (h - size) / 4.1, base = wide ? h * 0.52 : w * 0.56, from = wide ? w * 0.09 : h - size * 1.1;
  const long = wide ? Math.min(h * 0.53, w * 0.2) : Math.min(w * 0.42, pitch * 1.45);
  for (let l = 0; l < LAYERS; l += 1) {
    const k = l - 4 * BLOCK, far = k < 0 ? -2.2 : k > 3 ? 2.2 : 0, at = from + (wide ? 1 : -1) * (k + far) * pitch, x = wide ? at : base, y = wide ? base : at;
    if (k >= 0 && k < 4) nodes.push({ x, y });
    leaves.push({ x, y, turn: wide ? -1.02 : -0.5, long, wide: long * (attends(l) ? 0.44 : 0.36), bow: 0.13, at: 0.5 });
  }
  // Where the room is high the branch ends inside it, clear of the page's title.
  const a = wide ? -200 : h + 4, b = wide ? w + 200 : nodes[3].y - pitch * 0.5, stem: Bend = wide ? [a, base, lerp(a, b, 0.33), base, lerp(a, b, 0.67), base, b, base] : [base, a, base, lerp(a, b, 0.33), base, lerp(a, b, 0.67), base, b];
  return { stem, thick: wide ? [7, 7] : [6, 2.5], leaves, nodes };
}
