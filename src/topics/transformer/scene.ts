import { WORDS } from "../../data/sentence";
import { chips, glass, label, stream, thread, type Rect } from "../../engine/kit";
import { clamp, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { half, inside, openLayer } from "../layer/open";
import { LAYERS, modelPlan, OPEN } from "./plan";

export default {
  sky: (step) => (["layers", "open", "loose"][step]),
  live: true,
  draw(f, s) {
    const C = s.C, p = modelPlan(s.w, s.h, s.wide), { word, u } = s.read, wide = p.wide, e2 = s.e(2), open = s.e(1) * (1 - e2), last = p.words[7], N = p.next, size = N.h / 1.95;
    // A word that has been read goes out slowly, and so does the answer when the reading begins again.
    const lights = WORDS.map((_, i) => s.to(`lit${i}`, i === word ? smooth(u * 3) * (1 - open) : 0, 0.3)), lit = (i: number) => lights[i], done = s.to("done", s.still ? 1 : word === 7 ? smooth((u - 0.7) * 4) : 0, 0.4);
    const mix = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) }), L = p.layers.map((r, l) => mix(r, p.apart[l], open)), A = mix(L[OPEN], p.attention, open), M = mix(L[OPEN], p.mlp, open);
    /** Where a layer begins, along the way the model runs; from along and across that way to the picture. */
    const begin = (r: Rect) => (wide ? r.x - r.w / 2 : r.y - r.h / 2), at = (a: number, c: number) => (wide ? { x: a, y: c } : { x: c, y: a }), row = (i: number) => (wide ? p.words[i].y : p.words[i].x), run = (a: number, b: number, c: number) => { const P = at(a, c), Q = at(b, c); return [P.x, P.y, Q.x, Q.y] as const; };
    const near = s.near.startsWith("layer") ? Number(s.near.slice(5)) : -1, fat = wide ? 2.2 : 1.6;

    // The layers, hung across the lines. The one that is pointed at is stronger.
    f.under(() => L.forEach((r, l) => {
      const n = s.to(`n${l}`, near === l ? 1 : 0, 0.2), own = l === OPEN && open > 0.002, hang = (q: Rect, seen = 1) => seen > 0.004 && f.layer(q.x, q.y, q.w, q.h, C.lit(l / (LAYERS - 1), 0.75 + 0.25 * n), { right: wide, line: 1.6 + 1.6 * n, a: (0.55 + 0.45 * n) * (1 - 0.6 * e2) * seen, bow: Math.min((wide ? q.w : q.h) * 0.75, (wide ? q.h : q.w) * 0.045) });
      if (own) { const seen = 1 - smooth(open * 1.7); f.of("attention", () => hang(A, seen)); f.of("mlp", () => hang(M, seen)); } else f.of(`layer${l}`, () => hang(r));
    }));

    // Every word's line runs through all of them. The last one's goes on to the next word, and is a little wider after each half of the open layer.
    const x0 = (r: Rect) => (wide ? r.x + r.w / 2 - 6 : r.y + r.h / 2 - 5), end = p.to, depth = (a: number) => clamp((a - p.from) / (p.to - p.from)), foot = wide ? N.x - N.w / 2 + 6 : N.y - N.h / 2 + 6, rows = p.words.map((_, i) => row(i));
    const I = inside(begin(p.attention), begin(p.mlp) + (wide ? p.mlp.w : p.mlp.h), rows, wide, wide ? { name: measure("Attention", s.big, 600, true) + s.big * 1.5 } : { gap: s.small * 2.1 }), go = s.still ? open : smooth(clamp((open - 0.42) / 0.5)), gains = [I.squares, I.discs, foot];
    /** How far a light has come that runs down the word's line, as a share of the way from a to b. */
    const light = (i: number, a: number, b: number) => (s.still || i !== word || u >= 1 ? -1 : (lerp(x0(last), foot, u * 1.1) - a) / (b - a));
    p.words.forEach((r, i) => {
      const on = lit(i), c = row(i), own = { w: fat + 0.8 * on, a: 0.55 + 0.45 * on };
      // “day” is what “at” reads: its line is stronger up to where the strand leaves it.
      if (i < 7) { if (i === 4 && open > 0.02) thread(f, s, ...run(x0(r), I.lead, c), 0, depth(I.lead), { w: fat + 0.6 * open, a: open }); thread(f, s, ...run(x0(r), end, c), 0, 1, { ...own, into: 60 }, light(i, x0(r), end)); return; }
      const w = fat + 0.8 * Math.max(on, done), a = Math.max(own.a, 0.8 * open, done), cuts = [x0(r), ...(open > 0.02 ? gains.slice(0, 2) : []), end];
      cuts.slice(1).forEach((to, k) => thread(f, s, ...run(cuts[k] - (k ? 1 : 0), to, c), depth(cuts[k]), depth(to), { w: w + k * (wide ? 1.4 : 0.8) * go, a, silk: false }, light(i, cuts[k], to)));
      const P = at(end - 1, c), Q = at(foot, wide ? N.y : clamp(c, N.x - N.w / 2 + size * 0.8, N.x + N.w / 2 - size * 0.8)), o = { w: w + (wide ? 2.8 : 1.6) * go, a, silk: false, pulse: light(i, end, foot), lit: on };
      if (wide) f.string(P.x, P.y, Q.x, Q.y, C.ramp(1), o); else stream(f, P.x, P.y, Q.x, Q.y, C.ramp(1), o);
    });
    // What is in the open layer: “at” takes in what it reads from the earlier words, and each word has its own row of the MLP's neurons.
    if (open > 0.01) openLayer(f, s, I, { come: clamp(open * 1.5 - 0.5), go, reads: (i) => (i === 7 ? 1 : 0), line: fat });
    chips(f, s, WORDS, p.words, { size: p.size, lit: (i) => Math.max(lit(i), open * (i === 7 || i === 4 ? 1 : 0)), part: () => "token" });

    // The next word.
    const c = [lerp(C.wash2[0], C.ramp(1)[0], done), lerp(C.wash2[1], C.ramp(1)[1], done), lerp(C.wash2[2], C.ramp(1)[2], done)] as const;
    f.of("logits", () => f.cell(N.x, N.y, N.w, N.h, c, { r: size * 0.55, id: "answer" }));
    f.word("answer", "night", N.x - N.w / 2 + size * 0.66, N.y, { size, weight: 600, align: -1, tone: done > 0.5 ? "paper" : "ink" });
    f.word("share", "97%", N.x + N.w / 2 - size * 0.66, N.y, { size, align: 1, tone: done > 0.5 ? "paper" : "ink2" });

    // Names.
    const z = s.big, top = wide ? L[0].y - L[0].h / 2 - z * 0.85 : 0, shown = near >= 0 ? near : -1;
    if (wide) {
      label(f, "l-layers", shown >= 0 ? `Layer ${shown}` : "24 layers", s.to("lx", shown >= 0 ? begin(L[shown]) + L[shown].w / 2 : (p.from + p.to) / 2, 0.2), top, s, { size: z, strong: true, a: 1 - smooth(s.e(1) * 3) });
const come = smooth(open * 2 - 1), over = I.rows[0] - I.pitch / 2 - z * 0.7; label(f, "l-att", "Attention", I.squares, over, s, { size: z, strong: true, opens: true, align: -1, a: come }); label(f, "l-mlp", "MLP", I.discs, over, s, { size: z, strong: true, opens: true, align: -1, a: come });
    } else {
      const up1 = (I.lead + I.squares) / 2, up2 = (I.squares + I.ov * I.step + I.discs) / 2;
      label(f, "l-att", "Attention", 2, up1, s, { size: s.small, strong: true, opens: true, align: -1, a: open, glass: true }); label(f, "l-mlp", "MLP", 2, up2, s, { size: s.small, strong: true, opens: true, align: -1, a: open, glass: true });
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
      const A1 = half(I, "ov"), M1 = half(I, "mlp"), from = I.lead, till = wide ? A1.x + A1.w / 2 : A1.y + A1.h / 2, deep = till - from;
      f.part({ id: "attention", ...A1, ...(wide ? { x: from + deep / 2, w: deep } : { y: from + deep / 2, h: deep }), round: 12, name: "Attention", note: "The squares are OV neurons of layer 15. At “at” one of its 8 heads takes 75% of its input from “day”.", to: "attention" });
      f.part({ id: "mlp", ...M1, round: 12, name: "MLP", note: "The discs are neurons of layer 15. Each reads only its own token. The layer has 6,144.", to: "mlp" });
    } else if (s.step === 0 || !s.touch) p.layers.forEach((r, l) => f.part({ id: `layer${l}`, ...r, name: `Layer ${l}`, note: s.step ? undefined : "Each layer adds its output to every token’s vector. Colors run from violet (first layer) to cyan (last).", to: "layer" }));
  },
} satisfies Scene;
