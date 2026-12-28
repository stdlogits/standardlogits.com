import type { Pane } from "../../engine/film";
import { film, type Film } from "../../engine/film";
import { arrow, label } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { stage } from "../../engine/stage.svelte";
import FILMS from "./films.json";
import { panesPlan } from "./plan";

// Everything here is a real run of a small image model (scripts/data/diffusion.mjs): the photograph under noise with what the
// model guesses at each level, and the model's guess at each of fifty steps from pure noise to a picture of its own.
type Name = keyof typeof FILMS;
const have: Partial<Record<Name, Film>> = {}, asked = new Set<Name>();
const get = async (n: Name) => { if (asked.has(n)) return; asked.add(n); try { have[n] = await film(`/data/film-${n}.v1.webp`); stage.wake(); } catch { asked.delete(n); } };
/** Which frame of a film belongs to a place on its way, and how much noise is on it there. */
const frameAt = (n: Name, x: number) => { const at = FILMS[n].at; let i = 0; while (i < at.length - 2 && x > at[i + 1]) i += 1; return i + clamp((x - at[i]) / (at[i + 1] - at[i])); };
const LEFT = FILMS.photo.left, AT = FILMS.photo.at;
const noiseAt = (level: number) => { const i = frameAt("photo", level), k = Math.floor(i), a = LEFT[k], b = LEFT[Math.min(k + 1, LEFT.length - 1)]; return 1 - Math.exp(lerp(Math.log(a), Math.log(b), i - k)); };
const stepNoise = (n: Name, x: number) => { const l = FILMS[n].left, k = Math.min(Math.floor(x), l.length - 1), b = Math.min(k + 1, l.length - 1); return 1 - lerp(l[k], l[b], x - k); };
const percent = (n: number) => (n > 0.999 ? "99.9%" : n > 0.99 ? `${(n * 100).toFixed(1)}%` : `${Math.round(n * 100)}%`);
/** The levels of the first four pictures. */
const FOUR = [0, 285, 460, 999], LAST = 49;

export default {
  sky: (step) => (step ? "two" : "four"),
  load: () => Promise.all([get("photo"), get("owl")]),
  secs: [0, 1.5, 1.5, 1],
  controls: [
    { kind: "slider", id: "noise", label: "Noise", min: 0, max: 999, step: 1, value: 520, show: (v) => percent(noiseAt(v)), from: 1, until: 1 },
    { kind: "slider", id: "run", label: "Step", min: 0, max: 50, step: 1, value: 0, from: 2, until: 2 },
    { kind: "choice", id: "what", label: "Ask for", options: [{ value: "owl", label: "Owl" }, { value: "daisy", label: "Daisy" }, { value: "lighthouse", label: "Lighthouse" }], value: "owl", from: 3 },
  ],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, st = s.state, L = panesPlan(w, h, wide), e1 = s.e(1), e2 = s.e(2);
    const want: Name = s.step < 2 ? "photo" : s.step === 2 ? "owl" : (st.what as Name), film0 = have.photo!;
    if (s.step >= 2) for (const n of s.step === 2 ? (["owl"] as const) : (["owl", "daisy", "lighthouse"] as const)) void get(n);
    st.cur ??= want; st.pen ??= 0;
    // Another film goes in while both pictures are nothing but noise.
    if (s.still && have[want] && st.cur !== want) { st.cur = want; st.pen = 0; st.mine = false; }
    const cover = s.to("cover", st.cur !== want ? 1 : 0, 0.7);
    if (st.cur !== want && cover > 0.985 && have[want]) { st.cur = want; st.pen = 0; st.mine = false; s.moving = true; }
    const cur = st.cur as Name, of = have[cur] ?? film0, own = cur !== "photo";
    // The way from noise to a picture plays by itself; a hand on the slider takes over.
    if (st.run !== st.told) { st.pen = (st.run / 50) * LAST; st.mine = true; st.told = st.run; }
    if (own && !st.mine && s.step >= 2) { if (s.still) st.pen = s.step === 2 ? 23 : LAST; else if (cover < 0.4 && st.pen < LAST) { st.pen = Math.min(LAST, st.pen + s.dt * (st.pen < 9 ? 12 : st.pen < 30 ? 6 : 9)); s.moving = true; } const r = Math.round((st.pen / LAST) * 50); if (r !== st.run) { st.run = st.told = r; s.dial("run", r); } }
    const pen = s.to("pen", st.pen, 0.14), level = s.to("level", st.noise, 0.14);

    // ---- the pictures ----
    const come = (i: number) => (s.still ? 1 : smooth((s.t - 1.1 - i * 0.28) / 1.3)), over = (n: number) => 1 - (1 - n) * (1 - smooth(cover));
    const panes: Pane[] = L.four.map((q, i) => ({ ...q, frame: 0, noise: over(noiseAt(FOUR[i]) * come(i)), a: 1 }));
    const [a, b] = L.two, guess = own ? frameAt(cur, pen) : frameAt("photo", level), noise = own ? stepNoise(cur, pen) : noiseAt(level);
    panes.push({ ...a, frame: own ? guess : 0, noise: over(noise), a: 1, part: wide ? undefined : [0, 0.5] }, { ...b, frame: guess, noise: over(0), a: 1, part: wide ? undefined : [0.5, 1] });
    s.film = { of, panes };

    // ---- the words ----
    const then = smooth((e1 - 0.55) / 0.45), clear = 1 - smooth(cover);
    // Pressing one of the noisy ones asks the model what it sees in it.
    if (s.step === 0 && come(3) > 0.9) L.four.forEach((q, i) => f.part({ id: `four${i}`, x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h, round: 14, ...(i ? { name: `The model’s estimate at ${percent(noiseAt(FOUR[i]))} noise`, press: () => { st.noise = FOUR[i]; s.dial("noise", FOUR[i]); s.go(1); } } : { name: "The photograph", note: "Photo of a great gray owl in Yellowstone National Park. Public domain." }) }));
    label(f, "sees", "Model estimate", wide ? b.x + b.w / 2 : b.x + b.w * 0.75, b.y + b.h + L.line * 0.58, s, { a: then * clear, near: 1 });
    if (a.y === b.y && b.x - a.x - a.w > 56) {
      const x0 = a.x + a.w + 14, x1 = b.x - 14, back = e2 * clear, Y = a.y + a.h / 2;
      arrow(f, x0, Y - 16 * back, x1, Y - 16 * back, C.ink2, { w: 2.5, t: then });
      if (back > 0.01) arrow(f, x1, Y + 16, x0, Y + 16, C.ink2, { w: 2.5, t: smooth(back), a: back });
    }
  },
} satisfies Scene;
