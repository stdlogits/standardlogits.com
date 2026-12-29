// Measures how fast a built site loads and runs, and prints one line for each thing it does:
//   node tools/speed.mjs http://127.0.0.1:8791 [http://127.0.0.1:8792 …] [--only load,rest,scroll,hand,steps,pages] [--sizes p,d] [--rounds 3] [--at home,mlp]
// With several addresses it takes turns between them, so that they meet the same load on the machine. Script, style and layout are the
// main thread's milliseconds per frame; gpu is the graphics card's, from its own clock (EXT_disjoint_timer_query_webgl2).
import { chromium } from "@playwright/test";

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const only = flag("only", "load,rest,scroll,hand,steps,pages").split(","), sizes = flag("sizes", "p,d").split(","), rounds = Number(flag("rounds", 3)), scheme = flag("scheme", "dark"), slow = Number(flag("cpu", 4)), at = flag("at", ""), pick = (all) => (at ? all.filter(([n]) => at.split(",").includes(n)) : all), bases = args.length ? args : ["http://127.0.0.1:8791"];
const SIZE = { p: { w: 390, h: 844, dpr: 3, touch: true }, u: { w: 951, h: 537, dpr: 3, touch: true }, t: { w: 820, h: 1180, dpr: 2, touch: true }, d: { w: 1440, h: 900, dpr: 2 }, x: { w: 2560, h: 1440, dpr: 1 }, k: { w: 1920, h: 1080, dpr: 2 } };
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl-draft-extensions", "--enable-privileged-webgl-extension"] });

/** In the page: every frame's script time, and the graphics card's. */
const watch = () => {
  const m = (window.__m = { js: [], gpu: [], gaps: [], long: 0, cls: 0, lcp: 0, last: 0, gl: null, wait: [], calls: 0, shot: 0 });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) m.long += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { m.lcp = l.getEntries().at(-1).startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...o) { const g = get.call(this, kind, ...o); if (kind === "webgl2" && g && !m.gl) { m.gl = g; m.up = performance.now(); m.ext = g.getExtension("EXT_disjoint_timer_query_webgl2"); const d = g.drawArrays, i = g.drawArraysInstanced; g.drawArrays = (...a) => { m.calls += 1; m.lit ??= performance.now(); d.apply(g, a); }; g.drawArraysInstanced = (...a) => { m.calls += 1; m.lit ??= performance.now(); i.apply(g, a); }; } return g; };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((now) => {
    const { gl, ext } = m, q = gl && ext && m.on && !m.busy ? gl.createQuery() : null, before = m.calls;
    if (q) { m.busy = true; gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    const t = performance.now(); f(now); const spent = performance.now() - t;
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); m.busy = false; if (m.calls > before) m.wait.push(q); else gl.deleteQuery(q); }
    if (m.on && m.calls > before) { m.js.push(spent); if (m.last) m.gaps.push(now - m.last); m.last = now; }
    if (m.wait.length && gl.getQueryParameter(m.wait[0], gl.QUERY_RESULT_AVAILABLE)) { const x = m.wait.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) m.gpu.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(x); }
  });
};
const mid = (a, q = 0.5) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; }, f = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : "–");
const seen = new Map();
const note = (base, name, row) => { const k = `${name}|${base}`; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(row); };

