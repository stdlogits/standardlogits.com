import data from "./data.json";
import { WORDS } from "../../data/sentence";
import { blend } from "../../engine/colour";
import { MARK, pct, SLOT } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { filling, numberAt, seats, sheet } from "./text";

// The text Qwen3.5-2B writes when it always takes its best word, as far as it was measured. REST words are there when step 2 comes to a stop.
const TEXT = [...WORDS, " night", ".", " The", " owl", " is", " a", " bird", ".", " The", " owl", " is", " a", " mammal", "."], GIVEN = 8, REST = 11, FALSE = 20, ALL = 22;
/** Where a new line begins, in a wide room and in a narrow one. The last two lines are what the last step is about. */
const WIDE = [0, 10, 16], TALL = [0, 5, 10, 16];
const AFTER = data.after as unknown as Record<string, [string, number][]>, SIGN: Record<string, string> = { ".": "full stop", ",": "comma", ";": "semicolon", "?": "question mark" };
/** Of the way from one word to the next, the share in which the chosen word goes over to the text. The rest is the next guess. */
const GO = 0.64;
const SECS = [0, 1.4, 3.4, 3];

export default {
  secs: SECS,
  controls: [{ kind: "button", id: "more", label: "Next token", from: 2, until: 2 }],
  draw(f, s) {
    const C = s.C, st = s.state, cyan = C.ramp(0.9);
    // Written at reading pace, and gone through quickly on the way back.
    SECS[2] = s.step < 2 ? 1.7 : 3.4; SECS[3] = s.step < 3 ? 1.7 : 3;
    if ((st.more ?? 0) !== (st.seen ?? 0)) { st.seen = st.more; st.at = (st.at ?? REST) < ALL ? (st.at ?? REST) + 1 : GIVEN + 1; }

    // The list is there from step 1 on, and closes when the text is written on. X is how many words the text has; the share after the point is how far the next one has come.
    const p3 = s.p(3), late = s.to("late", s.step < 3 ? 0.38 : 0.26, 0.3), out = lin(p3, 0, late), shut = flow(out), there = s.p(1) * (1 - out), open = flow(there), X = clamp(lerp(lerp(GIVEN, s.to("at", st.at ?? REST, 0.9), s.p(2) ** s.to("slow", s.step < 2 ? 1.8 : 1, 0.3) * lin(s.p(1), 0.5, 1)), ALL, lin(p3, 0.77 * late, 1)), GIVEN, ALL);
    const n = Math.min(ALL - 1, Math.floor(X + 1e-6)), u = clamp(X - n), go = flow(clamp(u / GO)), over = clamp((u - GO) / (1 - GO)), next = flow(over), typed = smooth((out - 0.85) / 0.15);
    // On the way back only the first word goes down into the list again. The others leave the text where they stand, and what the lists between them say is left out.
    const quiet = s.to("quiet", s.step < 2 && X > GIVEN + 1 ? 1 : 0, 0.22), mute = s.to("mute", s.step < 2 && X > GIVEN + GO * 0.8 ? 1 : 0, 0.22);
    // Written without the list, the words come one by one. On the way back several go at a time, and those that step 2 has stay.
    const soft = s.to("soft", s.step < 3 ? 2.6 : 1, 0.3), keep = s.to("keep", s.step === 2 ? 1 : 0, 0.3), bare = (i: number) => Math.max(smooth((X - i) / soft), i < (st.at ?? REST) ? keep : 0), written = (i: number) => lerp(1, bare(i), typed);

    // By itself the text stands in the middle. With the list it stands over it; the list goes down for a new line, or, where there is no room, the first line leaves at the top.
    const starts = s.wide ? WIDE : TALL, base = starts.length - 2, seat = seats(TEXT, starts), chip = (i: number) => seat[i].w + 2 * SLOT.pad, end = (i: number) => seat[i].chip + chip(i);
    const em = Math.max(end(GIVEN), ...seat.slice(0, GIVEN).map((q) => q.x + q.w)), em3 = end(FALSE) + MARK.sign + measure(".", 1), early = s.step < 2, note = s.small * 2;
    const later = sheet(s, em, [[base + 1, 4], [base + 1, 3], [base, 3], [base, 2]], 0), P = early ? sheet(s, em, [[base, 4], [base, 3], [base, 2]], note) : later, { size, fs, line, rowH, pitch, inset, w: W } = P, most = s.to("lines", later.lines, 0.4), rows = s.to("rows", P.rows, 0.4);
    const rise = (a: number) => smooth((X - a + 0.55) / 0.55), need = base + rise(starts[base]) + rise(starts[base + 1]), shown = Math.min(need, most), noted = 1 - smooth(s.p(2) * 3);
    const top = (s.h - (shown * line + P.gap + rows * pitch - (pitch - rowH) + note * noted)) / 2, y1 = top - (need - shown) * line, y0 = lerp(s.h / 2 - lerp(base / 2, base + 1, shut) * line, y1, open);
    const left = lerp((s.w - lerp(em, em3, shut) * size) / 2, P.left, open), lineAt = (i: number) => y0 + (seat[i].line + 0.5) * line, rowAt = (j: number) => top + y0 - y1 + shown * line + P.gap + rowH / 2 + j * pitch;
    const shows = (i: number) => lerp(seat[i].line < base ? 1 - shut : 1, smooth((lineAt(i) - top + size * 0.2) / (size * 0.9)), open);
    // While it is new a word is a chip; then it goes into the text. The false one is marked at the end: only an edge, for what is wrong.
    const wrong = Math.min(smooth((X - FALSE - 0.4) / 0.6), smooth(p3 * 4)), isNew = (i: number) => (i === n ? (1 - smooth(over * 1.1)) * (1 - smooth((out - 0.6) / 0.4)) : 0);
    const x = (i: number) => left + size * (lerp(seat[i].x, seat[i].chip + SLOT.pad, i === FALSE ? Math.max(isNew(i), wrong) : isNew(i)) + (i === FALSE + 1 ? wrong * (end(FALSE) + MARK.sign - seat[i].x) : 0) + seat[i].w / 2);
    // The last line begins as the text on the page about tokens does.
    const id = (i: number) => (i < GIVEN ? `w${i}` : out === 1 && i >= 16 && i < 19 ? `w${i - 16}` : `t${i}`);

    // The place of the next word.
    const place = (i: number, a: number, key?: string) => { if (a > 0 && i < ALL) f.cell(left + size * (seat[i].chip + chip(i) / 2), lineAt(i), chip(i) * size, SLOT.tall * size, C.wash2, { r: size * SLOT.r, a: a * shows(i), id: key }); };
    place(n, open * (1 - smooth((go - 0.5) / 0.4)), "slot"); place(n + 1, open * smooth(next * 1.5 - 0.5));

    // The list: the best guesses, each chip as full as its chance. The best comes first, and the others from under it. The page about logits has the same rows.
    const old = AFTER[n], fresh = AFTER[Math.min(ALL, n + 1)], land = 0.8, come = (j: number) => flow(lin(there, land - 0.3 + j * 0.05, Math.min(1, land + 0.08 + j * 0.03))), at = (j: number) => lerp(rowAt(0), rowAt(j), come(j)), told = (j: number) => smooth(lin(there, 0.7 + j * 0.03, 1)) * (1 - mute), off = 1 - smooth(go * 4), born = smooth(next * 2.4 - 1.4);
    // The words of a list stand clear of its short fillings.
    const start = (list: [string, number][]) => P.left + Math.max(inset, ...list.slice(0, 4).map((g) => (g[1] < 0.15 ? g[1] * W + fs * 0.28 : 0)));
    const number = (j: number, p: number, y: number, a: number) => { const q = numberAt(P, p, pct(p)); f.word(`p${j}`, pct(p), q.x(), y, { size: fs, align: 1, tone: q.inside ? "paper" : "ink2", a }); };
    const say = (list: [string, number][], j: number, a: number) => {
      const [word, p] = list[j], sign = SIGN[word], lit = p > 0.65, tone = lit ? "paper" : "ink", x0 = start(list);
      f.word(`g${j}`, word, x0, at(j), { size: fs, weight: lit || sign ? 600 : 500, align: -1, tone, a });
      if (sign) f.word(`s${j}`, sign, x0 + fs * 0.7, at(j), { size: fs, weight: lit ? 600 : 500, align: -1, tone, a });
      number(j, p, at(j), a);
    };
    for (let j = 3; j >= 0 && there > 0; j -= 1) f.of(`guess${j}`, () => {
      const o = old[j], e = fresh[j], a = smooth(come(j) * 1.8) * clamp(rows - j), y = at(j);
      if (a <= 0) return;
      f.cell(P.left + W / 2, y, W, rowH, blend(C.wash2, C.ink, s.at(`guess${j}`) * 0.08), { r: fs * 0.5, a: a * lerp(o ? 1 : 0, e ? 1 : 0, next), id: `row${j}` });
      const p = j ? lerp(o?.[1] ?? 0, e?.[1] ?? 0, next) : lerp((e?.[1] ?? 0) * next, lerp(o?.[1] ?? 0, e?.[1] ?? 0, u), quiet);
      if (p > 0) filling(f, s, p, P.left, y, W, rowH, fs * 0.5, { c: cyan, lit: (p - 0.55) / 0.2, a, id: `fill${j}` });
      if (o && j) say(old, j, told(j) * off * a);
      if (e && next > 0.5) say(fresh, j, told(j) * born * a);
    });
    f.word("rest", `and ${thousands(248320 - P.rows)} more`, P.left + inset, at(P.rows - 1) + rowH / 2 + s.small * 1.25, { size: s.small, align: -1, tone: "ink2", a: told(P.rows - 1) * noted });

    // The text.
    f.of("token", () => {
      for (let i = 0; i < n; i += 1) {
        // The chips the words are on other pages go into these.
        if (i < GIVEN) f.cell(x(i), lineAt(i), (seat[i].w + 1) * size, SLOT.tall * size, C.wash2, { r: size * SLOT.r, a: 0, id: `w${i}` });
        const a = written(i); f.word(id(i), TEXT[i].trim(), x(i), lineAt(i) + (1 - a) * size * 0.2, { size, weight: 500, tone: "ink", a: a * shows(i) });
      }
    });
    if (wrong > 0) { const k = lerp(0.8, 1, wrong); f.of(`said${FALSE}`, () => f.cell(x(FALSE), lineAt(FALSE), chip(FALSE) * size * k, SLOT.tall * size * k, blend(C.hand, C.ink, s.at(`said${FALSE}`) * 0.12), { r: size * SLOT.r, a: wrong })); f.cell(x(FALSE), lineAt(FALSE), chip(FALSE) * size, SLOT.tall * size, cyan, { r: size * SLOT.r, a: 0, id: "answer" }); } // the full one is for the way to other pages

    // The word that comes next. It is the first row of the list; its bar draws in under its place and goes up there, so that it never crosses the text. Or it is simply written.
    // One that becomes the next while the list closes comes in from as much of it as there was.
    if (st.n !== undefined && st.n !== n) s.set("fresh", n > st.n ? told(0) : 1); st.n = n;
    const born1 = s.to("fresh", 1, 0.25), way = lerp(1 - lin(there, 0.06, land) * (1 - clamp(u / GO)), 1, quiet), away = flow(way), k = isNew(n) * (1 - quiet), p = old[0][1], word = TEXT[n].trim(), sign = SIGN[word], lit = Math.max(smooth((p - 0.55) / 0.2), smooth(away * 5));
    const side = flow(lin(way, 0, 0.72)), lift = flow(lin(way, 0.28, 1)), x0 = lerp(P.left, left + seat[n].chip * size, side), x1 = lerp(P.left + Math.max(3, p * W), left + end(n) * size, side), z = lerp(fs, size, lift), cy = lerp(rowAt(0), lineAt(n), lift), ch = lerp(rowH, SLOT.tall * size, lift), r = lerp(fs * 0.5, size * SLOT.r, lift);
    const here = (s.step === 2 && n > (st.at ?? REST) && p3 > 0 ? bare(n) : lerp(lerp(born1, written(n), typed), smooth(lin(u, 0.2, 0.9)), quiet)) * shows(n), inked = k > 0.5 && lit > 0.5, weight = inked || (sign && k > 0.5) ? 600 : 500;
    f.of("guess", () => f.cell((x0 + x1) / 2, cy, x1 - x0, ch, blend(blend(C.paper, cyan, lerp(0.42, 1, lit)), C.ink, Math.max(s.at("guess"), away < 0.5 ? s.at("guess0") : 0) * 0.12), { r, a: here * k, id: n === GIVEN ? "answer" : undefined }));
    const x2 = x0 + lerp(start(old) - P.left, SLOT.pad * size, side);
    f.word(n === GIVEN ? "night" : id(n), word, lerp(x2 + measure(word, z, weight) / 2, x(n), smooth((away - 0.9) / 0.1)), cy + (1 - here) * size * 0.2, { size: z, weight, tone: inked ? "paper" : "ink", a: here });
    if (there > 0 && u < GO) {
      const a = smooth(lin(there, 0.7, 1)) * (1 - smooth(go * 5)) * (1 - mute);
      if (sign) f.word("s0", sign, x2 + fs * 0.7, rowAt(0), { size: fs, weight: p > 0.65 ? 600 : 500, align: -1, tone: p > 0.65 ? "paper" : "ink", a });
      number(0, p, rowAt(0), a);
    }

    // What answers.
    if (s.step < 3) {
      const a = lineAt(seat.findIndex((_, i) => shows(i) > 0.5)) - line / 2, b = lineAt(n) + line / 2;
      f.part({ id: "token", x: left + (em * size) / 2, y: (a + b) / 2, w: em * size, h: b - a, round: 14, name: "The input", note: "The model reads this text as a sequence of tokens.", to: "token" });
    } else for (let i = starts[base]; i < Math.min(ALL, Math.floor(X)); i += 1) if (!SIGN[TEXT[i].trim()]) f.part({ id: `said${i}`, x: x(i), y: lineAt(i), w: seat[i].w * size + 10, h: SLOT.tall * size, round: size * SLOT.r, name: `“${TEXT[i].trim()}”`, note: s.touch ? undefined : `It had probability ${pct(AFTER[i][0][1])}. Press to see the alternatives.`, press: () => { st.at = i; s.go(2); } });
    if (s.step === 0) f.part({ id: "guess", x: (x0 + x1) / 2, y: cy, w: x1 - x0, h: ch, round: r, name: "Its prediction", note: s.touch ? undefined : "Probability 97% in Qwen3.5-2B.", press: () => s.go(1) });
    if (s.step === 1 || s.step === 2) (next < 0.5 ? old : fresh).slice(0, P.rows).forEach(([g, q], j) => f.part({ id: `guess${j}`, x: P.left + W / 2, y: rowAt(j), w: W, h: rowH, round: fs * 0.5, name: `“${g}”`, note: `Probability of being the next token: ${pct(q)}.`, to: "logits" }));
  },
} satisfies Scene;
