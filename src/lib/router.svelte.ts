// The address bar and what it stands for. Every page is a file of its own on the server; in the browser, going to another
// one changes the address and the stage does the rest.

import { have, here } from "../pages";
import { topic } from "../topics";

export type Page = { kind: "home" } | { kind: "topic"; slug: string } | { kind: "topics" } | { kind: "contribute" } | { kind: "missing" };
export const pageAt = (path: string): Page => {
  const slug = path.replace(/^\/+|\/+$/g, "");
  if (!slug || slug === "index.html") return { kind: "home" };
  if (slug === "contribute") return { kind: "contribute" };
  if (slug === "topics") return { kind: "topics" };
  return topic(slug) ? { kind: "topic", slug } : { kind: "missing" };
};

interface Kept { step?: number; scroll?: number; from?: string }
class Router {
  path = $state("/");
  /** The step a topic is opened at: 0, or where it was left. */
  step = $state(0);
  scroll = 0;
  /** The page of ours that this one was opened from, if there is one to go back to. */
  from = $state<string | null>(null);
  /** Where the page stood when the search was opened over it: an iPhone moves it when its keyboard comes up. */
  stood: number | null = null;
  /** Whether this visit has gone from one page to another yet. */
  moved = false;
  page = $derived(pageAt(this.path));

  start() {
    this.path = location.pathname; this.step = (history.state as Kept | null)?.step ?? 0; this.from = (history.state as Kept | null)?.from ?? null;
    history.scrollRestoration = "manual";
    const pop = () => {
      const at = location.pathname, { kind } = pageAt(at); if (!here(kind)) { void have(kind).then(() => { if (location.pathname === at) pop(); }, () => location.reload()); return; }
      this.moved = true; const s = history.state as Kept | null; this.step = s?.step ?? 0; this.scroll = s?.scroll ?? 0; this.from = s?.from ?? null; this.path = location.pathname;
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target || a.origin !== location.origin || a.hasAttribute("download")) return;
      if (a.pathname === location.pathname && a.hash) return;
      const page = pageAt(a.pathname);
      if (page.kind === "missing") return;
      e.preventDefault(); this.go(a.pathname);
    };
    addEventListener("popstate", pop); document.addEventListener("click", click);
    return () => { removeEventListener("popstate", pop); document.removeEventListener("click", click); };
  }
  /** What was pressed last, while its page's code is still on its way. Where that doesn't come, the browser goes there by itself. */
  private next = "";
  go(path: string, step = 0) {
    const { kind } = pageAt(path); this.next = path;
    if (!here(kind)) { void have(kind).then(() => { if (this.next === path) this.go(path, step); }, () => location.assign(path)); return; }
    if (path === location.pathname) { if (path === "/") scrollTo({ top: 0, behavior: "smooth" }); return; }
    this.keep({ scroll: this.stood ?? scrollY }); this.stood = null;
    const from = location.pathname;
    history.pushState({ step, from } satisfies Kept, "", path);
    this.moved = true; this.from = from; this.scroll = 0; this.step = step; this.path = path;
  }
  /** Remembers with this entry of the history where the page stands. */
  keep(k: Kept) { history.replaceState({ ...(history.state as Kept | null), ...k }, ""); }
}
export const router = new Router();
