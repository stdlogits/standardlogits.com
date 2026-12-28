// What the photograph tools share: the actions a list may name, and a turnstile, so that several of them at work at once
// don't keep the machine busy with more than a few pages.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const DIR = new URL("../node_modules/.cache/pages/", import.meta.url).pathname, MOST = 6;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
/** Waits for a free place; what it gives back frees it again. */
export async function slot() {
  mkdirSync(DIR, { recursive: true });
  for (;;) {
    for (let i = 0; i < MOST; i += 1) {
      const d = `${DIR}${i}`;
      try { mkdirSync(d); writeFileSync(`${d}/pid`, String(process.pid)); return () => rmSync(d, { recursive: true, force: true }); }
      catch { const pid = existsSync(`${d}/pid`) ? Number(readFileSync(`${d}/pid`, "utf8")) : process.pid; if (pid && !alive(pid)) rmSync(d, { recursive: true, force: true }); }
    }
    await new Promise((r) => setTimeout(r, 200 + Math.random() * 200));
  }
}
export async function act(page, a) {
  if (a.key) await page.keyboard.press(a.key);
  if (a.click) await page.click(a.click);
  if (a.at) await page.mouse.click(...a.at);
  if (a.tap) await page.touchscreen.tap(...a.tap);
  if (a.move) await page.mouse.move(...a.move, { steps: 8 });
  if (a.drag) { const [x0, y0, x1, y1] = a.drag; await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x1, y1, { steps: 14 }); await page.mouse.up(); }
  if (a.scroll !== undefined) await page.evaluate((y) => scrollTo(0, y), a.scroll);
  if (a.type) await page.keyboard.type(a.type);
  if (a.eval) console.log(JSON.stringify(await page.evaluate(a.eval)));
  if (a.wait) await page.waitForTimeout(a.wait);
  if (a.shot) await page.screenshot({ path: a.shot });
}
