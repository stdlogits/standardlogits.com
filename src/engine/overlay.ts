// The picture's words and the parts that can be pressed, as real elements over the canvas: the words stay sharp and
// selectable by the browser's own text engine, and the parts are links and buttons a keyboard and a screen reader know.

import type { Frame, Part, Word } from "./frame";

interface Shown { el: HTMLElement; text: string; at: string; size: number; weight: number; tone: string; a: number; seen: number; display: boolean; song: boolean; opens: boolean; glass: boolean; below: boolean; mist: number; x: number; y: number; turn: number; align: number; dpr: number }
interface Pad { el: HTMLElement; at: [number, number, number, number]; name: string; to: string; seen: number; part: Part; round: number }

export class Overlay {
  private words = new Map<string, Shown>();
  private pads = new Map<string, Pad>();
  private turn = 0; private down = 0;
  /** Half a word's width can end between two of the screen's dots, and its letters would blur: the browser rounds it. */
  private round = typeof CSS !== "undefined" && CSS.supports("transform", "translate(round(-50%, 1px), round(-50%, 1px))");
  constructor(private wordsAt: HTMLElement, private partsAt: HTMLElement) {}

  /** `down`: how far down the page the picture's corner is, where all this lies on the page. Then nothing has to be set anew as it scrolls. */
  draw(f: Frame, dpr: number, down = 0) {
    this.turn += 1; this.down = down;
    for (const w of f.words) this.word(w, dpr);
    for (const [k, s] of this.words) if (s.seen !== this.turn) { s.el.remove(); this.words.delete(k); }
    for (const p of f.parts) this.part(p);
    for (const [k, s] of this.pads) if (s.seen !== this.turn) { s.el.remove(); this.pads.delete(k); }
  }
  private word(w: Word, dpr: number) {
    let s = this.words.get(w.key);
    if (!s) {
      const el = document.createElement("span");
      el.className = "w"; this.wordsAt.append(el);
      s = { el, text: "", at: "", size: 0, weight: 0, tone: "", a: -1, seen: 0, display: false, song: false, opens: false, glass: false, below: false, mist: 1, x: NaN, y: NaN, turn: 0, align: 0, dpr: 0 };
      this.words.set(w.key, s);
    }
    const st = s.el.style;
    s.seen = this.turn;
    if (s.text !== w.text) { s.el.textContent = w.text; s.text = w.text; }
    if (Math.abs(s.size - w.size) > 0.02) { st.fontSize = `${w.size.toFixed(2)}px`; s.size = w.size; }
    if (s.weight !== w.weight) { st.fontWeight = String(w.weight); s.weight = w.weight; }
    if (s.opens !== w.opens) { s.el.classList.toggle("opens", w.opens); s.opens = w.opens; }
    if (s.glass !== w.glass) { s.el.classList.toggle("on-glass", w.glass); s.glass = w.glass; }
    if (s.below !== w.below) { s.el.classList.toggle("below", w.below); s.below = w.below; }
    const mist = Math.round((w.mist ?? 1) * 50) / 50; if (s.mist !== mist) { st.setProperty("--mist", String(mist)); s.mist = mist; }
    if (s.display !== w.display || s.song !== w.song) { st.fontFamily = w.song ? "var(--song)" : w.display ? "var(--display)" : ""; if (s.song !== w.song) { if (w.song) s.el.lang = "zh-Hant"; else s.el.removeAttribute("lang"); } s.display = w.display; s.song = w.song; }
    const tone = w.was && w.way !== undefined && w.way < 1 ? (w.way <= 0 ? w.was : `${w.tone}|${w.was}|${Math.round(w.way * 20) * 5}`) : w.tone;
    if (s.tone !== tone) { const [to, from, k] = tone.split("|"); st.color = from ? `color-mix(in srgb, var(--${to}) ${k}%, var(--${from}))` : `var(--${to})`; s.tone = tone; }
    const a = Math.round(w.a * 100) / 100;
    if (s.a !== a) { st.opacity = String(a); s.a = a; }
    // A line's middle lies a little under the middle of its capitals: y is where that is.
    const x = Math.round(w.x * dpr) / dpr, y = Math.round((w.y + this.down - (w.turn || w.song ? 0 : w.size * 0.02)) * dpr) / dpr;
    if (s.x === x && s.y === y && s.turn === w.turn && s.align === w.align && s.dpr === dpr) return; // most of them stand still: nothing has to be written down for those
    s.x = x; s.y = y; s.turn = w.turn; s.align = w.align; s.dpr = dpr;
    const at = `translate(${x}px, ${y}px) ${this.half(w.align, dpr)}${w.turn ? ` rotate(${w.turn}rad)` : ""}`;
    if (s.at !== at) { st.transform = at; s.at = at; }
  }
  private half(align: number, dpr: number) {
    const x = align < 0 ? "0" : align > 0 ? "-100%" : "-50%", dot = `${1 / dpr}px`;
    return this.round ? `translate(${align < 0 ? x : `round(${x}, ${dot})`}, round(-50%, ${dot}))` : `translate(${x}, -50%)`;
  }
  private part(p: Part) {
    let s = this.pads.get(p.id);
    const to = p.to ? `/${p.to}` : (p.href ?? "");
    if (s && !!s.to !== !!to) { s.el.remove(); this.pads.delete(p.id); s = undefined; }
    if (!s) {
      const el = document.createElement(to ? "a" : "button");
      el.className = "pad"; el.dataset.part = p.id;
      if (el instanceof HTMLButtonElement) el.type = "button";
      this.partsAt.append(el);
      s = { el, at: [NaN, 0, 0, 0], name: "", to: "", seen: 0, part: p, round: -1 };
      this.pads.set(p.id, s);
    }
    s.seen = this.turn; s.part = p;
    if (s.name !== p.name) { s.el.setAttribute("aria-label", p.name); s.name = p.name; }
    if (s.to !== to) { s.el.setAttribute("href", to); if (p.href) { s.el.setAttribute("rel", "external noreferrer"); s.el.setAttribute("target", "_blank"); } s.to = to; }
    if (p.on !== undefined) { const on = String(p.on); if (s.el.getAttribute("aria-pressed") !== on) s.el.setAttribute("aria-pressed", on); }
    // At least 28 px either way: a finger has to find it.
    const w = Math.max(p.w, 28), h = Math.max(p.h, 28), to1 = (v: number) => Math.round(v * 10) / 10, X = to1(p.x - w / 2), Y = to1(p.y + this.down - h / 2), W = to1(w), H = to1(h), at = s.at;
    if (at[0] !== X || at[1] !== Y || at[2] !== W || at[3] !== H) { const st = s.el.style; if (at[0] !== X || at[1] !== Y) st.transform = `translate(${X}px, ${Y}px)`; if (at[2] !== W) st.width = `${W}px`; if (at[3] !== H) st.height = `${H}px`; s.at = [X, Y, W, H]; }
    if (s.round !== p.round) { s.el.style.borderRadius = `${p.round}px`; s.round = p.round; }
  }
  get(id: string): Part | undefined { return this.pads.get(id)?.part; }
  clear() { for (const s of this.words.values()) s.el.remove(); for (const s of this.pads.values()) s.el.remove(); this.words.clear(); this.pads.clear(); }
}
