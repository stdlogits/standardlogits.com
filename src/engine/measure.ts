// How wide a line of text is, by the browser's own layout.

let ctx: CanvasRenderingContext2D | null = null;
const known = new Map<string, number>();
export const TEXT = '"Wix Madefor Text", system-ui, sans-serif', DISPLAY = '"Wix Madefor Display", system-ui, sans-serif';

const own = (key: string) => { ctx ??= document.createElement("canvas").getContext("2d")!; ctx.font = `${key.slice(0, 3)} 100px ${key[3] === "d" ? DISPLAY : TEXT}`; return ctx.measureText(key.slice(4)).width / 100; };
/** The width of `text` at `size` px. Measured once at 100 px and scaled. */
export function measure(text: string, size: number, weight = 500, display = false): number {
  const key = `${weight}${display ? "d" : "t"}${text}`;
  let w = known.get(key);
  if (w === undefined) {
    if (typeof document === "undefined") return text.length * size * 0.52;
    w = own(key);
    known.set(key, w);
  }
  return w * size;
}
/** More of the page's own faces are there: what was measured in a stand-in is forgotten. Says whether anything was: often it is only signs that no measured text has. */
export function forget() {
  const seen = new Set<string>(); let same = known.size > 0;
  for (const [key, was] of known) { const face = key.slice(0, 4); if (seen.has(face) && /^[ -~]*$/.test(key)) continue; seen.add(face); if (Math.abs(own(key) - was) > 1e-6) { same = false; break; } }
  if (same) return false;
  known.clear(); faces += 1; return true;
}
/** How often that has happened: part of the name under which a scene keeps something it laid out by measured widths. */
export let faces = 0;
