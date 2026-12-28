import type { Frame } from "../../engine/frame";
import { chance, enters, label, MARK, mark, pushed } from "../../engine/kit";
import { clamp, fitting, lerp, lin, smooth, stagger } from "../../engine/maths";
import { faces, measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { eyePlan } from "./plan";
import { ASK, IDEAS, STORY, STRENGTHS, WORDS } from "./story";

/** How far the words beside a picked one move away from it. */
const BESIDE = MARK.pad + MARK.room / 2;
/** A word or a mark of the text: its left edge, its line's middle. */
interface Put { text: string; x: number; y: number; w: number }
interface Set { at: Put[]; size: number; w: number; h: number }
const PIECES = /[^\s.,]+|[.,]/g;
/** Sets a text in as few lines as it reads well in, from its left edge or, with `mid`, each line around the middle of that room. */
const known = new Map<string, Set>();
function set(text: string, size: number, w: number, most: number, mid = 0): Set {
  const key = `${faces}|${text}|${size}|${w}|${most}|${mid}`, was = known.get(key); if (was) return was;
  const words = text.split(" "), cut = (room: number, s: number) => { const out: string[] = []; let line = ""; for (const t of words) { const more = line ? `${line} ${t}` : t; if (line && measure(more, s) > room) { out.push(line); line = t; } else line = more; } out.push(line); return out; };
  let s = size, lines = [text];
  if (measure(text, s) > w) { while (cut(w, s).length > most) s *= 0.96; const n = cut(w, s).length; let lo = w * 0.4, hi = w; for (let i = 0; i < 9; i += 1) { const m = (lo + hi) / 2; if (cut(m, s).length > n) lo = m; else hi = m; } lines = cut(hi, s); }
  const at: Put[] = [];
  lines.forEach((l, i) => { const x0 = mid ? mid - measure(l, s) / 2 : 0; for (const m of l.matchAll(PIECES)) { const wide = measure(m[0], s); at.push({ text: m[0], x: x0 + measure(l.slice(0, m.index + m[0].length), s) - wide, y: (i + 0.5) * s * 1.36, w: wide }); } });
  const r = { at, size: s, w: Math.max(...lines.map((l) => measure(l, s))), h: lines.length * s * 1.36 };
  known.set(key, r); if (known.size > 80) known.delete(known.keys().next().value!);
  return r;
}

/** All it may have to show, and how many lines a text takes. */
const LONGEST = [STORY, ...WORDS.flatMap((x) => x.or.map((o) => o[2])), ...Object.values(IDEAS).flatMap((i) => i.stories)];
const linesOf = (t: string, w: number, size: number) => Math.ceil(measure(t, 1) * size / (w * 0.9));

export default {
  sky: (step) => (step ? "aurora" : "eye"),
  secs: [0, 1.5, 1.4, 1.3],
  controls: [
    { kind: "choice", id: "idea", label: "Concept", from: 3, value: "owl", options: Object.entries(IDEAS).map(([value, { name }]) => ({ value, label: name })) },
    { kind: "slider", id: "much", label: "Strength", from: 3, min: 0, max: STRENGTHS.length - 1, step: 1, value: 3, show: (v) => String(STRENGTHS[v]) },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, { w, h, wide } = s, e1 = s.e(1), mind = s.p(2), steer = s.p(3), idea = IDEAS[st.idea as string] ?? IDEAS.owl, much = Number(st.much ?? 3), base = WORDS.length - 1;
    st.at ??= 2;
    // The story as it stands: the first one, the one that was picked, or the steered one.
    const fork = s.step === 1 ? (st.fork as { k: number; j: number } | undefined) : undefined; if (s.step !== 1) st.fork = undefined;
    const text = s.step === 3 && much ? idea.stories[much - 1] : fork ? WORDS[fork.k].or[fork.j][2] : STORY;
    if (st.text === undefined) st.text = st.old = text;
    if (st.text !== text && s.to("tale", 1, 0.2) > 0.3) { st.old = st.text; st.text = text; st.left = st.aside; st.glow = st.lits; st.swap = s.step === 1 && st.row !== undefined ? { k: st.at as number, up: fork && fork.k === st.at ? fork.j + 1 : 0, down: st.row } : undefined; s.set("tale", 0); }
    st.row = fork && fork.k === st.at ? fork.j + 1 : 0;
    const swap = st.swap as { k: number; up: number; down: number } | undefined, u = s.to("tale", 1, swap ? 1.05 : 0.85), most = wide ? 2 : 4, S = fitting([s.text, s.word, s.big], (q) => LONGEST.every((t) => linesOf(t, w - q * (wide ? 1.7 : 0.9), q) <= most) && (wide || h > q * 13));
    // Beside a word on a chip the others make room, so a line keeps some of its width for that.
    const lay = (t: string) => set(t, S, w - S * (wide ? 1.7 : 0.9), most, wide ? w / 2 - S * BESIDE : 0), now = lay(st.text), old = lay(st.old), first = set(STORY, s.big, w, 2), top = wide ? h * 0.15 : s.small * 2.1, X0 = (w - first.w) / 2, Y0 = (wide ? h * 0.86 : h * 0.79) - first.h / 2;
    const same = (() => { let i = 0; while (i < now.at.length && i < old.at.length && now.at[i].text === old.at[i].text) i += 1; return i; })(), block = s.to("block", now.h, 0.4);
    const seat = (t: Set, i: number) => { const p = t.at[i], q = first.at[i], k = t === now && st.text === STORY && q ? e1 : 1; return { x: lerp((q?.x ?? 0) + X0, p.x, k), y: lerp((q?.y ?? 0) + Y0, top + p.y, k), size: lerp(first.size, t.size, k), w: lerp(q?.w ?? p.w, p.w, k) }; };
    const at = Math.min(st.at as number, base), hot = e1 * (1 - smooth(steer / 0.3)), rest = s.still ? 1 : s.to("rest", s.step ? 1 : 0, 0.22), told = (i: number) => Math.max(rest, smooth(clamp((s.t - 1.5 - i * 0.17) / 0.3)));
    // The question, over the answer.
    const ask = s.small, aw = measure(ASK, ask), ax = lerp(w / 2, wide ? w / 2 : aw / 2, e1), ay = lerp(wide ? h * 0.69 : h * 0.62, wide ? h * 0.06 : s.small * 0.9, e1), asked = s.still ? 1 : smooth((s.t - 0.5) / 0.5);
    f.box(ax, ay, aw + ask * 1.5, ask * 1.95, ask * 0.5, C.wash2, asked * (1 - e1)); f.word("ask", ASK, ax, ay, { size: ask, weight: 500, tone: e1 > 0.5 ? "ink3" : "ink", a: asked });
    const lits = now.at.map((p, i) => Math.max(s.to(`hot${i}`, i === at && (st.text === STORY || !!fork) ? 1 : 0, 0.28) * hot, steer > 0 && much && idea.tell.includes(p.text.toLowerCase()) ? smooth((steer - 0.4) / 0.4) : 0));
    const aside = now.at.map((p, i) => { let x = 0; for (let j = 0; j <= i; j += 1) if (now.at[j].y === p.y) x += (lits[j] + (j < i ? lits[j] : 0)) * now.size * BESIDE; return x; }), stood = (i: number): number => st.left?.[i] ?? 0; st.aside = aside; st.lits = lits;
    const word = WORDS[at], cw = wide ? clamp(w * 0.46, 380, 760) : w - 6, under = top + block + (wide ? h * 0.075 : 16), room = h - under, cs = fitting([s.big, s.small], (q) => room / (word.or.length + 1) > q * 2.1), pitch = Math.min(cs * (wide ? 2.5 : 2.9), room / (word.or.length + 1)), tale = lay(STORY), mine = tale.at[at];
    const left = wide ? (w - cw) / 2 : 0, rows = [{ word: word.word, p: word.p }, ...word.or.map(([t, p]) => ({ word: t, p }))], before = Math.max(...rows.map((r) => measure(r.word, cs, 600))) + cs * 1.5, gap = cs * 0.2 + 4, rowY = (i: number) => under + pitch * (i + 0.5);
    /** Where a word of a story stands in the list: the picked word in its row. What follows it has no place there. */
    const listed = (i: number, k: number, row: number): { x: number; y: number; there: boolean } => ({ x: left + cs * 0.72, y: rowY(row), there: i === k });
    // The words. What a new story shares with the last one stays and moves over. A picked word comes up out of the list and
    // the one before it goes back down to its row; the rest of the old story goes, and the new rest comes.
    const by = same - 1, pull = !swap && same && old.at[by].y === now.at[by].y ? (now.at[by].x + aside[by] - old.at[by].x - stood(by)) * smooth(u / 0.55) : 0;
    if (same < old.at.length && u < 0.75) old.at.forEach((p, i) => {
      if (i < same) return;
      const l = swap ? listed(i, swap.k, swap.down) : undefined, k = l?.there ? smooth(clamp((u - Math.min(0.12, (i - same) * 0.02)) / 0.6)) : 0, a = l?.there ? 1 - smooth((k - 0.55) / 0.45) : 1 - smooth(u / 0.32), x0 = p.x + stood(i) + (same && p.y === old.at[by].y ? pull : 0), x = l ? lerp(x0, l.x, k) : x0, y = l ? lerp(top + p.y, l.y, k) : top + p.y - 8 * smooth(u / 0.32), size = lerp(old.size, l ? cs : old.size, k), box = (st.glow?.[i] ?? 0) * (1 - smooth(u / 0.3)), wo = p.w * (size / old.size);
      if (a <= 0.004) return;
      if (box > 0.01) mark(f, x, y, wo, size, C.ramp(1), box);
      f.word(`o${i}`, p.text, x, y, { size, weight: 500, align: -1, tone: box > 0.5 ? "paper" : "ink", a });
    });
    now.at.forEach((p, i) => {
      const q = seat(now, i), stay = i < same, l = swap && !stay && u < 1 ? listed(i, swap.k, swap.up) : undefined, up = l?.there, from = stay && u < 1 ? { ...seat(old, i), x: seat(old, i).x + stood(i) } : up ? { x: l!.x, y: l!.y, size: cs, w: measure(p.text, cs) } : q, k = stay ? smooth(u / 0.55) : up ? smooth(clamp((u - 0.1 - Math.min(0.22, (i - same) * 0.035)) / 0.66)) : 1, come = stay ? 1 : up ? smooth(k / 0.3) : smooth((u - 0.4 - Math.min(0.24, (i - same) * 0.035)) / 0.34), x = lerp(from.x, q.x + aside[i], k), y = lerp(from.y, q.y, k) + (up ? 0 : 10 * (1 - come)), size = lerp(from.size, q.size, k), wide1 = lerp(from.w, q.w, k), a = come * told(i);
      const near = s.at(`say${i}`), c = C.ramp(1), lit = lits[i] * (up ? smooth((k - 0.74) / 0.26) : 1) * a, pad = size * MARK.pad;
      if (near > 0.01 && lit < 0.99) mark(f, x, y, wide1, size, C.wash2, near * a);
      if (lit > 0.01) mark(f, x, y, wide1, size, c, lit, lerp(0.7, 1, lit));
      f.word(`n${i}`, p.text, x, y, { size, weight: 500, align: -1, tone: lit > 0.5 ? "paper" : "ink", a });
      const open = s.step === 0 ? i <= base && told(base) > 0.9 : s.step === 1 ? i <= Math.min(base, fork ? fork.k : base) : s.step === 2 && !!WORDS[i]?.layers;
      if (open && st.text === text) f.part({ id: `say${i}`, x: q.x + aside[i] + q.w / 2, y: q.y, w: Math.max(q.w + pad * 2, 30), h: Math.max(q.size * MARK.tall, 40), round: q.size * MARK.r, name: `Select “${p.text}”`, press: () => { st.at = i; if (s.step === 0) s.go(1); }, on: s.step > 0 && i === at });
    });
    if (s.step === 0) { const E = eyePlan(w, h, wide); f.part({ id: "eye", x: E.x, y: E.y, w: E.d, h: E.d * 0.56, round: E.d * 0.16, name: "Open Drowse", note: "No installation. The model runs in your browser.", href: "https://drowse.ai" }); }
    if (e1 < 0.2) return;
    if (st.shown === undefined) st.shown = at;
    if (st.shown !== at && s.to("list", 1, 0.2) > 0.9) { st.shown = at; s.set("list", 0); }
    const list = s.to("list", 1, 0.7), chosen = fork && fork.k === at ? fork.j + 1 : 0;
    // What else it might have said here.
    const maybe = lin(s.p(1), 0.45, 1) * (1 - lin(mind, 0, 0.38));
    if (maybe > 0.004) rows.forEach((r, i) => {
      const go = smooth(stagger(maybe * list, i / rows.length, 0.6)), y = rowY(i) + 14 * (1 - go), id = `or${i}`, near = s.at(id);
      chance(f, s, id, r.word, r.p, left, y, cw, { size: cs, depth: 1, a: go, show: go, from: before, on: s.to(`on${i}`, i === chosen ? 1 : 0, 0.3) });
      if (s.step === 1) f.part({ id, x: left + cw / 2, y, w: cw, h: Math.max(pitch - 4, 36), round: cs * 0.5, name: `Say “${r.word}” instead`, press: () => { st.fork = i ? { k: at, j: i - 1 } : undefined; }, on: i === chosen });
    });
    // What the layers had in mind: it rises to the word.
    const seen = word.layers ?? [], up = smooth((mind - 0.35) / 0.65) * (1 - smooth(steer / 0.3)), m = seen.length;
    if (up > 0.004 && m) {
      const step = Math.min(wide ? 76 : 58 * s.tall, (room - 4) / m), ts = fitting([s.big, s.small], (q) => step > q * 2.05), own = mine.x + mine.w / 2 + tale.size * BESIDE, mid = s.to("mid", clamp(own, w * (wide ? 0.05 : 0.26), w * (wide ? 0.92 : 0.7)), 0.45), bottom = mine.y < tale.at[base].y ? top + tale.h + 3 : top + mine.y + tale.size * 0.65;
      seen.forEach(([l, t], i) => {
        const back = m - 1 - i, go = smooth(stagger(up * list, i / (m + 1), 0.45)), y = under + step * (back + 0.42), c = C.ramp((l - 1) / 23), tw = measure(t, ts) + ts * 1.24, th = ts * 1.7, end = i === m - 1 ? bottom : y - step + th / 2, t1 = smooth(stagger(up * list, (i + 0.7) / (m + 1), 0.35));
        if (go <= 0.004) return;
        const tx = i === m - 1 ? own : mid, y0 = y - th / 2; f.curve(mid, y0, mid, lerp(y0, end, 0.55), tx, lerp(y0, end, 0.45), tx, end, c, { w: 2.6, a: 0.85 * go, t1 });
        f.box(mid, y, tw * lerp(0.7, 1, go), th * lerp(0.7, 1, go), ts * 0.5, c, go); f.word(`t${i}`, t, mid, y, { size: ts, weight: 500, tone: "paper", a: go });
        if (!i || i === m - 1) label(f, `l${i}`, `layer ${l}`, mid + tw / 2 + 14, y, s, { align: -1, a: go });
      });
    }
    // The push goes in at one layer and stays in what comes after it.
    const push = smooth((steer - 0.25) / 0.75);
    if (push > 0.004) {
      // Where there is little room the model alone shows it: the idea's name stands right under them, on its button.
      const k = s.to("much", much / (STRENGTHS.length - 1), 0.35), low = room < 92, ts = s.big, sw = w, sh = low ? clamp(room * 0.7, 18, 44) : wide ? clamp(h * 0.22, 26, 130) : Math.min(room * 0.3, 84), sx = sw / 2, sy = under + (low ? 0 : Math.max(0, wide ? h * 0.1 - 40 : room * 0.24 - 20)) + sh / 2, foot = sy + sh / 2 + 8, long = Math.min(wide ? h * 0.2 : room * 0.28, h - foot - ts * 1.9 - 2);
      const box = { x: sx, y: sy, w: sw, h: sh }, tail = low ? h - 2 : foot + long; pushed(f, s, box, { at: 12, much: k * 0.8, go: smooth(clamp(push * 1.5 - 0.5)), tail, a: push });
      if (k > 0.01 && !low) f.word("push", idea.name.toLowerCase(), enters(box, 12, k * 0.8, tail), tail + ts * 0.85, { size: ts, weight: 600, tone: "ink", a: push });
    }
  },
} satisfies Scene;
