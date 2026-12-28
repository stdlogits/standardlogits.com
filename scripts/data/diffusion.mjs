// The pictures on the page about diffusion models: makes the grey film strips the lights stand in from a real run of
// OpenAI's guided-diffusion (256 x 256, MIT) and one photograph (public domain, Yellowstone National Park).
//   node scripts/data/diffusion.mjs <folder with the .npy files> public/data
// abar.npy: how much of a picture is left at each of the model's 1,000 levels of noise. photo.rgb: the photograph.
// guess.npy: what the model guesses is under the noise when the photograph is covered to twelve of those levels.
// <name>.npy: the model's guess at each of its 50 steps from pure noise to a picture of its own (DDIM, classifier scale 1).
import { chromium } from "@playwright/test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [from, to] = process.argv.slice(2), S = 256, P = S * S, browser = await chromium.launch(), page = await browser.newPage();
const npy = (f) => { const b = readFileSync(`${from}/${f}`), n = b.readUInt16LE(8), head = b.subarray(10, 10 + n).toString(); return { d: Buffer.from(b.subarray(10 + n)), shape: head.match(/\(([^)]*)\)/)[1].split(",").map(Number).filter(Boolean), kind: head.match(/'descr': '([^']+)'/)[1] }; };
const abar = (({ d }) => Array.from({ length: 1000 }, (_, i) => d.readDoubleLE(i * 8)))(npy("abar.npy"));
/** One grey picture out of a coloured one, through a filter: how much of red, green and blue counts, and how bright it is made. */
const grey = (rgb, at, [r, g, b, plus]) => { const out = Buffer.alloc(P); for (let i = 0; i < P; i += 1) { const j = at + i * 3; out[i] = Math.max(0, Math.min(255, Math.round(r * rgb[j] + g * rgb[j + 1] + b * rgb[j + 2] + plus))); } return out; };
/** Written as WebP by a browser's own encoder. */
const strip = async (name, frames) => {
  const url = await page.evaluate(async ([b64, w, h]) => {
    const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), el = document.createElement("canvas"); el.width = w; el.height = h;
    const c = el.getContext("2d"), im = c.createImageData(w, h); raw.forEach((v, i) => { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }); c.putImageData(im, 0, 0);
    return el.toDataURL("image/webp", 0.62);
  }, [Buffer.concat(frames).toString("base64"), S, S * frames.length]);
  const bytes = Buffer.from(url.split(",")[1], "base64"); writeFileSync(`${to}/film-${name}.v1.webp`, bytes); console.log(name, frames.length, "frames", bytes.length, "bytes");
};
/** Of 50 steps, those that show the change: the picture is followed by eye, so each is about as far from the last as the next is from it. */
const pick = (d, n, want) => {
  const far = [0]; for (let k = 1; k < n; k += 1) { let s = 0; for (let i = 0; i < P * 3; i += 7) s += (d[k * P * 3 + i] - d[(k - 1) * P * 3 + i]) ** 2; far.push(far[k - 1] + Math.sqrt(s / (P * 3 / 7))); }
  const out = []; for (let i = 0; i < want; i += 1) { const goal = (far[n - 1] * i) / (want - 1); let k = far.findIndex((x) => x >= goal - 1e-6); while (out.includes(k)) k += 1; out.push(Math.min(k, n - 1)); } return [...new Set(out)];
};
// A blue filter: the owl is blue-grey before yellow leaves.
const OWL = [-0.72, 0.12, 1.42, 6], PLAIN = [0.3, 0.55, 0.15, 0], films = {};
const LEVELS = [30, 80, 150, 230, 320, 420, 520, 620, 720, 820, 920, 999], g = npy("guess.npy");
await strip("photo", [grey(readFileSync(`${from}/photo.rgb`), 0, OWL), ...LEVELS.map((_, i) => grey(g.d, i * P * 3, OWL))]);
films.photo = { at: [0, ...LEVELS], left: [1, ...LEVELS.map((t) => +abar[t].toFixed(5))] };
for (const [name, filter] of Object.entries(JSON.parse(process.argv[4] ?? "{}"))) {
  if (!existsSync(`${from}/${name}.npy`)) continue;
  const { d, shape } = npy(`${name}.npy`), n = shape[0], k = pick(d, n, 15);
  await strip(name, k.map((i) => grey(d, i * P * 3, filter ?? PLAIN)));
  // The steps go down from level 980 to 0, 20 at a time (ddim50 of 1,000).
  films[name] = { at: k, left: Array.from({ length: n }, (_, i) => +abar[Math.max(0, (n - 1 - i) * 20)].toFixed(5)) };
}
writeFileSync(`${to}/../../src/topics/diffusion-model/films.json`, JSON.stringify(films));
await browser.close();