async function open(size, path, { net, cpu } = {}, base) {
  const s = SIZE[size], context = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.touch, colorScheme: scheme }), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await page.addInitScript(watch); await cdp.send("Performance.enable"); await cdp.send("Network.enable");
  let bytes = 0, n = 0; cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; n += 1; });
  if (net) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  if (cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  page.on("pageerror", (e) => console.log(base, path, String(e).slice(0, 300)));
  await page.goto(base + path, { waitUntil: "load" });
  return { page, cdp, context, sum: () => ({ bytes, n }) };
}
const metrics = async (cdp) => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
/** Runs something in a page and measures the frames while it goes. */
async function frames(base, name, x, what) {
  const a = await metrics(x.cdp); await x.page.evaluate(() => { const m = window.__m; Object.assign(m, { js: [], gpu: [], gaps: [], last: 0, long: 0, on: true, calls: 0 }); });
  await what(x.page);
  const m = await x.page.evaluate(() => { const m = window.__m; m.on = false; return { js: m.js, gpu: m.gpu, gaps: m.gaps, long: m.long, calls: m.calls, words: document.querySelectorAll(".w").length }; }), b = await metrics(x.cdp), n = Math.max(1, m.js.length), per = (k) => ((b[k] - a[k]) * 1000) / n;
  note(base, name, { frames: n, js: mid(m.js), js95: mid(m.js, 0.95), gpu: mid(m.gpu), gpu95: mid(m.gpu, 0.95), style: per("RecalcStyleDuration"), layout: per("LayoutDuration"), task: per("TaskDuration"), layouts: (b.LayoutCount - a.LayoutCount) / n, styles: (b.RecalcStyleCount - a.RecalcStyleCount) / n, late: (100 * m.gaps.filter((g) => g > 25).length) / n, gap: mid(m.gaps, 0.95), long: m.long, calls: m.calls / n, heap: b.JSHeapUsedSize / 1e6 });
}
const DO = {
  async load(base, size) {
    for (const [name, path] of pick([["home", "/"], ["sprout", "/sprout"], ["attention", "/attention"], ["topics", "/topics"]])) {
      const phone = !!SIZE[size].touch, x = await open(size, path, phone ? { net: true, cpu: slow } : {}, base); await x.page.waitForTimeout(phone ? 5000 : 2500);
      const m = await x.page.evaluate(() => ({ fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime, lcp: window.__m.lcp, long: window.__m.long, cls: window.__m.cls, lit: window.__m.lit, up: window.__m.up }));
      note(base, `load ${name} ${size}`, { ...m, ...x.sum(), kb: x.sum().bytes / 1024 }); await x.context.close();
    }
  },
  async rest(base, size) { for (const [name, path] of pick([["home", "/"], ["mlp", "/mlp"], ["attention", "/attention"], ["sprout", "/sprout"], ["safety", "/interpretability-for-safety"], ["topics", "/topics"]])) { const x = await open(size, path, {}, base); await x.page.waitForTimeout(4500); await frames(base, `rest ${name} ${size}`, x, (p) => p.waitForTimeout(2500)); await x.context.close(); } },
  async scroll(base, size) { const x = await open(size, "/", {}, base); await x.page.waitForTimeout(4500); await frames(base, `scroll home ${size}`, x, (p) => p.evaluate(() => new Promise((r) => { const end = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(), go = () => { const u = (performance.now() - t0) / 9000; scrollTo(0, Math.min(end, u * end)); if (u < 1) setTimeout(go, 8); else r(); }; go(); }))); await x.context.close(); },
  async hand(base, size) { const x = await open(size, "/", {}, base); await x.page.waitForTimeout(4500); const { w, h } = SIZE[size]; await frames(base, `hand home ${size}`, x, async (p) => { for (let i = 0; i < 160; i += 1) { await p.mouse.move(w * (0.5 + 0.4 * Math.sin(i * 0.13)), h * (0.3 + 0.18 * Math.cos(i * 0.21))); await p.waitForTimeout(12); } }); await x.context.close(); },
  async steps(base, size) { for (const slug of ["attention", "mlp", "sprout", "interpretability-for-safety"]) { const x = await open(size, `/${slug}`, {}, base); await x.page.waitForTimeout(3500); await frames(base, `steps ${slug} ${size}`, x, async (p) => { for (let i = 0; i < 4; i += 1) { await p.keyboard.press(i < 3 ? "ArrowRight" : "ArrowLeft"); await p.waitForTimeout(1100); } }); await x.context.close(); } },
  async pages(base, size) { const x = await open(size, "/", {}, base); await x.page.waitForTimeout(4000); await frames(base, `pages ${size}`, x, async (p) => { for (const to of ["/transformer", "/attention", "/neuron", "/topics", "/"]) { await p.evaluate((h) => { const a = document.createElement("a"); a.href = h; document.body.append(a); a.click(); a.remove(); }, to); await p.waitForTimeout(1300); } }); await x.context.close(); },
};
for (let r = 0; r < rounds; r += 1) for (const what of only) for (const size of sizes) for (const base of r % 2 ? [...bases].reverse() : bases) await DO[what](base, size);
await browser.close();
const names = [...new Set([...seen.keys()].map((k) => k.split("|")[0]))];
for (const name of names) for (const base of bases) {
  const rows = seen.get(`${name}|${base}`), g = (k) => mid(rows.map((r) => r[k])), at = bases.length > 1 ? base.replace(/^https?:\/\//, "").padEnd(16) : "";
  if (name.startsWith("load")) console.log(`${name.padEnd(28)} ${at} fcp ${f(g("fcp"), 0).padStart(5)}  lcp ${f(g("lcp"), 0).padStart(5)}  first light ${f(g("lit"), 0).padStart(5)}  blocked ${f(g("long"), 0).padStart(5)}  cls ${f(g("cls"), 3)}  ${f(g("kb"), 0).padStart(5)} KB in ${g("n")}`);
  else console.log(`${name.padEnd(28)} ${at} js ${f(g("js"))} (95% ${f(g("js95"))})  gpu ${f(g("gpu"))} (95% ${f(g("gpu95"))})  style ${f(g("style"))}×${f(g("styles"), 1)}  layout ${f(g("layout"))}×${f(g("layouts"), 1)}  task ${f(g("task"))}  frames ${f(g("frames"), 0)}  late ${f(g("late"), 1)}%  draws ${f(g("calls"), 0)}  heap ${f(g("heap"), 0)}`);
}
