// Goes through every step of topics, forward and back, frame by frame on a clock of its own, and says what appears, vanishes or
// jumps from one frame to the next, and what leaves the picture's room on the way. It reads the engine's own list of marks and
// words, so it needs the dev server, not a build.
//   node tools/jumps.mjs <slug,slug | all> [w h] [--open] [--pages] [--base url] [--lanes n]
// --open: with the explanation open. --pages: also from each page to the next and back.
// Not all it finds is wrong: something small may cross the picture fast. Look at those moments with steps.mjs --film.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2), has = (n) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; }, flag = (n, or) => { const i = args.indexOf(n); return i < 0 ? or : args.splice(i, 2)[1]; };
const opened = has("--open"), pages = has("--pages"), base = flag("--base", "http://localhost:5200"), lanes = Number(flag("--lanes", 2)), [which = "all", w = "1440", h = "900"] = args, touch = +w < 700;
const order = [...readFileSync(new URL("../src/topics/index.ts", import.meta.url), "utf8").match(/ORDER[^=]*= \[([\s\S]*?)\];/)[1].matchAll(/"([\w-]+)"/g)].map((m) => m[1]);

/** Runs in the page: compares each frame with the one before. */
const watch = async () => {
  const { stage } = await import("/src/engine/stage.svelte.ts"), CELL = 16, MUCH = 0.34;
  let paper = [0, 0, 0], prev = null, start = 0, found = [], on = false, first = 0, worst = [0];
  const read = () => {
    const F = stage.shown, c = F.cells, cells = [];
    for (let k = 0; k < F.n * CELL; k += CELL) {
      const cut = c[k + 12], wide = c[k + 2] - cut, high = c[k + 3], a = c[k + 11];
      if (c[k + 15] === 0 && a > 0.02 && wide > 0 && wide * high > 30) cells.push({ x: c[k] - cut / 2, y: c[k + 1], w: wide, h: high, a, rgb: [c[k + 8], c[k + 9], c[k + 10]], fill: c[k + 7] });
    }
    return { cells, words: new Map(F.words.filter((q) => q.text.trim()).map((q) => [q.key, { x: q.x, y: q.y, size: q.size, a: q.a, text: q.text }])) };
  };
  const name = (c) => `${Math.round(c.w)}×${Math.round(c.h)} at ${Math.round(c.x)},${Math.round(c.y)}`, says = (q) => `“${q.text.slice(0, 24)}”`, apart = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  /** How strongly a mark stands out from the paper. */
  const seen = (c) => c.a * Math.min(1, 3 * Math.max(...c.rgb.map((v, i) => Math.abs(v - paper[i])))) * Math.max(0.15, c.fill);
  /** How much of it nothing alike and near by accounts for in the other frame. */
  const alone = (c, others) => { const r = 34 + Math.max(c.w, c.h) * 0.4, like = (a, b) => a < 2.2 * b + 26 && b < 2.2 * a + 26; return seen(c) - Math.max(0, ...others.filter((q) => Math.abs(q.x - c.x) < r + q.w * 0.2 && Math.abs(q.y - c.y) < r + q.h * 0.2 && like(q.w, c.w) && like(q.h, c.h)).map(seen)); };
  const big = (c) => Math.min(c.w, c.h) > 5 && c.w * c.h > 330;
  const beyond = (f) => {
    const box = document.querySelector(".room")?.getBoundingClientRect(); let most = [0]; if (!box) return most;
    for (const c of f.cells) if (c.a > 0.25 && c.fill > 0.4) { const o = Math.max(box.top - (c.y - c.h / 2), c.y + c.h / 2 - box.bottom, c.w / 2 - c.x, c.x + c.w / 2 - innerWidth); if (o > most[0]) most = [o, `a mark ${name(c)}`]; }
    for (const q of f.words.values()) if (q.a > 0.25) { const o = Math.max(box.top - (q.y - q.size * 0.6), q.y + q.size * 0.6 - box.bottom); if (o > most[0]) most = [o, says(q)]; }
    return most;
  };
  const look = () => {
    if (!on) return; const now = performance.now(), f = read(), t = Math.round(now - start), say = (what, which) => found.push({ t, what, which });
    if (prev) {
      for (const c of f.cells) if (big(c) && seen(c) > MUCH && alone(c, prev.cells) > MUCH) say("appears", name(c));
      for (const c of prev.cells) if (big(c) && seen(c) > MUCH && alone(c, f.cells) > MUCH) say("vanishes", name(c));
      for (const [k, q] of f.words) {
        const p = prev.words.get(k) ?? prev.words.get(`~${k}`), same = [...prev.words.values()].some((v) => v.text === q.text && apart(v, q) < 60);
        if (!p) { if (q.a > MUCH && !same) say("word appears", says(q)); } else if (Math.min(p.a, q.a) > 0.2 && apart(p, q) > 90) say("word jumps", `${says(q)} by ${Math.round(apart(p, q))}`); else if (Math.abs(p.a - q.a) > MUCH) say("word flashes", `${says(q)} ${p.a.toFixed(2)}→${q.a.toFixed(2)}`);
      }
      for (const [k, p] of prev.words) if (p.a > MUCH && !f.words.has(k) && !f.words.has(`~${k}`) && ![...f.words.values()].some((v) => v.text === p.text && apart(v, p) < 60)) say("word vanishes", says(p));
    }
    const o = beyond(f); if (o[0] > worst[0]) worst = [...o, t];
    prev = f; requestAnimationFrame(look);
  };
  window.__go = () => { paper = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255); prev = null; found = []; worst = [0]; first = beyond(read())[0]; start = performance.now(); on = true; look(); };
  window.__end = () => {
    on = false; const rest = Math.max(first, beyond(read())[0]), kinds = Map.groupBy(found, (q) => q.what), lines = [...kinds].map(([what, all]) => `${what} ×${all.length}: ${all.slice(0, 3).map((q) => `${q.which} @${q.t}`).join("; ")}`);
    if (worst[0] > rest + 14) lines.push(`leaves the room by ${Math.round(worst[0])} px (at rest ${Math.round(rest)}): ${worst[1]} @${worst[2]}`);
    return lines;
  };
};

