// Photographs pages of the running site without opening a window.
//   node tools/shot.mjs out.png http://localhost:5190/layer [width height scale wait]
//   node tools/shot.mjs --list shots.json
// A list is an array of { out, url, w, h, dpr, wait, scheme: "dark"|"light", touch, still, do: [...] }. `do` is what
// happens after `wait` ms, in order: { key } { click: selector } { at: [x, y] } { tap: [x, y] } { move: [x, y] }
// { drag: [x0, y0, x1, y1] } { scroll: y } { type } { eval } { wait: ms } { shot: file }.
// tools/sheet.sh puts several on one sheet: tools/sheet.sh sheet.png 3 720 a.png b.png c.png
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { act, slot } from "./turn.mjs";

const [first, second, w, h, dpr, wait] = process.argv.slice(2);
const jobs = first === "--list" ? JSON.parse(readFileSync(second, "utf8")) : [{ out: first, url: second, w: +(w ?? 1440), h: +(h ?? 900), dpr: +(dpr ?? 1), wait: +(wait ?? 2400) }];
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const one = async (j) => {
  const context = await browser.newContext({ viewport: { width: j.w ?? 1440, height: j.h ?? 900 }, deviceScaleFactor: j.dpr ?? 1, colorScheme: j.scheme ?? "dark", hasTouch: !!j.touch, isMobile: !!j.touch, reducedMotion: j.still ? "reduce" : "no-preference" });
  const page = await context.newPage(), wrong = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") wrong.push(m.text()); });
  page.on("pageerror", (e) => wrong.push(String(e)));
  await page.goto(j.url, { waitUntil: "load" }); await page.waitForTimeout(j.wait ?? 2400);
  for (const a of j.do ?? []) await act(page, a);
  if (j.out) await page.screenshot({ path: j.out });
  if (wrong.length) console.log(j.out ?? j.url, [...new Set(wrong)].slice(0, 6).join("\n").slice(0, 1500));
  await context.close();
};
// Four at a time, so the pictures keep their pace.
const queue = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const j = queue.shift(), free = await slot(); try { await one(j); } finally { free(); } } }));
await browser.close();
