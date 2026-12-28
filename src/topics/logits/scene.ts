import data from "./data.json";
import { WORDS as SAID } from "../../data/sentence";
import { blend } from "../../engine/colour";
import { pct, SLOT } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger, thousands } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { numberAt, seats, sheet } from "../language-model/text";
import { piece } from "../token/pieces";

const TEXT = [...SAID, " night"], NEXT = 8, TOP = data.top as [string, number, number][], REST = data.rest as number[], KNOWN = 248320;
const WORDS = TOP.filter((w) => w[2]), ALL = 4, OTHER = "something else";
/** Where the needle stops the first time. After that it stops anywhere, each place with the same chance. */
const FIRST = 0.7357;

/** Softmax over all 248,320 scores at temperature T: the 40 best one by one, the others as the sum that was measured for every tenth of T. */
function chances(T: number) {
  const at = (T - 0.2) * 10, i = clamp(Math.floor(at + 1e-6), 0, REST.length - 2), a = 0.2 + i / 10, best = TOP[0][1] / T;
  const others = lerp(REST[i] * a, REST[i + 1] * (a + 0.1), at - i) / T, sum = TOP.reduce((n, w) => n + Math.exp(w[1] / T - best), Math.exp(others - best));
  return (z: number) => Math.exp(z / T - best) / sum;
}
const share = (p: number) => (p < 0.0005 ? "<0.1%" : p > 0.995 ? "100%" : pct(p));

