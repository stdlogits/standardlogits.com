// The model as a small robot: a head with two eyes and an antenna on a short body. With an `id` it goes along as itself from one page to the next.
import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import type { Play } from "../../engine/play";

/** The picture the robot that goes from page to page was last drawn in. While it still stands there, the next page takes it over whole. */
let last: Frame | null = null;
export const met = () => !!last?.ids.has("model-body");

/** Shares of its height: how high the middle of its head stands, and how wide and high the head is. */
export const HEAD = { y: 0.52, w: 0.86, h: 0.54, r: 0.17 };
/** `x` and `base`: the middle of its foot. `H`: how high it is. `whole`: its body and what stands on its head, 1 to 0. `low`: its eyes look out from lower down, so that there is room over them. `open`: how far its eyes are open. `look`: where they turn to, −1 to 1 each way. */
export function figure(f: Frame, s: Play, x: number, base: number, H: number, c: RGB, o: { whole?: number; id?: string; low?: number; open?: number; head?: boolean; look?: { x: number; y: number } } = {}) {
  const { whole = 1, id = "", low = 0, open = 1 } = o, dark = blend(c, s.C.paper, 0.86), at = (v: number) => base - v * H;
  if (id) last = f;
  if (whole > 0.01) {
    f.cell(x, at(0.1), 0.5 * H * whole, 0.2 * H * whole, c, { r: 0.085 * H * whole, id: id && `${id}-body` });
    f.cell(x, at(0.845), Math.max(1, 0.036 * H) * whole, 0.13 * H * whole, c, { r: 0.018 * H }); f.cell(x, at(0.945), 0.1 * H * whole, 0.1 * H * whole, c, { r: 0.05 * H });
    for (const k of [-1, 1]) f.cell(x + k * HEAD.w * 0.5 * H, at(HEAD.y), 0.1 * H * whole, 0.2 * H * whole, c, { r: 0.045 * H });
  }
  if (o.head === false) return;
  f.cell(x, at(HEAD.y), HEAD.w * H, HEAD.h * H, c, { r: HEAD.r * H, id: id && `${id}-head` });
  const d = 0.105 * H, y = at(HEAD.y - 0.135 * low) + 0.07 * H * (o.look?.y ?? 0);
  for (const k of [-1, 1]) f.cell(x + (k * 0.185 + 0.09 * (o.look?.x ?? 0)) * H, y, d * whole, d * 1.25 * (0.12 + 0.88 * open) * whole, dark, { r: d * 0.5 });
}
