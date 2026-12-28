// Three marks made of the model's lights: Sprout, Neuron Lens and Drowse. The lights (src/engine/formations.ts) stand by the
// same plan.

export interface Mark { x: number; y: number; d: number; /** Where its name begins: under the mark, or beside it on a phone. */ nx: number; ny: number }
export const MARKS = 3;
/** How much of a phone's picture each takes up once they have made room. */
export const HIGH = 0.235;
/** `high`: they have made room below for what else there is. */
export function marksPlan(w: number, h: number, wide: boolean, high = false): Mark[] {
  const all = [0, 1, 2];
  if (wide) {
    const d = high ? Math.min(h * 0.45, w * 0.18) : Math.min(h * 0.6, w * 0.225), y = high ? h * 0.02 + d / 2 : (h - h * 0.13) / 2;
    return all.map((i) => { const x = w * (0.165 + 0.335 * i); return { x, y, d, nx: x, ny: y + d / 2 }; });
  }
  const row = h * (high ? HIGH : 1 / MARKS), d = high ? Math.min(w * 0.22, row * 0.8) : Math.min(w * 0.3, row * 0.72), x = Math.min(w * 0.32, h * 0.29) * 0.56;
  return all.map((i) => ({ x, y: (i + 0.5) * row, d, nx: x * 2 + w * (w < 320 ? 0.03 : 0.07), ny: (i + 0.5) * row }));
}
