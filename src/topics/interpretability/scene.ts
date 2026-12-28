import { WORDS } from "../../data/sentence";
import { blend, type RGB } from "../../engine/colour";
import { held, label, pct, type Rect } from "../../engine/kit";
import { bump, clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";

// How likely Qwen3.5-2B finds “night” after “The … sleeps by day and hunts at”, and what it says after “The owl sleeps by night and hunts at”.
const WHO = [["owl", 0.97], ["teacher", 0.984], ["hawk", 0.972], ["rabbit", 0.988], ["thing", 0.982]] as const, WHEN = ["day", "night"], TURNED = 0.218;
const SAID = WORDS.map((t) => t.trim()), ALL = SAID.map((_, i) => i), OWL = 1, DAY = 4, LAST = 7;
/** The layer in which the last word looks at “day”. */
const LAYERS = 24, HOP = 15;
/** What stands between two of the things on a drum. */
const between = (at: number, of: (i: number) => number) => { const i = Math.floor(at), u = at - i; return u ? lerp(of(i), of(i + 1), u) : of(i); };
/** A piece of a string's way: along from the words to the answer, and across, for its four points in turn. */
type Piece = number[];
const mixed = (a: Piece, b: Piece, u: number) => a.map((v, i) => lerp(v, b[i], u));
/** The piece of a curve from t0 to t1. */
function cut(p: Piece, t0: number, t1: number): Piece {
  const at = (a: number, b: number, c: number) => [0, 1].map((k) => { const m = (i: number, t: number) => lerp(p[2 * i + k], p[2 * i + 2 + k], t), n = (i: number) => lerp(m(i, a), m(i + 1, a), b); return lerp(n(0), n(1), c); });
  return [...at(t0, t0, t0), ...at(t0, t0, t1), ...at(t0, t1, t1), ...at(t1, t1, t1)];
}

export default {
  secs: [0, 1.9, 2.2, 2.4],
  controls: [
    { kind: "choice", id: "who", label: "Who hunts", from: 1, until: 1, value: "teacher", options: WHO.slice(1).map(([value]) => ({ value, label: value })) },
    { kind: "choice", id: "when", label: "It sleeps by", from: 2, until: 2, value: "night", options: WHEN.map((value) => ({ value, label: value })) },
  ],
  draw(f, s) {
    const C = s.C, st = s.state, { w: W, wide } = s, H = s.h - (s.h < 290 ? 4 : 0), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), t = s.still ? 9 : s.t;
    if (st.who !== st.who0 || st.when !== st.when0) { if (st.who0) st.kicks = (st.kicks ?? 0) + 1; st.who0 = st.who; st.when0 = st.when; }
    const kick = clamp(1 - ((st.kicks ?? 0) - s.to("kick", st.kicks ?? 0, 0.8)));

    // Two words of the sentence stand on drums. An experiment turns one of them, and the answer follows.
    const who = s.to("who", WHO.findIndex(([w]) => w === st.who), 0.5) * flow(lin(p1, 0, 0.32)) * (1 - flow(lin(p2, 0, 0.26)));
    const turned = s.to("when", st.when === "night" ? 1 : 0, 0.5), when = turned * flow(lin(p2, 0.16, 0.44)) * (1 - flow(lin(p3, 0, 0.22)));
    const fall = s.to("fall", turned > 0.6 ? 1 : 0, 0.55) * flow(lin(p2, 0.66, 0.96)) * (1 - flow(lin(p3, 0.08, 0.3)));
    const out = smooth(lin(p1, 0.72, 0.98)), only = smooth(lin(p2, 0.3, 0.56)), open = flow(lin(p3, 0.12, 0.7)), told = flow(lin(p1, 0.4, 0.72)) * (1 - flow(lin(p3, 0.06, 0.34)));
    const long = (i: number) => (i === OWL ? between(who, (k) => measure(WHO[k][0], 1)) : i === DAY ? between(when, (k) => measure(WHEN[k], 1)) : measure(SAID[i], 1));

    // The sentence: a row over the picture, or a column on its left where the window stands upright. Its size and the room in its
    // chips are the same whoever is in it.
    const most = SAID.map((q, i) => measure(i === OWL ? "teacher" : i === DAY ? "night" : q, 1)), sum = most.reduce((a, b) => a + b, 0), PADS = [0.62, 0.52, 0.44, 0.36];
    const row = (q: number, pad: number) => (sum + 16 * pad + 7 * Math.min(0.42, pad)) * q <= W, z = wide ? fitting([s.word, s.big, s.small], (q) => row(q, 0.36)) : s.word, pad = wide ? (PADS.find((p) => row(z, p)) ?? 0.36) : 0.62, tall = z * Math.min(1.95, 1.27 + 1.55 * pad);
    const answer = { bare: measure("night", z, 600) + 1.32 * z, full: measure("night", z, 600) + measure("97%", z) + 2.3 * z }, aw = lerp(answer.bare, answer.full, told), ah = z * 1.95;
    const pitch = H / 8, ch = wide ? tall : Math.min(tall, pitch * 0.9), cw = (Math.max(...most) + 2 * pad) * z, fan = wide ? Math.min(z * 7.4, H - tall - ah) : 0, top = wide ? ((H - tall - ah - fan) / 2) * (1 - open) : 0, ws = ALL.map((i) => (long(i) + 2 * pad) * z), gap = z * Math.min(0.42, pad), all = ws.reduce((a, b) => a + b, 0) + 7 * gap;
    let from = (W - all) / 2;
    const at: Rect[] = ALL.map((i) => { const r = wide ? { x: from + ws[i] / 2, y: top + tall / 2, w: ws[i], h: tall } : { x: ws[i] / 2, y: (i + 0.5) * pitch, w: ws[i], h: ch }; from += ws[i] + gap; return r; });
    const across = (i: number) => (wide ? at[i].x : at[i].y);
    const last = clamp(across(LAST), wide ? aw / 2 : 0, wide ? W - aw / 2 : H), N: Rect = wide ? { x: lerp(W / 2, last, open), y: H - top - ah / 2, w: aw, h: ah } : { x: W - aw / 2, y: lerp(H / 2, last, open), w: aw, h: ah };

    // From the words (a0) to the answer (a1), and between them the layers, once the model is open.
    const a0 = wide ? top + tall : cw, a1 = wide ? N.y - ah / 2 : W - aw, mid = wide ? N.x : N.y, air = clamp(z * 0.5, 9, 20), each = (a1 - a0 - 2 * air) / LAYERS, layerAt = (l: number) => a0 + air + (l + 0.5) * each, end = layerAt(LAYERS - 1) + each * 0.36;
    const thin = clamp(z * 0.055, 1.7, 2.8), slot = Math.min(z * 0.3, ((wide ? aw : ah) - z * 1.05) / 7), depth = (a: number) => lin(a, a0, a1);
    const draw = ([a, b, c, d, e, g, h, i]: Piece, c0: RGB, c1: RGB, o: { w: number; a?: number; t1?: number; t0?: number }) => { if (wide) f.curve(b, a, d, c, g, e, i, h, c0, { ...o, to: c1 }); else f.curve(a, b, c, d, e, g, h, i, c0, { ...o, to: c1 }); };

    // Every layer grows out of the string of the word that was right.
    if (p3 > 0.1) f.under(() => f.of("model", () => {
      for (let l = 0; l < LAYERS; l += 1) {
        const u = flow(stagger(lin(p3, 0.22, 0.96), l / (LAYERS - 1), 0.45)), c0 = across(DAY), long = wide ? W : H, lo = c0 * (1 - u), hi = lerp(c0, long, u), thick = each * 0.96, c = C.lit(l / (LAYERS - 1), 0.8 + 0.2 * s.at("model"));
        if (u > 0) f.layer(wide ? (lo + hi) / 2 : layerAt(l) + thick / 2 - 1, wide ? layerAt(l) + thick / 2 - 1 : (lo + hi) / 2, wide ? hi - lo : thick, wide ? thick : hi - lo, c, { right: !wide, line: 1.6 + s.at("model"), a: Math.min(1, u * 4) });
      }
    }));

    // From every word a string to the answer. A word that turned out not to matter lets go of the light, and the one that did keeps it.
    // Inside, each goes its own way down through the layers; what “day” brings goes over to the last word on the way.
    [...ALL.filter((i) => i !== DAY), DAY].forEach((i) => {
      const day = i === DAY, hot = s.at(`word${i}`), on = day ? 1 : (i === OWL ? 1 - out : 1) * (1 - only), u = day ? 0 : open, sent = day ? flow(lin(p2, 0.34, 0.68)) : 0, w = thin * (day ? (sent < 1 ? 1 : 2.6) : lerp(1, 1.5 / thin, open)) * (1 + (day ? 0.15 : 0.6) * hot);
      const edge = (wide ? at[i].y + ch / 2 : at[i].x + at[i].w / 2) - 4, c0 = across(i), c1 = day ? mid + (i - 3.5) * slot * (1 - open) : lerp((wide ? W : H) / 2 + (i - 3.5) * slot, c0, open), stop = lerp(a1 + 4, day ? a1 + 4 : end, open), m = lerp((a0 + a1) / 2, layerAt(HOP), day ? open : 0), grey = blend(C.rest, C.ink3, 0.4 * u), c = (a: number) => blend(grey, C.ramp(depth(a)), on);
      const go = smooth(lin(t, 0.3 + 0.03 * i, 0.85 + 0.03 * i)), run = i === OWL && s.step === 1 ? Math.min(lin(p1, 0.26, 0.6), kick) : day && s.step === 2 && p2 === 1 ? kick : 1, S: Piece = [a0, c0, m, c0, m, c1, a1, c1];
      if (!day || p3 === 0) { draw([edge, c0, edge, c0, a0, c0, a0 + w / 2, c0], c(a0), c(a0), { w: Math.max(w, thin * 2.6 * clamp(sent * 12)), t1: clamp(go * 4) });
        const way: Piece = [a0 - w / 2, ...S.slice(1, 6), stop, c1], part = (t0: number, t1: number, w: number) => draw(way, c(a0), c(stop), { w, t0, t1 });
        part(0, clamp(go * 1.2 - 0.2), w);
        // What a changed word says runs down its string.
        if (sent > 0 && sent < 1) part(0, sent, thin * 2.6);
        if (run > 0 && run < 1) part(clamp(run * 1.26 - 0.26), clamp(run * 1.26), thin * (day ? 4.6 : 2.8));
        return;
      }
      // The bend of “day” draws together at its layer: down, over and down again, with round corners.
      const r = Math.min(Math.abs(c1 - c0) / 2, each * 3.2), d = Math.sign(c1 - c0) || 1, k = 0.45, y = layerAt(HOP), corners: Piece[] = [[y - r, c0, y - r * k, c0, y, c0 + d * r * (1 - k), y, c0 + d * r], [y, c0 + d * r, y, c0 + d * r, y, c1 - d * r, y, c1 - d * r], [y, c1 - d * r, y, c1 - d * r * (1 - k), y + r * k, c1, y + r, c1]], bend = [0, 1, 2].map((q) => mixed(cut(S, q / 3, (q + 1) / 3), corners[q], open)), h = w / 2;
      draw([edge, c0, edge, c0, bend[0][0], c0, bend[0][0] + h, c0], c(a0), c(bend[0][0]), { w });
      for (const q of bend) { const g = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1, e = Math.hypot(q[6] - q[4], q[7] - q[5]) || 1, G = Math.hypot(q[6] - q[0], q[7] - q[1]) || 1, ta = g > 1 ? [(q[2] - q[0]) / g, (q[3] - q[1]) / g] : [(q[6] - q[0]) / G, (q[7] - q[1]) / G], tb = e > 1 ? [(q[6] - q[4]) / e, (q[7] - q[5]) / e] : [(q[6] - q[0]) / G, (q[7] - q[1]) / G]; draw([q[0] - ta[0] * h, q[1] - ta[1] * h, q[2], q[3], q[4], q[5], q[6] + tb[0] * h, q[7] + tb[1] * h], c(q[0]), c(q[6]), { w }); }
      draw([bend[2][6] - h, c1, bend[2][6], c1, stop, c1, stop, c1], c(bend[2][6]), c(a1), { w });
    });

    // The words. What was put in by hand has an edge; the word that was right is lit.
    at.forEach((r, i) => {
      const drum = i === OWL ? who : i === DAY ? when : 0, hand = Math.min(1, drum), on = i === DAY ? open : 0, tone = on > 0.5 ? "paper" : "ink";
      held(f, s, r.x, r.y, r.w, r.h, { r: z * 0.5, id: `w${i}`, on: hand, c: blend(blend(C.wash2, C.rest, s.at(`word${i}`)), C.ramp(0), on) });
      if (i !== OWL && i !== DAY) { f.word(`w${i}`, SAID[i], r.x, r.y, { size: z, weight: 500, tone }); return; }
      for (let k = Math.floor(drum); k <= Math.ceil(drum); k += 1) f.word(k ? `w${i}-${k}` : `w${i}`, i === OWL ? WHO[k][0] : WHEN[k], r.x, r.y + (k - drum) * r.h * 0.62, { size: z, weight: 500, tone, a: smooth(1.2 - Math.abs(k - drum) * 2.2) });
    });

    // The answer, as strongly lit as it is likely.
    const come = s.still ? 1 : smooth(lin(t, 0.85, 1.2)), sure = lerp(1, TURNED, fall) * come, tone = sure > 0.5 ? "paper" : "ink", nudge = 1 + 0.05 * bump(lin(s.step === 1 ? Math.min(p1 < 1 ? lin(p1, 0.54, 0.8) : 1, lin(kick, 0.62, 1)) : 1, 0, 1)), left = N.x - N.w / 2 + z * 0.66, right = N.x + N.w / 2 - z * 0.66, roll = ah * 0.62;
    f.cell(N.x, N.y, N.w * nudge, N.h * nudge, blend(C.wash2, C.ramp(1), sure), { r: z * 0.5, id: "answer" });
    f.word("answer", "night", left, N.y - fall * roll, { size: z, weight: 600, align: -1, tone, a: smooth(1.2 - fall * 2.2) });
    if (fall > 0) f.word("answer-day", "day", left, N.y + (1 - fall) * roll, { size: z, weight: 600, align: -1, tone, a: smooth(1.2 - (1 - fall) * 2.2) });
    const shown = smooth(told * 2 - 1);
    for (let k = Math.floor(who); k <= Math.ceil(who); k += 1) f.word(`share${k}`, pct(WHO[k][1]), right, N.y + (k - who - fall) * roll, { size: z, align: 1, tone, a: shown * smooth(1.2 - (Math.abs(k - who) + fall) * 2.2) });
    if (fall > 0) f.word("share-day", pct(TURNED), right, N.y + (1 - fall) * roll, { size: z, align: 1, tone, a: shown * smooth(1.2 - (1 - fall) * 2.2) });

    // What answers.
    const turn = (id: string, of: readonly string[]) => { const next = of[(of.indexOf(st[id]) + 1) % of.length]; st[id] = next; s.dial(id, next); }, chip = (i: number) => ({ ...at[i], h: Math.max(at[i].h, 40), round: z * 0.5 });
    f.part({ id: "answer", ...N, h: Math.max(N.h, 40), round: z * 0.5, name: "The next token", note: s.step === 2 && fall > 0.5 ? "“night” drops from 97% to 7% and “day” is the top token." : s.step === 1 ? "The probability of “night” is the same as with “owl”." : "Probability of “night” in Qwen3.5-2B: 97%.", to: "logits" });
    if (s.step === 0) for (const [i, k] of [[OWL, 1], [DAY, 2]] as const) f.part({ id: `word${i}`, ...chip(i), name: `Was it “${SAID[i]}”?`, note: s.touch ? undefined : "Press to replace this word.", press: () => s.go(k) });
    if (s.step === 1) f.part({ id: `word${OWL}`, ...chip(OWL), name: `“${st.who}”`, note: s.touch ? undefined : "Press to replace this word.", press: () => turn("who", WHO.slice(1).map(([w]) => w)) });
    if (s.step === 2) f.part({ id: `word${DAY}`, ...chip(DAY), name: `“${st.when}”`, note: s.touch ? undefined : "Press to change it.", press: () => turn("when", WHEN) });
    if (p3 > 0.5) {
      const a = smooth(lin(p3, 0.78, 1)), m = (layerAt(0) + layerAt(LAYERS - 1)) / 2, span = each * LAYERS, size = fitting([s.big, s.small], (q) => measure("Transformer", q, 600) + q * 1.8 < (wide ? W : span));
      label(f, "model", "Transformer", wide ? air * 1.6 : m, wide ? layerAt(LAYERS - 3.5) : (across(1) + across(2)) / 2, s, { strong: true, size, align: wide ? -1 : 0, opens: true, glass: true, a });
      if (s.step === 3) f.part({ id: "model", x: wide ? W / 2 : m, y: wide ? m : H / 2, w: wide ? W : span, h: wide ? span : H, round: 12, name: "Transformer", note: "The vector of “day”. Attention in layer 15 moves it to the last token.", to: "transformer" });
    }
  },
} satisfies Scene;
