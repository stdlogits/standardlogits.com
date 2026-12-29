// Has what a page needs before it is opened: its picture's code and numbers, its paragraphs, and where its lights will stand.

import { stage } from "../engine/stage.svelte";
import { tell, topic } from "../topics";
import { have } from "../pages";
import { pageAt } from "./router.svelte";
import type { Topic } from "./topic";

const asked = new Set<string>();
export function ahead(slug: string, step = 0) {
  const t = topic(slug); if (!t) return;
  void have("topic").catch(() => {});
  void t.scene().then((m) => stage.expect(m.default, step)).catch(() => {});
  if (!asked.has(slug)) { asked.add(slug); void tell(slug).catch(() => {}); }
}
/** Another category is about to be chosen: its cards' pictures, for the theme and in the form of those that are shown now. */
export function pictures(list: Topic[]) {
  const now = [...document.querySelectorAll<HTMLImageElement>(".cards img")].find((i) => i.naturalWidth && i.offsetWidth), [, dark = "", end] = now?.currentSrc.match(/(-dark)?(\.\w+\?\w+)$/) ?? [];
  if (end) for (const t of list.slice(0, 8)) new Image().src = `/pictures/${t.slug}${dark}${end}`;
}
/** The theme is about to be changed: the cards in sight get their pictures for the other one. */
const both = () => { for (const i of document.querySelectorAll<HTMLImageElement>(".cards img[loading=lazy]")) { const r = i.closest(".pic")!.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 400) i.loading = "eager"; } };
/** A link that is pointed at for a moment, comes under a finger or gets the focus will probably be followed. */
export function follow(root: Document) {
  let on: Element | null = null, soon: ReturnType<typeof setTimeout> | undefined;
  const slug = (a: HTMLAnchorElement) => { const p = a.origin === location.origin && !a.target && a.pathname !== location.pathname ? pageAt(a.pathname) : null; return p?.kind === "topic" ? p.slug : ""; };
  const over = (e: Event) => {
    if ((e.target as Element).closest?.(".theme")) both();
    const a = (e.target as Element).closest?.("a"); if (a === on) return;
    on = a ?? null; clearTimeout(soon); const to = a && slug(a); if (!to) return;
    if (e.type === "pointerover" && (e as PointerEvent).pointerType === "mouse") soon = setTimeout(ahead, 70, to); else ahead(to);
  };
  for (const t of ["pointerover", "pointerdown", "focusin"] as const) root.addEventListener(t, over, { passive: true });
  return () => { clearTimeout(soon); for (const t of ["pointerover", "pointerdown", "focusin"] as const) root.removeEventListener(t, over); };
}
