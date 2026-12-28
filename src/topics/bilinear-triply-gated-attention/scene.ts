import { blend } from "../../engine/colour";
import { label, on, type Curve, type Rect } from "../../engine/kit";
import { clamp, flow, lerp, lin, settle, smooth, stagger } from "../../engine/maths";
import type { Play, Scene } from "../../engine/play";
import { crossing, D, feed, FOUR, kAt, type Loom, names, NTH, OVER, qAt, thread, UNDER, weave } from "../attention-neurons/loom";
import { CHIP, chipW, type Spot, unit } from "../attention-neurons/parts";
import data from "./data.json";

// One head of a small model we trained to say what followed a letter the last time (data.json). Its learned matrix stands over the
// letters: the letter that is found feeds the K neurons on the left, the one that asks is fed by the Q neurons on the right, and
// from there its OV neurons write the answer. A neuron's number means nothing, so the pair that does the work stands in the middle.
const LETTERS = ["B", "T", "G", "A", "B"], FROM = 1, ASKS = 4, ORDER = [1, 0, 2, 3], Q = 2, K = 1, TWINS = 0;
const own = (m: number[]) => ORDER.map((i) => m[i]), KEPT = data.path.map((m) => ORDER.map((a) => own(m[a])));
/** The matrix over its training. From one that was kept to the next its weights jitter, so each stands for the mean of up to two before and two after it; the first and the last are as they were. */
const PATH = KEPT.map((m, n) => { const r = Math.min(2, n, KEPT.length - 1 - n); let all = 0; const sum = m.map((q) => q.map(() => 0)); for (let j = -r; j <= r; j += 1) { const w = r + 1 - Math.abs(j); all += w; KEPT[n + j].forEach((q, a) => q.forEach((v, b) => { sum[a][b] += v * w; })); } return sum.map((q) => q.map((v) => v / all)); });
const fires = (m: { k: number[]; q: number[]; units: number[] }) => ({ k: own(m.k).map((v) => clamp(v)), q: own(m.q).map((v) => clamp(v)), v: m.units.map((v) => clamp(Math.abs(v) / 4.2)) }), OURS = fires(data), TWIN = fires(data.twin);
const matrix = (u: number) => { const n = clamp(u) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(n)); return FOUR.map((a) => FOUR.map((b) => lerp(PATH[i][a][b], PATH[i + 1][a][b], n - i))); };
const RIGHT: Record<string, string> = { whole: "100% right", cut: "30% right", alone: "100% right" }, minus = (v: number, n = 2) => v.toFixed(n).replace("-", "−");

function plan(s: Play) {
  const { w, h, wide } = s, size = wide && h > 430 ? s.word : s.big, ch = size * CHIP, cw = chipW("G", size), says = chipW("none", size), foot = s.small * 1.9;
  // How large the square can be: over it a little room, under it the threads down to the letters. On a phone the answer stands under the last letter.
  const down = 0.95, tail = wide ? foot : ch * 1.9 + foot, u = Math.min((h - ch - tail) / (OVER + UNDER + down), wide ? (w - 2 * says) / 11 : (w - 8) / 8.9, 64), d = clamp(u * 0.82, 15, 44);
  const pitch = Math.max(u * 1.75, cw * 1.16), gap = wide ? clamp(w * 0.13, 120, 190) : 0, right = wide ? pitch * 1.5 + cw / 2 + gap + says : 4.1 * u + d / 2, left = Math.max(pitch * 2.5 + cw / 2, 4.1 * u + d / 2 + (wide ? s.big * 5.4 : 0));
  const x = wide ? clamp((w + left - right) / 2, left, w - right) : w / 2, all = (OVER + UNDER + down) * u + ch + tail, y0 = (h - all) / 2 + OVER * u, y = y0 + (UNDER + down) * u + ch / 2;
  const L: Loom = { x, y: y0, u, d, k: UNDER, q: UNDER }, letters: Rect[] = LETTERS.map((_, i) => ({ x: x + (i - 2.5) * pitch, y, w: cw, h: ch })), A = letters[ASKS];
  const answer: Rect = wide ? { x: A.x + cw / 2 + gap + says / 2, y, w: says, h: ch } : { x: Math.min(A.x, w - says / 2), y: y + ch * 2.4, w: says, h: ch }, sq = clamp(u * 0.36, 11, 20);
  const units = FOUR.map((i): Spot => { const v = (i - 1.5) * sq * 1.55; return wide ? { x: A.x + cw / 2 + gap / 2 + v, y } : { x: A.x, y: lerp(A.y + ch / 2, answer.y - ch / 2, 0.5) + 0 * v }; });
  return { size, ch, L, letters, answer, units, sq };
}

