// The lens the lights form. Five neurons come out of it.

export interface Lens { x: number; y: number; /** From tip to tip. */ d: number; /** On a phone it lies on its side. */ lies: boolean }
export const lensPlan = (w: number, h: number, wide: boolean): Lens => {
  if (wide) return { x: w * 0.3, y: h * 0.5, d: Math.min(h * 0.96, w * 0.42), lies: false };
  const d = Math.min(w * 0.92, h * 0.72);
  return { x: w / 2, y: d * 0.3 + 6, d, lies: true };
};
/** How far its surface is from its middle, `off` from the axis (0 on it, ±1 at the tips), as a share of its length. */
export const bulge = (off: number) => (Math.sqrt(Math.max(0, 11.333 ** 2 - (10 * off) ** 2)) - 5.333) / 20;
