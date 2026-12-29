#!/usr/bin/env node
// Draws the small pictures on the cards of the topics: public/pictures/<topic>.avif, 640 × 400 (a card is at most
// 300 px wide), and <topic>.webp, 800 × 500, for browsers without AVIF. Each of them again as <topic>-dark for the dark theme.
// Each is a photograph of the built page's own picture, without its words and buttons, as a phone would show it, so that
// its parts are large, and the paper is taken out of it, so that it lies on the card's own ground. Rerun it after a change to a picture, and commit what it writes.
//
//   npm run build && npm run pictures              all of them
//   npm run build && npm run pictures mlp layer    only these
//   npm run pictures -- --from http://localhost:5200 mlp    from a running server
//   npm run pictures -- --small                    only the AVIF ones anew, out of the .webp that are there

import { mkdir, readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { preview } from "vite";

const root = resolve(fileURLToPath(import.meta.url), "../../.."), out = resolve(root, "public/pictures"), given = process.argv.slice(2);
/** Where a later step says more than the first. */
const STEP = JSON.parse(await readFile(resolve(root, "scripts/site/steps.json"), "utf8"));
/** These are drawn smaller: with less room they stand upright, and upright they leave half of the card empty. */
const WIDE = new Set(["attention", "circuit", "lens", "sprout", "open-source"]);
const LOOK = `
  .bar, .plate-head, .plate-foot, .skip { display: none !important; }
  .plate { padding: 26px 30px !important; grid-template-rows: minmax(0, 1fr) !important; }
  .plate-room { grid-row: 1 !important; }`;
/** As small as it goes without looking different. */
const small = (name, picture) => sharp(picture).resize(640).avif({ quality: 55, effort: 6 }).toFile(resolve(out, `${name}.avif`));
if (given.includes("--small")) {
  const all = (await readdir(out)).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)); let size = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (all.length) { const n = all.shift(); const f = await small(n, resolve(out, `${n}.webp`)); size += f.size; } }));
  console.log(`${(size / 1e6).toFixed(1)} MB of AVIF`); process.exit(0);
}
const k = given.indexOf("--from"), from = k >= 0 ? given.splice(k, 2)[1] : null;
const names = (await readdir(resolve(root, "src/topics"), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).filter((n) => !given.length || given.includes(n));
await mkdir(out, { recursive: true });
const server = from ? null : await preview({ root, preview: { port: 0 }, logLevel: "warn" }), base = from ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });
const press = await browser.newPage();
const clear = async (png, paper) => Buffer.from(await press.evaluate(async ([data, paper]) => {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), image = await createImageBitmap(new Blob([bytes], { type: "image/png" })), c = new OffscreenCanvas(800, 500);
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0, 800, 500);
  // Each point becomes the clearest color that gives the same on this paper.
  const all = g.getImageData(0, 0, 800, 500), d = all.data;
  for (let i = 0; i < d.length; i += 4) {
    let a = 0; for (let k = 0; k < 3; k += 1) { const v = d[i + k], p = paper[k]; a = Math.max(a, v > p ? (v - p) / (255 - p) : p ? (p - v) / p : 0); }
    if (a < 0.012) { d[i + 3] = 0; continue; }
    for (let k = 0; k < 3; k += 1) d[i + k] = Math.round(paper[k] + (d[i + k] - paper[k]) / a);
    d[i + 3] = Math.round(a * 255);
  }
  g.putImageData(all, 0, 0);
  const made = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer());
  let s = ""; for (let i = 0; i < made.length; i += 0x8000) s += String.fromCharCode(...made.subarray(i, i + 0x8000)); return btoa(s);
}, [png.toString("base64"), paper]), "base64");
let size = 0; const jobs = names.flatMap((n) => [[n, "light"], [n, "dark"]]);
await Promise.all([0, 1, 2].map(async () => {
  while (jobs.length) {
    const [name, scheme] = jobs.shift(), context = await browser.newContext({ viewport: WIDE.has(name) ? { width: 800, height: 500 } : { width: 560, height: 350 }, deviceScaleFactor: 2, colorScheme: scheme }), page = await context.newPage();
    await page.addInitScript((css) => { const put = () => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }; if (document.head) put(); else new MutationObserver((_, o) => { if (document.head) { o.disconnect(); put(); } }).observe(document, { childList: true, subtree: true }); }, LOOK);
    await page.goto(new URL(name, base).href, { waitUntil: "load" }); await page.waitForTimeout(1200);
    for (let i = 0; i < (STEP[name] ?? 0); i += 1) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(700); }
    await page.evaluate(() => new Promise((done) => { let n = 0; const tick = () => { if ((n += 1) > 270) done(); else requestAnimationFrame(tick); }; tick(); })); // by frames: on a busy machine a picture takes longer to get there
    const made = await clear(await page.screenshot({ type: "png" }), scheme === "dark" ? [11, 13, 18] : [255, 255, 255]), file = scheme === "dark" ? `${name}-dark` : name;
    for (const f of [await sharp(made).webp({ quality: 82 }).toFile(resolve(out, `${file}.webp`)), await small(file, made)]) size += f.size; await context.close();
  }
}));
await browser.close(); await server?.close();
console.log(`drew ${names.length * 2} pictures, ${(size / 1e6).toFixed(1)} MB`);
process.exit(0);
