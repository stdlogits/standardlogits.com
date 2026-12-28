// The blossom the lights form, and the model's own 256 neurons as the seeds of a flower.
import { sizes } from "../../engine/maths";

export interface Flower { x: number; y: number; /** Half its width. */ r: number }
export function flowerPlan(w: number, h: number, wide: boolean): Flower {
  if (wide) { const r = Math.min(h * 0.49, w * 0.2); return { x: w * 0.3, y: h / 2, r }; }
  const r = Math.min(w * 0.46, h * (h < 360 ? 0.3 : 0.33)); return { x: w / 2, y: r + 2, r };
}
/** Somebody in the picture: the middle of the body, and how high the figure is. */
export interface Seat { x: number; y: number; H: number }
export type Way = [number, number, number, number, number, number, number, number];
/** Those who made it: 16 agents in two rows round the one that leads, and the ways their poems go: from an agent of the outer row to one of the inner, on to the lead agent, and from there between two petals into the flower's middle. */
export function team(w: number, h: number, wide: boolean) {
  const F = flowerPlan(w, h, wide), row = (at: (t: number) => Seat) => Array.from({ length: 8 }, (_, j) => at((j - 3.5) / 3.5));
  if (wide) {
    const free = w - F.x - F.r, left = F.x + F.r, H = Math.min(h * 0.088, free * 0.08), p = (h - H) / 2, a = Math.PI / 10, c = Math.cos(a), d = Math.sin(a);
    const lead = { x: left + free * 0.2, y: F.y + F.r * 0.34, H: Math.min(h * 0.27, free * 0.23) };
    return { F, lead, inner: row((t) => ({ x: left + free * (0.6 - 0.07 * t * t), y: h / 2 + t * p * 0.72 + H * 0.275, H })), outer: row((t) => ({ x: left + free * (0.94 - 0.1 * t * t), y: h / 2 + t * p + H * 0.275, H })),
      // (The petals meet a little below the middle.)
      last: [lead.x, lead.y, left + free * 0.02, lead.y, F.x + c * F.r * 0.9, F.y + (d * 0.9 + 0.05) * F.r, F.x + c * F.r * 0.15, F.y + (d * 0.15 + 0.05) * F.r] as Way };
  }
  const top = F.y + F.r, free = h - top, H = Math.min(free * 0.185, (w / 8) * 0.78), L = Math.min(free * 0.34, w * 0.2), lead = { x: F.x, y: top + free * 0.02 + L * 0.775, H: L };
  return { F, lead, inner: row((t) => ({ x: w / 2 + t * (w / 2 - H * 0.5) * 0.76, y: h - H * 1.55 - free * 0.075 * (1 + t * t) + H * 0.1, H })), outer: row((t) => ({ x: w / 2 + t * (w / 2 - H * 0.45), y: h - H * 0.225 - free * 0.05 * t * t, H })),
    last: [lead.x, lead.y, F.x, top, F.x, F.y + F.r * 0.6, F.x, F.y + F.r * 0.15] as Way };
}
/** The two places we made for it, its flower and a talk with it: the middle of each, half its height, and where its name begins (or, with `mid`, has its middle). */
export function places(w: number, h: number, wide: boolean) {
  const { big, small } = sizes(w, h), text = big * 2.85;
  if (wide) { const r = Math.min((h - text) * 0.485, w * 0.18), y = r + 2, name = Math.min(h - text, y + r) + big * 1.1; return [0.26, 0.74].map((x) => ({ x: x * w, y, r, tx: x * w, ty: name, mid: true })); }
  // The flower, with its name beside it, and the talk under them.
  const line = small * 12.8, gap = big * 0.9, r = Math.min(h * 0.18, (w - line - gap - 4) / 2), top = 2 * r + big * 1.5, end = h - text, x = Math.max(r + 2, (w - line - gap) / 2);
  return [{ x, y: r + 2, r, tx: x + r + gap, ty: r + 2 - big * 0.6, mid: false }, { x: w / 2, y: (top + end) / 2, r: (end - top) / 2, tx: w / 2, ty: end + big * 1.1, mid: true }];
}
/** Where the flower stands: in its first place, beside the line it writes, or as the first of the two places. */
export type Stand = "opened" | "opened-beside" | "opened-small";
export function flowerAt(at: Stand, w: number, h: number, wide: boolean): Flower {
  if (at === "opened-small") return places(w, h, wide)[0];
  const F = flowerPlan(w, h, wide); return wide && at === "opened-beside" ? { ...F, x: F.r + 6 } : F;
}
/** How long it takes from one to the next, in seconds: its petals (the lights) and its seeds (the picture) go together. */
export const WALK = 1.5;
/** How much of the flower the seeds fill; the petals stand round them. */
export const CORE = 0.65;
/** Neuron i's place, in parts of the seeds' half width: they stand as the seeds of a sunflower do, the first layer in the middle and the second round it. */
export function seat(i: number): [number, number] {
  const r = Math.sqrt((i + 0.5) / 256) * 0.9 + (i < 128 ? 0 : 0.055), turn = i * Math.PI * (3 - Math.sqrt(5));
  return [r * Math.cos(turn), r * Math.sin(turn)];
}
/** How wide a neuron is, in parts of the same. */
export const SEED = 0.083;
