import data from "./data.json";
import { blend } from "../../engine/colour";
import type { Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, smooth, stagger, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { stage } from "../../engine/stage.svelte";
import { tokenizer, type Token } from "./bpe";
import { chips, GAP, INNER, linePlan, PAD, piece, seam, TALL, type Bit, type Piece } from "./pieces";

const big = (n: number) => thousands(n), em = (t: string, weight = 500) => measure(t, 100, weight) / 100;
/** The text of the page. Its last word is rare and cut in two, the others are one token each. */
const WORDS = ["The", "owl", "is", "noct", "urnal"], IDS = data.said.ids, RARE = 3;

// What was typed.
/** Pieces that are seen as one: mostly a piece by itself, or the several a single sign was cut into. */
interface Seen extends Piece { ids: number[]; whole: boolean; name: string; note?: string }
const said: Token[] = data.said.ids.map((id, i) => ({ id, from: data.said.ends[i - 1] ?? 0, to: data.said.ends[i], of: data.said.of[i] }));
let cut: ((text: string) => Token[]) | null = null, busy = false, tried = "";
function load(text: string) {
  if (cut || busy || tried === text) return;
  busy = true; tried = text;
  fetch("/data/bpe.v1.bin").then(async (r) => tokenizer(new Uint8Array(await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())))
    .then((t) => { cut = t; stage.wake(); }).catch(() => {}).finally(() => { busy = false; });
}
/** What stands in a chip whose text cannot be seen. */
const unseen = (t: string) => (/^ +$/.test(t) ? (t.length > 1 ? `${t.length} spaces` : "space") : t === "\t" ? "tab" : /^[\p{White_Space}\p{Cf}\p{Cc}\ufe0e\ufe0f]+$/u.test(t) ? `U+${t.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}` : undefined);
interface Stood { x: number; y: number; line: number }
let known = { text: "", done: false, seen: [] as Seen[] };
function read(text: string): Seen[] {
  const tokens = cut?.(text) ?? (text === data.said.text ? said : null);
  if (known.text === text && known.done === !!tokens) return known.seen;
  const seen: Seen[] = [], bytes = new TextEncoder().encode(text.normalize("NFC")), show = new TextDecoder();
  if (tokens) for (let i = 0; i < tokens.length; i += 1) {
    const from = tokens[i].from, ids = [tokens[i].id];
    while ((bytes[tokens[i].to] & 0xc0) === 0x80) { i += 1; ids.push(tokens[i].id); }
    const t = show.decode(bytes.slice(from, tokens[i].to)), note = unseen(t);
    seen.push({ text: note ? "" : t.trim(), note, name: note ?? t.trim(), joined: seen.length > 0 && !t.startsWith(" "), ids, whole: tokens[i].of === 1 });
  } else for (const t of text.split(" ").filter(Boolean)) seen.push({ text: t, name: t, joined: false, ids: [], whole: true });
  known = { text, done: !!tokens, seen };
  return seen;
}
/** The lines the typed text is broken into, at the largest of the page's sizes that has room for them. A very long text has no numbers under it. */
let laid = { key: "", size: 0, note: 0, wide: 0, high: 0, lines: [] as Seen[][] };
function lay(seen: Seen[], s: Play) {
  const key = `${known.text}|${known.done}|${s.w}|${s.h}|${measure("owl", 1000)}`;
  if (laid.key === key) return laid;
  const wrap = (size: number, note: number) => {
    const out: Seen[][] = [[]], fits = (l: Seen[]) => linePlan(l, size, (i) => least(l[i], note, size)).w <= s.w;
    for (let i = 0; i < seen.length;) {
      let j = i + 1; while (seen[j]?.joined) j += 1;
      const word = seen.slice(i, j), last = out[out.length - 1];
      if (!last.length || fits([...last, ...word])) last.push(...word); else out.push(word);
      // A word that is wider than the line goes on in the next one.
      for (let l = out[out.length - 1]; !fits(l) && l.length > 1; l = out[out.length - 1]) { let n = l.length - 1; while (n > 1 && !fits(l.slice(0, n))) n -= 1; out[out.length - 1] = l.slice(0, n); out.push(l.slice(n)); }
      i = j;
    }
    return { size, note, lines: out, wide: Math.max(...out.map((x) => linePlan(x, size, (i) => least(x[i], note, size)).w)), high: out.length * lineHigh(size, note) - size * 0.34 };
  };
  const ways = [...new Set([s.text, s.word, s.big, s.small])].map((z) => [z, s.small]);
  for (const [z, note] of [...ways, [s.small, 0]]) { laid = { key, ...wrap(z, note) }; if (laid.high <= s.h && laid.wide <= s.w + 1) break; }
  return laid;
}
/** A chip is wide enough for the numbers under it, with room between them and the next, and a sign cut into several pieces for the sign to stand in one of them. */
const least = (p: Seen, note: number, size: number) => Math.max(p.ids.length > 1 ? p.ids.length * size * 1.35 : 0, note && p.ids.length ? p.ids.reduce((w, id) => Math.max(w, measure(String(id), note) + note * 0.5), 0) * p.ids.length + (p.ids.length - 1) * (seam(size) + 6) : 0) + (p.note && p.ids.length < 2 ? Math.max(0, measure(p.note, Math.min(size, note || size)) + size * 0.6 - (note ? measure(String(p.ids[0] ?? ""), note) : 0)) : 0);
const lineHigh = (size: number, note: number) => size * (TALL + 0.34) + note * 1.9;

/** The page's own text in one row or in two, in shares of its size. `chip`, `num` and `open`: how far each word has a chip, how far it is its number, and how far the rare one is cut. */
const SPACE = () => em("a b") - em("ab"), ROWS = [[[0, 1, 2, 3, 4]], [[0, 1, 2], [3, 4]]];
function planOf(rows: number[][], pad: number, chip: number[], num: number[], open: number) {
  const left = (i: number) => (i === 4 ? INNER * open : pad * chip[i]), right = (i: number) => (i === 3 ? INNER * open : pad * chip[i]), body = WORDS.map((w, i) => lerp(em(w, i < RARE ? 500 : 600), em(String(IDS[i]), 600), num[i]));
  const at = rows.map((row) => { let x = 0; return row.map((i, k) => { if (k) x += i === 4 ? 0.09 * open : lerp(SPACE(), GAP, Math.max(chip[i], chip[i - 1])); const w = left(i) + body[i] + right(i), r = { x, w, mid: x + left(i) + body[i] / 2 }; x += w; return r; }); });
  return { at, most: Math.max(...at.map((r) => r[r.length - 1].x + r[r.length - 1].w)) };
}
/** What changes its place and its colour is not to be seen half way. */
const swap = (u: number) => Math.max(1 - smooth(u / 0.42), smooth((u - 0.58) / 0.42));

const SECS = [0, 1.1, 1.5, 1.2];

export default {
  secs: SECS,
  controls: [{ kind: "text", id: "text", label: "Type something", value: data.said.text, max: 64, from: 3 }],
  draw(f, s) {
    SECS[2] = s.step < 2 ? 1 : 1.5; // from typing right back to the text no number is shown on the way
    const C = s.C, st = s.state, e3 = s.e(3), violet = C.ramp(0), lit = (on: number) => blend(C.wash2, violet, on), turned: Record<number, boolean> = (st.turned ??= {});
    if (s.p(2) === 1) st.turned = {};

    // The text. Its common words are plain at first and get chips of their own; the rare one is cut. A token turned over shows its number, and what was written on it stands above.
    const chip = WORDS.map((_, i) => (i < RARE ? flow(stagger(s.p(1), i / 2, 0.3)) : 1)), num = WORDS.map((_, i) => Math.max(flow(stagger(s.p(2), i / 4, 0.5)), smooth(s.to(`turn${i}`, turned[i] ? 1 : 0, 0.5)))), open = Math.max(smooth((s.t - 1.5) / 0.7), smooth(s.p(1) * 4));
    // One size for all steps: the largest at which the row of numbers, the widest, has room, in one row or in two.
    const all = WORDS.map(() => 1), room = (rows: number[][], z: number, pad: number) => planOf(rows, pad, all, all, 1).most * z <= s.w, rows = ROWS[room(ROWS[0], s.text, PAD) ? 0 : 1], pad = room(rows, s.text, PAD) ? PAD : 0.46, size = fitting([s.text, s.word, s.big], (z) => room(rows, z, pad)), note = s.small;
    const { at: plan, most } = planOf(rows, pad, chip, num, open), tall = rows.map((row) => size * lerp(rows.length < 2 ? TALL : 1.25, TALL, Math.max(...row.map((i) => chip[i])))), tag = rows.map((row) => note * 2 * Math.max(...row.map((i) => num[i]))), gap = size * 0.5, high = tall.reduce((a, b) => a + b, 0) + tag.reduce((a, b) => a + b, 0) + (rows.length - 1) * gap;
    const at = rows.flatMap((row, l) => {
      const y = (s.h - high) / 2 + tall.slice(0, l).reduce((a, b) => a + b, 0) + tag.slice(0, l + 1).reduce((a, b) => a + b, 0) + l * gap + tall[l] / 2, x0 = (s.w - most * size) / 2;
      return row.map((_, k) => { const q = plan[l][k]; return { x: x0 + (q.x + q.w / 2) * size, y, w: q.w * size, h: size * TALL, mid: x0 + q.mid * size }; });
    });
    if (e3 <= 0) chips(f, s, at.map((r, i): Bit => ({ r, c: lit(i < RARE ? num[i] : 1), first: i !== 4, last: i !== 3, part: `p${i}`, near: s.at(`p${i}`), a: chip[i], id: i === RARE ? "answer" : `w${i}` })), size);
    /** The word in its chip, or the number in it and the word above. */
    const written = (i: number, k: number, a = 1) => {
      const r = at[i];
      f.word(`w${i}`, WORDS[i], r.mid, r.y - (r.h / 2 + note * 1.05) * k, { size: lerp(size, note, k), weight: i < RARE || k > 0.5 ? 500 : 600, tone: k > 0.5 ? "ink2" : i < RARE ? "ink" : "paper", a: a * swap(k) });
      f.word(`n${i}`, String(IDS[i]), r.mid, r.y + (1 - k) * size * 0.4, { size, weight: 600, tone: "paper", a: a * smooth((k - 0.6) / 0.4) });
    };
    // On the way to the page about vectors a vector's numbers come out from under the last chip.
    const inside = (r: Rect) => { if (s.step > 1) for (let i = 2; i < 12; i += 1) f.cell(r.x, r.y, r.w, r.h, C.wash2, { a: 0, id: `v${i}` }); };
    if (e3 <= 0) inside(at[4]);
    if (e3 <= 0) at.forEach((r, i) => {
      const id = `p${i}`, word = WORDS[i];
      written(i, num[i]);
      const box = { id, x: r.x, y: r.y, w: r.w, h: r.h, round: size * 0.5, name: `“${word}”` };
      if (s.step === 2) f.part({ ...box, note: `Token ID ${big(IDS[i])}. The model looks up one embedding vector per ID.`, to: "vector" });
      else if (s.step === 0 && i < RARE) f.part({ ...box, note: s.touch ? undefined : "A common word. It is a single token.", press: () => s.go(1) });
      else if (s.step < 2) f.part({ ...box, note: s.touch ? undefined : `One token with ID ${big(IDS[i])}.`, press: () => { turned[i] = !turned[i]; } });
    });

    // What is typed, cut as the model cuts it. Its pieces are made of the text's.
    if (e3 <= 0) return;
    if (s.step === 3) load(String(st.text ?? ""));
    const text = String(st.text ?? ""), l = lay(read(text), s), seen = l.lines.flat(), z = s.to("size", l.size, 0.2), small = l.note, lead = clamp(s.to("lead", (s.w - l.wide) / 2, 0.3), 0, Math.max(0, s.w - l.wide)), high3 = l.lines.length * lineHigh(z, small) - z * 0.34;
    const had = (i: number) => (i < RARE ? num[i] : 1), same = text === data.said.text, n = seen.reduce((a, p) => a + Math.max(1, p.ids.length), 0), source = Array.from({ length: n }, (_, c) => Math.floor(((c + 0.5) * 5) / n));
    at.forEach((r, i) => { if (!source.includes(i)) piece(f, r, size, lit(had(i)), { left: i === 4 ? 0 : 1, right: i === 3 ? 0 : 1, a: chip[i] * (1 - smooth(e3 / 0.3)) }); });
    if (!same) at.forEach((_, i) => written(i, num[i], 1 - smooth(e3 / 0.25)));
    // A piece that comes to stand in another line goes there, and all lines move up for a new one; within a line the pieces are where they belong at once.
    const old: Stood[] = st.stood ?? [], stood: Stood[] = [], key = `${text}|${l.lines.length}`, fresh = st.key !== key, first = (s.h - high3) / 2 + (z * TALL) / 2, shift = fresh && old[0] ? old[0].y - first : 0;
    if (fresh) { st.key = key; s.set("typed", 0); }
    const typed = s.to("typed", 1, 0.9);
    let i = 0, c = 0; const bits: Bit[] = [];
    const back = /^\P{L}*[\u0590-\u08ff\ufb1d-\ufdfd\ufe70-\ufefc]/u.test(text); // Hebrew and Arabic run from the right
    l.lines.forEach((line, k) => { const row = linePlan(line, z, (j) => least(line[j], small, z)); row.at.forEach((seat, j) => {
      const q = back ? { ...seat, x: row.w - seat.x - seat.w, mid: row.w - seat.mid, first: seat.last, last: seat.first } : seat, p = line[j], id = `t${i}`, y0 = first + k * lineHigh(z, small), was = old[i], m = Math.max(1, p.ids.length), slit = seam(z), w = (q.w - (m - 1) * slit) / m;
      if (fresh) { if (was?.line !== k) s.set(`x${i}`, was ? was.x - q.x : 0); s.set(`y${i}`, was ? was.y - y0 : shift); }
      const x = q.x + s.to(`x${i}`, 0, 0.24), y = y0 + s.to(`y${i}`, 0, 0.24), late = p.note && i === seen.length - 1 ? smooth(typed * 2.2 - 1.2) : 1, come = smooth((e3 - 0.5) / 0.4) * late, on = p.ids.length && !p.whole ? 1 : 0;
      // The text of the page itself: a number shown in a chip goes to its place below, and the word comes back into the chip.
      const turn = flow(stagger(s.p(3), i / 4, 0.4)), shown = same ? clamp(num[i] - turn) : 0;
      let from = Infinity, to = -Infinity, mid = 0, wy = y;
      f.of(id, () => {
        for (let g = 0; g < m; g += 1, c += 1) {
          const o = at[source[c]], a = lead + x + g * (w + slit) + w / 2, r = { x: lerp(o.x, a, e3), y: lerp(o.y, y, e3), w: lerp(o.w, w, e3), h: lerp(o.h, z * TALL, e3) };
          from = Math.min(from, r.x - r.w / 2); to = Math.max(to, r.x + r.w / 2); mid = o.mid - o.x; wy = r.y - (r.h / 2 + note * 1.05) * shown;
          bits.push({ r, c: lit(lerp(same && i < RARE ? shown : had(source[c]), on, e3)), first: g === 0 && q.first, last: g === m - 1 && q.last, part: id, near: s.at(id), a: lerp(chip[source[c]], 1, e3) * late, id: same ? (i === RARE ? "answer" : `w${i}`) : undefined });
          const low = r.y + r.h / 2 + s.small * 1.1;
          if (same) f.word(`n${i}`, String(IDS[i]), r.x + mid * (1 - turn), lerp(r.y + (1 - num[i]) * size * 0.4, low, turn), { size: lerp(size, s.small, turn), weight: turn < 0.5 ? 600 : 500, tone: turn < 0.5 ? "paper" : "ink2", a: turn < 0.5 ? smooth((num[i] - 0.6) / 0.4) * swap(turn) : swap(turn) });
          else if (small && p.ids.length) f.word(`${id}#${g}`, String(p.ids[g]), r.x, low, { size: small, tone: "ink2", a: come });
        }
      });
      if (same) f.word(`w${i}`, p.text, (from + to) / 2 + lerp(mid, q.mid - q.x - q.w / 2, turn), wy, { size: lerp(lerp(size, z, e3), note, shown), weight: on && shown < 0.5 ? 600 : 500, tone: shown > 0.5 ? "ink2" : on ? "paper" : "ink", a: swap(shown) });
      else if (!p.note || m < 2) f.word(id, p.note ?? p.text, (from + to) / 2 + (p.note ? 0 : lerp(0, q.mid - q.x - q.w / 2, e3)), wy, { size: p.note ? Math.min(s.small, z) : z, weight: on ? 600 : 500, tone: on ? "paper" : p.note ? "ink2" : "ink", a: come });
      if (s.step === 3) f.part({ id, x: lead + x + q.w / 2, y, w: q.w, h: z * TALL, round: z * 0.4, name: `“${p.name}”`, note: p.ids.length ? `${p.ids.length > 1 ? `Cut into ${p.ids.length} pieces, the numbers ${p.ids.map(big).join(", ").replace(/, (?=[^ ]+$)/, " and ")}` : `Number ${big(p.ids[0])}`}. The model looks up one embedding vector ${p.ids.length > 1 ? "for each" : "for it"}.` : undefined, to: "vector" });
      stood[i] = { x, y, line: k }; i += 1;
    }); });
    chips(f, s, bits, lerp(size, z, e3));
    if (same) inside(bits[bits.length - 1].r);
    st.stood = stood;
  },
} satisfies Scene;
