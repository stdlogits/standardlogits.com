// Finds a topic by its name, by another name, or by a question put in one's own words.

import { CONTRIBUTE } from "../pages/links";
import { topics } from "../topics";
import type { Topic } from "./topic";

/** What the search finds: the topics, and the page where people write to us. */
export type Found = Pick<Topic, "slug" | "title" | "says" | "asks" | "steps"> & Partial<Pick<Topic, "sources">>;
export const US: Found = {
  slug: "contribute", title: CONTRIBUTE.title, says: CONTRIBUTE.says, steps: [],
  asks: ["contact", "email", "mail", "write to you", "who are you", "who made this", "who made this site", "who built this", "who is behind this", "authors", "team", "people", "a9lim", "a9", "treetown", "treetowntree", "lyra", "lyraaaa", "suggest a topic", "suggestion", "feedback", "mistake", "i found a mistake", "report a mistake", "something is wrong", "add a page", "write a page", "join"],
};

const EMPTY = new Set("a an the is are was be do does did how what why who when where which of in on to for and or it its this that me my i you can could would should tell explain about mean means meaning work works use used with from between vs".split(" "));
const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const stem = (w: string) => (w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ers|er|es|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w);
const words = (s: string) => plain(s).split(" ").filter(Boolean);

interface Entry { t: Found; title: string; titleWords: string[]; asks: string[]; askWords: Set<string>; says: Set<string>; steps: Set<string>; by: Map<string, number> }
let index: Entry[] | null = null;
/** Who wrote what a page links to, and how often: someone may look for a lab or a researcher. */
const names = (t: Found) => { const by = new Map<string, number>(); for (const s of t.sources ?? []) for (const w of new Set(words(s.by).map(stem))) if (w.length > 2 && w !== "and") by.set(w, (by.get(w) ?? 0) + 1); return by; };
const build = (): Entry[] => [...topics, US].map((t) => ({
  t, title: plain(t.title), titleWords: words(t.title).map(stem), asks: t.asks.map(plain),
  askWords: new Set(t.asks.flatMap(words).map(stem)), says: new Set(words(t.says).map(stem)), steps: new Set(t.steps.flatMap(words).map(stem)), by: names(t),
}));

/** One letter wrong, missing, too many or two swapped. */
function near(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i += 1;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export function find(query: string): Found[] {
  index ??= build();
  const q = plain(query);
  if (!q) return [];
  const all = q.split(" "), kept = all.filter((w) => !EMPTY.has(w)), asked = (kept.length ? kept : all).map(stem), short = (kept.length ? kept : all).join(" ");
  const open = !query.endsWith(" "); // the last word may still be being written
  const scored = index.map((e) => {
    let s = 0, hit = 0;
    if (e.title === q || e.title === short) s += 60;
    else if (e.title.startsWith(short) && short.length > 1) s += 26;
    if (e.asks.some((a) => a === q || a === short)) s += 44;
    asked.forEach((w, i) => {
      const last = open && i === asked.length - 1, part = last && w.length > 1;
      let best = 0;
      const test = (list: Iterable<string>, exact: number, begun: number) => { for (const x of list) { if (x === w) { best = Math.max(best, exact); return; } if ((part || (last && exact === 14)) && x.startsWith(w)) best = Math.max(best, begun); else if (near(x, w)) best = Math.max(best, exact * 0.7); } };
      test(e.titleWords, 14, 10); if (best < 14) test(e.askWords, 9, 6); if (best < 5) test(e.says, 3.5, 1.5); if (best < 2) test(e.steps, 1.4, 0);
      const by = e.by.get(w); if (by && best < 3) best = 2 + by * 0.4;
      if (best) hit += 1;
      s += best;
    });
    if (asked.length > 1 && hit < asked.length) s *= (hit / asked.length) ** 1.5;
    return { t: e.t, s };
  }).filter((x) => x.s > 1.3).sort((a, b) => b.s - a.s);
  const top = scored[0]?.s ?? 0;
  return scored.filter((x) => x.s > top * 0.18).slice(0, 6).map((x) => x.t);
}
