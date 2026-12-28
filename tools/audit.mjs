// Goes through topics at every size and step and says what looks wrong: words that run into each other, out of the window
// or into the text around the picture, a title under a button, lines that break for one word, a page that scrolls, too much
// to read, words in a size of their own, chips without room round their word, and yellow, which is for synthetic neurons only.
//   node tools/audit.mjs [slug,slug|all] [sizes]        sizes as in steps.mjs; without them p,s,e,h,t,u,n,d
// --open goes through them with the paragraph under the line open.
import { chromium } from "@playwright/test";
import { readdirSync, existsSync } from "node:fs";
import { slot } from "./turn.mjs";
const args = process.argv.slice(2).filter((a) => a !== "--open"), opened = process.argv.includes("--open"), flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args.splice(i, 2)[1]; }, base = flag("base") ?? "http://localhost:5200", lanes = Number(flag("lanes") ?? 3);
const all = readdirSync(new URL("../src/topics", import.meta.url)).filter((d) => existsSync(new URL(`../src/topics/${d}/scene.ts`, import.meta.url))), slugs = !args[0] || args[0] === "all" ? all : args[0].split(","), sizes = (args[1] ?? "p,s,e,h,t,u,n,d").split(",");
const SIZE = { d: [1440, 900, 1], x: [1920, 1080, 1], n: [1280, 720, 1], t: [820, 1180, 1, 1], p: [390, 760, 2, 1], s: [320, 568, 2, 1], e: [375, 553, 2, 1], h: [844, 390, 2, 1], u: [951, 537, 2, 1] };
const look = async () => {
  const { stage } = await import("/src/engine/stage.svelte.ts"), frame = stage.shown;
  const out = [], W = innerWidth, H = innerHeight, R = (el) => el?.getBoundingClientRect(), name = (el) => `“${(el.textContent ?? "").trim().slice(0, 28)}”`;
  const lines = (el) => { const r = document.createRange(), own = el.querySelector(".explain"); r.selectNodeContents(el); if (own) r.setEndBefore(own); const tops = []; for (const q of r.getClientRects()) if (!tops.some((t) => Math.abs(t - q.top) < 6)) tops.push(q.top); return tops.length; };
  const text = (el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.data : n.matches?.(".explain") ? "" : text(n))).join(""); // without the button at its end
  const tail = (el) => { const t = text(el).trim(), i = t.lastIndexOf(" "); if (i < 0) return false; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, last; while ((n = walk.nextNode())) if (n.data.trim() && !n.parentElement.closest(".explain")) last = n; if (!last) return false; const d = last.data.trimEnd(), j = d.lastIndexOf(" "); if (j < 0) return false; const a = document.createRange(), b = document.createRange(); a.setStart(last, j - 1); a.setEnd(last, j); b.setStart(last, j + 1); b.setEnd(last, j + 2); return b.getBoundingClientRect().top - a.getBoundingClientRect().top > 6; };
  const hit = (a, b, m = 0) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
  const seen = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (Number(c.opacity) < 0.3 || c.visibility === "hidden" || c.display === "none") return false; } return true; };
  if (document.documentElement.scrollWidth > W + 1) out.push(`the page is ${document.documentElement.scrollWidth - W} px wider than the window`);
  if (document.documentElement.scrollHeight > H + 1) out.push(`the page is ${document.documentElement.scrollHeight - H} px higher than the window`);
  const h1 = document.querySelector("h1.plate-title"), says = [...document.querySelectorAll(".plate-says")].at(-1);
  // Of the paragraph only what is in sight counts: the rest is under its edge until one scrolls.
  const page = document.querySelector(".open .told"), sight = page && R(page);
  const boxes = [["the title", h1], ["the line under it", says], ...[...document.querySelectorAll("header a, header button, .links a, .plate button, .plate a:not(.pad), .control:not(.off) *")].filter((e) => !e.classList.contains("pad") && seen(e) && e.children.length === 0 || e.tagName === "BUTTON").map((e) => [e.getAttribute("aria-label") ?? name(e), e])].filter(([, e]) => e && seen(e) && !e.classList.contains("pad") && !e.closest(".explain")).map(([n, e]) => { const r = document.createRange(), x = e.querySelector(".explain"); r.selectNodeContents(e); if (x) r.setEndBefore(x); let q = e.tagName === "BUTTON" || e.tagName === "INPUT" ? R(e) : r.getBoundingClientRect(); if (x) { const k = R(x), a = q; q = { left: Math.min(a.left, k.left), right: Math.max(a.right, k.right), top: Math.min(a.top, k.top), bottom: Math.max(a.bottom, k.bottom) }; q.width = q.right - q.left; } return [n, page?.contains(e) ? { left: q.left, right: q.right, width: q.width, top: Math.max(q.top, sight.top), bottom: Math.min(q.bottom, sight.bottom) } : q, e]; }).filter(([, q]) => q.width > 1 && q.bottom > q.top);
  if (page) boxes.push(["the paragraph", { ...[...page.querySelectorAll(".step.on > *")].reduce((b, e) => { const q = R(e); return { left: Math.min(b.left, q.left), right: Math.max(b.right, q.right), top: Math.min(b.top, q.top), bottom: Math.max(b.bottom, q.bottom) }; }, { left: 1e9, right: 0, top: 1e9, bottom: 0 }) }, page]); if (page) { const q = boxes.at(-1)[1]; q.top = Math.max(q.top, sight.top); q.bottom = Math.min(q.bottom, sight.bottom); }
  const top = boxes.filter(([, , e]) => e === h1 || e === says);
  for (const [n, r] of top) for (const [m, q, e] of boxes) if (!top.some((t) => t[2] === e) && hit(r, q, 0)) out.push(`${n} runs into ${m}`);
  // The row of buttons: nothing in it is cut, too near its neighbour, or past the picture's edge.
  const nav = document.querySelector("nav[aria-label=Steps]");
  if (nav) {
    const label = [...nav.querySelectorAll(".swap > span:not(.hid)")][0], swap = nav.querySelector(".swap");
    if (label && swap && label.scrollWidth > swap.clientWidth + 0.5) out.push(`${name(label)} on the button is cut by ${(label.scrollWidth - swap.clientWidth).toFixed(0)} px`);
    const row = [...nav.children].filter(seen).map((e) => { const r = R(e), air = e.classList.contains("dots") ? 5.5 : 0; return [e.getAttribute("aria-label") ?? (air ? "the dots" : e.className), { left: r.left + air, right: r.right - air, width: r.width }]; }) /* a dot stands in the middle of what is pressed */.filter(([, r]) => r.width > 2).sort((a, b) => a[1].left - b[1].left);
    for (let i = 1; i < row.length; i += 1) { const gap = row[i][1].left - row[i - 1][1].right; if (gap < 5.5) out.push(`${row[i - 1][0]} and ${row[i][0]} are ${gap.toFixed(0)} px apart`); }
    const edge = W - row.at(-1)[1].right; if (edge < 13.5) out.push(`the last button is ${edge.toFixed(0)} px from the window's edge`);
  }
  if (says) { const n = lines(says), most = W <= 720 && H > 480 ? 2 : 1; if (n > most) out.push(`the line under the title takes ${n} lines: “${text(says).trim()}”`); if (n > 1 && tail(says)) out.push(`the last line under the title is one word: “${text(says).trim()}”`); }
  // On a phone an open paragraph stands where the picture was, which is put away meanwhile.
  const words = (stage.away ? [] : [...document.querySelectorAll(".w")]).filter((e) => Number(getComputedStyle(e).opacity) > 0.35 && e.textContent.trim()).map((e) => { const c = getComputedStyle(e), r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(), s = parseFloat(c.fontSize), y = (q.top + q.bottom) / 2, high = /[bdfhklt0-9A-Z一-鿿]/.test(e.textContent); return { e, s, a: Number(c.opacity), left: q.left, right: q.right, top: y - s * (high ? 0.4 : 0.28), bottom: y + s * 0.34, turned: /rotate/.test(e.style.transform) }; });
  for (const w of words) {
    if (w.s < 11.9) out.push(`${name(w.e)} is ${w.s.toFixed(1)} px`);
    if (w.left < -0.5 || w.right > W + 0.5) out.push(`${name(w.e)} is out of the window by ${Math.max(-w.left, w.right - W).toFixed(0)} px`);
    else if (w.left < 9 || w.right > W - 9) out.push(`${name(w.e)} is ${Math.min(w.left, W - w.right).toFixed(0)} px from the window's edge`);
    for (const [n, q] of boxes) if (hit(w, q, 2)) out.push(`${name(w.e)} runs into ${n}`);
  }
  for (let i = 0; i < words.length; i += 1) for (let j = i + 1; j < words.length; j += 1) { const a = words[i], b = words[j]; if (!a.turned && !b.turned && a.a > 0.5 && b.a > 0.5 && !/^[.,:;!?]$/.test(a.e.textContent.trim()) && !/^[.,:;!?]$/.test(b.e.textContent.trim()) && hit(a, b, 1.5)) out.push(`${name(a.e)} and ${name(b.e)} overlap`); }
  const room = R(document.querySelector(".room"));
  for (const w of words) if (room && w.a > 0.6) { const over = Math.max(room.left - w.left, w.right - room.right); if (over > 6 && W > 720) out.push(`${name(w.e)} is ${over.toFixed(0)} px past the edge of its room`); }
  // The shapes themselves: chips that lie on each other or are cut, and names that lie half on a shape.
  const cells = Array.from({ length: stage.away ? 0 : frame.n }, (_, i) => { const d = frame.cells, k = i * 16; return { i, left: d[k] - d[k + 2] / 2, right: d[k] + d[k + 2] / 2, top: d[k + 1] - d[k + 3] / 2, bottom: d[k + 1] + d[k + 3] / 2, w: d[k + 2], h: d[k + 3], round: d[k + 4] > d[k + 2] * 0.45, a: d[k + 11], ring: d[k + 7], tri: d[k + 5] }; }).filter((c) => c.a > 0.5 && c.ring >= 1 && c.w > 6 && c.h > 6 && c.w < W * 0.9);
  const inside = (a, c) => a.left > c.left - 1 && a.right < c.right + 1 && a.top > c.top - 1 && a.bottom < c.bottom + 1, chips = new Map();
  for (const w of words) { if (w.a < 0.6) continue; const on = cells.filter((c) => inside(w, c)).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (on && on.h < w.s * 3.4) chips.set(on, w); }
  // A panel with a word on it that other shapes run into.
  for (const w of words) { if (w.a < 0.6 || w.turned) continue; const on = cells.filter((c) => inside(w, c)).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (on && !chips.has(on)) { const n = cells.filter((c) => c !== on && !inside(c, on) && !inside(on, c) && hit(c, on, 3)).length; if (n) out.push(`${n} shapes run into the panel of ${name(w.e)}`); } }
  const list = [...chips];
  for (const [c, w] of list) { if (c.left < 6 || c.right > W - 6) out.push(`the chip ${name(w.e)} is ${Math.min(c.left, W - c.right).toFixed(0)} px from the window's edge`); for (const [n, q] of boxes) if (hit(c, q, 2)) out.push(`the chip ${name(w.e)} runs into ${n}`); }
  for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) if (hit(list[i][0], list[j][0], 1.5) && !inside(list[i][0], list[j][0]) && !inside(list[j][0], list[i][0])) out.push(`the chips ${name(list[i][1].e)} and ${name(list[j][1].e)} overlap`);
  for (const w of words) if (w.a > 0.6 && !w.turned) for (const c of cells) if (chips.get(c) !== w && !list.some(([d, v]) => v === w && inside(c, d)) && !inside(w, c) && !w.e.classList.contains("on-glass") && hit(w, c, Math.max(2.5, w.s * 0.16)) && !(c.round && Math.hypot(Math.max(w.left - (c.left + c.right) / 2, 0, (c.left + c.right) / 2 - w.right), Math.max(w.top - (c.top + c.bottom) / 2, 0, (c.top + c.bottom) / 2 - w.bottom)) > c.w / 2 - 2)) { out.push(`${name(w.e)} lies half on a shape`); break; }
  // Typewriter quotes, long dashes and the like, in everything there is to read.
  for (const [n, t] of [["the line under the title", says && text(says)], ...frame.words.map((w) => ["a word", w.text]), ...frame.parts.flatMap((p) => [["a name", p.name], ["a note", p.note]])]) if (t && /['"—]|\.\.\.| {2}/.test(t)) out.push(`${n} has a typewriter's sign in it: “${t.trim().slice(0, 60)}”`);
  // How much there is to read, and in how many sizes: the page's two (--read, --label) and the picture's own (s.word).
  const root = getComputedStyle(document.documentElement), read = parseFloat(root.getPropertyValue("--read")), label = parseFloat(root.getPropertyValue("--label")), own = stage.play?.word ?? read, said = stage.play?.text ?? own, count = words.filter((w) => w.a > 0.5).reduce((n, w) => n + w.e.textContent.trim().split(/\s+/).length, 0);
  if (count > 30) out.push(`${count} words in the picture`);
  const odd = new Map(); for (const w of words) if (w.a > 0.5 && !/daughter song/i.test(getComputedStyle(w.e).fontFamily) && ![read, label, own, said, W <= 340 ? label - 1 : label].some((v) => Math.abs(v - w.s) < 0.6)) { const k = w.s.toFixed(1); odd.set(k, [...(odd.get(k) ?? []), w.e.textContent.trim()]); }
  for (const [k, list] of odd) out.push(`${k} px is no size of the page (${[...new Set([label, read, own, said].map((v) => v.toFixed(1)))].join(", ")}): ${list.slice(0, 3).map((t) => `“${t.slice(0, 18)}”`).join(" ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}`);
  // The room round a word on its chip: at the sides, and above the capitals and under the line.
  const tight = new Map(); for (const [c, w] of list) { const side = Math.min(w.left - c.left, c.right - w.right) / w.s; if (side < 0.24 && w.a > 0.6) tight.set(side.toFixed(2), name(w.e)); }
  for (const [k, n] of tight) out.push(`the chip ${n} has ${k} em beside its word`);
  // The picture keeps its distance from the line above it and from what is pressed below.
  const all = [...words.filter((w) => w.a > 0.5).map((w) => [name(w.e), w]), ...cells.map((c) => ["a shape", c])], foot = Math.min(...boxes.filter(([, , e]) => e.closest(".plate-foot")).map(([, q]) => q.top)), head = says ? R(says).bottom : 0;
  { const low = all.filter(([, q]) => q.bottom < foot + 8).sort((a, b) => b[1].bottom - a[1].bottom)[0]; if (low && foot - low[1].bottom < 9) out.push(`${low[0]} is ${(foot - low[1].bottom).toFixed(0)} px above the buttons`); }
  { const high = all.filter(([, q]) => q.top > head - 8).sort((a, b) => a[1].top - b[1].top)[0]; if (high && high[1].top - head < 9) out.push(`${high[0]} is ${(high[1].top - head).toFixed(0)} px under the line`); }
  // Yellow is left to synthetic neurons, and no page draws one.
  let gold = 0; const warm = (d, k) => d[k] > d[k + 2] + 0.16 && d[k + 1] > d[k + 2] + 0.1;
  for (let i = 0; i < frame.n; i += 1) if (frame.cells[i * 16 + 11] > 0.3 && warm(frame.cells, i * 16 + 8)) gold += 1;
  const each = 28; for (let i = 0; i < frame.m; i += 1) if (Math.abs(frame.strings[i * each + 11]) > 0.3 && warm(frame.strings, i * each + 12)) gold += 1;
  if (gold) out.push(`${gold} yellow shapes`);
  for (const p of frame.parts) if (p.note && p.note.length > 130) out.push(`the note of “${p.name}” has ${p.note.length} letters`);
  return [...new Set(out)];
};
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), queue = slugs.flatMap((s) => sizes.map((z) => [s, z])), found = {};
await Promise.all(Array.from({ length: lanes }, async () => {
  while (queue.length) {
    const [slug, id] = queue.shift(), [w, h, dpr, touch] = SIZE[id], free = await slot(), wrong = new Set();
    try {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: "dark", hasTouch: !!touch, isMobile: !!touch, reducedMotion: "reduce" }), page = await context.newPage();
      page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") wrong.add(m.text().slice(0, 160)); }); page.on("pageerror", (e) => wrong.add(String(e).slice(0, 160)));
      await page.goto(`${base}/${slug}`, { waitUntil: "load" }); await page.waitForSelector(".dot"); await page.waitForTimeout(700);
      if (opened) { await page.click(".explain"); await page.waitForTimeout(600); }
      const n = await page.locator(".dot").count();
      for (let i = 0; i < n; i += 1) { if (i) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(420); } for (const line of await page.evaluate(look)) ((found[slug] ??= {})[line] ??= []).push(`${id}${i}`); }
      for (const e of wrong) ((found[slug] ??= {})[`console: ${e}`] ??= []).push(id);
      await context.close();
    } catch (e) { ((found[slug] ??= {})[String(e).slice(0, 200)] ??= []).push(id); } finally { free(); }
  }
}));
await browser.close();
for (const s of slugs) { console.log(`\n${s}${found[s] ? "" : ": nothing"}`); for (const [line, at] of Object.entries(found[s] ?? {})) console.log(`  ${at.join(" ")}  ${line}`); }
