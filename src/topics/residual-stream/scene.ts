import { blend } from "../../engine/colour";
import { label, pct } from "../../engine/kit";
import { bump, clamp, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { StringLook } from "../../engine/frame";
import type { Scene } from "../../engine/play";
import data from "./data.json";

// Qwen3.5-2B at “at”. `norm`: how long the line's vector is after each layer; `push`: how far what a layer adds moves the
// score of “night” against the next best words; `read`: the logit lens.
const N = 24, FOUND = 15, BEST = 18, LEN = data.norm, READ = data.read as [string, number][], PUSH = data.push.map((q) => (Math.abs(q) < 0.25 ? 0 : q)), ADDED = PUSH.reduce((a, q) => a + Math.max(0, q), 0), TAKEN = PUSH.reduce((a, q) => a + Math.max(0, -q), 0);
const SECS = [0, 2.6, 1.6, 1.5];

export default {
  secs: SECS,
  draw(f, s) {
    // The ways back are short, and who goes on early need not wait.
    [2.6, 1.6, 1.5].forEach((t, i) => { SECS[i + 1] = s.step === i + 1 ? t : [1.3, 0.9, 1][i]; });
    const C = s.C, { w, h, wide } = s, p1 = s.p(1), push = s.e(2), lens = s.e(3);
    const size = s.word, ch = size * 1.95, aw = measure("at", size, 600) + size * 1.24, nw = measure("night", size, 600) + size * 1.24;
    // Along the line (u) and beside it (v, toward the layers): to the right and up, or down and to the left. c is where the line lies: at first so that
    // what the layers do has its room over it, and in the middle once the lens is there.
    const thin = wide ? 6 : 4.5, fat = wide ? 14 : 11, W = LEN.map((n) => lerp(wide ? 3 : 2.5, fat, n / LEN[N - 1])), high = wide ? h : w, by = wide ? f.oy : f.ox, snap = (v: number) => Math.round(v + by) - by, over = high * (wide ? 0.6 : 0.56), below = high * (wide ? 0.2 : 0.2);
    const c = lerp(snap(wide ? h * 0.72 : w * 0.7), snap(wide ? h * 0.5 : w * 0.62), lens), place = (u: number, v: number) => (wide ? { x: u, y: c - v } : { x: c - v, y: u });
    const R = measure("night", s.text, 600), x0 = wide ? aw : ch, x1 = wide ? w - nw : h - ch, a0 = x0 + lerp(size * 1.2, R * 0.9, lens), a1 = x1 - lerp(size * 1.4, R, lens), step = (a1 - a0) / N, U = (l: number) => a0 + (l + 0.5) * step;

    // One layer, large. Then it is the first of 24: it goes along the line and leaves one at every place.
    const narrow = flow(clamp(p1 / 0.38)), front = (N - 1) * flow(clamp((p1 - 0.24) / 0.76)), mid = (wide ? w : h) / 2, reach0 = wide ? clamp(w * 0.2, 130, 330) : h * 0.24, gone = smooth(lens * 1.5);
    // What it reads runs up into it, and what it adds comes down into the line: once by itself, and whenever it is pointed at.
    const once = s.still ? 1 : lin(s.t, 1, 2.6), run = s.to("run", s.step === 0 && s.near === "layer" ? 1 : 0, 1.1), goes = once < 1 ? once : run, light = once < 1 ? bump(once) : s.near === "layer" ? 1 : 0;
    // The line's two edges. What is added lies on its upper one, and what is taken away leaves at the lower one: so nothing crosses anything. First it is as wide as its vector is long, then by as much as the layers push.
    const unit = Math.min(ch * 0.74, high * 0.11) / ADDED, base = TAKEN * unit + 1, share = 1.9;
    const taken = (u: number) => PUSH.reduce((a, q, l) => (q < 0 ? a - q * unit * smooth(clamp((u - U(l)) / (step * share))) : a), 0), pushed = push * (1 - lens), shift = (u: number) => -((ADDED + TAKEN) * unit * smooth((u - U(FOUND - 1)) / (x1 - U(FOUND - 1))) * pushed) / 2;
    const plain = (u: number) => {
      const k = Math.min((u - U(0)) / step, front + 1), l = Math.max(0, Math.min(N - 1, Math.floor(k))), now = lerp(l ? W[l - 1] : W[0] - 0.4, W[l], clamp(k - l));
      return lerp(thin * (1 + (0.5 * smooth((once - 0.7) / 0.3) + 0.5) * smooth((u - mid - reach0 * 0.45) / (reach0 * 0.5))), now, narrow);
    };
    const top = (u: number) => lerp(plain(u) / 2, base / 2, pushed) + shift(u), foot = (u: number) => lerp(-plain(u) / 2, -base / 2 + taken(u), pushed) + shift(u);
    const tone = (u: number, on = 1) => C.lit((u - x0) / (x1 - x0), on);

    // The layers, hung across the line, and what each does with it: it takes in the line and adds to it.
    const l0 = lerp(mid, U(0), narrow), some = s.to("some", s.step > 0 && s.step < 3 && s.near.startsWith("layer") ? 1 : 0, 0.25);
    for (let l = 0; l < N && l < front + 1; l += 1) {
      const k = Math.min(l, front), u = U(k) + (l0 - U(0)) * Math.max(0, 1 - k), q = PUSH[l], d = k / (N - 1), big = l ? 0 : 1 - narrow, hot = s.at(l || narrow > 0.5 ? `layer${l}` : "layer"), on = l ? 1 : smooth((narrow - 0.35) / 0.5), D0 = lerp(0.5, d, on), who = l || p1 > 0 ? `layer${l}` : "layer";
      const long = (over + below) * lerp(1, wide ? 0.86 : 0.8, on * (1 - big)), deep = lerp(step * 0.94, reach0 * 0.62, big), P = place(u + deep / 2 - 1, (over - below) / 2), a = (1 - gone) * lerp(1, 0.5 + 0.5 * hot, some);
      f.under(() => f.of(who, () => f.layer(P.x, P.y, wide ? deep : long, wide ? long : deep, C.ramp(D0), { right: wide, line: lerp(1.8, 3, big) + hot, a, id: `layer${l}` })));
      if (gone > 0.98) continue;
      const reach = lerp(step * 0.5, reach0, big), v = lerp(lerp(Math.min(high * 0.2, step * 1.5), high * (wide ? 0.26 : 0.3), push), over * 0.52, big), sw = lerp(clamp(step * 0.1, 1.2, 2.4), thin, big) * (1 + 0.5 * hot * (1 - big)), take = (1 - smooth(push * 2.2)) * (1 - gone);
      // On its way up it leaves the line's upper edge, goes level through the layer, and comes down again beside the line.
      const arch = (ua: number, va: number, ub: number, vb: number, o: StringLook, ca = tone(ua), cb = tone(ub)) => { const m = (ua + ub) / 2, A = place(ua, va), A1 = place(m, va), B1 = place(m, vb), B = place(ub, vb); f.curve(A.x, A.y, A1.x, A1.y, B1.x, B1.y, B.x, B.y, ca, { to: cb, ...o }); };
      if (take > 0.004) arch(u - reach, plain(u - reach) / 2 - sw / 2, u, v, { w: sw, a: take, pulse: l ? -1 : goes * 2 > 1 ? -1 : goes * 2, lit: l ? 0 : light * big, silk: big > 0.02 ? undefined : false });
      const w1 = lerp(sw, Math.abs(q) * unit, push), ub = lerp(u + reach, U(l) + step * share, push);
      const lies = PUSH.slice(0, l).reduce((x, y) => x + Math.max(0, y), 0) * unit + base / 2, there = q > 0 || push < 0.02 ? 1 : 1 - smooth(push * 2.2), own = { yarn: 40 + l, a: there * (1 - gone), silk: w1 > 3 ? true : big > 0.02 ? undefined : false };
      if (w1 > 0.3 && there > 0) {
        const end = lerp(plain(ub) / 2 - sw / 2, lies + w1 / 2, push) + shift(ub); arch(u, v, ub, end, { ...own, w: w1, pulse: l || goes * 2 < 1 ? -1 : goes * 2 - 1, lit: l ? 0 : light * big });
        // From there on it runs beside the others to the end.
        if (q > 0 && push > 0.02) arch(ub - 0.5, end, x1 + 8, lies + w1 / 2 + shift(x1), { ...own, w: w1, run: Math.hypot(ub - u, v - end), a: own.a * smooth(push * 2) }, tone(ub), C.ramp(1));
      }
      if (q < 0 && push > 0.5) { const wn = -q * unit, v0 = -base / 2 + PUSH.slice(0, l).reduce((x, y) => x + Math.max(0, -y), 0) * unit + wn / 2 + shift(U(l)); arch(U(l) - 2, v0, U(l) + step * share, v0 - below * 0.8, { w: wn, t1: smooth(push * 2 - 1), a: 1 - gone, yarn: 40 + l, silk: true, into: 40 }); }
    }

    // Where the pointer or a finger wants the lens. This comes first: with motion turned off there is only the one picture.
    const nearest = () => clamp(Math.round(((wide ? s.pointer.x : s.pointer.y) - U(0)) / step - 0.5), 0, N - 1);
    if (lens > 0.001) {
      if (s.near.startsWith("read") && !s.touch) s.state.layer = Number(s.near.slice(4));
      // A finger that goes along the line takes the lens with it. For the page it is no swipe, and no scrolling.
      if (s.step === 3) {
        const pads = document.querySelectorAll<HTMLElement>('[data-part^="read"]'), { x, y, down, on } = s.pointer, u = wide ? x : y;
        if (pads[0] && pads[0].style.touchAction !== "none") pads.forEach((e) => { e.style.touchAction = "none"; });
        if (!s.touch || !on) s.state.held = 0;
        else if (down && Math.abs((wide ? y : x) - c) < R * 1.2 && u > U(0) - step && u < U(N - 1) + 2 * step) { s.state.held = 1; dispatchEvent(new PointerEvent("pointercancel", { clientX: x + f.ox, clientY: y + f.oy, pointerType: "touch" })); }
        if (s.state.held) s.state.layer = nearest();
      }
    }

    // The lens stands where the line is read; what lies under it is left out.
    const at = s.state.layer ?? FOUND, pos = lerp(N + 0.6, s.to("lens", at, 0.28), lens), eye = U(0) + (pos + 0.5) * step, r = lens > 0.001 ? R * smooth(lens * 2.6) : -1;
    const piece = (a: number, b: number) => {
      if (b - a < 0.1) return;
      const mida = (top(a) + foot(a)) / 2, midb = (top(b) + foot(b)) / 2, on = (u: number) => (u < U(FOUND) - 1 ? lerp(1, 0.4, lens) : 1), P = place(a, mida), Q = place(b + 0.5, midb), k = (b - a) / 3, P1 = place(a + k, lerp(mida, midb, 1 / 3)), Q1 = place(b - k, lerp(mida, midb, 2 / 3));
      f.curve(P.x, P.y, P1.x, P1.y, Q1.x, Q1.y, Q.x, Q.y, tone(a, on(a)), { to: tone(b, on(b)), w: top(a) - foot(a), w1: top(b) - foot(b), silk: true, yarn: 3, run: a - x0 });
    };
    const cut = (i: number) => (i < 0 ? x0 - 6 : i > 2 * N ? x1 + 8 : U(0) + (i * step) / 2);
    for (let i = -1; i <= 2 * N; i += 1) { const a = cut(i), b = cut(i + 1); if (r < 0) piece(a, b); else { piece(a, Math.min(b, eye - r + 2)); piece(Math.max(a, eye + r - 2), b); } }

    // The words at its two ends.
    const A = wide ? { x: aw / 2, y: c } : { x: c, y: ch / 2 }, B = wide ? { x: w - nw / 2, y: c } : { x: clamp(c, nw / 2, w - nw / 2), y: h - ch / 2 };
    f.cell(A.x, A.y, aw, ch, C.ramp(0), { r: size * 0.5, id: "w7" }); f.word("w7", "at", A.x, A.y, { size, weight: 600, tone: "paper" });
    f.of("logits", () => f.cell(B.x, B.y, nw, ch, C.ramp(1), { r: size * 0.5, id: "answer" })); f.word("answer", "night", B.x, B.y, { size, weight: 600, tone: "paper" });

    // Names: of the one layer, and of the one that adds the most.
    const P0 = place(l0, over), best = place(U(BEST), over), told = (1 - smooth(lens * 3)) * smooth((push - 0.6) / 0.4) * s.to("told", s.step === 2 ? 1 : 0, 0.18);
    label(f, "layer", "Layer", wide ? P0.x + 4 : 1, wide ? P0.y - s.big * 0.95 : P0.y - s.big * 1.1, s, { strong: true, align: wide ? 0 : -1, a: 1 - smooth(p1 / 0.12) });
    label(f, "best", `Layer ${BEST}`, wide ? best.x : 1, wide ? best.y - s.big * 0.4 : best.y - s.big * 0.8, s, { strong: true, align: wide ? 0 : -1, a: told });

    // The lens, and what it reads after the layer it stands at.
    if (r > 0) {
      const i = Math.round(clamp(pos, 0, N - 1)), P = place(eye, 0), [word, chance] = READ[i], hot = s.at("lens"), show = smooth((lens - 0.3) * 3), name = wide ? { x: P.x, y: P.y + R + s.small * 1.35, align: 0 as const } : { x: P.x - R - 14, y: P.y + s.small * 0.95, align: 1 as const };
      f.of("lens", () => { f.dot(P.x, P.y, 2 * r, C.paper); f.ring(P.x, P.y, 2 * r, C.ink, 1, 2.5); });
      f.word("read", word, P.x, P.y, { size: s.text, weight: 600, tone: "ink", a: show });
      label(f, "which", `Layer ${i}`, wide ? P.x : name.x, wide ? P.y - R - s.big * 0.9 : P.y - s.big * 0.62, s, { strong: true, align: name.align, a: show }); label(f, "lens", "Logit lens", name.x, name.y, s, { align: name.align, a: show, opens: true, near: hot });
      if (s.step === 3) {
        for (let l = 0; l < N; l += 1) { const Q = place(U(0) + (l + 0.5) * step, 0); f.part({ id: `read${l}`, x: Q.x, y: Q.y, w: wide ? step : 2 * R, h: wide ? 2 * R : step, round: 6, name: `Decode the stream after layer ${l}`, press: () => { s.state.layer = s.touch ? nearest() : l; }, on: at === l }); }
        const tw = measure("Logit lens", s.small) + s.small * 2.4; f.part({ id: "lens", x: wide ? P.x : name.x - tw / 2 + s.small * 0.6, y: name.y, w: tw, h: wide ? s.small * 2.2 : 40, name: "Logit lens", note: `Logit lens: this layer’s vector goes straight to the unembedding. Top token: “${word}” at ${pct(chance)}.`, to: "logit-lens" });
      }
    }

    // What else answers. Where the layers lie closer than a pad is wide, each one's pad begins with it and the next one's covers the rest.
    const past = Math.max(0, 28 - step) / 2;
    if (s.step === 0) {
      const L = place(mid, 0), P = place(mid, over * 0.55);
      f.part({ id: "line", x: L.x, y: L.y, w: wide ? x1 - x0 : 44, h: wide ? 44 : x1 - x0, round: 10, name: "Residual stream at “at”", note: "A 2,048-dimensional vector that every layer adds to.", to: "vector" });
      f.part({ id: "layer", x: P.x, y: P.y, w: wide ? reach0 * 1.4 : over * 0.8, h: wide ? over * 0.8 : reach0 * 1.4, round: 16, name: "A layer", note: "An attention block and an MLP. Both read the stream and add their output to it.", to: "layer" });
    }
    if (s.step === 1 || s.step === 2) for (let l = 0; l < N; l += 1) {
      const q = PUSH[l];
      f.part({ id: `layer${l}`, x: wide ? U(l) + past : w / 2, y: wide ? h / 2 : U(l) + past, w: wide ? step : w, h: wide ? h : step, round: 6, name: `Layer ${l}`, to: "layer",
        note: s.step === 1 ? (l ? `The norm of the stream is ${LEN[l - 1].toFixed(1)} before this layer and ${LEN[l].toFixed(1)} after it.` : `The norm of the stream after this layer is ${LEN[0].toFixed(1)}.`) : !q ? "Almost no direct effect on the “night” logit." : q > 0 ? `Raises the “night” logit by ${q.toFixed(1)}.` : `Lowers the “night” logit by ${(-q).toFixed(1)}.` });
    }
    f.part({ id: "w7", x: A.x, y: A.y, w: aw, h: ch, round: size * 0.5, name: "“at”", note: "The last token of “The owl sleeps by day and hunts at”.", to: "token" });
    f.part({ id: "logits", x: B.x, y: B.y, w: nw, h: ch, round: size * 0.5, name: "The next token", note: "The final vector is unembedded into a logit for every token. “night” has the highest.", to: "logits" });
  },
} satisfies Scene;
