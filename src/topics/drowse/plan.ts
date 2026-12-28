// The sleeping eye the lights form, and where the words under it stand.

export interface Eye { x: number; y: number; /** How wide it is. */ d: number }
export const eyePlan = (w: number, h: number, wide: boolean): Eye => { const d = wide ? Math.min(w * 0.47, h * 1.02) : Math.min(w * 0.94, h * 0.72); return { x: w / 2, y: d * 0.285 + (wide ? h * 0.01 : 6), d }; };
