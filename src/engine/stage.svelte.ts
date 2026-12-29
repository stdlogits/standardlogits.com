// The stage: one canvas under every page. It is never taken down, so going from page to page is a movement of what is on
// it. It draws the sky (the model's units), the page's picture, and the way from the last picture to this one.

import { air, blend, palette, type Palette, type RGB } from "./colour";
import { seaAt } from "../topics/interpretability-for-safety/plan";
import { riverBed } from "../topics/mechanistic-interpretability/plan";
import { WALK } from "../topics/daughter/plan";
import { lensPlan } from "../topics/neuron-lens/plan";
import { DAWN, hang, type View } from "./curtain";
import { Drape } from "./drape";
import { CELL, Frame, type Part, type Word } from "./frame";
import { clamp, hash, lerp, sideways, sizes, smooth, typed } from "./maths";
import { faces, measure } from "./measure";
import { camera, mixFrames, plan, type Plan } from "./morph";
import { Overlay } from "./overlay";
import { Panes, type Glazed } from "./pane";
import { Paint } from "./paint";
import { Parting } from "./parting";
import { Play, type Scene } from "./play";
import { ABOVE, AHEAD, HUSHES, OVER, Sky, type Glass, type SkyState, type Units } from "./sky";

export interface Box { x: number; y: number; w: number; h: number }
/** Where the lights stand: x, y, size and strength for each unit. It is worked out one of its `n` steps after another, so that it can be done in pieces ahead of time. */
export interface Job { out: Float32Array; n: number; put(i: number): void }
export type Formation = (u: Units, box: Box) => Job;

/** What the page's own elements need to know. */
export const ui = $state({ near: "", part: null as Part | null, up: false, lost: false, peek: false, /** Where a part's card begins on a phone, at the foot of the window; 0 when there is none. */ card: 0 });

/** The home page: its pictures, where each lies on the page, and the lights' formations on the way down: between which two places of the scroll they go over into each. The first is the aurora. */
export interface Lay { boxes: Box[]; /** what the page itself has to read */ texts: Box[]; skies: { id: string; box: Box; from: number; to: number }[] }
/** A formation that lies on the home page, and so goes with its scrolling, has a ~ before its name. The aurora lies at the page's top. */
const lies = (id: string) => id[0] === "~", plain = (id: string) => (lies(id) ? id.slice(1) : id);

const skyOf = (s: Scene, step: number) => (typeof s.sky === "function" ? s.sky(step) : s.sky) ?? "aurora";
/** The formations in which the whole model stands: going from one to another, the lights sweep through layer by layer. */
const WHOLE = new Set(["aurora", "down", "layers", "layers-mid", "halves", "river", "kinds", "kinds-0", "kinds-1", "kinds-2", "sea", "sea-high", "marks", "marks-high", "name", "lens", "eye", "blossom", "opened", "opened-beside", "opened-small", "four", "two", "sprout", "branch", "branch-last", "block", "twins"]);
const TIMES = { into: 1, out: 0.95, across: 0.95 };
/** How long a card takes to open into its page, and a page to close into its card. */
export const OPENS = 0.72, SHUTS = 0.62;
/** Formations that go by the whole window: on a card they are cut off. */
const BROAD = new Set(["river", "sea", "sea-high"]);

const at = (b: Box) => `${Math.round(b.x)} ${Math.round(b.y)} ${Math.round(b.w)} ${Math.round(b.h)}`;
/** Lets the browser do what else there is to do: draw a frame, answer a press. `idle`: until there is nothing. */
const rest = (idle = true) => new Promise<void>((r) => { if (idle && "requestIdleCallback" in window) requestIdleCallback(() => r(), { timeout: 400 }); else if (idle) setTimeout(r, 14); else { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); } });

let fired: Promise<Uint8Array | null> | null = null;
/** How hard every unit fired on each word. main.ts asks for it before the page is set up: fetched any earlier, from the HTML, it would hold up the code. */
export const firing = () => (fired ??= fetch("/data/units.v1.bin").then(async (r) => (r.ok && r.body ? new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : null)).catch(() => (fired = null)));

class Stage {
  /** Set by the page: what a pressed part does. */
  open: (part: Part) => void = () => {};
  /** Set by a topic's page: how a press in the picture gets to another step. */
  turn: (step: number) => void = () => {};
  formations: Record<string, Formation> = {};
  /** The aurora: 0 it hangs around whoever looks, 1 its curtains are drawn aside; and how bright it is. */
  rise = 1; lit = 1;
  /** The search is open: the picture steps back, and the sky opens behind what is being looked for. */
  veiled = false;
  /** A text stands where the picture does, on a phone. */
  away = false;
  /** Where a paragraph lies open. */
  told: Box | null = null; private tell = 0; private page: [number, number, number, number] = [0, 0, 0, 0];
  /** A ripple of light through the aurora. */
  ripple() { this.sk.wave = 0; if (!this.still) { this.drape.pull(0.44, -0.16, 0.05); this.drape.pull(0.56, 0.16, 0.05); } this.wake(); }
  /** The glasses over the lights. A picture sets the ones it has anew each frame; one that is not set any more closes by itself. */
  private glasses = new Map<string, Glass & { set: boolean; at: [number, number, number] }>();
  glass(id: string, x: number, y: number, r: number, on: number, clear = 0, rim = 1, a = 1) { this.glasses.set(id, { x, y, r, on, clear, rim, a, set: true, at: [x, y, r] }); }
  /** The fields one writes in: glass that mirrors the sky (pane.ts), wherever their elements stand just now. */
  private fields = new Map<HTMLElement, { at: string; near: number; styles?: CSSStyleDeclaration[] }>(); private shift = 0;
  field(el: HTMLElement) { this.fields.set(el, { at: "", near: 0 }); this.wake(); return () => { setTimeout(() => { this.fields.delete(el); this.wake(); }, 300); }; /* it goes with the page it was on */ }
  /** A field's flight, taken along by the stage's own clock: the browser would move its words a frame or two ahead of the glass. */
  private flights = new Map<Animation, number>();
  drive(a: Animation) { if (!this.gl) return; a.pause(); this.flights.set(a, 0); this.wake(); }
  private glazed(dt: number): Glazed[] {
    for (const [a, t] of this.flights) { const now = t + dt * 1000; if (a.playState === "paused" && now < Number(a.effect!.getComputedTiming().endTime)) { a.currentTime = now; this.flights.set(a, now); } else { this.flights.delete(a); if (a.playState === "paused") a.finish(); } }
    const all: Glazed[] = [];
    for (const [el, f] of this.fields) {
      // Its own style, and those of all it stands in: they stay up to date by themselves.
      if (!f.styles) { f.styles = []; for (let x: HTMLElement | null = el; x && x !== document.body; x = x.parentElement) f.styles.push(getComputedStyle(x)); }
      const r = el.getBoundingClientRect(), own = f.styles[0]; let much = r.width > 0 && r.bottom > -this.top && r.top < this.h - this.top && own.visibility !== "hidden" ? 1 : 0;
      for (const c of f.styles) if (much > 0.004) much *= Number(c.opacity);
      const to = much && el.matches(":focus-within, :hover") ? 1 : 0; f.near = this.still || Math.abs(to - f.near) < 0.01 ? to : f.near + (to - f.near) * (1 - Math.exp(-dt * 9));
      const at = `${r.left.toFixed(1)} ${r.top.toFixed(1)} ${r.width.toFixed(1)} ${r.height.toFixed(1)} ${much.toFixed(2)} ${f.near.toFixed(2)}`;
      if (at !== f.at) { f.at = at; this.shift = 3; }
      if (much > 0.004) all.push({ x: r.left, y: r.top, w: r.width, h: r.height, bend: (parseFloat(own.borderTopLeftRadius) * r.height) / Math.max(1, el.offsetHeight), much, near: f.near });
    }
    return all;
  }
  box: Box = { x: 0, y: 0, w: 800, h: 400 };
  hero: Box = { x: 0, y: 0, w: 800, h: 600 };
  still = false;
  play: Play | null = null;
  slug = "";

