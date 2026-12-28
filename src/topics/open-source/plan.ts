// Two marks made of the model's lights: Neuron Lens and Drowse. The lights (src/engine/formations.ts) stand by the
// same plan.

export interface Mark { x: number; y: number; d: number; /** Where its name begins: under the mark, or beside it on a phone. */ nx: number; ny: number }
/** How much of a phone's picture each takes up once they have made room. */
export const HIGH = 0.3;
/** `high`: they have made room below for what else there is. */
export function marksPlan(w: number, h: number, wide: boolean, high = false): Mark[] {
  if (wide) {
    const d = high ? Math.min(h * 0.47, w * 0.22) : Math.min(h * 0.66, w * 0.285), y = high ? h * 0.02 + d / 2 : (h - h * 0.13) / 2;
    return [0, 1].map((i) => { const x = w * (0.28 + 0.44 * i); return { x, y, d, nx: x, ny: y + d / 2 }; });
  }
  const row = h * (high ? HIGH : 0.5), d = high ? Math.min(w * 0.25, row * 0.8) : Math.min(w * 0.36, row * 0.66), x = Math.min(w * 0.36, h * 0.33) * 0.56;
  return [0, 1].map((i) => ({ x, y: (i + 0.5) * row, d, nx: x * 2 + w * (w < 320 ? 0.03 : 0.07), ny: (i + 0.5) * row }));
}