export default {
  secs: [0, 1.5, 0.9, 1.5],
  controls: [
    { kind: "slider", id: "heat", label: "Temperature", min: 0.2, max: 2, step: 0.1, value: 1.4, show: (v) => v.toFixed(1), from: 2, until: 2 },
    { kind: "button", id: "draw", label: "Sample a token", from: 3 },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, wide = s.wide, p1 = s.p(1), q = s.p(3) * lin(p1, 0.5, 1), cyan = C.ramp(0.9), dim = blend(C.paper, cyan, 0.42);
    const chance = chances(lerp(1, s.to("heat", Number(st.heat ?? 1.4), 0.25), s.e(2)));

    // The text with a place for the next word, and the list under it, as on the page about language models. In the end the list is a strip.
    const starts = wide ? [0] : [0, 5], seat = seats(TEXT, starts), slot = seat[NEXT], end = slot.chip + slot.w + 2 * SLOT.pad, em = Math.max(end, ...seat.slice(0, NEXT).map((t) => t.x + t.w)), n = starts.length;
    const P = sheet(s, em, [[n, ALL + 1], [n, ALL], [n, ALL - 1]], 0), { size, fs, line, rowH, pitch, inset, w: W, left } = P, rows = s.to("rows", P.rows - 1, 0.4), ex = flow(lin(q, 0.02, 0.55)), e3 = flow(lin(q, 0.2, 0.95));
    const barH = clamp(s.h * 0.2, 50, 130), over = clamp(barH * 0.09, 5, 9), room = size * 1.8 + over * 1.5, top = lerp((s.h - (n * line + P.gap + rows * pitch + rowH)) / 2, (s.h - (n * line + room + barH + over * 3)) / 2, e3);
    const lineAt = (i: number) => top + (seat[i].line + 0.5) * line, rowAt = (j: number) => top + n * line + P.gap + rowH / 2 + Math.min(j, rows) * pitch, barY = top + n * line + room + barH / 2, hitY = barY - barH / 2 - over * 1.5 - fs * 0.9, slotX = left + slot.chip * size;

    // Every word's chance, and all the others' together. End to end they are a strip.
    const p = WORDS.slice(0, ALL).map((w, j) => chance(w[1]) * clamp(rows - j)); p.push(Math.max(0, 1 - p.reduce((a, b) => a + b, 0)));
    const from = p.map((_, j) => p.slice(0, j).reduce((a, b) => a + b, 0));

    // One word is drawn: a needle runs over the strip, all the way to an end and back, and stops.
    if (q <= 0 || !st.marks) Object.assign(st, { since: undefined, old: "", a: 0, b: FIRST, marks: [], seen: st.draw }); // also when the page is come upon from behind, at its last step
    if (q >= 1) st.since ??= s.t;
    const since = s.still ? 9 : s.t - (st.since ?? s.t), { a, b, marks } = st as { a: number; b: number; marks: number[] }, fly = lin(since, 1.45, 2.05), here = smooth((q - 0.86) / 0.14);
    const right = a + b < 1, way = (right ? 2 - a - b : a + b) * (1 - (1 - lin(since, 0, 1.45)) ** 3), u = right ? (way < 1 - a ? a + way : 2 - a - way) : way < a ? a - way : way - a;
    if (here > 0 && fly < 1) s.moving = true;
    const drawn = ((): string => { let x = 0; for (const w of WORDS) { x += chance(w[1]); if (u < x) return w[0]; } return OTHER; })();
    if (q > 0 && st.draw !== st.seen) { if (fly > 0) marks.push(b); Object.assign(st, { seen: st.draw, old: fly > 0 ? drawn : "", a: u, b: Math.random(), since: s.t }); }

    // The rows. A bar is as long as the word's score, then as its chance.
    for (let j = ALL; j >= 0; j -= 1) f.of(`word${j}`, () => {
      const others = j === ALL, best = !j, y0 = rowAt(others ? rows : j), v = others ? flow(lin(p1, 0.4, 1)) : flow(stagger(p1, j / 3, 0.3)), grown = others ? 1 : flow(stagger(lin(s.t, 0.2, 1.3), j / 3, 0.35)), there = others ? smooth(v * 2.5) : clamp(rows - j);
      if (there <= 0) return;
      const long = lerp(others ? 0 : (WORDS[j][1] / WORDS[0][1]) * grown, p[j], v), full = long * W, near = s.at(`word${j}`), gone = 1 - smooth(q / 0.3);
      f.cell(left + W / 2, y0, W, rowH, blend(C.wash2, C.ink, near * 0.08), { r: fs * 0.5, a: there * gone, id: `row${j}` });
      const seam = full > 9 ? 2.5 : full > 3 ? 1 : 0.4, w = Math.max(full - (others ? 0 : seam * e3), lerp(3, 1, e3)), r = fs * 0.5, d = Math.max(0, r - w / 2), tall = lerp(rowH - 2 * (r - Math.sqrt(Math.max(0, r * r - d * d))), rowH, smooth(ex * 5)), x = left + from[j] * W * ex, y = lerp(y0, barY, e3);
      piece(f, { x: x + w / 2, y, w, h: lerp(tall, barH, e3) }, lerp(fs, clamp(barH * 0.3, 14, 40), e3), blend(best ? cyan : dim, C.ink, near * 0.1), { left: best ? 1 : 1 - e3, right: others ? 1 : 1 - e3, a: there * clamp(full), id: best ? "answer" : `fill${j}` });

      // What is written in a row. Where the end of the bar would run into it, it stands beside that end or goes along with it. Into the strip go only the two names that have room there.
      const name = others ? "all others" : WORDS[j][0], weight = best ? 600 : 500, said = share(p[j]), early = best && p1 < 0.3, a = there * (1 - smooth(q / 0.12)), nw = measure(name, 1, weight), z = fitting([fs, s.small], (k) => nw * k + 16 < p[j] * W), fits = nw * z + 16 < p[j] * W;
      const within = s.to(`in${j}`, early || full > inset * 1.5 + nw * fs ? 1 : 0, 0.2), beside = best || others ? lerp(Math.max(inset, full + fs * 0.45), inset, within) : inset, N = numberAt(P, long, said), ride = s.to(`ride${j}`, early || N.inside ? 1 : 0, 0.2);
      const into = smooth(q * 6);
      f.word(best ? "night" : `g${j}`, name, x + lerp(beside, Math.min(inset, (p[j] * W - nw * z) / 2), into), y + e3 * (barH / 2 - Math.min(fs, barH * 0.3)), { size: lerp(fs, z, into), weight, align: -1, tone: best && within > 0.5 ? "paper" : "ink", a: best || others ? there * (fits ? 1 : gone) : a });
      if (!others) f.word(`z${j}`, WORDS[j][1].toFixed(1), N.x(0), y0, { size: fs, align: 1, tone: best ? "paper" : "ink2", a: a * smooth(grown * 5 - 4) * (1 - smooth(v * 3)) });
      f.word(`p${j}`, said, N.x(ride), y0, { size: fs, align: 1, tone: ride > 0.5 ? (best ? "paper" : "ink") : "ink2", a: a * smooth(v * 3 - 2) });
    });
    f.word("rest", `and ${thousands(KNOWN - Math.round(rows))} more`, left + inset, rowAt(rows) - rowH / 2 + s.small, { size: s.small, align: -1, tone: "ink2", a: 1 - smooth(p1 * 4) });

    // The text.
    f.of("language-model", () => SAID.forEach((w, i) => {
      const x = left + (seat[i].x + seat[i].w / 2) * size, y = lineAt(i);
      f.cell(x, y, (seat[i].w + 1) * size, SLOT.tall * size, C.wash2, { r: size * SLOT.r, a: 0, id: `w${i}` }); // the chips the words are on other pages go into these
      f.word(`w${i}`, w.trim(), x, y, { size, weight: 500, tone: "ink" });
    }));
    f.cell(slotX + (slot.w / 2 + SLOT.pad) * size, lineAt(NEXT), (slot.w + 2 * SLOT.pad) * size, SLOT.tall * size, C.wash2, { r: size * SLOT.r, a: 1 - smooth(fly * 3) * here, id: "slot" });

    // Where the needle stopped before, the needle, and the drawn word on its way to its place in the text: aside under the text first, then up.
    // The needle comes from above and ends over the names, so that one sees what it hits.
    if (here > 0) {
      const thick = clamp(W * 0.008, 4, 6), nx = left + clamp(u * W, thick / 2, W - thick / 2);
      marks.slice(-60).forEach((m) => f.dot(left + clamp(m * W, 3, W - 3), barY + barH / 2 + over * 2.2, clamp(over * 0.7, 4, 6), C.ink, here * 0.7));
      for (const [c, d] of [[C.paper, 5], [C.ink, 0]] as const) f.cell(nx, barY - barH * 0.29 - over * 0.75, thick + d, barH * 0.42 + over * 1.5 + d, c, { r: (thick + d) / 2, a: here });
      const hw = measure(drawn, fs, 600) / 2, hx = clamp(nx, left + hw, left + W - hw);
      f.word("hit", drawn, hx, hitY, { size: fs, weight: 600, tone: "ink", a: smooth(lin(since, 1.25, 1.42)) * (1 - smooth(fly * 14)) * here });
      const write = (word: string, k: number, a: number) => {
        const z = fitting([size, fs, s.small], (k) => measure(word, k, 600) + 2 * SLOT.pad * size < s.w - slotX), w = measure(word, z, 600) + 2 * SLOT.pad * size, g = flow(k), known = word !== OTHER, x = lerp(hx, slotX + w / 2, smooth(k / 0.75)), y = lerp(hitY, lineAt(NEXT), smooth(lin(k, 0.4, 1))), m = lerp(fs / z, 1, g);
        f.of("next", () => f.box(x, y, w * m, SLOT.tall * size * m, size * SLOT.r * m, known ? cyan : dim, a)); f.word("next", word, x, y, { size: z * m, weight: 600, tone: known ? "paper" : "ink", a });
        if (s.step === 3 && k >= 1) f.part({ id: "next", x, y, w, h: SLOT.tall * size, round: size * SLOT.r, name: known ? `“${word}”` : "Something else", note: known ? "The sampled token is appended and the model runs again." : "One of the remaining tokens in the vocabulary.", to: "language-model" });
      };
      if (since < 0.25 && st.old) write(st.old, 1, 1 - smooth(since / 0.2));
      if (fly > 0) write(drawn, fly, smooth(fly / 0.15) * here);
    }

    // What answers.
    f.part({ id: "language-model", x: (left + slotX) / 2, y: top + (n * line) / 2, w: slotX - left, h: n * line, round: 14, name: "The input", note: "The model computes a logit for every possible next token.", to: "language-model" });
    for (let j = 0; j <= ALL; j += 1) {
      const others = j === ALL, name = others ? "All others" : `“${WORDS[j][0]}”`, rest = `The other ${thousands(KNOWN - Math.round(rows))} tokens have a combined probability of ${share(p[j])}.`, score = `a logit of ${WORDS[j][1].toFixed(1)} becomes a probability of ${share(p[j])}`, id = `word${j}`;
      if (others ? s.step === 0 : j >= Math.round(rows)) continue;
      if (s.step === 3) { if (p[j] * W > 28) f.part({ id, x: left + (from[j] + p[j] / 2) * W, y: barY, w: p[j] * W, h: barH, round: 8, name, note: others ? rest : `It is sampled with probability ${share(p[j])}, which is its share of the bar.`, to: others ? "token" : "language-model" }); }
      else f.part({ id, x: left + W / 2, y: rowAt(others ? rows : j), w: W, h: rowH, round: fs * 0.5, name, note: others ? rest : s.step === 2 ? `At this temperature ${score}.` : s.step ? `Normalized over all tokens ${score}.` : "The logit after the last layer. The logit lens computes it after every layer.", to: others ? "token" : s.step ? "language-model" : "logit-lens" });
    }
  },
} satisfies Scene;
