#!/usr/bin/env node
// Draws the pictures that links to the site are shown with: public/cards/<page>.webp, one for each page, 1800 × 945.
// Each is a photograph of the built page itself, without its buttons. Rerun it after a change to a
// topic's name, line or first picture, and commit what it writes; the next build puts them into each page's head.
//
//   npm run build && npm run cards              all of them
//   npm run build && npm run cards mlp layer    only these

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { preview } from "vite";

const root = resolve(fileURLToPath(import.meta.url), "../../.."), out = resolve(root, "public/cards");
/** Where a later step of the picture says more by itself than the first (the small pictures have the same). The line under the title stays the page's own. */
const STEP = JSON.parse(await readFile(resolve(root, "scripts/site/steps.json"), "utf8"));
const LOOK = `
  :root { --name: 600 80px/1.06 var(--display) !important; --read: 30px !important; --label: 22px !important; --bar: 84px !important; }
  .wordmark { font-size: 32px !important; }
  .hero h1 { font-size: 104px !important; }
  .home .wordmark { visibility: hidden; }
  .bar :is(nav, button), .plate-links, .plate-foot, .explain, .ask, .down { display: none !important; }`;

const only = process.argv.slice(2), names = (await readdir(resolve(root, "dist"))).filter((f) => f.endsWith(".html") && f !== "404.html").map((f) => f.slice(0, -5)).filter((n) => !only.length || only.includes(n));
await mkdir(out, { recursive: true });
const server = await preview({ root, preview: { port: 0 }, logLevel: "warn" }), base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1.5, colorScheme: "dark" });
await context.addInitScript((css) => {
  const put = () => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); };
  if (document.head) put(); else new MutationObserver((_, o) => { if (document.head) { o.disconnect(); put(); } }).observe(document, { childList: true, subtree: true });
}, LOOK);
/** Chromium writes WebP itself: a tenth of the PNG's size. Now and then it hands over the page's corner four times instead
 * of the page; then the site's name stands a second time where the picture should be, and this gives back nothing. */
const press = await browser.newPage();
const webp = async (png, twice) => { const made = await press.evaluate(async ([data, twice]) => {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), image = await createImageBitmap(new Blob([bytes], { type: "image/png" })), c = new OffscreenCanvas(image.width, image.height);
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const a = g.getImageData(48, 30, 360, 70).data; let same = 0, ink = 0;
  for (const [x, y] of [[1200, 0], [0, 543]]) { const b = g.getImageData(48 + x, 30 + y, 360, 70).data; for (let i = 0; i < a.length; i += 4) if (a[i] > 128) { ink += 1; same += Math.abs(a[i] - b[i]) < 24 ? 1 : 0; } }
  if (twice && ink && same > ink * 0.6) return "";
  const made = new Uint8Array(await (await c.convertToBlob({ type: "image/webp", quality: 0.8 })).arrayBuffer());
  let s = ""; for (let i = 0; i < made.length; i += 0x8000) s += String.fromCharCode(...made.subarray(i, i + 0x8000)); return btoa(s);
}, [png.toString("base64"), twice]); return made && Buffer.from(made, "base64"); };

let size = 0;
await Promise.all([0, 1, 2].map(async (lane) => {
  for (const name of names.filter((_, i) => i % 3 === lane)) {
    const page = await context.newPage();
    await page.goto(new URL(name === "index" ? "/" : name, base).href, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const line = await page.evaluate(() => { const p = document.querySelector(".plate-says")?.cloneNode(true); p?.querySelector(".explain")?.remove(); return p?.textContent; });
    for (let k = 0; k < (STEP[name] ?? 0); k += 1) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(900); }
    await page.evaluate(() => new Promise((done) => { let n = 0; const tick = () => { if ((n += 1) > 300) done(); else requestAnimationFrame(tick); }; tick(); })); // by frames: on a busy machine a picture takes longer to get there
    if (STEP[name]) await page.evaluate((t) => { document.querySelector(".plate-says").textContent = t; }, line);
    let made; for (let n = 0; n < 8 && !made; n += 1) { if (n) await page.waitForTimeout(400); made = await webp(await page.screenshot({ type: "png" }), name !== "index"); }
    if (!made) throw new Error(`${name}: no whole picture`);
    size += made.length;
    await writeFile(resolve(out, `${name}.webp`), made);
    await page.close();
  }
}));
await browser.close();
await server.close();
console.log(`drew ${names.length} cards, ${(size / 1e6).toFixed(1)} MB`);
process.exit(0);
