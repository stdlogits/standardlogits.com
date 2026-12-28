import data from "./data.json";
import { clamp } from "../../engine/maths";
import type { Play } from "../../engine/play";

export interface Sentence { x: number; y: number; true: boolean; city: string; land: string }
const some = (fresh: number): Sentence[] => (data.points as [number, number, number, number, string, string][]).filter((p) => p[3] === fresh).map(([x, y, t, , city, land]) => ({ x, y, true: !!t, city, land }));
/** The 80 sentences the probe is fitted to, and 40 new ones. */
export const OLD = some(0), NEW = some(1);

type Spot = [x: number, y: number];
export interface Plan {
  /** The field the dots stand in; under it is a strip for what is written. */
  h: number; cx: number; cy: number; strip: number;
  /** The two that are there from the start: how large they are, and how high they stand. */
  first: number; y: number;
  /** How large the dots are after that, and where each stands. */
  d: number; dn: number; old: Spot[]; fresh: Spot[];
  /** The new ones from the lowest place to the highest: the lowest goes in first. */
  turn: number[];
  /** Where the arrow covers the fewest dots, how far below the middle, and how long it is. */
  off: number; arrow: number;
  /** How far the direction moves a dot when it is added: as far as the two kinds lie apart on average. */
  push: number;
}
let kept: { key: string; at: Pick<Plan, "old" | "fresh" | "turn" | "off" | "push"> } | undefined;
export function plan(s: Play): Plan {
  const w = s.w, strip = s.big * 2.1, h = s.h - strip, cx = w / 2, cy = h / 2, d = clamp(Math.sqrt(w * h) * 0.027, 9, 28), dn = d * 1.35, arrow = clamp(w * 0.2, 64, 240), key = `${Math.round(w)}|${Math.round(h)}`;
  if (kept?.key !== key) {
    const old = spread(OLD, w, h, d), fresh = spread(NEW, w, h, dn), turn: number[] = [];
    fresh.map(([, y], k) => [y, k]).sort((a, b) => b[0] - a[0]).forEach(([, k], n) => { turn[k] = n; });
    const under = (y: number) => [...old, ...fresh].filter((p) => Math.abs(p[0] - cx) < arrow * 0.56 + dn && Math.abs(p[1] - y) < dn * 0.5 + 16 * s.k + 6).length, tries = Array.from({ length: 28 }, (_, i) => h * (0.52 + 0.0135 * i)), off = tries.reduce((a, b) => (under(b) < under(a) ? b : a)) - cy;
    const no = fresh.filter((_, k) => !NEW[k].true).map((q) => q[0]), push = Math.min(Math.max((2 * no.reduce((a, x) => a + cx - x, 0)) / no.length, cx - Math.min(...no) + dn), w - dn * 0.5 - Math.max(...no));
    kept = { key, at: { old, fresh, turn, off, push } };
  }
  return { h, cx, cy, strip, d, dn, arrow, ...kept.at, first: clamp(Math.min(w * 0.15, h * 0.24), 40, 124), y: h * 0.4 };
}
/** Every dot at its measured place, moved a little where two would touch, and never across the line. */
function spread(all: Sentence[], w: number, h: number, d: number) {
  const cx = w / 2, edge = clamp(d * 1.2, 14, 34), kx = (w / 2 - d * 0.7) / 1.62, ky = (h - 2 * edge) / 4.68, home = all.map((q): Spot => [cx + q.x * kx, h / 2 - (q.y - 0.425) * ky]), at = home.map((p): Spot => [...p]), far = d * 1.16;
  // At its ends the line has a round handle, and needs more room.
  const free = (y: number) => (Math.min(y, h - y) < d * 2.4 ? d * 1.5 + 8 : d / 2 + 7);
  // No dot is moved so far that others than its neighbours could come to touch it.
  const close: [Spot, Spot][] = [];
  for (let i = 0; i < at.length; i += 1) for (let j = 0; j < i; j += 1) if (Math.hypot(home[i][0] - home[j][0], home[i][1] - home[j][1]) < far * 4) close.push([at[i], at[j]]);
  for (let n = 0; n < 160; n += 1) {
    for (const [p, q] of close) {
      const dx = p[0] - q[0], dy = p[1] - q[1], l2 = dx * dx + dy * dy;
      if (l2 < far * far) { const l = Math.sqrt(l2) || 0.01, k = ((far - l) / l) * 0.5; p[0] += dx * k; p[1] += dy * k; q[0] -= dx * k; q[1] -= dy * k; }
    }
    at.forEach((p, i) => { const side = all[i].x > 0 ? 1 : -1; if (n < 120) { p[0] += (home[i][0] - p[0]) * 0.04; p[1] += (home[i][1] - p[1]) * 0.04; } p[0] = cx + side * clamp(side * (p[0] - cx), free(p[1]), w / 2 - d / 2); p[1] = clamp(p[1], edge - d / 2, h - edge + d / 2); });
  }
  return at;
}
