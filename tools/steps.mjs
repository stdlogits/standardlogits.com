// Photographs every step of a topic and puts them on one sheet for each window size.
//   node tools/steps.mjs <slug> <folder> [sizes] [--do '<json>'] [--name x]     how it looks at rest, step by step
//   node tools/steps.mjs <slug> <folder> [size] --film 2                         the way to step 2, a picture every 110 ms
//   node tools/steps.mjs <slug> <folder> [size] --film -1                        the way back from step 2 to step 1
//   node tools/steps.mjs <slug> <folder> [size] --film 0 [--from slug[:step]]    how it comes up, or grows out of another page
//   node tools/steps.mjs <slug> <folder> [size] --press '<selector>' [--at 1]   what a press on something does at a step, e.g. '[data-part=pick1]'
// Sizes: d 1440×900 · l the same on white · x 1920×1080 · n 1280×720 · t 820×1180 · p phone 390×760 · q the same on white ·
// s 320×568 · u 951×537, a folding phone open · v the same on white · e 375×553, a small phone with its browser's bars · h 844×390, a phone on its side. Without a list: d,l,n,p,q,s,h.
// --open opens the paragraph under the line first.
// --do runs actions at every step before its picture (as in shot.mjs): '[{"move":[700,400]},{"wait":400}]'
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { act, slot } from "./turn.mjs";

const args = process.argv.slice(2).filter((a) => a !== "--open"), opened = process.argv.includes("--open"), flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const press = flag("press"), at = Number(flag("at") ?? 0), film = flag("film") ?? (press ? "press" : undefined), doing = JSON.parse(flag("do") ?? "[]"), name = flag("name") ?? "", from = flag("from"), base = flag("base") ?? "http://localhost:5200";
const [slug, out, list] = args, sizes = (list ?? (film ? "d" : "d,l,n,p,q,s,h")).split(",");
const SIZE = { d: [1440, 900, 1, "dark"], l: [1440, 900, 1, "light"], x: [1920, 1080, 1, "dark"], n: [1280, 720, 1, "dark"], t: [820, 1180, 1, "dark", 1], p: [390, 760, 2, "dark", 1], q: [390, 760, 2, "light", 1], s: [320, 568, 2, "dark", 1], u: [951, 537, 2, "dark", 1], v: [951, 537, 2, "light", 1], e: [375, 553, 2, "dark", 1], h: [844, 390, 2, "dark", 1] };
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const sheet = (files, to, cols, wide) => { execFileSync(new URL("./sheet.sh", import.meta.url).pathname, [to, String(cols), String(wide), ...files]); for (const f of files) rmSync(f); console.log(to); };

const one = async (id) => {
  const [w, h, dpr, scheme, touch] = SIZE[id], slim = w < 720, tag = `${out}/${name || slug}-${id}`, tmp = `${tag}.${process.pid}`, wrong = new Set(), files = [];
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: scheme, hasTouch: !!touch, isMobile: !!touch, reducedMotion: film === undefined ? "reduce" : "no-preference" }), page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") wrong.add(m.text()); }); page.on("pageerror", (e) => wrong.add(String(e)));
  if (film === undefined) {
    await page.goto(`${base}/${slug}`, { waitUntil: "load" }); await page.waitForSelector(".dot"); await page.waitForTimeout(900);
    if (opened) { await page.click(".explain"); await page.waitForTimeout(700); }
    const n = await page.locator(".dot").count();
    for (let i = 0; i < n; i += 1) {
      if (i) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(450); }
      for (const a of doing) await act(page, a);
      const f = `${tmp}.${i}.png`; await page.screenshot({ path: f }); files.push(f);
      if (doing.length) await page.mouse.move(2, 2);
    }
    sheet(files, `${tag}.png`, slim ? n : 2, slim ? 480 : 1000);
  } else {
    // The page's clock is ours: every picture is exactly 110 ms after the last, however long it takes to draw.
    const k = Number(film), back = Object.is(k, -0) || k < 0 || film.startsWith("-"), goal = Math.abs(k), first = press ? [slug, at] : from ? from.split(":") : [slug, back ? goal + 1 : Math.max(0, goal - 1)];
    await page.clock.install(); await page.goto(`${base}/${goal === 0 && !from && !back ? "" : first[0]}`, { waitUntil: "load" }); await page.waitForTimeout(700);
    if (goal || back || from || press) { await page.waitForSelector(".dot"); for (let i = 0; i < Number(first[1] ?? 0); i += 1) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(150); } }
    if (opened) await page.evaluate(() => document.querySelector(".explain").click());
    await page.clock.runFor(3200); await page.waitForTimeout(250); await page.clock.pauseAt(new Date(Date.now() + 8000));
    if (press) await page.evaluate((s) => document.querySelector(s).click(), press); else if (goal === 0 && !back) await page.evaluate((s) => { const a = document.createElement("a"); a.href = `/${s}`; document.body.append(a); a.click(); a.remove(); }, slug); else await page.keyboard.press(back ? "ArrowLeft" : "ArrowRight");
    await page.waitForTimeout(500);
    for (let i = 0; i < 20; i += 1) { const f = `${tmp}.f${String(i).padStart(2, "0")}.png`; await page.screenshot({ path: f }); files.push(f); await page.clock.runFor(110); await page.waitForTimeout(40); }
    sheet(files, `${tag}-film${film}.png`, slim ? 10 : 4, slim ? 260 : 620);
  }
  if (wrong.size) console.log(`${slug} ${id}:`, [...wrong].slice(0, 5).join("\n").slice(0, 1200));
  await context.close();
};
const queue = [...sizes]; await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) { const id = queue.shift(), free = await slot(); try { await one(id); } catch (e) { console.log(`${slug} ${id}: ${e}`); } finally { free(); } } }));
await browser.close();
