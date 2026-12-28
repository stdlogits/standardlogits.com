import data from "../../data/layer15.json";
import { WORDS } from "../../data/sentence";
import { arcOf, chips, lineup, pct, strip, train } from "../../engine/kit";
import { clamp, lerp, smooth, stagger } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import embed from "../../data/embed.json";

const D = 15 / 23;

export default {
  secs: [0, 1.6, 1.8, 0.9],
  controls: [{ kind: "choice", id: "head", label: "Head", from: 3, value: "4", options: Array.from({ length: 8 }, (_, i) => ({ value: String(i), label: String(i) })) }],
  draw(f, s) {
    const C = s.C, wide = s.wide, fit = s.p(1), give = s.p(2), many = s.e(3), head = Number(s.state.head ?? 4), all = s.step === 3 || many > 0.5;
    const show = s.e(1) * (1 - many), quiet0 = s.e(2), size = s.word, fs = s.big, d = wide ? size * 1.1 : 26 * s.tall;
    // The row stands at the foot, and moves up when the keys and queries come in under it.
    const l = lineup(WORDS, wide, wide ? { size, x: 0, y: s.h - size - fs * 2 - 6 - show * d * 1.4, w: s.w, h: 0 } : { size: s.word, x: 0, y: 0, w: s.w, h: s.h });
    const last = l.at[7], free = all || s.step === 0, from = free ? (s.state.from ?? 7) : 7, room = l.row ? l.edge - 16 : s.w - l.edge - 64 * s.tall;
    const A = data.attn[all ? head : 4][from];
    const w = WORDS.map((_, j) => s.to(`w${j}`, j <= from ? A[j] : 0, 0.45)), x = s.to("from", from, 0.4), top = A.indexOf(Math.max(...A.slice(0, from + 1)));
    // How much it looks at each word: a stream as wide as its share. They run into the word that looks side by side, the one from furthest away outermost.
    const wides = w.map((k, j) => (j > from || k < 0.004 || (j === from && k < 0.05) ? 0 : Math.max(1.1, k * (wide ? size * 0.72 : 18 * s.tall)))), sum = wides.reduce((a, q) => a + q, 0), slot = (j: number) => sum / 2 - wides.slice(0, j).reduce((a, q) => a + q, 0) - wides[j] / 2;
    WORDS.forEach((_, j) => { if (!wides[j] || Math.abs(x - from) > 0.4) return; const k = w[j], own = j === from; f.curve(...arcOf(l, j, from, room, own ? 0 : l.row ? slot(j) : -slot(j)), C.ramp(D), { w: own ? 1.4 : wides[j], yarn: 11 + j, a: (0.45 + 0.55 * Math.sqrt(k)) * (l.row ? 1 : 1 - 0.6 * show * (1 - quiet0)), t0: s.still ? 0 : 1 - smooth(clamp(s.t / 0.9 - (from - j) * 0.05)) }); });
    chips(f, s, WORDS, l.at, { size: l.size, depth: () => D, lit: (i) => Math.max(s.to(`f${i}`, i === from ? 1 : 0, 0.3), i === 4 && !all ? 0.0 : 0), a: (i) => (i > from ? 0.35 : 1) });
    // How much of its look the word gets that it looks at most: under the row, or beside the column.
    { const r = l.at[top]; f.word(`p${top}`, pct(A[top]), l.row ? r.x : s.w, l.row ? r.y + r.h / 2 + fs * 1.05 : r.y, { size: fs, weight: 600, align: l.row ? 0 : 1, tone: "ink", a: smooth((s.t - 0.4) / 0.5) }); }
    // Key and query: the two halves of a diamond. The query goes along the words and fits into each key.
    // The better they fit, the closer they come. Then only the one that won is left, and gives its value.
    const quiet = s.e(2), value = embed.embed[4].slice(3, 8).map(Math.abs), top0 = Math.max(...value);
    if (show > 0.01 && quiet < 0.999) WORDS.forEach((_, j) => {
      const r = l.at[j], X = l.row ? r.x : l.edge + 34, Y = l.row ? r.y + r.h / 2 + fs * 2 + d * 0.8 : r.y, go = smooth(stagger(fit, (7 - j) / 7, 0.62)), k = data.attn[4][7][j], X0 = l.row ? last.x : X, Y0 = l.row ? Y : last.y, h = d / 2, a = smooth((show - 0.4) / 0.6) * (1 - quiet);
      const match = Math.sqrt(k) * smooth((go - 0.8) / 0.2), g = d * lerp(0.05, lerp(0.24, 0.035, smooth(Math.sqrt(k) * 1.1)), smooth((go - 0.6) / 0.4));
      f.of("key", () => f.cell(X, Y - h / 2 - g, d, h, C.lit(D, 0.25 + 0.75 * match), { tri: 1, a, r: d * 0.045 }));
      if (go > 0.001) f.of("query", () => f.cell(lerp(X0, X, go), lerp(Y0, Y, go) + h / 2 + g, d, h, C.lit(D, lerp(1, 0.25 + 0.75 * match, smooth((go - 0.8) / 0.2))), { tri: -1, a, r: d * 0.045 }));
    });
    // The value goes from the word to the one that looks.
    if (quiet > 0.002 && !all) {
      // Channels are squares, here as on every page.
      const long = wide ? last.w : 84 * s.tall, tall = long / value.length - 3, at = (r: typeof last) => (l.row ? { x: r.x, y: r.y + r.h / 2 + fs * 2 + d * 0.8 } : { x: l.edge + 10 + long / 2, y: r.y }), from = at(l.at[4]), to = at(last), there = smooth((give - 0.86) / 0.14), top = top0;
      f.of("value", () => { strip(f, s, value, from.x, from.y, long, tall, { depth: D, top, a: quiet, grow: quiet }); if (there > 0.01) strip(f, s, value.map((v) => v * 0.75), to.x, to.y, long, tall, { depth: D, top, a: there, grow: there }); });
    }
    if (give > 0.001 && give < 0.999) f.of("value", () => train(f, s, arcOf(l, 4, 7, room, l.row ? slot(4) : -slot(4)), lerp(-0.12, 1.12, give), value, { n: 5, size: l.size * 0.86, depth: D, top: top0, long: wide ? 0.05 : 0.06 }));
    if (!all) { const got = smooth((give - 0.72) / 0.12) * (1 - smooth((give - 0.86) / 0.14)); f.box(last.x, last.y, last.w * (1 + got * 0.22), last.h * (1 + got * 0.3), l.size * 0.62, C.ramp(D), got * 0.35); }
    if (free) WORDS.forEach((t, i) => { const r = l.at[i]; f.part({ id: `from${i}`, x: r.x, y: r.y, w: r.w, h: r.h, round: l.size * 0.5, name: `Attention from “${t.trim()}”`, press: () => { s.state.from = i; }, on: i === from }); });
    else f.part({ id: "day", x: l.at[4].x, y: l.at[4].y, w: l.at[4].w, h: l.at[4].h, round: l.size * 0.5, name: "“day” gets 75%", note: "Replacing this token with “night” changes the answer from “night” to “day”." });
  },
} satisfies Scene;
