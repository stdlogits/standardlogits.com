// Numbers and curves the pictures are made with. Pure functions only.

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** Where t stands between a and b, 0 to 1. */
export const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a || 1e-9));
export const smooth = (u: number) => { const v = clamp(u); return v * v * (3 - 2 * v); };
/** 0 at both ends, 1 in the middle. */
export const bump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2);

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
  const x = (t: number) => ((ax * t + bx) * t + cx) * t, y = (t: number) => ((ay * t + by) * t + cy) * t;
  const N = 256, table = new Float64Array(N + 1);
  for (let i = 0; i <= N; i += 1) {
    let lo = 0, hi = 1;
    for (let k = 0; k < 30; k += 1) { const m = (lo + hi) / 2; if (x(m) < i / N) lo = m; else hi = m; }
    table[i] = y((lo + hi) / 2);
  }
  table[0] = 0; table[N] = 1;
  return (p: number) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    const f = p * N, i = Math.floor(f);
    return table[i] + (table[i + 1] - table[i]) * (f - i);
  };
}
/** Logprob's one curve: what arrives. */
export const ease = bezier(0.2, 0, 0, 1);
/** What travels across the picture: away gently, home gently. */
export const flow = bezier(0.45, 0, 0.2, 1);
/** What lands: a little past its place, and back. */
export const settle = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : lerp(1 - Math.exp(-6.5 * u) * Math.cos(6 * u), 1, smooth((u - 0.8) / 0.2)) * smooth(u / 0.2));
/** One of many: how far along the item is that stands at `at` (0 to 1) in the queue, when the whole is at u. */
export const stagger = (u: number, at: number, spread = 0.5) => clamp((u - at * spread) / (1 - spread));

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** A number from 0 to 1 that is always the same for the same n. */
export const hash = (n: number) => { let t = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); t ^= t >>> 16; return (t >>> 0) / 4294967296; };

export const softmax = (z: number[], T = 1) => { const m = Math.max(...z), e = z.map((v) => Math.exp((v - m) / T)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };

/** The page's own two sizes of text (`--read` and `--label` in site.css): a picture has no others, but for the words it is about. */
const type = { read: 24, label: 17 };
export function typed() { turned(); const c = getComputedStyle(document.documentElement); type.read = parseFloat(c.getPropertyValue("--read")) || type.read; type.label = parseFloat(c.getPropertyValue("--label")) || type.label; }
/** How large things are in a picture of that size (`k`), and its sizes of text. `small` is what a part is called and what
    stands beside it, `big` the page's reading size, `word` the words the picture is about: as large as lets the owl's
    sentence stand in one row, or in two on a phone. `text` is running text, where the picture is made of it. What has no room
    at one of them takes the next one down (`fitting`), never a size in between. `tall` is how much larger than on a phone things may be in a picture that
    stands upright: 1 on a phone, about 1.5 on a tablet. */
export function sizes(w: number, h: number) {
  const up = !sideways(w, h), k = clamp(Math.max(Math.min(w / 1100, h / 450), up ? Math.min(w / 740, h / 780) : 0), 0.5, 1.3), fit = up ? w / 18.6 : Math.min(w / 32.4, h * 0.1), word = fit < type.read * 1.2 ? type.read : Math.min(fit, type.read * 1.75);
  return { k, big: type.read, small: type.label, word, text: up ? Math.max(word, type.read * 1.5) : word, tall: up ? clamp(Math.min(w / 430, h / 560), 1, 1.7) : 1 };
}
/** The largest of these sizes that has room, or the last. */
export const fitting = (list: number[], ok: (size: number) => boolean) => list.find(ok) ?? list[list.length - 1];
/** Whether there is room for a picture to go sideways, with a sentence in a row that can be read. In an upright window none does, so that no picture turns round when a control takes some of its height. */
export const sideways = (w: number, h: number) => w > h * 1.2 && w > 520 && lies;
/** The window is wider than high. Pictures ask for it many times a frame, and each time the browser would first bring all styles up to date. */
let lies = false; const turned = () => { lies = innerWidth > innerHeight; };
if (typeof window !== "undefined") { turned(); addEventListener("resize", turned); }
/** A whole number with its commas. (toLocaleString takes ten milliseconds the first time, in the middle of a scroll.) */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
