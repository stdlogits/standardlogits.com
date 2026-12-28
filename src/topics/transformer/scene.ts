import data from "../../data/layer15.json";
import { WORDS } from "../../data/sentence";
import { chips, gather, glass, label, stream, thread, type Rect } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { rowOf } from "../layer/neurons";
import { LAYERS, modelPlan, OPEN } from "./plan";

/** How “at” shares out its look in layer 15 (head 4). */
const LOOKS = data.attn[4][7];
const D = OPEN / (LAYERS - 1);

export default {
  sky: (step) => (["layers", "open", "loose"][step]),
  live: true,
  draw(f, s) {
    const C = s.C, p = modelPlan(s.w, s.h, s.wide), { word, u } = s.read, wide = p.wide, e2 = s.e(2), open = s.e(1) * (1 - e2), last = p.words[7], N = p.next, size = N.h / 1.95;
    const lit = (i: number) => (i === word ? smooth(u * 3) * (1 - open) : 0), done = s.still ? 1 : word === 7 ? smooth((u - 0.7) * 4) : 0;
    const mix = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) }), L = p.layers.map((r, l) => mix(r, p.apart[l], open)), A = mix(L[OPEN], p.attention, open), M = mix(L[OPEN], p.mlp, open);
    /** Where a layer begins, along the way the model runs; from along and across that way to the picture. */
    const begin = (r: Rect) => (wide ? r.x - r.w / 2 : r.y - r.h / 2), at = (a: number, c: number) => (wide ? { x: a, y: c } : { x: c, y: a }), row = (i: number) => (wide ? p.words[i].y : p.words[i].x), run = (a: number, b: number, c: number) => { const P = at(a, c), Q = at(b, c); return [P.x, P.y, Q.x, Q.y] as const; };
    const near = s.near.startsWith("layer") ? Number(s.near.slice(5)) : -1, fat = wide ? 2.2 : 1.6, more = (wide ? 13 : 9) * open;

    // The layers, hung across the lines. The one that is pointed at is stronger.
    f.under(() => L.forEach((r, l) => {
      const n = s.to(`n${l}`, near === l ? 1 : 0, 0.2), own = l === OPEN && open > 0.002, hang = (q: Rect, seen = 1) => seen > 0.004 && f.layer(q.x, q.y, q.w, q.h, C.lit(l / (LAYERS - 1), 0.75 + 0.25 * n), { right: wide, line: 1.6 + 1.6 * n, a: (0.55 + 0.45 * n) * (1 - 0.6 * e2) * seen, bow: Math.min((wide ? q.w : q.h) * 0.75, (wide ? q.h : q.w) * 0.045) });
      if (own) { const seen = 1 - smooth(open * 1.7); f.of("attention", () => hang(A, seen)); f.of("mlp", () => hang(M, seen)); } else f.of(`layer${l}`, () => hang(r));
    }));

    // Every word's line runs through all of them. The last one's goes on to the next word.
    const x0 = (r: Rect) => (wide ? r.x + r.w / 2 - 6 : r.y + r.h / 2 - 5), end = p.to, depth = (a: number) => clamp((a - p.from) / (p.to - p.from));
    const look = begin(A) + (wide ? 16 : 10) * open, into = lerp(look, begin(M), 0.8), foot = wide ? N.x - N.w / 2 + 6 : N.y - N.h / 2 + 6;
    const light = (i: number, a: number, b: number) => { const q = s.still || i !== word || u >= 1 ? -1 : (lerp(x0(last), foot, u * 1.1) - a) / (b - a); return q; };
    p.words.forEach((r, i) => {
      const on = lit(i), a = x0(r), own = { w: fat + 0.8 * on, a: 0.55 + 0.45 * on }, c = row(i), d = depth(look);
      if (i < 7) { thread(f, s, ...run(a, end, c), 0, 1, { ...own, into: 60 }, light(i, a, end)); return; }
      // In the open layer it takes in what it looks at, and is wider from there on.
      const wide1 = fat + 0.8 * on;
      if (more < 0.05) { thread(f, s, ...run(a, end, c), 0, 1, own, light(i, a, end)); }
      else {
        thread(f, s, ...run(a, look, c), 0, d, own, light(i, a, look));
        const P = at(into, c), all = gather(f, [...LOOKS.slice(0, 7).map((v, j) => ({ ...at(look, row(j)), w: v * more, c: C.ramp(D), o: { a: 0.9, yarn: 30 + j, silk: true, from: 14 } })), { ...at(look, c), w: wide1, c: C.ramp(D), o: { a: own.a } }], P.x, P.y, wide, { level: 0.55, past: 80 });
        thread(f, s, ...run(into - 1, end, c), depth(into), 1, { w: all, yarn: 7, from: 80 }, light(i, into, end));
      }
      const w = lerp(wide1 + 0.8 * done, fat + more, more > 0.05 ? 1 : 0), P = at(end - 1, c), Q = at(foot, wide ? N.y : clamp(c, N.x - N.w / 2 + size * 0.8, N.x + N.w / 2 - size * 0.8)), o = { w, a: own.a, yarn: 7, run: end - (more < 0.05 ? a : into), pulse: light(i, end, foot), lit: on };
      if (wide) f.string(P.x, P.y, Q.x, Q.y, C.ramp(1), o); else stream(f, P.x, P.y, Q.x, Q.y, C.ramp(1), o);
    });
    // The MLP has neurons for each word by itself: a few of them on every line, as strongly lit as they fire there.
    if (open > 0.01) {
      const deep = wide ? M.w : M.h, gap = Math.abs(row(1) - row(0)), n = wide ? 9 : 7, step = (deep * 0.8) / n, d = Math.min(step * 0.62, gap * 0.4);
      f.of("mlp", () => p.words.forEach((_, i) => rowOf(i, n).forEach((v, j) => { const go = smooth(clamp(open * 2.4 - 1 - 0.4 * (j / n))), P = at(begin(M) + (j + 0.5) * step, row(i)); if (go > 0.004) f.neuron(P.x, P.y, d * lerp(0.45, lerp(0.7, 1.15, v), go), C.lit(D, lerp(0.16, 1, v)), go); })));
    }
    chips(f, s, WORDS, p.words, { size: p.size, lit: (i) => Math.max(lit(i), open * (i === 7 ? 1 : i === 4 ? 0.7 : 0)), part: () => "token" });

    // The next word.
    const c = [lerp(C.wash2[0], C.ramp(1)[0], done), lerp(C.wash2[1], C.ramp(1)[1], done), lerp(C.wash2[2], C.ramp(1)[2], done)] as const;
    f.of("logits", () => f.cell(N.x, N.y, N.w, N.h, c, { r: size * 0.55, id: "answer" }));
    f.word("answer", "night", N.x - N.w / 2 + size * 0.66, N.y, { size, weight: 600, align: -1, tone: done > 0.5 ? "paper" : "ink" });
    f.word("share", "97%", N.x + N.w / 2 - size * 0.66, N.y, { size, align: 1, tone: done > 0.5 ? "paper" : "ink2" });

    // Names.
    const z = s.big, top = wide ? L[0].y - L[0].h / 2 - z * 0.85 : 0, shown = near >= 0 ? near : -1;
    if (wide) {
      label(f, "l-layers", shown >= 0 ? `Layer ${shown}` : "24 layers", s.to("lx", shown >= 0 ? begin(L[shown]) + L[shown].w / 2 : (p.from + p.to) / 2, 0.2), top, s, { size: z, strong: true, a: 1 - Math.max(smooth(open * 3), e2) });
      const come = smooth(open * 2 - 1); label(f, "l-att", "Attention", begin(A) - 2, top, s, { size: z, strong: true, opens: true, align: -1, a: come }); label(f, "l-mlp", "MLP", begin(M) - 2, top, s, { size: z, strong: true, opens: true, align: -1, a: come });
    } else {
      const under = (q: Rect) => begin(q) + s.small * 1.7;
      label(f, "l-att", "Attention", 2, under(A), s, { size: s.small, strong: true, opens: true, align: -1, a: open, glass: true }); label(f, "l-mlp", "MLP", 2, under(M), s, { size: s.small, strong: true, opens: true, align: -1, a: open, glass: true });
      label(f, "l-layers", "24 layers", 0, N.y, s, { size: s.small, align: -1, a: 1 - open });
    }

    // Under a glass the lights can be told apart. It follows the pointer over the layers, and stays where a finger has put it.
    const st = s.state;
    if (e2 > 0.002) {
      const q = p.layers[0], z1 = p.layers[LAYERS - 1], X0 = wide ? p.from : 0, X1 = wide ? z1.x + z1.w / 2 : s.w, Y0 = q.y - q.h / 2, Y1 = z1.y + z1.h / 2, P = s.pointer, R = clamp(Math.min(X1 - X0, Y1 - Y0) * 0.24, 58, 132), over = s.step === 2 && P.on && P.x > X0 && P.x < X1 && P.y > Y0 && P.y < Y1;
      if (over) { st.gx = (P.x - X0) / (X1 - X0); st.gy = (P.y - Y0) / (Y1 - Y0); }
      const X = s.to("gx", clamp(X0 + (st.gx ?? (wide ? 0.77 : 0.6)) * (X1 - X0), X0 + R * 0.7, X1 - R * 0.7), over ? 0.16 : 0.5), Y = s.to("gy", clamp(Y0 + (st.gy ?? 0.46) * (Y1 - Y0), Y0 + R * 0.7, Y1 - R * 0.7), over ? 0.16 : 0.5);
      const l = clamp(Math.floor((((wide ? X : Y) - p.from) / (p.to - p.from)) * LAYERS), 0, LAYERS - 1), r = R * lerp(0.5, 1, e2), up = Y + R + s.small * 2.2 > s.h;
      f.under(() => f.neuron(X, Y, 2 * r, C.paper, e2)); glass(f, s, "look", X, Y, r, { on: e2, a: e2 });
      label(f, "l-look", `Layer ${l}`, clamp(X, s.small * 3, s.w - s.small * 3), up ? Y - R - s.small * 1.25 : Y + R + s.small * 1.25, s, { a: e2, near: 1, glass: true });
    }

    // What can be pressed.
    const w0 = p.words[0], cw = Math.max(...p.words.map((r) => r.w));
    f.part({ id: "token", x: wide ? w0.x + w0.w / 2 - cw / 2 : s.w / 2, y: (w0.y + last.y) / 2, w: wide ? cw + 12 : s.w, h: wide ? last.y - w0.y + w0.h + 12 : w0.h + 10, round: 12, name: "Tokens", note: "The input text split into tokens.", to: "token" });
    f.part({ id: "logits", x: N.x, y: N.y, w: N.w, h: N.h, round: size * 0.55, name: "The next token", note: "The model assigns a probability to every token. “night” has the highest at 97%.", to: "logits" });
    if (s.step === 1) {
      f.part({ id: "attention", ...p.attention, name: "Attention", note: "Moves information from earlier tokens to this one.", to: "attention" });
      f.part({ id: "mlp", ...p.mlp, name: "MLP", note: "Processes each token separately with 6,144 neurons per layer.", to: "mlp" });
    } else if (s.step === 0 || !s.touch) p.layers.forEach((r, l) => f.part({ id: `layer${l}`, ...r, name: `Layer ${l}`, note: s.step ? undefined : "Each layer adds its output to every token’s vector. Colors run from violet (first layer) to cyan (last).", to: "layer" }));
  },
} satisfies Scene;
