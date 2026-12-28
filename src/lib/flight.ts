// A topic's name is one and the same thing in the picture and over it: pressed in a picture, it becomes the title of its
// page (Topic.svelte); and when that page is left for a picture in which its name stands, the title goes back to there.

import { stage } from "../engine/stage.svelte";

interface Left { slug: string; name: string; at: HTMLElement; r: DOMRect; size: number; font: string; spacing: string }
let left: Left | null = null, ghost: HTMLElement | null = null;

/** Notes the title of the page that is being left, while it still stands there. */
export function leave(slug: string, name: string, at: HTMLElement | null) {
  ghost?.remove(); ghost = null; left = null;
  if (!at || stage.still) return;
  const c = getComputedStyle(at);
  left = { slug, name, at, r: at.getBoundingClientRect(), size: parseFloat(c.fontSize), font: c.font, spacing: c.letterSpacing };
}
/** On the way back to the home page the title goes to its place among the others there, if that is in sight. */
export function homeward(find: (slug: string) => HTMLElement | null | undefined) {
  const from = left, to = from && find(from.slug); left = null;
  if (!from || !to || stage.still) return;
  const r = to.getBoundingClientRect(), k = from.size / parseFloat(getComputedStyle(to).fontSize);
  if (r.bottom < 0 || r.top > innerHeight) return;
  // It is over both pages while it is on its way, so it doesn't come up with the rest of the page it goes to.
  const c = getComputedStyle(to), g = to.cloneNode(true) as HTMLElement, x = from.r.left - r.left, y = from.r.top - r.top;
  g.setAttribute("aria-hidden", "true"); g.removeAttribute("id");
  Object.assign(g.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: "0", opacity: "1", zIndex: "4", pointerEvents: "none", font: c.font, letterSpacing: c.letterSpacing, color: c.color, textAlign: c.textAlign, transformOrigin: "0 0" });
  document.body.append(g); from.at.style.visibility = to.style.visibility = "hidden";
  const way = g.animate([{ transform: `translate(${x}px, ${y}px) scale(${k})` }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" }), at = scrollY;
  const done = () => { removeEventListener("scroll", off); to.style.visibility = ""; g.remove(); }, off = () => { if (Math.abs(scrollY - at) > 2) way.finish(); };
  addEventListener("scroll", off, { passive: true }); way.onfinish = way.oncancel = done;
}
/** Sets it down in the picture that has come, if its name stands there. The new page's own title and the line under it wait until it is out of their way. */
export function settle(title?: HTMLElement | null, under?: HTMLElement | null) {
  const from = left, to = from && stage.land(from.name, from.slug); left = null;
  if (!from || !to) return false;
  const g = from.at.cloneNode(true) as HTMLElement, k = to.size / from.size;
  ghost = g; g.setAttribute("aria-hidden", "true"); g.removeAttribute("id");
  Object.assign(g.style, { position: "fixed", left: `${from.r.left}px`, top: `${from.r.top}px`, width: `${from.r.width}px`, margin: "0", opacity: "1", zIndex: "3", pointerEvents: "none", font: from.font, letterSpacing: from.spacing });
  (title?.closest(".plate") ?? document.body).append(g);
  const come = (e: HTMLElement | null | undefined, delay: number) => e?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay, fill: "backwards", easing: "ease" });
  come(title, 400); come(under, 620);
  const way = g.animate([{ transform: "none" }, { transform: `translate(${to.x - from.r.left}px, ${to.y - (from.r.height * k) / 2 - from.r.top}px) scale(${k})` }], { duration: to.secs * 920, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
  const done = () => { if (ghost !== g) return g.remove(); ghost = null; stage.landed(); requestAnimationFrame(() => requestAnimationFrame(() => g.remove())); };
  way.onfinish = done; way.oncancel = done;
  return true;
}
