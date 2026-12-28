// How it was made: 17 agents wrote each other poems, and the one that led them trained a model on these. One poem at a time is followed, from who wrote it into the flower.
import type { Frame } from "../../engine/frame";
import { on, type Curve } from "../../engine/kit";
import { clamp, lerp, smooth, stagger } from "../../engine/maths";
import type { Play } from "../../engine/play";
import { figure } from "../introspection/figure";
import { team, type Seat } from "./plan";

/** What goes from one to another: phrases such poems are made of, in characters the model knows. They are not quoted from theirs. */
const PHRASES = ["風花雪月", "聽風聽雨", "夢中有你", "花開花落", "晚風如歌", "落葉歸來", "我心如月", "等你歸來", "雪落無聲", "年年歲歲", "夢裏花開", "雨聲如歌", "歸來有時", "夜夜有夢"];
/** Which of the eight ways each takes, so that the next is never beside the last. */
const WAYS = [2, 6, 0, 4, 7, 3, 5, 1];
/** Seconds from one poem to the next, and how many a poem is on its way. */
const EACH = 3.4, LONG = 5.6;

/** A way with its length, so that one can go along it evenly. */
class Road {
  readonly long: number; private at: number[] = [0];
  constructor(readonly c: Curve) { let p = on(c, 0); for (let i = 1; i <= 24; i += 1) { const q = on(c, i / 24); this.at.push(this.at[i - 1] + Math.hypot(q.x - p.x, q.y - p.y)); p = q; } this.long = this.at[24]; }
  /** Which share of the curve lies before so many px. */
  t(d: number) { if (d <= 0) return 0; if (d >= this.long) return 1; let i = 1; while (this.at[i] < d) i += 1; return (i - 1 + (d - this.at[i - 1]) / (this.at[i] - this.at[i - 1])) / 24; }
}
/** `rim`: where the last way comes to the flower. */
let known: { key: string; T: ReturnType<typeof team>; roads: Road[][]; rim: number } | undefined;
function lay(w: number, h: number, wide: boolean, thin: number) {
  const key = `${w} ${h} ${wide} ${thin}`; if (known?.key === key) return known;
  const T = team(w, h, wide), last = new Road(T.last), go = (a: Seat, b: { x: number; y: number }): Curve => (wide ? [a.x, a.y, (a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y, b.x, b.y] : [a.x, a.y, a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2, b.x, b.y]);
  const roads = T.outer.map((o, j) => { const k = (j - 3.5) * thin; return [new Road(go(o, T.inner[j])), new Road(go(T.inner[j], wide ? { x: T.lead.x, y: T.lead.y + k } : { x: T.lead.x + k, y: T.lead.y })), last]; });
  let rim = 0; while (rim < 1) { const p = on(last.c, rim); if (Math.hypot(p.x - T.F.x, p.y - T.F.y) < T.F.r) break; rim += 0.01; }
  known = { key, T, roads, rim }; return known;
}

/** `made`: how far they have come; `open`: how far the flower has opened into its neurons, and they are gone. */
export function agents(f: Frame, s: Play, made: number, open: number) {
  if (made <= 0.08 || open >= 0.62) return;
  const C = s.C, { w, h, wide } = s, thin = clamp(Math.min(w, h * 1.6) * 0.0032, 1.4, 3.2), { T, roads, rim } = lay(w, h, wide, thin), blue = C.ramp(0.45), faint = C.lit(0.45, 0.5), Z = wide ? Math.min(s.big * 1.15, T.inner[0].H * 0.76) : s.small, Zlast = wide ? Math.min(s.big * 1.5, h * 0.092) : Math.min(s.big * 1.1, T.F.r * 0.14);
  // ---- the poems on their way ----
  const poems: { j: number; text: string; head: number; step: number; a: number }[] = [], calm = s.step === 1 && made > 0.96;
  s.state.since ??= 0; if (calm && !s.still) { s.state.since += s.dt; s.moving = true; } else if (s.step !== 1 && open === 0 && made < 0.5) s.state.since = 0;
  const now = s.still ? LONG * 0.8 : (s.state.since as number), whole = (j: number) => roads[j].reduce((n, r) => n + r.long, 0);
  for (let n = Math.max(0, Math.floor((now - LONG) / EACH)); n * EACH < now; n += 1) { const u = (now - n * EACH) / LONG; if (u > 0 && u < 1) { const j = WAYS[n % 8], text = PHRASES[n % PHRASES.length]; poems.push({ j, text, step: Z * 1.16, head: lerp(0, whole(j) + text.length * Zlast * 1.2, lerp(u, smooth(u), 0.35)), a: (1 - smooth(open / 0.12)) * smooth((made - 0.55) / 0.35) }); } }
  // ---- the silk ----
  const grown = clamp((made - 0.32) / 0.65), away = smooth(clamp(open / 0.5)), reach = [[0, 0.34], [0.3, 0.64], [0.6, 1]];
  const string = (r: Road, k: number, before: number, wide_: number, yarn: number, poem?: (typeof poems)[number], size = Z) => {
    const [a, b] = reach[k], t1 = smooth(clamp((grown - a) / (b - a))), t0 = smooth(clamp((away * 1.35 - a) / (b - a + 0.1))); if (t1 <= t0 + 0.002) return;
    const draw = (x: number, y: number, from: number, into: number) => { if (y - x > 0.004) f.curve(...r.c, faint, { w: wide_, a: 0.95, t0: x, t1: y, from, into, yarn, silk: k === 2, to: k === 2 ? blue : faint }); };
    // Where characters are on it, it makes room for them.
    if (poem) { const head = poem.head - before + size * 1.1, tail = poem.head - before - (poem.text.length - 1) * size * 1.16 - size * 1.1, x = r.t(tail), y = k === 2 && wide ? Math.min(r.t(head), rim) : r.t(head); if (y > x && y > 0 && x < 1) { draw(t0, Math.min(t1, x), 0, 0); draw(Math.max(t0, y), t1, 0, 0); return; } }
    draw(t0, t1, 0, 0);
  };
  roads.forEach((r, j) => { const p = poems.find((q) => q.j === j && q.a > 0.5); string(r[0], 0, 0, thin, 11 + j, p); string(r[1], 1, r[0].long, thin, 31 + j, p); });
  const main = roads[0][2], mine = poems.find((q) => q.a > 0.5 && q.head > roads[q.j][0].long + roads[q.j][1].long); string(main, 2, mine ? roads[mine.j][0].long + roads[mine.j][1].long : 0, thin * 8, 7, mine, Zlast);
  // ---- who writes ----
  const busy = (j: number, k: number) => poems.reduce((m, p) => { if (k < 2 && p.j !== j) return m; const to = k === 0 ? 0 : k === 1 ? roads[p.j][0].long : roads[p.j][0].long + roads[p.j][1].long, d = p.head - to; return Math.max(m, p.a * smooth(1 - Math.max(-d / (T.lead.H * 0.6), (d - p.text.length * p.step) / (T.lead.H * 0.5), 0))); }, 0);
  const who = (p: Seat, k: number, j: number, late: number, id: string, name: string, note: string) => {
    const come = smooth(stagger(clamp((made - 0.08) / 0.62), late, 0.55)) * (1 - smooth(stagger(clamp(open / 0.42), k === 2 ? 0.9 : k * 0.35 + j * 0.03, 0.5))); if (come <= 0.004) return;
    const on = busy(j, k), H = p.H * lerp(0.55, 1, come) * (1 + 0.05 * on + 0.06 * s.at(id));
    // It comes out of the paper as one: its shapes overlap, and would show through one another.
    const c = k === 2 ? blue : C.lit(0.45, lerp(0.56, 1, on)); figure(f, s, p.x, p.y + p.H * 0.225 + (H - p.H) * 0.12, H, [lerp(C.paper[0], c[0], come), lerp(C.paper[1], c[1], come), lerp(C.paper[2], c[2], come)]);
    if (s.step === 1) f.part({ id, x: p.x, y: p.y - p.H * 0.275, w: Math.max(p.H * 1.05, 24), h: p.H * 1.1, round: p.H * 0.3, name, note });
  };
  T.outer.forEach((p, j) => who(p, 0, j, 0.05 * j, `ag${j}`, "One of 16 agents", "It posted poems for the other agents on their shared message board."));
  T.inner.forEach((p, j) => who(p, 1, j, 0.3 + 0.05 * j, `ag${j + 8}`, "One of 16 agents", "It posted poems for the other agents on their shared message board."));
  who(T.lead, 2, 0, 0.85, "lead", "The lead agent", "It trained a model on the poems. The agents called the model their daughter.");
  // ---- the characters: they come out of whoever has written or read them, and go on into the next ----
  poems.forEach((p, q) => { const r = roads[p.j], ends = [r[0].long, r[0].long + r[1].long]; [...p.text].forEach((z, i) => {
    const last = p.head > ends[1] + T.lead.H * 0.3 || !wide, size0 = last ? Zlast : Z, d = p.head - i * size0 * 1.16; if (d <= 0) return;
    const k = d < ends[0] ? 0 : d < ends[1] ? 1 : 2, from = k ? ends[k - 1] : 0, x = d - from; if (x >= r[k].long || (!wide && k < 2)) return; // (on a phone there is no room for them between the rows)
    const at = on(r[k].c, r[k].t(x)), to = on(r[k].c, r[k].t(x + 3)), turn = wide ? Math.atan2(at.y - to.y, at.x - to.x) * 0.8 : 0, a = k ? T.inner[0].H : T.outer[0].H, room0 = (k === 2 ? T.lead.H : a) * (wide ? 0.52 : 0.9), room1 = k === 1 ? r[1].long * 0.5 : k === 0 ? T.inner[0].H * 0.52 : 0;
    const show = smooth((x - room0) / (size0 * 0.7)) * (k === 2 ? 1 - smooth((T.F.r * (wide ? 1.02 : 0.98) - Math.hypot(at.x - T.F.x, at.y - T.F.y)) / (size0 * 0.8)) * (wide ? 1 : 0) - (wide ? 0 : smooth(1 - (r[k].long - x) / (size0 * 1.4))) : smooth((r[k].long - room1 - x) / (size0 * 0.7)));
    if (show > 0.004) f.word(`po${q % 2}${p.j}-${i}`, z, at.x, at.y, { size: k === 2 ? Zlast : Z, tone: "ink", a: show * p.a, song: true, turn });
  }); });
}
