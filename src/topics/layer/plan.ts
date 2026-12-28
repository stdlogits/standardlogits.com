import { WORDS } from "../../data/sentence";
import type { Rect } from "../../engine/kit";
import { clamp, fitting, sizes } from "../../engine/maths";
import { measure } from "../../engine/measure";

export interface LayerPlan { size: number; head: number; pitch: number; words: Rect[]; edge: number; attention: Rect; mlp: Rect; out: number }
/** The sentence down the left side; its lines run through the layer's two halves. */
export function layerPlan(w: number, h: number, wide: boolean): LayerPlan {
  const { tall, big, small } = sizes(w, h), head = big * 1.9, pitch = Math.min((h - head) / 8, wide ? 84 : 58 * tall), size = fitting([big, small], (q) => pitch > q * 2.05), y0 = head + (h - head - pitch * 8) / 2;
  const ws = WORDS.map((t) => measure(t.trim(), size) + size * 1.3), edge = Math.max(...ws);
  const g = wide ? clamp(w * 0.045, 24, 60) : 14, mid = wide ? g : 12, tail = wide ? clamp(w * 0.11, 70, 140) : 14, each = (w - edge - g - mid - tail) / 2, y = y0 + pitch * 4, high = pitch * 8;
  return {
    size, head: y0, pitch, edge, words: ws.map((x, i) => ({ x: edge - x / 2, y: y0 + (i + 0.5) * pitch, w: x, h: Math.min(size * 1.95, pitch - 4) })),
    attention: { x: edge + g + each / 2, y, w: each, h: high }, mlp: { x: edge + g + each + mid + each / 2, y, w: each, h: high }, out: w - tail,
  };
}