  private canvas: HTMLCanvasElement | null = null; private gl: WebGL2RenderingContext | null = null;
  private sky: Sky | null = null; private paint: Paint | null = null; private overlay: Overlay | null = null; private panes: Panes | null = null;
  private raf = 0; private last = 0; private w = 0; private h = 0; private dpr = 1;
  private dark = 0; private goal = 0; private C: Palette = palette(0); private cDark = 0;
  private shown = new Frame(); private fresh = new Frame(); private fa = new Frame(); private fb = new Frame(); private old: Frame | null = null;
  private way: { plan: Plan; u: number; secs: number } | null = null;
  /** What is still going: the picture of a page that was left for one without it, and one that closes into its card. */
  private ebb: { f: Frame; u: number; secs: number } | null = null; private fold: { a: Frame; b: Frame; plan: Plan; u: number; lights: boolean } | null = null; private folded = new Frame();
  /** The lights that closed into a card with their picture come up in the sky again. */
  private dawn = 1;
  private tour: { plays: Play[]; lay: Lay; key: number; /** The page is gone, and what was seen of it stays until the next picture is there. */ held?: boolean } | null = null;
  /** The window's height with a phone's bars folded away: unlike innerHeight it stays the same while a page is scrolled. */
  get tall() { return this.h / OVER || innerHeight; }
  /** How far above the window the canvas begins. */
  get top() { return (this.h / OVER) * ABOVE; }
  /** How far the aurora has been scrolled up, how much of that is only the way there from another page, and both where the last frame had them. */
  private sunk = 0; private sinks = 0; private sinking = 0; private wasSunk = 0; private wasY = 0; private lying = false; private toured = false;
  /** Where the page was when the lights were last caught on their way: there they stand on it. */
  private heldY = 0;
  /** How far the page has been scrolled, as the stage draws it, and what the page wants to do with that before each frame. */
  y = 0; scrolls: (y: number) => void = () => {};
  private sk = { a: "aurora", b: "aurora", go: 1, secs: 0, clock: 0, open: 0, rise: 1, vr: 0, glow: 1, veil: 0, wave: -1, scrub: false, even: false, hung: 0, lag: 0 };
  /** For how long yet the lights follow with a weight of their own (Sky.loosen): while anything is on its way, and until all of them have come to rest. */
  private loose = 0;
  private clock = 0; private pointer = { x: -1e4, y: -1e4, on: false, down: false }; private touch = false;
  private levels: Promise<void> | null = null; private off: (() => void)[] = [];
  private drape = new Drape(0.36, 2.2, 0.85); private pond = new Drape(0.15, 0, 1.05); private parting = new Parting(); private hand = { x: 0, y: 0, v: 0, to: [0, 0], fast: 0, on: false };
  private slow = 0; private pace = 0; private tried = 0; private fixed = false; private sway = 0; private cap = 2; private loading = 0;
  /** How much of the picture is there: none while the search is open, unless it shows what it has found. */
  private seen = 1;
  private get wants() { return (this.veiled ? this.peeking : !this.away) ? 1 : 0; }
  /** The page's own picture, put away while the search shows another in its place, and whether that one is there. */
  private kept: { play: Play | null; tour: Stage["tour"]; box: Box; slug: string } | null = null; private peeking = false;

