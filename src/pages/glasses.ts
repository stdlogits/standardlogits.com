// A press on the lights opens a glass there, as on the first slide of our talks: the lights under it spread and grow until
// one of them can be told from the rest, and it says what that one is. The glass stays where it is, and after a while the
// lights go back.

import stars from "../data/stars.json";
import type { Frame } from "../engine/frame";
import { glass } from "../engine/kit";
import { clamp, hash, lin, settle, smooth } from "../engine/maths";
import { measure } from "../engine/measure";
import type { Play } from "../engine/play";
import { stage } from "../engine/stage.svelte";

type Star = [layer: number, index: number, name: string, words: string[]];
const STAY = 6.2, FADE = 1.5, QUICK = 0.5;
interface Open { id: number; x: number; y: number; r: number; star: Star; at: [number, number]; born: number; ends: number; out: number }
let open: Open[] = [], asked: Omit<Open, "born" | "ends" | "out">[] = [], turn = 0, shown: Star[] = [];

/** A press where the lights are as deep in the model as `depth` says (0 its first layer, 1 its last; null: there are none). The glass is as big as it can be without touching what the page says (`keep`). */
export function press(x: number, y: number, depth: number | null, keep: DOMRect[], big = innerWidth < 720 ? 80 : clamp(innerHeight * 0.135, 88, 136)) {
  if (depth === null) return;
  const W = innerWidth, H = innerHeight, least = big * 0.6;
  let r = big;
  for (let i = 0; i < 4; i += 1) for (const k of keep) {
    const nx = clamp(x, k.left, k.right), ny = clamp(y, k.top, k.bottom), d = Math.hypot(x - nx, y - ny) || 1, room = d - 16;
    if (room < least) { x += ((x - nx) / d) * (least - room); y += ((y - ny) / d) * (least - room); }
    r = Math.max(least, Math.min(r, room));
  }
  x = clamp(x, r + 8, W - r - 8); y = clamp(y, r + 8, H - r - 8); turn += 1;
  // Its name stands under the glass, which leaves room for it. Where there is none, it stands beside the glass or over it.
  const star = find(depth), w = measure(says(star), size(), 500) / 2 + 14, h = 17, cx = clamp(x, w + 8, W - w - 8);
  const free = ([a, b]: [number, number]) => a - w >= 8 && a + w <= W - 8 && b - h >= 8 && b + h <= H - 8 && !keep.some((k) => a + w + 8 > k.left && a - w - 8 < k.right && b + h + 8 > k.top && b - h - 8 < k.bottom);
  const under = [r, (r + least) / 2, least].find((q) => free([cx, y + q + 30]));
  const at = under ? ([cx, y + under + 30] as [number, number]) : (([[x + r + w + 12, y], [x - r - w - 12, y], [cx, y - r - 30]] as [number, number][]).find(free) ?? [cx, y + r + 30]);
  asked.push({ id: turn, x, y, r: under ?? r, star, at }); stage.wake();
}
const says = (star: Star) => `a neuron for ${star[2]}`, size = () => (innerWidth < 720 ? 15 : 17);
/** A press anywhere on the page: what it landed on decides whether it was meant for the lights. */
export const meant = (e: MouseEvent) => !(e.target as Element).closest("a, button, input, textarea, label, h1, h2, p, img, dialog, [role=dialog], [data-part]");
export const shut = () => { open = []; asked = []; };
/** The page moves on under them: they go. */
export const leave = () => { const now = performance.now() / 1000; asked = []; for (const o of open) close(o, now); };
export const looking = () => open.length > 0 || asked.length > 0;
const close = (o: Open, now: number) => { if (o.ends > now) { o.ends = now; o.out = QUICK; } };
/** A neuron at that depth in the model which has not been seen for a while. */
function find(depth: number): Star {
  let best = stars[0] as Star, least = 9;
  for (const a of stars as Star[]) { const d = Math.abs(a[0] / 23 - depth) + 0.1 * hash(turn * 97 + a[1]) + (shown.includes(a) ? 1 : 0); if (d < least) { least = d; best = a; } }
  shown = [...shown, best].slice(-30);
  return best;
}
/** Draws them. The whole screen is theirs, whatever the picture's box says. */
export function glasses(f: Frame, s: Play) {
  const C = s.C, now = performance.now() / 1000;
  f.ox = 0; f.oy = 0;
  for (const p of asked) {
    for (const o of open) close(o, now); // the last one gives way
    open.push({ ...p, born: now, ends: now + STAY, out: FADE });
  }
  asked = [];
  if (s.here < 0.96) for (const o of open) close(o, now);
  open = open.filter((o) => now < o.ends + o.out);
  for (const o of open) {
    const t = now - o.born, a = (1 - smooth(lin(now, o.ends, o.ends + o.out))) * (s.still ? smooth(t / 0.3) : 1), grown = s.still ? 1 : settle(clamp(t / 0.9)), said = s.still ? 1 : settle(lin(t, 0.3, 1)), { x, y, star } = o, r = o.r * grown;
    if (r < 1) continue;
    glass(f, s, `sky${o.id}`, x, y, r, { on: clamp(grown) * a, clear: 0.25 * clamp(said) * a, a });
    f.neuron(x, y, o.r * 0.3 * said * (0.4 + 0.6 * a), C.ramp(star[0] / 23), a * clamp(said * 3));
    f.ring(x, y, o.r * 0.46 * said, C.ink, 0.9 * a * clamp(said), 2);
    f.word(`star${o.id}`, says(star), ...o.at, { size: size(), weight: 500, tone: "ink", a: a * smooth(lin(t, 0.5, 0.9)), glass: true });
  }
}
