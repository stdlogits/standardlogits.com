// The last picture: all the lights settle into our name, the model's first layer in its first letter and the last in its last.

import { clamp, sideways } from "../engine/maths";
import { measure } from "../engine/measure";
import type { Scene } from "../engine/play";
import { stage, ui } from "../engine/stage.svelte";
import { glasses, looking } from "./glasses";

export const TIGHT = -0.035;
const long = (t: string) => measure(t, 1, 600, true) + TIGHT * (t.length - 1);
/** What the page has over our name (End.svelte), as far down as it reaches in the picture's room, and how much further down than that room the page itself goes. */
const page = { over: 0, foot: 0 };
/** Measures both. True if they have changed. */
export function around(room: HTMLElement, foot = 0) {
  const over = room.querySelector<HTMLElement>(".end")?.offsetHeight ?? 0, same = over === page.over && foot === page.foot;
  page.over = over; page.foot = foot;
  return !same;
}
/** Our name at the foot of a room w wide and h high: its lines, how large they are set, and where each stands (the left end of its baseline). It takes the room that is left under what the page has there, on one line or on two, whichever is larger. */
export function namePlan(w: number, h: number, wide: boolean) {
  const { over, foot } = ui.peek ? { over: 0, foot: 0 } : page, H = h + foot, left = over ? H - over - Math.min(32, H * 0.07) : H;
  const fits = (lines: string[]) => Math.min(w / Math.max(...lines.map(long)), (H * (wide ? 0.44 : 0.4)) / (lines.length * 0.94), Math.max(0, left) / (0.045 + lines.length * 0.94));
  const one = ["Standard Logits"], two = ["Standard", "Logits"], lines = wide || fits(one) >= fits(two) ? one : two, size = fits(lines);
  return { size, h: H, lines: lines.map((text, i) => ({ text, x: 0, y: H - 0.205 * size - (lines.length - 1 - i) * 0.94 * size, w: long(text) * size })) };
}
/** How deep in the model the light at a place on the screen is, or null beside the name. `b` is the room the name has. */
export function depthAt(x: number, y: number, b = stage.box): number | null {
  const p = namePlan(b.w, b.h, sideways(b.w, b.h)), top = b.y + p.lines[0].y - 0.8 * p.size, w = Math.max(...p.lines.map((l) => l.w));
  return y < top || y > b.y + p.h + 8 || x < b.x - 8 || x > b.x + w + 8 ? null : clamp((x - b.x) / w);
}
export default { sky: "name", get live() { return looking(); }, draw: glasses } satisfies Scene;
