import type { RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { label, MARK, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { blend } from "../../engine/colour";
import DATA from "./data.json";

// A text, and over it what the probe reads at each of its words: the probe is the straight line, what lies over it reads as
// true, what lies under it as false. A dot runs along as the model reads; under the line it is hollow. All readings are Qwen3.5-2B's
// after layer 12 (docs/data-raw/monitor.json): 1 is the end of the average true sentence “The city of … is in …”, −1 of the average
// false one. Both texts were read with a sentence more; what comes later changes nothing at the words before it.
const D = 0.5;
interface Text { words: string[]; at: number[]; /** Where a new row begins in a tall room. */ rows: number[]; /** The last word the dot goes to. */ end: number; /** The words a reader gets to see, from and to. */ read: number[] | null }
const TEXTS = DATA as Record<string, Text>;
const SPAIN = 6, sign = (t: string) => /^[.,]$/.test(t.trim());
/** How far the words beside a marked one move away from it, in em, and how far off the reader's frame stands. */
const ASIDE = MARK.pad + MARK.room, FRAME = 0.44, VER = 0.28;

/** How much nearer a full stop stands to the word before it than their widths say, in em. Beside a mark it doesn't. */
const tuck = (word: string, stop: string) => measure(word, 1) + measure(stop, 1) - measure(word + stop, 1);

interface Spot extends Rect { row: number; /** The word a full stop belongs to. */ of: number; /** Which word of the text it is. */ nth: number; px: number; py: number }
/** Where the words of a text stand, and where the reading of each does. */
function lay(s: Play, T: Text) {
  const { w, h, wide } = s, starts = wide ? [0] : [0, ...T.rows], rows = starts.map((a, k) => ({ from: a, to: (starts[k + 1] ?? T.words.length) - 1 }));
  const text = rows.map((r) => T.words.slice(r.from, r.to + 1).join("").trimStart()), size = fitting([wide || w > 560 ? s.text : s.word, s.big, s.small], (z) => Math.max(...text.map((t) => measure(t, z))) + z * 2 * (ASIDE + FRAME + MARK.room) < w);
  const low = size * 0.14 + 2, pitch = (h - low) / rows.length, dot = clamp(Math.min(pitch * 0.034, w * 0.028), 7, 15), tall = size * 1.6, long = Math.max(...text.map((t) => measure(t, size))), x0 = (w - long) / 2;
  const track = pitch - tall - (rows.length > 1 ? size * 0.35 : 0), U = (track - 2 * dot - size * 0.45) / 1.88, at: Spot[] = [], line: number[] = []; let nth = -1;
  rows.forEach((r, k) => {
    const y = (k + 1) * pitch - tall / 2 - (rows.length > 1 ? size * 0.2 : 0); line.push(k * pitch + dot + 1.14 * U);
    let n = 0;
    for (let i = r.from; i <= r.to; i += 1) {
      const raw = T.words[i], t = raw.trim(), b = n + (i > r.from ? raw.length : t.length), wide1 = measure(t, size), x = x0 + measure(text[k].slice(0, b), size) - wide1 / 2; n = b; if (!sign(t)) nth += 1;
      at.push({ x, y, w: wide1, h: tall, row: k, of: sign(t) ? i - 1 : i, nth, px: x, py: line[k] - U * T.at[i] });
    }
  });
  return { at, line, size, dot, U, rows, tall, x0, long, pitch };
}
type Lay = ReturnType<typeof lay>;

/** The way from one reading to the next: smooth, and never past either. */
function way(P: Lay, i: number): [number, number, number, number, number, number, number, number] {
  const p = P.at, same = (j: number) => j >= 0 && j < p.length && p[j].row === p[i].row, slope = (j: number) => (p[j + 1].py - p[j].py) / Math.max(1, p[j + 1].px - p[j].px);
  const lean = (j: number) => { if (!same(j - 1) || !same(j + 1)) return 0; const a = slope(j - 1), b = slope(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const a = p[i], b = p[i + 1], d = (b.px - a.px) / 3;
  return [a.px, a.py, a.px + d, a.py + d * lean(i), b.px - d, b.py - d * lean(i + 1), b.px, b.py];
}
/** One piece of a stroke, a little longer than it is at both ends, so that it runs into the next. */
function stroke(f: Frame, c: number[], colour: RGB, w: number, a: number, t1: number) {
  if (t1 <= 0) return;
  const [x0, y0, ax, ay, bx, by, x1, y1] = c, p = Math.hypot(ax - x0, ay - y0) || 1, q = Math.hypot(x1 - bx, y1 - by) || 1, h = w / 2, e = (0.5 * w) / (Math.hypot(x1 - x0, y1 - y0) || 1);
  f.curve(x0 - ((ax - x0) / p) * h, y0 - ((ay - y0) / p) * h, ax, ay, bx, by, x1 + ((x1 - bx) / q) * h, y1 + ((y1 - by) / q) * h, colour, { w, a, silk: false, t1: t1 < 1 ? Math.min(1, t1 + e) : 1 });
}
const along = (c: number[], t: number, k: 0 | 1) => { const q = 1 - t; return q * q * q * c[k] + 3 * q * q * t * c[k + 2] + 3 * q * t * t * c[k + 4] + t * t * t * c[k + 6]; };

const SECS = [0, 2.6, 1, 1];
/** Seconds the last step takes for a word. */
const PACE = 0.12;

export default {
  secs: SECS,
  controls: [{ kind: "choice", id: "text", label: "Text", options: [{ value: "delhi", label: "Delhi" }, { value: "sydney", label: "Sydney" }], value: "sydney", from: 3 }],
  draw(f, s) {
    const C = s.C, st = s.state, { w } = s, p1 = s.p(1), blue = C.ramp(D), want = s.step < 3 ? "delhi" : (st.text as string);
    SECS[1] = s.step < 1 ? 1 : 2.6;

    // Another text is read from its beginning. Back at the steps before, the first one is there as it was.
    st.cur ??= want; st.since ??= 99;
    if (want !== st.cur) { st.was = st.cur; st.cur = want; st.since = s.step < 3 || s.still ? 99 : -0.3; s.set("swap", 0); } else st.since += s.dt;
    const swap = s.to("swap", 1, 0.45), u = st.was ? flow(swap) : 1;
    // How far it has been read: to “Spain” as the page comes up, on to “Iceland” with the first step.
    st.first = s.still ? SPAIN : clamp((st.first ?? 0) + ((s.step ? s.t > 0.85 : s.t > 0.3 && s.here > 0.999) ? s.dt * (s.step ? 20 : 4) : 0), 0, SPAIN);
    const last = TEXTS.delhi.end, told = p1 < 0.66 ? lerp(SPAIN, last - 1, p1 / 0.66) : lerp(last - 1, last, flow((p1 - 0.66) / 0.3));

    // Everything that belongs to one text: where it stands, how far it is read, and where the dot and its mark are.
    const see = (id: string, live: boolean) => {
      const T = TEXTS[id], first = id === "delhi" && s.step < 3, since = live ? (st.since as number) : 99, on = T.read ? smooth(first ? s.p(2) / 0.6 : (since - T.end * PACE) / 0.6) : 0, P = lay(s, T), over = live && !s.touch && /^t\d+$/.test(s.near) ? Number(s.near.slice(1)) : -1, z = P.size;
      const head = first ? (p1 > 0 ? Math.min(told, st.first >= SPAIN ? 99 : st.first) : st.first) : T.end * clamp(since / (T.end * PACE)), upto = head >= T.end - 0.001 ? T.words.length - 1 : head;
      const place = (q: number) => {
        const i = Math.min(Math.floor(q), T.words.length - 2), t = q - i, A = P.at[i], B = P.at[i + 1], c = way(P, i), o = P.at[A.of], n = P.at[B.of];
        if (A.row === B.row) return { x: along(c, t, 0), y: along(c, t, 1), row: A.row, box: { ...o, x: lerp(o.x, n.x, t), w: lerp(o.w, n.w, t) }, nth: lerp(A.nth, B.nth, t), a: 1 };
        return t < 0.5 ? { x: A.px, y: A.py, row: A.row, box: o, nth: A.nth, a: 1 - smooth(t * 2) } : { x: B.px, y: B.py, row: B.row, box: n, nth: B.nth, a: smooth(t * 2 - 1) };
      };
      // The dot stands over the word that is read, or over the one that is pointed at. The words beside its mark make room for it, and for the reader's frame.
      const base = Math.min(head, T.end), off = live ? s.to("off", over >= 0 && over <= upto ? over - base : 0, 0.22) : 0, q = place(clamp(base + off, 0, T.words.length - 1.001));
      const at = P.at.map((r, i) => {
        const dot = sign(T.words[i]), far = clamp(r.nth - q.nth, -1, 1), beside = MARK.pad + MARK.sign + (dot ? tuck(T.words[i - 1].trim(), T.words[i].trim()) : 0), near = r.row !== q.row ? 0 : (dot ? lerp(beside, Math.sign(far) * ASIDE, Math.abs(far)) : far * ASIDE) * q.a, R = T.read, out = R && i < R[0] && P.at[R[0]].row === r.row ? -(FRAME + MARK.room) * on : 0;
        return { ...r, x: r.x + (near + out) * z };
      });
      return { id, T, P, at, on, upto, q, up: smooth((P.line[q.row] - q.y) / 14 + 0.5) };
    };
    type Seen = ReturnType<typeof see>;
    const now = see(st.cur, true), was = st.was && swap < 1 ? see(st.was, false) : null, w1 = clamp(6.5 * s.k, 4, 8), thin = Math.max(3.5, 4.5 * s.k) * (s.wide ? 1 : 0.8) * (1 + 0.3 * Math.max(s.at("probe"), s.at("probe1")));

    // The probe stays where it is while the texts change, and so do the names of its two sides.
    const to = (get: (v: Seen) => number) => (was ? lerp(get(was), get(now), u) : get(now)), line = (v: Seen, k: number) => v.P.line[Math.min(k, v.P.line.length - 1)];
    for (let k = 0; k < now.P.line.length; k += 1) f.string(2, to((v) => line(v, k)), w - 2, to((v) => line(v, k)), C.ink, { w: thin, silk: false });
    for (const [name, side] of [["true", -1], ["false", 1]] as const) label(f, name, name, 0, to((v) => v.P.line[0] + side * Math.max(v.P.U * (side > 0 ? 0.55 : 0.92), s.big * 0.85)), s, { strong: true, align: -1 });

    // The dot, and the mark on its word. They go over to the next text's first word by themselves.
    const mark = { x: to((v) => v.q.box.x), y: to((v) => v.q.box.y), w: to((v) => v.q.box.w + 2 * MARK.pad * v.P.size), h: to((v) => v.P.size * MARK.tall), a: to((v) => v.q.a) }, dx = to((v) => v.q.x), dy = to((v) => v.q.y), d = to((v) => v.P.dot) * 2, no = 1 - to((v) => v.up);

    const draw = (v: Seen, a: number, live: boolean) => {
      const { T, P, on, upto } = v;
      // What the probe reads, up to the word the model has come to.
      for (let i = 0; i < T.words.length - 1; i += 1) { const t = clamp(upto - i); if (t <= 0) break; if (P.at[i].row === P.at[i + 1].row) stroke(f, way(P, i), blue, w1, a, t); }
      // The words. Those that haven't been read yet are faint, and so are those a reader needn't look at.
      const seen = T.read, bx = mark.x, bw = mark.w / 2;
      T.words.forEach((t, i) => {
        const r = v.at[i], cover = sign(t) || Math.abs(r.y - mark.y) > r.h / 2 ? 0 : (Math.min(r.x + r.w / 2, bx + bw) - Math.max(r.x - r.w / 2, bx - bw)) / r.w, lies = smooth((cover - 0.6) / 0.36) * mark.a * (1 - smooth(no * 3)), read = smooth(upto - i + 1), skip = seen && (i < seen[0] || i > seen[1]) ? on : 0, look = { size: P.size, weight: 500 } as const;
        f.word(`${v.id[0]}${i}`, t.trim(), r.x, r.y, { ...look, tone: "ink", a: a * lerp(lerp(0.36, lerp(1, 0.5, skip), read), 1, clamp(cover * 2)) * (1 - lies) });
        if (lies > 0) f.word(`${v.id[0]}${i}on`, t.trim(), r.x, r.y, { ...look, tone: "paper", a: a * lies });
      });
      if (live) T.words.forEach((t, i) => {
        const r = P.at[i], next = P.at[i + 1], prev = P.at[i - 1], x0 = prev && prev.row === r.row ? (prev.x + prev.w / 2 + r.x - r.w / 2) / 2 : r.x - r.w / 2 - 6, x1 = next && next.row === r.row ? (r.x + r.w / 2 + next.x - next.w / 2) / 2 : r.x + r.w / 2 + 6;
        if (i > upto || r.of !== i || x1 - x0 < (s.touch ? 34 : 28)) return;
        const n = T.at[i], y0 = P.line[r.row] + (s.step ? -1.14 * P.U : s.touch ? 20 : 14);
        f.part({ id: `t${i}`, x: (x0 + x1) / 2, y: (y0 + r.y + r.h / 2) / 2, w: x1 - x0, h: r.y + r.h / 2 - y0, round: 8, name: `“${t.trim()}”`, note: `Probe score ${n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}. True sentences average 1 at the end and false ones −1.` });
      });
      // The reader's frame round what fell under the line. It opens from the word that did.
      if (seen && on > 0) {
        const z = P.size, A = v.at[seen[0]], B = v.at[seen[1]], I = v.at[T.end], grow = flow(on), left = lerp(I.x - I.w / 2 - MARK.pad * z, A.x - A.w / 2, grow) - FRAME * z, right = lerp(I.x + I.w / 2 + MARK.pad * z, B.x + B.w / 2, grow) + FRAME * z, tall = (MARK.tall + 2 * VER) * z;
        f.cell((left + right) / 2, A.y, right - left, tall, C.wash2, { r: (MARK.r + VER) * z, a: a * smooth(on * 3) });
        if (live && on > 0.9) f.part({ id: "reader", x: (left + right) / 2, y: A.y, w: right - left, h: Math.max(tall, s.touch ? 40 : 0), round: (MARK.r + VER) * z, name: "The reader", note: "A second model reads only the flagged part. For Kimi K3’s test cheating this cost 90% less (Goodfire 2026)." });
      }
    };
    f.string(clamp(dx, mark.x - mark.w / 2 + 6, mark.x + mark.w / 2 - 6), mark.y - mark.h / 2 + 1, dx, dy + (Math.sign(mark.y - dy) * (d - 2)) / 2, blend(blue, C.ink, no), { w: Math.max(2, w1 * 0.42), a: mark.a, silk: false });
    if (was && u < 0.5) draw(was, 1 - smooth(u * 2), false);
    if (s.step === 0) now.P.line.forEach((y, k) => f.part({ id: k ? `probe${k}` : "probe", x: w / 2, y, w, h: s.touch ? 40 : 28, round: 10, name: "Probe", note: "The decision boundary of the probe. OpenAI has deployed monitors of this kind since GPT-5.6.", to: "probe" }));
    draw(now, was ? smooth(u * 2 - 1) : 1, true);
    // Under the line both are slate: the reading says false.
    f.neuron(dx, dy, d, blend(blue, C.ink, no), mark.a);
    f.cell(mark.x, mark.y, mark.w, mark.h, blend(blue, blend(C.hand, C.ink, 0.12), no), { r: to((v) => v.P.size) * MARK.r, a: mark.a });
  },
} satisfies Scene;