  mount(canvas: HTMLCanvasElement, words: HTMLElement, parts: HTMLElement) {
    this.canvas = canvas; this.overlay = new Overlay(words, parts); this.layers = [canvas, words, parts];
    this.cap = 2; this.w = 0; // a new canvas has no size yet, even in a window of the same one
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); this.raf = 0; this.sky = null; this.paint = null; this.panes = null; delete document.documentElement.dataset.glass; };
    const back = () => { this.start(); };
    canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back);
    const seen = () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; } else this.wake(); };
    document.addEventListener("visibilitychange", seen);
    const size = new ResizeObserver(() => { this.measure(); this.wake(); }); size.observe(canvas);
    const move = (e: PointerEvent) => { this.touch = e.pointerType !== "mouse"; this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.on = e.type !== "pointerleave" && !(this.touch && (e.type === "pointerup" || e.type === "pointercancel")); if (e.type === "pointerdown") this.pointer.down = true; if (e.type === "pointerup" || e.type === "pointercancel") this.pointer.down = false; };
    for (const t of ["pointermove", "pointerdown", "pointerup", "pointercancel"] as const) window.addEventListener(t, move, { passive: true });
    document.documentElement.addEventListener("pointerleave", move);
    // A finger the browser takes over to scroll with is no pointer any more, but its touches are still told: outside a topic's picture the aurora follows it to the end.
    const trail = (e: TouchEvent) => { const q = e.touches[0]; if (this.play) return; if (!q) this.pointer.on = false; else if (e.type === "touchmove") Object.assign(this.pointer, { x: q.clientX, y: q.clientY, on: true }); };
    for (const t of ["touchmove", "touchend", "touchcancel"] as const) window.addEventListener(t, trail, { passive: true });
    const calm = matchMedia("(prefers-reduced-motion: reduce)"), calmly = () => { this.still = calm.matches; }; calmly(); calm.addEventListener("change", calmly);
    this.off = [
      () => { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back); },
      () => document.removeEventListener("visibilitychange", seen), () => size.disconnect(),
      () => { for (const t of ["pointermove", "pointerdown", "pointerup", "pointercancel"] as const) window.removeEventListener(t, move); document.documentElement.removeEventListener("pointerleave", move); },
      () => { for (const t of ["touchmove", "touchend", "touchcancel"] as const) window.removeEventListener(t, trail); },
      () => calm.removeEventListener("change", calmly), this.hands(parts),
    ];
    this.start();
  }
  unmount() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    for (const f of this.off) f(); this.off = [];
    this.overlay?.clear(); this.sky?.free(); this.paint?.free(); this.panes?.free(); delete document.documentElement.dataset.glass;
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas = null; this.gl = null; this.sky = null; this.paint = null; this.panes = null; this.overlay = null; this.tour = null; this.play = null; this.old = null; this.way = null;
  }
  private start() {
    const gl = this.canvas?.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: "high-performance" }) ?? null;
    this.gl = gl;
    if (!gl) { ui.lost = true; ui.up = true; this.lighted(); return; }
    gl.enable(gl.BLEND); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const small = Math.min(screen.width, screen.height) < 700;
    this.sky = new Sky(gl, small ? 3 : 1); this.paint = new Paint(gl); this.panes = new Panes(gl); this.primed = false; document.documentElement.dataset.glass = "";
    if (this.sk.a === "held") { this.sk.a = this.sk.b; this.sk.go = 1; this.sk.secs = 0; }
    this.measure(); this.pair(this.sk.a, this.sk.b);
    this.levels = null; void this.fire();
    this.wake(); ui.up = true;
  }
  /** How deep in the model the aurora is at a place on the screen (0 its first layer, 1 its last), or null where the sky is empty. */
  under(x: number, y: number): number | null {
    const v = this.view(), N = 160;
    let best: number | null = null, low = 0;
    for (let k = 0; k < 3; k += 1) for (let i = 0; i < N; i += 1) {
      const u = (i + 0.5) / N, [hx, hy] = hang(k, u, 0, this.clock + DAWN, v), [tx, ty] = hang(k, u, 0.62, this.clock + DAWN, v);
      if (y > hy || y < ty) continue;
      const w = (hy - y) / (hy - ty), at = lerp(hx, tx, w), d = Math.abs(at - x);
      if (d < this.w / 60 && hy > low) { best = u; low = hy; }
    }
    return best;
  }
  /** How hard a unit fires on the word being read, 0 to 1. */
  level(unit: number) { const p = this.sky?.packed; if (!p) return 0.4; const b = p[this.reading().word * 116736 + (unit >> 1)]; return (unit & 1 ? b & 15 : b >> 4) / 15; }
  /** The lights are there, or won't come. What isn't in sight can be fetched from then on. */
  private lighted = () => {}; lights = new Promise<void>((r) => { this.lighted = r; });
  /** Fetches how hard every unit fired, and lights them by it. */
  private fire() {
    return (this.levels ??= (async () => {
      const bytes = await firing(); if (!bytes) return;
      this.sky?.setLevels(bytes); this.warm = true; this.wake();
    })().catch(() => {}).then(this.lighted));
  }
  /** What the lights need for their first flight is made ready while nothing moves yet: a phone takes a moment for it. */
  private warm = false;
  private measure() {
    const c = this.canvas;
    if (!c) return;
    const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(devicePixelRatio || 1, this.cap);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    const same = w === this.w && h === this.h;
    this.w = w; this.h = h; this.dpr = dpr; typed();
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    this.gl?.viewport(0, 0, c.width, c.height);
    if (!same) this.pair(this.sk.a, this.sk.b, true);
  }
  private woken = 0;
  wake() { this.woken = performance.now(); if (!this.raf && this.sky && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame(this.frame); } }

  theme(dark: boolean, at_once = false) { this.goal = dark ? 1 : 0; if (at_once || this.still) this.dark = this.goal; this.wake(); }
  /** The room there is for the picture. `soft`: it has just become higher or lower with a step, so the picture goes over to it. */
  place(box: Box, soft = false) {
    if (this.kept) { this.kept.box = box; return; }
    const b = this.fit?.to ?? this.box;
    if (b.x === box.x && b.y === box.y && b.w === box.w && b.h === box.h) return;
    if (soft && this.play && !this.still) {
      this.fit = { from: this.box, to: box, u: 0 }; this.gone = this.box;
      // Lights that stand in the picture go with it.
      const s = this.sk;
      if (s.b !== "aurora" && !this.caught(s.b, Math.max(0.5, (1 - s.go) * s.secs))) { this.at = [this.at[1], this.stand(s.b)]; this.stood = this.room(); s.a = s.b; this.sky?.formations(...this.at); s.go = 0; s.secs = 0.5; s.even = true; }
      this.wake(); return;
    }
    this.fit = null; this.box = box; this.pair(this.sk.a, this.sk.b, true); this.wake();
  }
  /** A text wants some of the picture's room, or gives it back: everything in the picture goes over to its new place as it is. */
  yields(box: Box, secs = 0.62) {
    const b = this.fit?.to ?? this.box; if (b.x === box.x && b.y === box.y && b.w === box.w && b.h === box.h) return;
    if (this.kept || !this.play || this.still || this.away || this.seen < 0.1) { this.place(box); return; }
    this.old = this.shown.copy(); this.move(box); this.picture(this.fresh, 0);
    const s = this.sk, lit = skyOf(this.play.scene, this.play.step) !== "aurora";
    this.way = { plan: plan(this.old, this.fresh, "across", "", false, lit), u: 0, secs };
    if (s.b !== "aurora" && !this.caught(s.b, Math.max(secs, (1 - s.go) * s.secs))) { this.at = [this.at[1], this.stand(s.b)]; this.stood = this.room(); s.a = s.b; this.sky?.formations(...this.at); s.go = 0; s.secs = secs; s.even = true; }
    this.wake();
  }
  /** The home page is being left. */
  hold() { if (this.tour) this.tour.held = true; this.scrolls = () => {}; }
  /** The home page has been laid out anew. */
  lay(lay: Lay) {
    const t = this.tour ?? this.kept?.tour;
    if (!t) return;
    t.lay = lay; t.key = this.known(lay);
    if (this.tour) { if (lies(this.sk.a) || lies(this.sk.b)) this.pair(this.sk.a, this.sk.b, true); this.foresee(t); this.wake(); }
  }
  /** Moves a control under the picture (Controls.svelte). */
  dial: (id: string, value: number | string) => void = () => {};
  private fit: { from: Box; to: Box; u: number } | null = null;
  /** Where the lights stand at a step. */
  skyAt(step: number) { return this.play ? skyOf(this.play.scene, step) : "aurora"; }

  // ---- what is on the stage ---------------------------------------------------------------------------------------------

  /** Brings a topic's picture up. The way there follows from what the two pictures have to do with each other. */
  /** `room`: what the page has for its picture. It is taken once the old one is put away, so that what stands in both goes over to its new place. */
  /** `card`: it was a card that was pressed, and that opens. Then this tells how much larger the picture gets and how far its middle goes. */
  async show(scene: Scene, slug: string, step = 0, room?: Box, card?: Box | null) {
    const turn = ++this.loading;
    await scene.load?.();
    if (turn !== this.loading) return;
    // The picture that is there already, small beside the search, goes on as it is.
    const there = step || this.tour ? undefined : this.peeking && this.seen > 0.5 && this.play?.scene === scene ? this.play : undefined;
    const play = there ?? new Play(scene); if (!there) { play.settle(step); play.t = 0.35; } // what it does as it comes up begins while the last one still goes
    play.go = (n) => this.turn(n); play.dial = (id, v) => this.dial(id, v);
    const to = skyOf(scene, step);
    if (!this.still) { await this.ahead(to, false, () => turn === this.loading, room, false); if (turn !== this.loading) return; }
    this.leave(slug); this.back(); this.move(room);
    this.tour = null; this.play = play;
    if (card && !this.still) { play.t = 60; return this.unfold(card, to); } // what was to be seen on the card is there from the start
    this.begin(slug); this.travel(to);
  }
  /** How a picture is made as small as its card: how many times as large, and where its corner goes. */
  private onCard(card: Box, room = this.box): [number, number, number] { const k = Math.min(card.w / room.w, card.h / room.h) * 0.94; return [k, card.x + card.w / 2 - (room.x + room.w / 2) * k, card.y + card.h / 2 - (room.y + room.h / 2) * k]; }
  private lightsOn(f: Float32Array, [k, x, y]: [number, number, number], a: number) { const o = f.slice(); for (let i = 0; i < o.length; i += 4) { o[i] = o[i] * k + x; o[i + 1] = o[i + 1] * k + y; o[i + 2] *= k; o[i + 3] *= a; } return o; }
  /** The picture comes out of its card, and its lights with it. */
  private unfold(card: Box, to: string) {
    const was = this.old!, at = this.onCard(card), s = this.sk; this.lifted = this.landing = this.set = "";
    this.ebb = was.n || was.m || was.words.length ? { f: was, u: 0, secs: 0.26 } : null;
    this.picture(this.fresh, 0); this.old = this.fresh.copy().scale(...at);
    const pl = plan(this.old, this.fresh, "across", "", false, false); pl.opens = true;
    this.way = { plan: pl, u: 0, secs: OPENS }; this.wake();
    const own = to === "aurora" || BROAD.has(to) ? null : this.stand(to);
    if (own && this.sky) { s.a = s.b = to; this.at = [this.lightsOn(own, at, 0.6), own]; this.stood = this.room(); this.gone = card; this.sky.formations(...this.at); s.go = 0; s.secs = OPENS; s.even = true; s.scrub = false; s.lag = 0; } else this.travel(to);
    return { k: 1 / at[0], x: this.box.x + this.box.w / 2, y: this.box.y + this.box.h / 2 };
  }
  /** The search shows the topic it has found: its first picture, small, in a place of the search's own. */
  async peek(scene: Scene, slug: string, box: Box) {
    const turn = ++this.loading;
    await scene.load?.();
    if (turn !== this.loading || !this.veiled) return;
    if (!this.still) { await this.ahead(skyOf(scene, 0), false, () => turn === this.loading, box, true); if (turn !== this.loading || !this.veiled) return; }
    const play = new Play(scene); play.settle(0);
    this.kept ??= { play: this.play, tour: this.tour, box: this.box, slug: this.slug };
    this.leave(slug); this.from = "";
    this.tour = null; this.play = play; this.fit = null; this.box = box; this.peeking = true; this.seen = 1; ui.peek = true;
    this.begin(""); this.travel(skyOf(scene, 0));
  }
  /** Nothing is found any more: the small picture goes. */
  hide() { this.loading += 1; if (!this.peeking) return; this.peeking = false; ui.peek = false; this.travel("aurora"); this.wake(); }
  /** The search has closed and nothing was chosen: the page's own picture comes back. */
  unpeek() {
    const k = this.kept;
    this.loading += 1;
    if (!k) return;
    this.leave(k.slug); this.from = ""; this.back();
    this.play = k.play; this.tour = k.tour;
    this.begin("", true);
    if (k.tour) this.scrub(true); else if (k.play) this.travel(skyOf(k.play.scene, k.play.step));
  }
  private move(room?: Box) { this.gone = this.box; this.fit = null; if (room) this.box = room; this.were = new Map([...this.glasses].map(([id, g]) => [id, [g.x, g.y, g.r]])); }
  private back() { if (!this.kept) return; this.box = this.kept.box; this.fit = null; this.kept = null; this.peeking = false; this.seen = 1; ui.peek = false; }
  /** A page that scrolls: the home page, its pictures one under another, or the page of all topics. `card`: where the topic that is left has its card there, if that is in sight. */
  async home(scenes: Scene[], lay: () => Lay, card?: Box | null) {
    const turn = ++this.loading;
    await Promise.all(scenes.map((s) => s.load?.()));
    if (turn !== this.loading) return;
    const room = this.box, own = this.sk.b, stood = this.at[1], from = this.sunk;
    this.leave(""); this.back(); this.move();
    const plays = scenes.map((s) => { const p = new Play(s); p.settle(0); return p; });
    this.play = null; { const at = lay(); this.tour = { plays, lay: at, key: this.known(at) }; } this.y = scrollY;
    const old = this.old!, bare = scenes.length === 1;
    if (!this.still && (card || bare)) {
      if (card) {
        const at = this.onCard(card, room), b = old.copy().scale(...at), pl = plan(old, b, "across", "", false, false), lights = !!stood && !BROAD.has(own) && !lies(own) && this.sk.go > 0.9; pl.opens = true;
        this.fold = { a: old, b, plan: pl, u: 0, lights };
        if (lights) { const s = this.sk; s.a = s.b = own; this.at = [stood, this.lightsOn(stood!, at, 0)]; this.sky?.formations(...this.at); s.go = 0; s.secs = SHUTS; s.even = true; s.scrub = false; this.gone = null; }
      } else this.ebb = { f: old, u: 0, secs: 0.18 }; // a page of the browser's own elements comes: these wait for it (Topics.svelte)
      if (bare) { this.old = null; this.way = null; this.wake(); } else { this.old = new Frame(); this.from = ""; this.begin("", true); }
    } else this.begin("");
    this.sinks = from - Math.min(this.y, 1.5 * this.tall); this.sinking = 0; this.lying = !this.veiled;
    if (!this.fold?.lights) this.scrub(true);
    if (bare && !this.fold) this.sk.secs = Math.min(this.sk.secs, 0.75); // no lights behind the list for long
    this.foresee(this.tour);
  }
  /** Where the lights will stand further down is worked out while nothing else is going on, once the page's own faces are there. */
  private foresee(t: NonNullable<Stage["tour"]>) {
    const key = t.key, now = () => this.tour === t && t.key === key && !!this.sky;
    void document.fonts.ready.then(async () => { for (const q of t.lay.skies) { if (!now()) return; const f = await this.ahead(q.id, true, now); if (f && now()) { await rest(); this.sky?.stock(f); } } });
  }
  /** The same page laid out the same way has the same number, so that the lights' places on it are still known when somebody comes back to it. */
  private laid = new Map<string, number>(); private lays = 0;
  private known(l: Lay) { const now = JSON.stringify(l), key = this.laid.get(now) ?? (this.lays += 1); this.laid.delete(now); this.laid.set(now, key); if (this.laid.size > 6) this.laid.delete(this.laid.keys().next().value!); return key; }
  private from = ""; private pressed = "";
  /** The word that names a part is the title of the page it opens: it is lifted out of the picture, and set down in it again on the way back. */
  private lifted = ""; private landing = ""; private set = "";
  /** The word comes up under the title that is set down on it, for there may be more to it: “Layer” lands on “Layer 15”. Once it is there, the title is taken away. */
  private risen = 1; private there: (() => void) | null = null;
  private naming(f: Frame, title: string, p?: Part) {
    const name = title.toLowerCase(); let best: Word | null = null, d = 1e9;
    for (const w of f.words) { const t = w.text.trim().toLowerCase(), q = p ? Math.hypot(w.x - p.x, w.y - p.y) : 0; if (w.a > 0.3 && !w.turn && q < d && (t === name || t.startsWith(`${name} `))) { best = w; d = q; } }
    if (!best) return null;
    const w = best, wide = measure(w.text, w.size, w.weight) + (w.opens ? w.size * 0.9 : 0);
    return { key: w.key, x: w.x - (w.align < 0 ? 0 : w.align > 0 ? wide : wide / 2), y: w.y, size: w.size };
  }
  /** Where the topic's name stood in the picture, if it did: from now on it is the page's title. */
  lift(title: string, p: Part) { const at = this.still ? null : this.naming(this.shown, title, p); this.lifted = at?.key ?? ""; return at; }
  /** Where the title of the page that is left will stand as a name in the picture that comes, and how long the way there is. */
  land(title: string, slug: string) { const at = this.way ? this.naming(this.fresh, title, this.fresh.parts.find((p) => p.to === slug)) : null; this.landing = at?.key ?? ""; return at && { ...at, secs: this.way!.secs }; }
  landed(there: () => void) { this.set = this.landing; this.landing = ""; this.risen = 0; this.there = there; this.wake(); }
  /** Through which part each topic was last gone into, so that coming out leads back to it. */
  private doors = new Map<string, string>();
  private leave(slug: string) {
    // Out of the search there is no picture to come from, only the sky. One that was on its way out goes on from there.
    if (this.seen < 1) { for (let i = 0; i < this.shown.n; i += 1) this.shown.cells[i * CELL + 11] *= this.seen; for (const w of this.shown.words) w.a *= this.seen; }
    if (this.seen < 0.1) { this.shown.clear(); this.sk.a = this.sk.b = "aurora"; this.sk.go = 1; this.sk.secs = 0; this.at = [null, null]; this.sky?.formations(null, null); }
    this.old = this.shown.copy(); this.ebb = this.fold = null; this.from = this.slug; this.slug = slug; ui.near = ""; ui.part = null; this.hush = { x: this.pointer.x, y: this.pointer.y };
  }
  /** Where the mouse was when the picture changed under it: until it moves, it points at nothing. */
  private hush: { x: number; y: number } | null = null;
  private begin(slug: string, alone = false) {
    const old = this.old!;
    if (this.still) { this.old = null; this.way = null; this.wake(); return; }
    this.picture(this.fresh, 0);
    // Of several parts that lead there, the one that was pressed, or else one that stands in the other picture too.
    const kin = (f: Frame, p: Part, g: Frame) => { const o = f.owners.indexOf(p.id); return o > 0 && [...f.ids].some(([id, i]) => f.owner[i] === o && g.ids.has(id)); };
    const pick = (f: Frame, g: Frame, to: string, id?: string) => { const all = f.parts.filter((p) => p.to === to); return all.find((p) => p.id === id) ?? all.find((p) => kin(f, p, g)) ?? all[0]; };
    const into = slug ? pick(old, this.fresh, slug, this.pressed) : undefined, out = this.from ? pick(this.fresh, old, this.from, this.doors.get(this.from)) : undefined;
    if (into) this.doors.set(slug, into.id);
    if (this.fresh.words.some((w) => w.key === this.lifted)) this.lifted = "";
    this.landing = this.set = "";
    this.pressed = "";
    const way = into ? "into" : out ? "out" : "across";
    const pl = plan(old, this.fresh, way, into?.id ?? out?.id ?? "", alone || !old.n, !this.play || skyOf(this.play.scene, this.play.step) !== "aurora");
    this.way = { plan: pl, u: 0, secs: pl.twin ? 0.75 : TIMES[pl.way] };
    this.wake();
  }
  step(n: number) { if (this.play) { this.play.step = n; ui.near = ""; ui.part = null; this.travel(skyOf(this.play.scene, n)); this.wake(); } }
  /** The lights go with the page as it scrolls. */
  private scrub(first = false) {
    const t = this.tour;
    if (!t || this.fold?.lights) return;
    const { a, b, u } = this.between(t);
    if (first && !this.still && (this.sk.a !== "aurora" || this.sk.b !== "aurora" || a !== "aurora" || u > 0.5)) { this.travel(u > 0.5 ? b : a); return; }
    if (this.sk.secs > 0) return; // still on the way in from another page
    this.sk.scrub = true;
    const go = clamp(u + this.sk.lag);
    if (go !== this.sk.go || a !== this.sk.a || b !== this.sk.b) { if (!this.still) this.sky?.loosen(); this.flown = true; }
    this.pair(a, b); this.sk.go = go;
  }
  /** The scroll has moved the lights on their way from one picture to the next. */
  private flown = false;
  /** Between which two formations the lights are where the page stands now, and how far. */
  private between(t: NonNullable<Stage["tour"]>) {
    const q = t.lay.skies.length > 1 ? t.lay.skies : [t.lay.skies[0], t.lay.skies[0]]; let i = 1; // a page with one sky has it all the way down
    while (i < q.length - 1 && this.y >= q[i + 1].from) i += 1;
    return { a: q[i - 1].id, b: q[i].id, u: this.still ? +(this.y > (q[i].from + q[i].to) / 2) : clamp((this.y - q[i].from) / Math.max(1, q[i].to - q[i].from)) };
  }

  /** The lights have come to the home page's picture they were sent to: from here on they go with the scroll, wherever it is by now. */
  private arrived(t: NonNullable<Stage["tour"]>) {
    const { a, b, u } = this.between(t), at = this.sk.b;
    if (at !== a && at !== b) { this.travel(u > 0.5 ? b : a); return; }
    this.sk.lag = (at === b ? 1 : 0) - u;
    this.scrub();
  }

  // ---- the sky ----------------------------------------------------------------------------------------------------------

  private pair(a: string, b: string, again = false) {
    const s = this.sk;
    if (!this.sky || (!again && s.a === a && s.b === b && (b === "aurora" || this.stood === this.room()))) { s.a = a; s.b = b; return; }
    if (again && !s.scrub && this.caught(b, (1 - s.go) * s.secs)) return; // they are on their way: it goes on, to where that is now
    // The lights leave from where they stand, whatever room there is by now.
    const from = again ? this.stand(a) : a === s.b ? (s.even && s.go < 0.5 ? this.at[0] : this.at[1]) : a === s.a ? this.at[0] : this.stand(a);
    s.a = a; s.b = b; s.even = false; this.at = [from, this.stand(b)]; this.stood = this.room(); this.sky.formations(...this.at);
  }
  /** Lights that are between two places set out from exactly where they are, and are at the next one in `secs`. False if they stand somewhere. */
  private caught(to: string, secs: number, sure = false) {
    const s = this.sk;
    if (!this.sky || this.still) return false;
    if (!sure && (s.go >= 1 || (s.secs <= 0 && !(s.scrub && s.go > 0.002 && s.go < 0.998)) || (s.a === s.b && !s.even))) return false;
    s.hung = this.hung(); this.sky.hold(s.go); this.heldY = this.wasY;
    s.a = "held"; s.b = to; this.at = [null, this.stand(to)]; this.stood = this.room(); this.sky.formations("held", this.at[1]);
    s.go = 0; s.secs = Math.max(0.3, secs);
    return true;
  }
  /** Where the lights stand in a formation. The last few are kept, and all of the home page's, so that scrolling back and forth or coming back works nothing out twice. */
  private made = new Map<string, Float32Array>(); private at: [Float32Array | null, Float32Array | null] = [null, null];
  /** The page's own typeface has come, and one of the formations is made of letters. */
  again() { this.pair(this.sk.a, this.sk.b, true); this.wake(); }
  private stand(id: string) {
    const w = this.wanted(id); if (!w) return null;
    let f = this.made.get(w.key);
    if (!f) { const j = this.begun.get(w.key) ?? { job: w.make(), at: 0 }; for (let i = j.at; i < j.job.n; i += 1) j.job.put(i); f = this.done(w, j.job); }
    else { this.made.delete(w.key); this.made.set(w.key, f); }
    return f;
  }
  /** What a formation is worked out from, and under which name it is kept: everything it goes by is in that (not the window's height, which a phone changes while a page is scrolled). `room`: the picture's place, where that is not yet what it will be; `beside`: next to the search's results. */
  private wanted(id: string, room?: Box, beside = !!this.kept && this.play !== this.kept.play) {
    if (id === "aurora" || !this.formations[plain(id)] || !this.sky) return null;
    const own = lies(id) ? (this.tour ?? this.kept?.tour)?.lay.skies.find((q) => q.id === id)?.box : undefined, box = own ?? room ?? this.fit?.to ?? this.box, u = this.sky.u, { big, small } = sizes(9, 9);
    if (own) beside = false;
    return { key: `${id} ${own ? this.room() : at(box)} ${beside} ${innerWidth} ${innerWidth > innerHeight} ${devicePixelRatio} ${big} ${small} ${faces}`, make: () => this.formations[plain(id)](u, box), last: (f: Float32Array) => (beside ? this.within(f, box) : f) };
  }
  private begun = new Map<string, { job: Job; at: number }>();
  private done(w: NonNullable<ReturnType<Stage["wanted"]>>, job: Job) {
    const f = w.last(job.out); this.begun.delete(w.key); this.made.set(w.key, f);
    for (const own of [true, false]) { const all = [...this.made.keys()].filter((k) => lies(k) === own); if (all.length > (own ? 8 : 5)) this.made.delete(all[0]); }
    return f;
  }
  /** Works a formation out ahead, a few milliseconds at a time: in the pauses (`idle`), or as fast as it goes without holding anything up. `on` says whether it is still wanted. */
  private async ahead(id: string, idle: boolean, on: () => boolean, room?: Box, beside?: boolean) {
    const w = this.wanted(id, room, beside); if (!w) return null;
    const there = this.made.get(w.key); if (there) return there;
    if (idle) { await rest(); if (!on()) return null; }
    let j = this.begun.get(w.key); if (!j) { j = { job: w.make(), at: 0 }; this.begun.set(w.key, j); if (this.begun.size > 3) this.begun.delete(this.begun.keys().next().value!); }
    for (;;) {
      const until = performance.now() + (idle ? 3 : 14);
      while (j.at < j.job.n && performance.now() < until) for (const to = Math.min(j.job.n, j.at + 2048); j.at < to; j.at += 1) j.job.put(j.at);
      const now = this.made.get(w.key); if (now) return now; // somebody needed it at once meanwhile
      if (j.at >= j.job.n) return this.done(w, j.job);
      await rest(idle); if (!on()) return null;
    }
  }
  /** Somebody is about to open a topic: its picture's lights are worked out already, for the room the picture on this page has. Where there is none, at least the shapes they stand in are cut out. */
  async expect(scene: Scene, step = 0) {
    await scene.load?.(); if (this.still || this.kept) return;
    const turn = this.loading, id = skyOf(scene, step);
    if (this.play) await this.ahead(id, true, () => turn === this.loading);
    else if (!this.cut.has(id)) { this.cut.add(id); await rest(); if (turn === this.loading) this.wanted(id, { x: 0, y: 0, w: innerWidth, h: this.tall * 0.6 }, false)?.make(); }
  }
  private cut = new Set<string>();
  /** Beside the search's results the lights keep to the picture's own side. */
  private within(f: Float32Array, box: Box) {
    for (let i = 0; i < f.length; i += 4) if (f[i] < box.x + 90 && hash(i * 3 + 7) > smooth((f[i] - box.x + 100) / 190)) f[i + 3] = 0;
    return f;
  }
  /** The picture's place as a word, and the one the lights stand in. */
  private room() { return this.tour ? `page ${this.tour.key}` : at(this.fit?.to ?? this.box); }
  private stood = "";
  /** The room the lights stood in before, and the room they stand in just now: on the way, where they go from one to the other as they are. */
  private gone: Box | null = null;
  private pool(): Box {
    const to = this.fit?.to ?? this.box, s = this.sk, o = this.gone;
    if (!o || !s.even || s.secs <= 0) return to;
    const k = smooth(s.go);
    return { x: lerp(o.x, to.x, k), y: lerp(o.y, to.y, k), w: lerp(o.w, to.w, k), h: lerp(o.h, to.h, k) };
  }
  /** Where the glasses were when the picture began to go over to another room. */
  private were = new Map<string, number[]>();
  private travel(to: string) {
    const s = this.sk, here = s.go > 0.5 ? s.b : s.a, there = s.secs > 0 && s.b === to && (to === "aurora" || this.stood === this.room());
    if (there) { s.scrub = false; return; } // they are going there
    // From a place on the page they set out from where they are seen just now: the page itself may be gone in a moment.
    if (lies(s.a) || lies(s.b)) { if (this.caught(to, this.still ? 0 : 1.05, true)) { s.scrub = s.even = false; return; } }
    if (this.caught(to, to === s.b ? Math.max(0.6, (1 - s.go) * s.secs) : 1.05)) { s.scrub = s.even = false; return; }
    s.scrub = false;
    if (here === to && to !== "aurora" && this.stood !== this.room() && this.sky) {
      // The same formation in another place: it goes there as it is.
      this.at = [this.at[s.go > 0.5 ? 1 : 0], this.stand(to)]; s.a = s.b = to; this.stood = this.room(); this.sky.formations(...this.at);
      s.go = this.still ? 1 : 0; s.secs = this.still ? 0 : (this.way?.secs ?? 1.2); s.even = true; return;
    }
    if (here === to) { if (s.even) return; this.pair(here, to); s.go = 1; s.secs = 0; return; }
    this.pair(here, to); s.go = 0; s.secs = this.still ? 0 : 1.15; if (this.still) s.go = 1;
    // Petals go along with the seeds that are drawn between them.
    else if (here.startsWith("opened") && to.startsWith("opened")) { s.secs = WALK; s.even = true; }
  }
  private view(): View {
    const w = this.w, h = this.hero.h, slim = smooth((1.15 - w / h) / 0.6), r = Math.max(this.sk.rise, 0.85 * smooth(this.sk.veil));
    return { x: w / 2 - this.sway * w * 0.014, y: h * lerp(0.365, 0.385, slim), across: w * lerp(0.5, 0.66, slim), up: h * lerp(0.5, 0.46, slim), aside: r * 0.42, near: 1 + r * 0.06, zenith: 3.1, lean: -this.sway * 0.022, drape: this.drape };
  }
  private dipped = false;
  /** Whether the aurora has any light at a place on its plane, or within `far` px of it. */
  private lightAt(x: number, y: number, far: number) {
    const sky = this.view(), t = this.clock + DAWN;
    for (let k = 0; k < 3; k += 1) for (let i = 0; i <= 48; i += 1) { const [hx, hy] = hang(k, i / 48, 0, t, sky); if (Math.abs(hx - x) < far && y < hy + far) return true; }
    return false;
  }
  /** How far something on the sea is lifted at x (on the screen's own px): by half of the waves that are always there (the sky's `swell`), so that words stay in line, and by all of what a hand stirs up. */
  float(x: number) { const t = this.clock + DAWN; return this.still ? 0 : 0.45 * (4.4 * Math.sin(x * 0.0058 + t * 0.36) + 2.9 * Math.sin(x * 0.0127 - t * 0.52 + 1)) + 0.9 * this.pond.at(x / this.w); }
  /** For the formation the lights come from and the one they go to: how high its water stands, and how deep it is. */
  private seas(): [number, number, number, number] {
    const of = (id: string) => (plain(id) === "sea" || id === "sea-high" ? seaAt(this.own(id) ?? this.pool(), id === "sea-high") : [0, 0]);
    return [...of(this.sk.a), ...of(this.sk.b)] as [number, number, number, number];
  }
  /** Where on the screen a formation is that lies on the page. */
  private own(id: string): Box | undefined { const b = lies(id) ? this.tour?.lay.skies.find((q) => q.id === id)?.box : undefined; return b && { ...b, y: b.y - this.y }; }
  /** What moves in a formation: each word runs through the model where it stands in the order of its layers (1), the river flows (2), and so does what comes to the lens unsorted (3). */
  private runs(id: string) { const b = this.fit?.to ?? this.box; return this.still ? 0 : id.startsWith("layers") || id === "halves" || id === "~down" ? 1 : id === "river" ? 2 : id === "lens" && !lensPlan(b.w, b.h, sideways(b.w, b.h)).lies ? 3 : 0; }
  /** How much of the lights hangs in the aurora just now. */
  private hung() { const s = this.sk; return lerp(s.a === "aurora" ? 1 : s.a === "held" ? s.hung : 0, s.b === "aurora" ? 1 : 0, smooth(s.go)); }
  /** What a hand does to the aurora and to the sea. */
  private stir(dt: number) {
    const p = this.pointer, h = this.hand, on = p.on && !this.still && !this.play?.scene.drag, y = p.y + this.sunk, was = [h.x, h.y] as const, stays = h.on && on, gone = stays ? Math.hypot(p.x - h.x, y - h.y) : 0, v = stays ? clamp((p.x - h.x) / Math.max(dt, 0.004), -2600, 2600) : 0;
    h.v += (v - h.v) * (1 - Math.exp(-dt * 24)); { const f = gone / Math.max(dt, 0.004); h.fast += (f - h.fast) * (1 - Math.exp(-dt * (f > h.fast ? 20 : 7))); }
    h.x = p.x; h.y = y; h.on = on;
    // The aurora parts before it, the wider the faster it goes, and closes again behind it. Where it is only a strip at the top of a page people read, it stays as it is.
    const part = this.parting, k = (part.lay(this.w, this.hero.h), part.size * lerp(1, 0.6, this.sk.rise)), hung = this.hung();
    { const q = stays ? 1 - Math.exp(-dt * 16) : 1, at = stays ? [(p.x - was[0]) / Math.max(dt, 0.004), (y - was[1]) / Math.max(dt, 0.004)] : [0, 0]; for (const i of [0, 1]) h.to[i] += (at[i] - h.to[i]) * q; }
    if (on && hung > 0.3 && this.lightAt(p.x, y, 170 * k)) {
      const go = Math.hypot(...h.to); if (stays && gone > 0.3 && go > 20) part.stroke(was[0], was[1], p.x, y, h.to[0] / go, h.to[1] / go, k * hung * (44 + 106 * (1 - Math.exp(-h.fast / 900))), lerp(0.3, 1, smooth(h.fast / 1500)), dt);
    }
    part.tick(dt); this.drape.tick(dt, 0.1);
    // The water: a bow wave before the hand, a hollow behind it, and a splash where it is pressed.
    const sea = this.seas(), line = Math.max(sea[0], sea[2]), wet = on && (sea[1] > 0 || sea[3] > 0) ? Math.exp(-(((p.y - line) / 110) ** 2)) : 0;
    if (wet > 0.05) {
      const at = p.x / this.w, way = Math.sign(h.v);
      if (Math.abs(h.v) > 40) { const f = dt * 1.5 * Math.min(Math.abs(h.v), 1400) * wet; this.pond.pull(at + way * 0.016, -f, 0.015); this.pond.pull(at - way * 0.016, f, 0.015); }
      if (p.down && !this.dipped) this.pond.pull(at, 420 * wet, 0.013);
    }
    this.dipped = p.down;
    this.pond.tick(dt, 20);
  }

  // ---- drawing ----------------------------------------------------------------------------------------------------------

  private run(p: Play, out: Frame, dt: number, b = this.box, first = true) {
    p.w = b.w; p.h = b.h; p.wide = sideways(b.w, b.h); Object.assign(p, sizes(b.w, b.h)); p.C = this.C; p.still = this.still; p.touch = this.touch; p.near = ui.near;
    p.pointer.x = this.pointer.x - b.x; p.pointer.y = this.pointer.y - b.y; p.pointer.on = this.pointer.on; p.pointer.down = this.pointer.down;
    p.read = this.reading();
    p.tick(dt);
    if (first) out.clear(); out.ox = b.x; out.oy = b.y;
    p.scene.draw(out, p);
  }
  /** How far into its round the reading is, in seconds. */
  beatOf(round: number) { return this.clock % round; }
  private reading() { const fixed = this.play?.scene.word; if (fixed !== undefined) return { word: fixed, u: 1 }; if (this.still) return { word: 7, u: 1 }; const t = this.clock % 11, word = Math.min(7, Math.floor(t / 0.8)); return { word, u: clamp((t - word * 0.8) / 0.76) }; }
  private picture(out: Frame, dt: number) {
    const t = this.tour, come = this.way && !this.way.plan.twin ? smooth(this.way.u) : 1;
    if (!t) { if (this.play) { this.play.here = come; this.run(this.play, out, dt); } else out.clear(); return; }
    // Every picture that is in sight, where it lies on the page.
    out.clear();
    t.plays.forEach((p, i) => { const b = t.lay.boxes[i], y = b.y - this.y; if (y > this.tall * (1 + AHEAD) || y + b.h < -this.tall * AHEAD) { p.away = true; p.sight = false; return; } p.sight = y < this.tall && y + b.h > 0; if (p.away) { p.away = false; p.t = 0; } p.here = come; this.run(p, out, dt, { ...b, y }, false); });
  }

  /** Where there is something to read on a page that scrolls, in blocks: what the page says, and the words in its pictures. */
  private read = new Float32Array(4 * HUSHES);
  private texts() {
    const t = this.tour, out = this.read; out.fill(0);
    if (!t || this.sk.go <= 0 || this.sk.go >= 1) return out;
    const all: [number, number, number, number][] = [], put = (x0: number, y0: number, x1: number, y1: number) => {
      if (y1 < -this.top || y0 > this.h - this.top) return;
      const o = all.find((q) => x0 < q[2] + 20 && x1 > q[0] - 20 && y0 < q[3] + 14 && y1 > q[1] - 14);
      if (o) { o[0] = Math.min(o[0], x0); o[1] = Math.min(o[1], y0); o[2] = Math.max(o[2], x1); o[3] = Math.max(o[3], y1); } else all.push([x0, y0, x1, y1]);
    };
    for (const b of t.lay.texts) put(b.x, b.y - this.y, b.x + b.w, b.y - this.y + b.h);
    for (const w of this.shown.words) if (w.a > 0.2) { const l = measure(w.text, w.size, w.weight, w.display), x = w.x - (l * (w.align + 1)) / 2; put(x, w.y - w.size * 0.7, x + l, w.y + w.size * 0.7); }
    all.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1])).slice(0, HUSHES).forEach((q, i) => out.set([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2], 4 * i));
    return out;
  }

  /** On the home page everything the stage draws lies on the page, the aurora too, and the browser scrolls it with the rest: it is as smooth as the page itself, however long a frame takes. */
  private layers: HTMLElement[] = []; private rode = "";
  private ride() {
    const to = this.tour && !this.tour.held ? `translate3d(0, ${this.y}px, 0)` : "";
    if (to === this.rode) return;
    if (!to !== !this.rode) for (const el of this.layers) el.classList.toggle("lies", !!to);
    this.canvas!.style.transform = this.rode = to; // the words and the parts have their places on the page itself
  }

  /** The graphics card's programs are made. */
  private primed = false;
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const gl = this.gl;
    if (!gl || !this.sky || !this.paint || !this.overlay || !this.w) return;
    if (!this.primed && !(this.primed = this.sky.ready && this.paint.ready && this.panes!.ready)) return;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60, real = this.last ? now - this.last : 16;
    const s = this.sk, plays = this.tour?.plays.filter((p) => !p.away) ?? (this.play ? [this.play] : []), y = !this.tour ? 0 : this.tour.held ? this.y : Math.round(scrollY * devicePixelRatio) / devicePixelRatio, moved = y !== this.y;
    if (!!this.tour !== this.toured) { this.toured = !!this.tour; this.wasY = y; }
    this.y = y;
    if (this.fit) { const g = this.fit; g.u = Math.min(1, g.u + dt / 0.5); const k = smooth(g.u); this.box = g.u < 1 ? { x: g.to.x, y: lerp(g.from.y, g.to.y, k), w: g.to.w, h: lerp(g.from.h, g.to.h, k) } : g.to; if (g.u >= 1) this.fit = null; }
    const busy = !!this.way || this.dawn < 1 || !!this.ebb || !!this.fold || !!this.fit || s.secs > 0 || s.open < 1 || s.rise !== this.rise || s.wave >= 0 || this.drape.live || this.pond.live || this.parting.live || s.veil !== (this.veiled ? 1 : 0) || this.seen !== this.wants || this.tell !== (this.told && !this.veiled ? 1 : 0) || this.dark !== this.goal || plays.some((p) => p.moving || (p.sight && p.scene.live && !this.still)) || (this.glasses.size > 0 && !this.still) || moved || this.loose > 0 || s.lag !== 0 || this.sinks !== 0 || this.lying !== (!!this.tour && !this.veiled) || this.pointer.down || this.shift > 0 || this.flights.size > 0;
    // With nothing but the aurora moving, thirty frames a second are enough, on a screen that shows 120 as well.
    if (!busy && now - this.last < 26) return;
    this.last = now;
    // First it asks where the fields stand, and only then writes anything into the page.
    const panes = this.glazed(dt); this.ride(); if (this.tour) this.scrolls(y);
    if (busy && real < 200) { this.slow = lerp(this.slow, real, 0.03); this.tried += 1;
      // Too slow: it draws fewer dots. Where that doesn't help (a phone that saves power gives everything half the frames), they come back.
      if (this.pace && this.tried > 90) { if (this.slow > 0.85 * this.pace) { this.cap = 2; this.fixed = true; this.measure(); } this.pace = 0; }
      if (this.slow > 22 && this.cap > 1.25 && !this.fixed && !this.pace && this.tried > 60) { this.pace = this.slow; this.tried = 0; this.cap = this.cap > 1.5 ? 1.5 : 1.25; this.measure(); } }

    if (this.dark !== this.goal) { const d = this.goal - this.dark, m = dt / 0.24; this.dark = Math.abs(d) <= m ? this.goal : this.dark + Math.sign(d) * m; }
    if (this.C.dark !== this.dark || this.cDark !== this.dark) { this.C = palette(smooth(this.dark)); this.cDark = this.dark; this.C.dark = this.dark; }
    if (!this.still) this.clock += dt;
    s.open = this.still ? 1 : Math.min(1, s.open + dt / 2.6);
    if (s.secs > 0) { s.go = Math.min(1, s.go + dt / s.secs); if (s.go >= 1 && !this.fold?.lights) { s.secs = 0; s.even = false; if (this.tour) this.arrived(this.tour); } }
    // Where the page was scrolled on while the lights were still on their way in, they catch up.
    if (s.lag) { s.lag *= Math.exp(-dt * 4.5); if (Math.abs(s.lag) < 0.002 || !this.tour) s.lag = 0; }
    if (this.dawn < 1) this.dawn = Math.min(1, this.dawn + dt / 0.9);
    this.flown = false;
    if (this.tour) this.scrub();
    // The aurora lies at the top of the home page. On another page, and behind the search, it is where the window is: it goes there and back.
    { const lies = !!this.tour && !this.veiled, base = lies ? Math.min(y, 1.5 * this.tall) : 0; if (lies !== this.lying) { this.lying = lies; this.sinks = s.glow > 0.01 || this.hung() > 0.01 ? this.sunk - base : 0; this.sinking = 0; }
      if (this.sinks) { const w = 8, e = Math.exp(-w * dt), c = this.sinking + w * this.sinks; this.sinks = (this.sinks + c * dt) * e; this.sinking = (this.sinking - w * c * dt) * e; if (this.still || (Math.abs(this.sinks) < 0.3 && Math.abs(this.sinking) < 4)) this.sinks = this.sinking = 0; }
      this.sunk = base + this.sinks; }
    // The strip and the sky are one thing: it rises and sinks.
    { const w = 5.2 / 1.1, d = s.rise - this.rise, e = Math.exp(-w * dt), c = s.vr + w * d; if (this.still || (Math.abs(d) < 5e-4 && Math.abs(s.vr) < 1e-3)) { s.rise = this.rise; s.vr = 0; } else { s.rise = this.rise + (d + c * dt) * e; s.vr = (s.vr - w * c * dt) * e; } }

    { const d = this.lit - s.glow, m = 1 - Math.exp(-dt * 2.6); s.glow = this.still || Math.abs(d) < 0.002 ? this.lit : s.glow + d * m; }

    { const d = this.still || this.touch || !this.pointer.on ? 0 : clamp((this.pointer.x / this.w) * 2 - 1, -1, 1); this.sway += (d - this.sway) * (1 - Math.exp(-dt * 1.6)); }
    this.stir(dt);

    if (this.warm && s.open >= 1) { this.warm = false; if (!this.still && this.loose <= 0) { this.sky.loosen(); this.loose = 0.12; } }
    if (s.wave >= 0) { s.wave += dt / 0.9; if (s.wave > 1) s.wave = -1; }
    { const to = this.veiled ? 1 : 0, m = dt / (this.veiled ? 0.45 : 0.6); s.veil = this.still || Math.abs(to - s.veil) <= m ? to : s.veil + Math.sign(to - s.veil) * m; }
    { const q = this.veiled ? null : this.told, to = q ? 1 : 0, m = dt / 0.4; if (q) this.page = [q.x + q.w / 2, q.y + q.h / 2, q.w / 2, q.h / 2]; this.tell = this.still || Math.abs(to - this.tell) <= m ? to : this.tell + Math.sign(to - this.tell) * m; }
    { const to = this.wants, m = dt / (to ? 0.5 : 0.22); this.seen = this.still || Math.abs(to - this.seen) <= m ? to : this.seen + Math.sign(to - this.seen) * m; }
    for (const g of this.glasses.values()) g.set = false;
    this.picture(this.way ? this.fresh : this.shown, dt);
    if (this.way && this.old) {
      this.way.u += dt / this.way.secs;
      this.way.plan.paper = this.C.paper;
      mixFrames(this.shown, this.old, this.fresh, this.way.plan, clamp(this.way.u));
      if (this.way.u >= 1) { this.way = null; this.old = null; this.lifted = ""; }
    }
    if (this.ebb) { this.ebb.u += Math.min(real / 1000, 0.12) / this.ebb.secs; if (this.ebb.u >= 1) this.ebb = null; else this.shown.over(this.ebb.f, 1 - smooth(this.ebb.u)); }
    if (this.fold) { const o = this.fold; o.u += dt / SHUTS; if (o.u >= 1) { this.fold = null; if (o.lights) { const s = this.sk; s.a = s.b = "aurora"; s.go = 1; s.secs = 0; s.even = false; this.at = [null, null]; this.sky.formations(null, null); this.dawn = 0; if (this.tour) this.scrub(); } } else { mixFrames(this.folded, o.a, o.b, o.plan, o.u); this.shown.over(this.folded, 1 - smooth((o.u - 0.66) / 0.34)); } }
    if (this.lifted || this.landing) for (const w of this.shown.words) if (w.key === this.landing || w.key === this.lifted || w.key === `~${this.lifted}`) w.a = 0;
    if (this.set || this.there) {
      const w = this.shown.words.find((x) => x.key === this.set), to = this.way ? this.fresh.words.find((x) => x.key === this.set) : w; this.risen = Math.min(1, this.risen + dt / 0.26);
      if (w && to) w.a = to.a * smooth(this.risen);
      if (this.risen >= 1 || !w) { this.there?.(); this.there = null; if (!this.way) this.set = ""; }
    }

    // What flows by itself (the river, a film's frames) starts over where it began: nothing may go after that.
    this.loose = this.still || this.play?.film || this.way?.plan.opens || this.fold || (s.even && s.a.startsWith("opened") && s.b.startsWith("opened")) || Math.max(this.runs(s.a), this.runs(s.b)) > 1 ? 0 : this.flown || s.secs > 0 || s.lag ? 1.1 : Math.max(0, this.loose - dt);

    const veil = smooth(s.veil), here = smooth(this.seen);
    // While the camera moves into something or out of it, the glasses of the farther picture go past with the rest of it, like their rings.
    const by = this.way?.plan, cam = by && by.way !== "across" ? camera(by, clamp(this.way!.u)) : null;
    if (cam && by) for (const g of this.glasses.values()) if (g.set === (by.way === "out")) { g.x = cam.X + (g.at[0] - by.cx) * cam.z; g.y = cam.Y + (g.at[1] - by.cy) * cam.z; g.r = g.at[2] * cam.z; }
    if (this.way?.plan.twin) { const k = smooth(this.way.u); for (const [id, g] of this.glasses) { const o = g.set && this.were.get(id); if (o) { g.x = lerp(o[0], g.x, k); g.y = lerp(o[1], g.y, k); g.r = lerp(o[2], g.r, k); } } }
    for (const [id, g] of this.glasses) { if (!g.set) { g.on -= dt / 0.35; g.clear = Math.max(0, g.clear - dt / 0.3); } if (g.on <= 0) this.glasses.delete(id); }
    // How far up what lies on the page has gone, and how much of that since the last frame.
    const slide = (id: string) => (lies(id) ? -y : id === "aurora" ? -this.sunk : id === "held" && this.tour ? this.heldY - y : 0), shift = (id: string) => (id === "aurora" ? this.wasSunk - this.sunk : lies(id) || (id === "held" && this.tour) ? this.wasY - y : 0);
    const { w, h, dpr, C } = this, r = this.reading(), aurora = this.hung(), sky = air(smooth(this.dark), this.clock);
    const st = {
      air: sky, tones: C.sky.map((c, i) => blend(c, sky[i], aurora)) as [RGB, RGB, RGB], was: s.hung,
      time: this.clock + DAWN, view: this.view(), parting: this.parting, open: smooth(s.open), glow: lerp(s.glow, 0.66, veil), wave: s.wave, fade: [this.hero.h * 0.98, this.hero.h * 1.3],
      lights: this.dawn * lerp(here, clamp(lerp(s.glow * lerp(0.75, 1, smooth((s.glow - 0.2) / 0.5)), 0.7, veil)), aurora), go: s.go, even: s.even, sweep: WHOLE.has(plain(s.a)) && WHOLE.has(plain(s.b)) ? (s.b === "lens" && s.a.startsWith("marks") ? -0.24 : 0.24) : 0, from: (r.word + 7) % 8, to: r.word, read: smooth(r.u), beat: r.u, run: [this.runs(s.a), this.runs(s.b)], follow: this.loose > 0, dt, water: this.still ? [0, 0, 0, 0] : this.seas(), pond: this.pond.out, bed: riverBed(this.pool()), calm: this.tour ? [-1e5, 1e5] : [this.box.y, this.box.y + this.box.h], hush: this.texts(), told: this.page, tell: [smooth(this.tell), +(this.box.x > this.page[0] + this.page[2])], slide: [slide(s.a), slide(s.b)], shift: [shift(s.a), shift(s.b)], top: this.top, sunk: this.sunk, sight: this.rode ? [Math.max(-this.top, -y), h - this.top] : [0, h / OVER], glasses: here < 1 ? [...this.glasses.values()].map((g) => ({ ...g, on: g.on * here })) : [...this.glasses.values()],
    } satisfies SkyState;
    { const f = this.play?.film; if (f) this.sky.shows(f.of, f.panes, this.box.x, this.box.y); }
    this.paint.time = this.clock; this.paint.dark = C.dark; this.paint.paper = C.paper;
    this.wasY = y; this.wasSunk = this.sunk;
    this.sky.glow(st, C, w, h, dpr, panes.length > 0); this.paint.low(this.shown, w, h, dpr, st.top, here); this.sky.lights(st, C, w, h, dpr); this.sky.glass(st, C, w, h, dpr); this.paint.high(this.shown, here); this.shift -= 1; this.panes?.draw(panes, this.sky.air, st, C, w, h, dpr);
    if (this.away && !this.veiled) this.shown.parts.length = 0;
    this.overlay.draw(this.shown, devicePixelRatio || 1, this.rode ? y : 0);
    { const p = ui.part && this.overlay.get(ui.near); if (p && ui.part && (p.name !== ui.part.name || p.note !== ui.part.note || Math.abs(p.x - ui.part.x) + Math.abs(p.y - ui.part.y) + Math.abs(p.w - ui.part.w) > 2)) ui.part = p; else if (ui.part && !p) this.drop(); /* what it was about is not in the picture any more */ }
    // It sleeps once nothing has happened for a while: what the page itself fades in is drawn to its end.
    if (this.still && !busy && !plays.some((p) => p.moving) && now - this.woken > 1400) { cancelAnimationFrame(this.raf); this.raf = 0; }
  };

  // ---- pointing and pressing --------------------------------------------------------------------------------------------

  private hands(at: HTMLElement) {
    const id = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>("[data-part]")?.dataset.part ?? "";
    let kind = "mouse";
    const near = (x: string) => { if (ui.near === x) return; ui.near = x; ui.part = x ? (this.overlay?.get(x) ?? null) : null; this.wake(); };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (this.hush) { if (Math.hypot(e.clientX - this.hush.x, e.clientY - this.hush.y) < 5) return; this.hush = null; }
      near(id(e));
    };
    const out = (e: PointerEvent) => { if (e.pointerType === "mouse" && !(e.relatedTarget as HTMLElement | null)?.closest?.("[data-part], [data-card]")) near(""); };
    const down = (e: PointerEvent) => { kind = e.pointerType; };
    const focus = (e: FocusEvent) => { if ((e.target as HTMLElement).matches(":focus-visible")) near(id(e)); };
    const blur = () => { if (kind === "mouse") near(""); };
    const click = (e: MouseEvent) => {
      const x = id(e), p = x ? this.overlay?.get(x) : undefined;
      if (!p || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const finger = kind !== "mouse" && e.detail > 0;
      if (p.press) { e.preventDefault(); p.press(); near(x); if (kind === "mouse") ui.part = null; this.wake(); return; } // what was pressed has its answer in the picture: no card over it
      if (finger && ui.near !== x) { e.preventDefault(); near(x); return; } // the first tap says what it is
      if (p.href && !p.to) return;
      e.preventDefault();
      if (p.to) { this.pressed = p.id; this.open(p); }
    };
    const away = (e: PointerEvent) => {
      const to = e.target as HTMLElement, was = ui.near; if (e.pointerType === "mouse" || !was || to.closest?.("[data-part], [data-card]")) return;
      // An iPhone takes no press while the page changes under the finger, and the page's foot comes back when the card goes: so a button gets its press first.
      if (to.closest?.("a, button, input, textarea, label")) setTimeout(() => { if (ui.near === was) near(""); }, 450); else near("");
    };
    at.addEventListener("pointerover", over); at.addEventListener("pointermove", over); at.addEventListener("pointerout", out); at.addEventListener("pointerdown", down); at.addEventListener("focusin", focus); at.addEventListener("focusout", blur); at.addEventListener("click", click);
    window.addEventListener("pointerdown", away);
    return () => { at.removeEventListener("pointerover", over); at.removeEventListener("pointermove", over); at.removeEventListener("pointerout", out); at.removeEventListener("pointerdown", down); at.removeEventListener("focusin", focus); at.removeEventListener("focusout", blur); at.removeEventListener("click", click); window.removeEventListener("pointerdown", away); };
  }
  drop() { ui.near = ""; ui.part = null; this.wake(); }
}

export const stage = new Stage();