const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), queue = which === "all" ? [...order] : which.split(",");
await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, async () => {
  while (queue.length) {
    const slug = queue.shift(), context = await browser.newContext({ viewport: { width: +w, height: +h }, colorScheme: "dark", hasTouch: touch, isMobile: touch }), page = await context.newPage(), said = [];
    page.setDefaultTimeout(90000); page.on("pageerror", (e) => said.push(`ERROR ${e.message.slice(0, 200)}`));
    const run = (ms) => page.clock.runFor(ms), go = async (key, name) => { await page.evaluate(() => window.__go()); await page.keyboard.press(key); await page.waitForTimeout(60); await run(200); await page.waitForTimeout(60); await run(2900); for (const l of await page.evaluate(() => window.__end())) said.push(`${name}  ${l}`); };
    try {
      await page.clock.install(); await page.goto(`${base}/${slug}`, { waitUntil: "load" }); await page.waitForSelector(".dot"); await page.waitForTimeout(500); await run(1500); await page.waitForTimeout(200); await page.clock.pauseAt(new Date(Date.now() + 6000)); await run(2500);
      await page.evaluate(watch); const n = await page.locator(".dot").count(); if (opened) { await page.evaluate(() => document.querySelector(".explain").click()); await run(1500); }
      for (let i = 1; i < n; i += 1) await go("ArrowRight", `${i - 1}→${i}`);
      if (pages) { await go("ArrowRight", "→ next page"); await go("ArrowLeft", "← from there"); }
      else for (let i = n - 1; i > 0; i -= 1) await go("ArrowLeft", `${i}→${i - 1}`);
    } catch (e) { said.push(String(e).slice(0, 200)); }
    console.log(`\n${slug}${said.length ? "" : ": nothing"}`); for (const l of said) console.log(`  ${l}`);
    await context.close();
  }
}));
await browser.close();
