import data from "./data.json";
import { clamp, lerp } from "../../engine/maths";
import { measure } from "../../engine/measure";

// Words by where their vectors lie. The places come from the model's own numbers (docs/SOURCES.md, words.json); here they
// are spread out so that every word can be read.

export const WORDS = data.words as [string, number, number][], NEAR = data.near as number[][];
export const at = (w: string) => WORDS.findIndex((x) => x[0] === w);
/** The words of the map. Those of a line lie close together. */
const GROUPS = [["owl", "eagle", "hawk"], ["day", "night", "morning"], ["hand", "eye", "nose"], ["cheese", "bread", "milk"]].map((g) => g.map(at));

export const TALL = 1.95, PAD = 0.62;
export const wide = (word: string, size: number, weight = 500) => (measure(word, 100, weight) / 100 + 2 * PAD) * size;
export interface Spot { x: number; y: number; w: number; h: number }

/** Pushes boxes apart until none is nearer to another than `gap`; each stays as near to its home as it can. They give way to the side where they are further apart already. */
function apart(b: Spot[], gap: number, w = Infinity, h = Infinity) {
  const home = b.map((s) => ({ x: s.x, y: s.y }));
  for (let r = 0; r < 240; r += 1) {
    const back = 0.08 * (1 - r / 160);
    if (back > 0) b.forEach((s, i) => { s.x += (home[i].x - s.x) * back; s.y += (home[i].y - s.y) * back; });
    for (let i = 0; i < b.length; i += 1) for (let j = i + 1; j < b.length; j += 1) {
      const p = b[i], q = b[j], dx = q.x - p.x, dy = q.y - p.y, ox = (p.w + q.w) / 2 + gap - Math.abs(dx), oy = (p.h + q.h) / 2 + gap - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (Math.abs(dx) / (p.w + q.w) > Math.abs(dy) / (p.h + q.h)) { const k = (Math.sign(dx || i - j) * ox) / 2; p.x -= k; q.x += k; } else { const k = (Math.sign(dy || i - j) * oy) / 2; p.y -= k; q.y += k; }
    }
    if (w < Infinity) for (const s of b) { s.x = clamp(s.x, s.w / 2, w - s.w / 2); s.y = clamp(s.y, s.h / 2, h - s.h / 2); }
  }
}
/** Where each stands from the first to the last, 0 to 1: half by its number, half by its place in the order, so that the room is used evenly. */
const even = (v: number[]) => { const lo = Math.min(...v), hi = Math.max(...v), order = [...v].sort((a, b) => a - b); return v.map((x) => ((x - lo) / (hi - lo) + order.indexOf(x) / (v.length - 1)) / 2); };
const maps = new Map<string, Record<number, Spot>>();
/** Where the words stand in a room of w by h. */
export function mapOf(w: number, h: number, size: number) {
  const key = `${w}|${h}|${size}|${measure("owl", 1000).toFixed(0)}`, had = maps.get(key);
  if (had) return had;
  const mean = (g: number[], k: 1 | 2) => g.reduce((a, i) => a + WORDS[i][k], 0) / g.length, groups = GROUPS.map((g) => {
    const cx = mean(g, 1), cy = mean(g, 2), far = Math.max(...g.map((i) => Math.hypot(WORDS[i][1] - cx, WORDS[i][2] - cy)));
    const spots = g.map((i): Spot => ({ x: ((WORDS[i][1] - cx) / far) * size * 1.6, y: ((WORDS[i][2] - cy) / far) * size * 1.1, w: wide(WORDS[i][0], size), h: size * TALL }));
    apart(spots, size * 0.34);
    const l = Math.min(...spots.map((s) => s.x - s.w / 2)), r = Math.max(...spots.map((s) => s.x + s.w / 2)), t = Math.min(...spots.map((s) => s.y - s.h / 2)), b = Math.max(...spots.map((s) => s.y + s.h / 2));
    return { g, spots, cx, cy, mx: (l + r) / 2, my: (t + b) / 2, w: r - l, h: b - t };
  });
  const X = even(groups.map((g) => g.cx)), Y = even(groups.map((g) => g.cy)), boxes = groups.map((g, k): Spot => ({ x: lerp(g.w / 2, w - g.w / 2, X[k]), y: lerp(g.h / 2, h - g.h / 2, Y[k]), w: g.w, h: g.h }));
  apart(boxes, size * 1.1, w, h);
  const out: Record<number, Spot> = {};
  groups.forEach((g, k) => g.g.forEach((i, j) => { const s = g.spots[j]; out[i] = { ...s, x: boxes[k].x + s.x - g.mx, y: boxes[k].y + s.y - g.my }; }));
  if (maps.size > 24) maps.clear();
  maps.set(key, out);
  return out;
}

type Way = [number, number];
/** The seats round a word, as directions, in a wide room and in a narrow one. The first is over it. */
const turn = (deg: number): Way => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)], SEATS = { wide: [0, 72, 144, 216, 288].map(turn), tall: [0, 58, 149, 211, 302].map(turn) };
/** Every order of k things. */
const orders = (k: number): number[][] => (k ? orders(k - 1).flatMap((o) => Array.from({ length: k }, (_, i) => [...o.slice(0, i), k - 1, ...o.slice(i)])) : [[]]);
const ORDERS = orders(5);
/** The five nearest of word i, each on the seat that lies most in its direction. */
export function round(i: number, tall: boolean, towards: (j: number) => Way) {
  const seats = tall ? SEATS.tall : SEATS.wide;
  const dirs = NEAR[i].map((j) => { const [x, y] = towards(j), d = Math.hypot(x, y) || 1; return [x / d, y / d]; });
  let best = ORDERS[0], most = -Infinity;
  for (const o of ORDERS) { const fit = o.reduce((a, seat, k) => a + dirs[k][0] * seats[seat][0] + dirs[k][1] * seats[seat][1], 0); if (fit > most) { most = fit; best = o; } }
  return Object.fromEntries(NEAR[i].map((j, k) => [j, seats[best[k]]])) as Record<number, Way>;
}
/** How far it is from the middle of a box to its edge in a direction. */
export const reach = (w: number, h: number, [dx, dy]: Way) => Math.min(w / 2 / Math.max(Math.abs(dx), 1e-6), h / 2 / Math.max(Math.abs(dy), 1e-6));