export default {
  secs: [0, 1.6, 3.6, 1.4, 1.6],
  live: true,
  controls: [{ kind: "choice", id: "link", label: "The weight", from: 3, until: 3, value: "cut", options: [{ value: "whole", label: "Weight on" }, { value: "cut", label: "Weight off" }] }],
  draw(f, s) {
    const C = s.C, P = plan(s), { size, ch, L } = P, rise = s.still ? 1 : clamp((s.t - 0.3) / 1.8), p1 = s.p(1), p2 = s.p(2), T = P.letters[FROM], A = P.letters[ASKS], R = P.answer;

    // The matrix: trained at first, the identity in plain TGA, and then trained again step by step.
    const tied = p2 > 0 ? 1 - flow(lin(p2, 0, 0.3)) : flow(lin(p1, 0.05, 0.75)), M = p2 > 0 ? matrix(smooth(lin(p2, 0.2, 0.95))) : FOUR.map((a) => FOUR.map((b) => lerp(PATH.at(-1)![a][b], a === b ? 1 : 0, tied)));
    const state = s.step === 3 && s.state.link !== "whole" && (s.still || s.p(3) > 0.3) ? "cut" : s.step === 4 ? "alone" : "whole", cut = s.to("cut", state === "cut" ? 1 : 0, 0.7), alone = s.to("alone", state === "alone" ? 1 : 0, 0.9);
    // Plain TGA is a model of its own, trained with the matrix held at the identity: other neurons fire in it.
    const twin = s.to("twin", s.step === 1 || (s.step === 2 && p2 < 0.4) ? 1 : 0, 0.8), learns = s.to("learns", !s.still && p2 > 0.06 && p2 < 0.88 ? 1 : 0, 0.4), found = 1 - Math.max(cut, learns);
    const lit = { k: OURS.k.map((v, i) => lerp(v, TWIN.k[i], twin)), q: OURS.q.map((v, i) => lerp(v, TWIN.q[i], twin)), v: OURS.v.map((v, i) => lerp(v, TWIN.v[i], twin)) };

    // One light goes the whole way: from T up to the matrix, through the weight, down to the letter that asks, and on to the answer.
    const W = thread(L), top = (r: Rect): Spot => ({ x: r.x, y: r.y - r.h / 2 + 3 }), foot = (p: Spot, up: number): Spot => ({ x: p.x, y: p.y + (L.d / 4) * up }), hero = { k: twin > 0.5 ? TWINS : K, q: twin > 0.5 ? TWINS : Q };
    const long = [1.9, hero.q + L.k, hero.k + L.q, 1.9, 2.4], all = long.reduce((a, b) => a + b), clock = s.still || found < 0.6 || twin % 1 > 0.02 ? -1 : (s.t % 4.4) * 5.2, light = (i: number) => { const z = (clock - long.slice(0, i).reduce((a, b) => a + b, 0)) / long[i]; return clock >= 0 && clock < all && z > 0 && z < 1 ? z : -1; }, through = clock < 0 ? -1 : clock - long[0];
    const near = s.near.match(/^(k|q)(\d)$/), mine = (i: number, q: boolean) => !near || ((near[1] === "q") === q ? +near[2] === i : true);
    FOUR.forEach((i) => {
      const go = smooth(lin(rise, 0.06 + i * 0.02, 0.36 + i * 0.02)), come = smooth(lin(rise, 0.62 + i * 0.02, 0.86)), k = lit.k[i], q = lit.q[i], thin = 1.3;
      const kk = feed(top(T), foot(kAt(L, i), 0.92)), qq = feed(top(A), foot(qAt(L, i), 0.7)).slice() as unknown as Curve, back: Curve = [qq[6], qq[7], qq[4], qq[5], qq[2], qq[3], qq[0], qq[1]];
      f.under(() => {
        f.curve(...kk, blend(C.rest, C.ramp(0), smooth(k * 1.4)), { to: blend(C.rest, C.ramp(D), smooth(k * 1.4)), w: lerp(thin, W, smooth(k * 1.3 - 0.2)), t1: go, yarn: 12 + i, pulse: i === hero.k ? light(0) : -1, lit: 1 });
        const e = q * lerp(0.35, 1, found); f.curve(...back, blend(C.rest, C.ramp(D), smooth(e * 1.4)), { to: blend(C.rest, C.ramp(0.8), smooth(e * 1.4)), w: lerp(thin, W, smooth(e * 1.3 - 0.2)), t1: come, yarn: 32 + i, pulse: i === hero.q ? light(3) : -1, lit: 1 });
      });
    });
    { // From the letter that asks through the OV neurons to the answer.
      const t = smooth(lin(rise, 0.8, 1)), e = lerp(0.18, 1, found), look = { to: blend(C.rest, C.ramp(1), e), w: lerp(1.6, W, found), t1: t, silk: true, yarn: 13, pulse: light(4), lit: 1 }, c0 = blend(C.rest, C.ramp(0.8), e);
      f.under(() => { if (s.wide) f.string(A.x + A.w / 2 - 3, A.y, R.x - R.w / 2 + 3, R.y, c0, look); else f.curve(A.x, A.y + A.h / 2 - 3, A.x, lerp(A.y, R.y, 0.55), R.x, lerp(A.y, R.y, 0.45), R.x, R.y - R.h / 2 + 3, c0, look); });
    }

    // The square itself. Without its weight the way up ends at the crossing.
    const grown = (at: number) => settle(lin(rise, at, at + 0.24)), dims = FOUR.map((a) => FOUR.map((b) => s.to(`dim${a}${b}`, mine(b, false) && mine(a, true) ? 0 : 1, 0.25)));
    weave(f, s, L, {
      m: (a, b) => { const v = M[a][b]; return a === Q && b === K ? v * (1 - cut) : v * (1 - alone); }, k: (i) => lit.k[i], q: (i) => lit.q[i], lines: lin(rise, 0.2, 0.72), own: tied,
      ends: (i, q) => grown(q ? 0.5 + i * 0.03 : 0.14 + i * 0.03), knots: (a, b) => smooth(stagger(lin(rise, 0.32, 0.8), (a + b) / 6, 0.5)), dim: (a, b) => dims[a][b],
      reads: [{ q: Q, k: (b) => Number(b === K), on: (1 - twin) * (1 - learns), through: () => 1 - cut, light: twin < 0.02 ? through : -1 }, { q: TWINS, k: (b) => Number(b === TWINS), on: twin * (1 - learns), light: twin > 0.98 ? through : -1 }],
    });
    FOUR.forEach((i) => { const p = P.units[i]; if (!s.wide && i) return; const n = s.wide ? [i] : FOUR; n.forEach((j) => { const x = s.wide ? p.x : p.x + (j - 1.5) * P.sq * 1.55; f.of("units", () => unit(f, "ov", x, p.y, P.sq * grown(0.72 + j * 0.03) * (1 + 0.12 * s.at("units")), C.lit(0.86, lerp(0.16, 1, lit.v[j] * lerp(0.2, 1, found))), { id: `ov${549 + j}` })); }); });

    const named = smooth(lin(rise, 0.7, 1)); names(f, s, L, named);
    if (s.wide) label(f, "n-v", "OV neurons", (P.units[1].x + P.units[2].x) / 2, P.units[0].y - P.sq * 0.5 - s.small * 1.1, s, { near: 1, a: named }); else label(f, "n-v", "OV neurons", P.units[0].x - P.sq * 3.6, P.units[0].y, s, { near: 1, align: 1, a: named });

    // The letters, and what the model says comes next.
    P.letters.forEach((r, i) => { const on1 = i === FROM ? lerp(0.35, 1, found) : i === ASKS ? 1 : 0, e = s.at(`l${i}`) * 3; f.of(`l${i}`, () => f.cell(r.x, r.y, r.w + e, r.h + e, blend(C.wash2, C.ramp(i === FROM ? 0 : 0.8), on1), { r: size * 0.5, id: `w${i}` })); f.word(`w${i}`, LETTERS[i], r.x, r.y, { size, weight: 500, tone: on1 > 0.5 ? "paper" : "ink" }); });
    const said = smooth(lin(rise, 0.88, 1)), miss = smooth(cut * 2 - 0.6);
    f.of("answer", () => f.cell(R.x, R.y, R.w, R.h, blend(blend(C.wash2, C.ramp(1), said), C.hand, miss), { r: size * 0.5, id: "answer" }));
    f.word("a-t", "T", R.x, R.y, { size, weight: 600, tone: "paper", a: said * (1 - smooth(miss * 2)) }); f.word("a-none", "none", R.x, R.y, { size, weight: 600, tone: "ink", a: said * smooth(miss * 2 - 1) });
    const told = s.to("told", s.step > 2 ? 1 : 0, 0.4); if (told > 0.01) label(f, "right", RIGHT[cut > 0.5 ? "cut" : "alone"], R.x, R.y + R.h / 2 + s.small * 1.1, s, { near: 1, a: told });

    // What can be pressed.
    const side = Math.max(L.d * 1.1, 32), box = Math.max(L.u * 0.95, 24), twins = s.step === 1;
    FOUR.forEach((a) => FOUR.forEach((b) => {
      if (twins && a !== b) return;
      const p = crossing(L, a, b), hero = a === Q && b === K, v = twins ? 1 : PATH.at(-1)![a][b]; if (s.step === 4 && !hero) return;
      f.part({ id: `m${a}${b}`, x: p.x, y: p.y, w: box, h: box, round: box / 2, name: twins ? "Weight 1" : `Weight ${minus(v)}`, note: hero && s.step === 3 ? `Press to ${state === "cut" ? "restore" : "ablate"} it.` : twins ? `The ${NTH[a]} Q neuron is multiplied only with the ${NTH[b]} K neuron.` : `Between the ${NTH[a]} Q neuron and the ${NTH[b]} K neuron.`, ...(hero && s.step === 3 ? { on: state !== "cut", press: () => s.dial("link", state === "cut" ? "whole" : "cut") } : {}) });
    }));
    const of = (m: typeof data.k) => own(m);
    FOUR.forEach((i) => {
      f.part({ id: `k${i}`, ...kAt(L, i), w: side, h: side, round: 10, name: `The ${NTH[i]} K neuron`, note: `Activation ${Math.max(0, of(twins ? data.twin.k : data.k)[i]).toFixed(2)} on this T.${!twins && i === K ? " It fires on the letter after a B." : ""}`, to: "k-and-q-neurons" });
      f.part({ id: `q${i}`, ...qAt(L, i), w: side, h: side, round: 10, name: `The ${NTH[i]} Q neuron`, note: twins || i !== Q ? `Activation ${Math.max(0, of(twins ? data.twin.q : data.q)[i]).toFixed(2)} on this B.` : "Activation 1.00 on this B and below 0.5 on every other letter.", to: "k-and-q-neurons" });
    });
    const u0 = P.units[0], u3 = P.units[3]; f.part({ id: "units", x: s.wide ? (u0.x + u3.x) / 2 : u0.x, y: u0.y, w: P.sq * 7, h: Math.max(P.sq * 2, 36), round: 10, name: "OV neurons", note: `Activations here: ${(twins ? data.twin.units : data.units).map((v) => minus(v, 1)).join(", ")}.`, to: "ov-neuron" });
    P.letters.forEach((r, i) => f.part({ id: `l${i}`, ...r, round: size * 0.5, name: `“${LETTERS[i]}”`, note: i === ASKS ? "The task is to predict the letter that followed the previous B." : i === FROM ? `This head puts ${Math.round((twins ? data.twin.attn : data.attn) * 100)}% of its attention here.` : "Attention here is close to zero." }));
    f.part({ id: "answer", ...R, round: size * 0.5, name: miss > 0.5 ? "“none”" : "“T”", note: miss > 0.5 ? "The correct answer for a letter that has not occurred before." : "The letter that followed the previous B.", to: "logits" });
  },
} satisfies Scene;
