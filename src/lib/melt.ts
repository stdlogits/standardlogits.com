// How the pages' own elements come and go. What a page leaves behind (its very elements, not a copy) fades away over the page
// that comes, and what is on that one comes up in order. The picture between the two is the stage's.

import { ease } from "../engine/maths";
import type { Box } from "../engine/stage.svelte";
import { router } from "./router.svelte";

interface Held { all: Element[]; below: Element[]; r: DOMRect }
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let lid: HTMLElement | null = null;

/** Notes what stands in `at`, before something else takes its place. */
export function hold(at: HTMLElement): Held {
  // What comes up with the scroll stays as far up as it is.
  for (const e of at.querySelectorAll<HTMLElement>(".rises")) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight + 80) { const c = getComputedStyle(e); Object.assign(e.style, { opacity: c.opacity, translate: c.translate, scale: c.scale }); } }
  // Only what is on the screen goes along, and its pictures are painted with it at once.
  const all = [...at.children], below = [...all, ...all.flatMap((e) => [...e.children, ...[...e.children].flatMap((c) => [...c.children])])].filter((e) => e.getBoundingClientRect().top > innerHeight + 40);
  for (const i of at.querySelectorAll("img")) i.decoding = "sync";
  return { all, below, r: at.getBoundingClientRect() };
}
/** Takes it out of the way until it is let go: a page that fades some of its parts out by itself would still push down the one that is measured next. */
export const aside = (h: Held | null) => h?.all.forEach((e) => { (e as HTMLElement).style.display = "none"; });
/** Lets it go. */
export function melt(h: Held | null, ms = 220) {
  if (!h) return;
  const own = document.createElement("div"), in_ = document.createElement("div");
  for (const e of h.all) (e as HTMLElement).style.display = "";
  own.className = "going"; own.inert = true;
  Object.assign(in_.style, { position: "absolute", left: `${h.r.left}px`, top: `${h.r.top}px`, width: `${h.r.width}px`, height: `${h.r.height}px` });
  for (const e of h.below) e.remove();
  in_.append(...h.all.filter((e) => !h.below.includes(e))); own.append(in_); (document.querySelector(".site") ?? document.body).append(own);
  lid?.remove(); lid = own;
  const a = own.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "cubic-bezier(.3,0,.5,1)", fill: "forwards" });
  a.onfinish = a.oncancel = () => { own.remove(); if (lid === own) lid = null; };
}
/** Brings elements up one after another. `y`: from how far below. */
export function arrive(all: Iterable<Element | null | undefined>, { delay = 90, each = 0, y = 0, ms = 380 } = {}) {
  let i = 0;
  for (const e of all) { if (!e) continue; const still = calm(); e.animate([{ opacity: 0, translate: still ? "0 0" : `0 ${y}px` }, { opacity: 1, translate: "0 0" }], { duration: ms, delay: still ? 0 : delay + i * each, fill: "backwards", easing: "cubic-bezier(.2,0,0,1)" }); i += 1; }
}
export const seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
/** A page's elements come up only where there was a page before it. */
export const entering = () => router.moved;

/** The card that was pressed, until its page has come. */
let pressed: { slug: string; at: Box; pic: HTMLElement; name: HTMLElement; img?: HTMLImageElement; round: string } | null = null;
/** Out of which topics' cards their pages were opened last: those close into them again. */
const opened = new Set<string>();
export const throughCard = (slug: string) => opened.has(slug);
export function press(slug: string, a: HTMLElement) {
  const pic = a.querySelector<HTMLElement>(".pic")!, r = pic.getBoundingClientRect();
  pressed = { slug, pic, name: a.querySelector<HTMLElement>(".t")!, img: [...pic.querySelectorAll("img")].find((i) => getComputedStyle(i).display !== "none"), round: getComputedStyle(pic).borderRadius, at: { x: r.left, y: r.top, w: r.width, h: r.height } }; opened.add(slug);
}
/** Takes the pressed card's photograph out of it: it stands there alone until the picture is there, and then opens with it into the page. */
export function lift(slug: string) {
  const c = pressed; pressed = null;
  if (!c || c.slug !== slug) { opened.delete(slug); return null; }
  if (calm()) return null;
  const { x, y, w, h } = c.at, own = document.createElement("div");
  own.className = "flying"; Object.assign(own.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, borderRadius: c.round });
  if (c.img) { const i = c.img.cloneNode() as HTMLImageElement; i.decoding = "sync"; i.className = ""; own.append(i); }
  document.querySelector(".site")?.append(own); c.pic.style.visibility = c.name.style.visibility = "hidden";
  const gone = () => own.remove(), late = setTimeout(gone, 6000);
  return {
    at: c.at, gone,
    open(to: { k: number; x: number; y: number }, ms: number) {
      clearTimeout(late);
      own.animate([{ transform: "none" }, { transform: `translate(${to.x - x - w / 2}px, ${to.y - y - h / 2}px) scale(${to.k})` }], { duration: ms, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" });
      own.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.4, easing: "ease", fill: "forwards" }).onfinish = gone;
    },
  };
}
/** The card a topic's page closes into, if it is in sight: its photograph comes back once the picture has got there. */
export function closes(at: HTMLElement | null | undefined, slug: string, ms: number): Box | null {
  const pic = at?.querySelector<HTMLElement>(`[data-card="${slug}"] .pic`), r = pic?.getBoundingClientRect();
  if (!pic || !r || calm() || r.top < 20 || r.bottom > innerHeight + r.height * 0.4) return null;
  pic.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: ms * 1.12, easing: "linear" });
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}
/** For Svelte: what it brings up or takes away in a line of buttons or links takes its room with it. */
export function room(e: Element, { ms = 420 } = {}) {
  const w = (e as HTMLElement).offsetWidth, gap = parseFloat(getComputedStyle(e.parentElement!).columnGap) || 0;
  return { duration: calm() ? 0 : ms, easing: ease, css: (t: number) => `opacity: ${Math.max(0, t * 1.6 - 0.6)}; max-width: ${w * t}px; margin-left: ${-gap * (1 - t)}px; overflow: hidden; white-space: nowrap` };
}
