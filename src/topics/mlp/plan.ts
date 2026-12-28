import type { Rect } from "../../engine/kit";
import { clamp, sizes } from "../../engine/maths";

export interface MlpPlan { size: number; word: Rect; field: Rect; out: Rect; cols: number; rows: number }
/** Layer 18's 6,144 neurons as one field, 96 by 64 (the lights stand by the same plan, engine/formations.ts); the word comes in on one side and goes out on the other. */
export function mlpPlan(w: number, h: number, wide: boolean): MlpPlan {
  if (wide) {
    const size = sizes(w, h).word, ww = size * 2.7, nw = size * 4, g = clamp(w * 0.07, 60, 130), y = (h - (h < 360 ? size * 1.1 : 8)) / 2 + 2, room = w - ww - nw - 2 * g, foot = h < 360 ? size * 1.1 : 8, fh = Math.min(h - foot, room / 1.5), fw = fh * 1.5, side = (room - fw) / 2;
    return { size, word: { x: ww / 2 + side * 0.6, y, w: ww, h: size * 1.95 }, field: { x: ww + g + room / 2, y, w: fw, h: fh }, out: { x: w - nw / 2 - side * 0.6, y, w: nw, h: size * 1.95 }, cols: 96, rows: 64 };
  }
  const { tall, big } = sizes(w, h), k = clamp(h / 400, 0.6, 1), size = big, gap = 46 * k * tall, y0 = size, room = h - 2 * (size * 1.95 + gap) - 8, lying = Math.min(room, w / 1.5) * 1.5 * Math.min(room, w / 1.5) > (Math.min(room, w * 1.5) * Math.min(room, w * 1.5)) / 1.5, fh = Math.min(room, lying ? w / 1.5 : w * 1.5), fw = lying ? fh * 1.5 : fh / 1.5;
  return { size, word: { x: w / 2, y: y0, w: size * 2.9, h: size * 1.95 }, field: { x: w / 2, y: size * 1.95 + gap + room / 2, w: fw, h: fh }, out: { x: w / 2, y: h - size - 8, w: size * 4.6, h: size * 1.95 }, ...(lying ? { cols: 96, rows: 64 } : { cols: 64, rows: 96 }) };
}
export const seatOf = (p: MlpPlan, n: number) => ({ x: p.field.x - p.field.w / 2 + (((n % p.cols) + 0.5) * p.field.w) / p.cols, y: p.field.y - p.field.h / 2 + ((Math.floor(n / p.cols) + 0.5) * p.field.h) / p.rows });
