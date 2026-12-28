// How wide a line of text is, by the browser's own layout.

let ctx: CanvasRenderingContext2D | null = null;
const known = new Map<string, number>();
export const TEXT = '"Wix Madefor Text", system-ui, sans-serif', DISPLAY = '"Wix Madefor Display", system-ui, sans-serif';

/** The width of `text` at `size` px. Measured once at 100 px and scaled. */
export function measure(text: string, size: number, weight = 500, display = false): number {
  const key = `${weight}${display ? "d" : "t"}${text}`;
  let w = known.get(key);
  if (w === undefined) {
    if (typeof document === "undefined") return text.length * size * 0.52;
    ctx ??= document.createElement("canvas").getContext("2d")!;
    ctx.font = `${weight} 100px ${display ? DISPLAY : TEXT}`;
    w = ctx.measureText(text).width / 100;
    known.set(key, w);
  }
  return w * size;
}
/** Once the page's own faces are there, what was measured in a stand-in is forgotten. */
export const forget = () => { known.clear(); faces += 1; };
/** How often that has happened: part of the name under which a scene keeps something it laid out by measured widths. */
export let faces = 0;
