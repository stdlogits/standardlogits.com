#!/usr/bin/env node
// Draws the icons from scripts/site/glyphs.mjs. For every page in public/icons: <page>.svg, which goes with the browser's own
// light or dark theme; <page>-light.svg and <page>-dark.svg, for when the reader has chosen one on the site (src/lib/tab.ts);
// <page>.png for browsers that take no SVG; and <page>-touch.png for a phone's home screen. The home page's are also at the
// addresses that are asked for without a link (favicon.ico, favicon.svg, apple-touch-icon.png), and icon-512.png is the
// organisation's logo in the structured data. Rerun it when a sign changes or a topic is added: a build stops at a page
// without an icon.
//
//   npm run icons

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { GLYPHS, icon } from "./glyphs.mjs";

const root = resolve(fileURLToPath(import.meta.url), "../../..");
const at = (path) => resolve(root, path);

/** An .ico holding PNGs, one entry per size. */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map((png) => png.data)]);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  async function draw(slug, size, options) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${icon(slug, options)}`);
    return page.screenshot({ type: "png", omitBackground: true });
  }
  await mkdir(at("public/icons"), { recursive: true });
  for (const slug of ["index", ...Object.keys(GLYPHS)]) {
    await writeFile(at(`public/icons/${slug}.svg`), icon(slug));
    for (const scheme of ["light", "dark"]) await writeFile(at(`public/icons/${slug}-${scheme}.svg`), icon(slug, { scheme }));
    await writeFile(at(`public/icons/${slug}.png`), await draw(slug, 96, { scheme: "light" }));
    await writeFile(at(`public/icons/${slug}-touch.png`), await draw(slug, 180, { scheme: slug === "index" ? "dark" : "light", solid: true }));
  }
  await writeFile(at("public/favicon.svg"), icon("index"));
  await writeFile(at("public/apple-touch-icon.png"), await draw("index", 180, { scheme: "dark", solid: true }));
  await writeFile(at("public/icon-512.png"), await draw("index", 512, { scheme: "light" }));
  const small = [];
  for (const size of [16, 32, 48]) small.push({ size, data: await draw("index", size, { scheme: "light" }) });
  await writeFile(at("public/favicon.ico"), ico(small));
} finally {
  await browser.close();
}
