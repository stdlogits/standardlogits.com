import { WORDS } from "../../data/sentence";
import { blend } from "../../engine/colour";
import { chips, label, train, type Rect } from "../../engine/kit";
import { clamp, flow, lerp, lin, smooth } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { above, AND, BAND, band, BEFORE, below, between, D, HERO, LEFT, lights, named, NOTE, note, reads, run, SLEEPS, slots, stand, thick, wireOf, writes, type Curve } from "../linear-attention/memory";

/** What the slot may have said before “sleeps” writes to it: sketches. A full write (β = 1) leaves only what “sleeps” wants; the real one here is 0.79. */
const OLD = [[0.88, 0.34, 0.54, 0.9, 0.76, 0.5], [0.5, 0.7, 0.92, 0.4, 0.3, 0.94], [0.88, 0.94, 0.2, 0.4, 0.76, 0.6]];
/** The layers from the outside in, layer 17 last: it lies on top. */
const LAYERS = Array.from({ length: 24 }, (_, l) => l).sort((a, b) => Math.abs(b - 17) - Math.abs(a - 17)), LAST = BEFORE.length - 1;

export default {
  secs: [0, 1.9, 2.4, 2, 1.8],
  controls: [{ kind: "slider", id: "gate", label: "Decay gate", from: 2, until: 2, min: 0, max: 1, step: 0.05, value: 0.65, show: (v) => `${Math.round(v * 100)}%` }],
  draw(f, s) {
    const C = s.C, c = C.ramp(D), grey = blend(C.rest, C.ink3, 0.3), st = s.state, cx = s.w / 2, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), whole = s.p(4);
    const out = flow(lin(p2, 0, 0.3)), again = flow(lin(p3, 0.1, 0.5)), gone = smooth(lin(whole, 0, 0.22)), first = run(s, "first", 1.9);

    // One slot, opened; then all of them in their row; and the same slot again, with the word that reads it.
    const S = between(between(stand(s, { focus: true, open: true }), stand(s), out), stand(s, { focus: true, reads: true }), again), B = band(s, S, BAND.map((_, i) => (i === HERO ? Math.min(1, 1 - out + again) : 0)), 1 - out);
    const size = S.size, h = size * 1.95, foot = below(s, S), q = B.seats[HERO], up = q.y - q.open / 2 - q.d * 0.29;
    const come = BEFORE.map((_, i) => (i === SLEEPS ? 1 : flow(lin(p2, 0.12 + i * 0.05, 0.38 + i * 0.05)))), seats = above(s, S).map((r, i): Rect => ({ ...r, y: S.top - (1 - come[i]) * h * 0.8 - gone * h * 0.6 }));

    // The words write one after the other, and with each new one the gate lets go of a part of all that was there.
    const goal = st.last ?? LAST; if (s.still || s.step !== 2) st.pos = goal; else st.pos ??= goal;
    if (st.pos !== goal) { const e = goal - st.pos; st.pos = Math.abs(e) < s.dt * 4 ? goal : st.pos + Math.sign(e) * s.dt * 4; s.moving = true; }
    const pos = Math.min(lerp(-1, LAST, lin(p2, 0.3, 0.96)), st.pos), keep = s.to("keep", st.gate, 0.18), after = (i: number) => keep ** Math.max(0, pos - i), left = (i: number) => smooth(lin(pos, i - 1, i - 0.55)) * after(i), landed = (i: number) => smooth(lin(pos, i - 0.35, i)) * after(i);
    const old = out * (1 - again), wrote = BEFORE.map((_, i) => smooth(lin(pos, i - 0.85, i - 0.1)));

    // Zooming out: the memory becomes a part of its layer, and the other layers come in on both sides.
    const wide = s.wide, text = s.big, foothold = text * 1.8, high = (s.h - foothold) * (wide ? 0.93 : 1), box: Rect = { x: cx, y: s.h - foothold - high / 2, w: s.w * (wide ? 0.96 : 1), h: high }, away = flow(lin(whole, 0.08, 0.6));
    const bar = (l: number): Rect => { const all = wide ? box.w : box.h, each = all / 25.6, u = (l + 0.5 + Math.floor(l / 4) * 0.32) * each - all / 2, t = each * 0.96; return wide ? { x: box.x + u, y: box.y, w: t, h: box.h } : { x: box.x, y: box.y + u, w: box.w, h: t }; };
    const home = bar(17), P: Rect = { x: lerp(B.x, home.x, away), y: lerp(B.y, home.y, away), w: lerp(B.w, home.w, away), h: lerp(B.h, home.h, away) };

    const asks = smooth(lin(p3, 0.62, 0.72)), down = smooth(lin(p3, 0.6, 0.8)), got = smooth(lin(p3, 0.86, 1)), z = Math.min(P.w / B.w, P.h / B.h, 1);
    if (gone < 1) f.of("slot", () => slots(f, s, { ...B, seats: B.seats.map((a) => ({ ...a, x: P.x + (a.x - B.x) * (P.w / B.w), y: P.y, d: a.d * z, off: a.off * z, open: a.open * z })) },
      (j) => lerp(lerp(j === HERO ? smooth(lin(first, 0.2, 0.4)) : 0, Math.min(1, LEFT.reduce((a, l, i) => Math.max(a, lights(l[j]) * landed(i)), 0)), out), j === HERO ? 1 : 0, again), (j) => (j === HERO ? asks : 0), () => 1 - gone));

    // The slot, opened: first the word reads what it says, then only the difference comes back.
    if (out < 1) {
      const turn = st.turn ?? 0, go = Math.min(lerp(0.4, 1, lin(p1, 0.04, 1)), turn ? run(s, "delta", 2.6) : 1), was = OLD[st.old ?? 0].map((v, k) => s.to(`old${k}`, v, 0.3)), fill = smooth(lin(go, 0.7, 0.98)), a = 1 - smooth(lin(out, 0, 0.5));
      note(f, s, q.x, q.y, q.wide * 0.94, q.wide * 0.44, { now: was.map((v, k) => lerp(v, NOTE[k], fill)), was, gone: was, a });
      const way: Curve = writes(seats[SLEEPS], q), long = Math.max(1, up - S.top - h / 2), cars = { n: 6, size: clamp(size * 0.42, 9, 18), depth: D, long: clamp((size * 0.4) / long, 0.05, 0.16) };
      wireOf(f, way, thick(s, 0.6), c, { t0: smooth(lin(p2, 0.04, 0.26)), t1: smooth(lin(first, 0, 0.3)) });
      const tells = p1 > 0 || turn ? lin(go, 0.14, 0.42) : lin(first, 0.42, 0.95);
      if (tells > 0 && tells < 1) train(f, s, way, lerp(1.1, -0.1, tells), was, cars);
      const sends = lin(go, 0.44, 0.74); if (sends > 0 && sends < 1) train(f, s, way, lerp(-0.1, 1.1, sends), was.map((v, k) => (NOTE[k] - v) * 1.7), cars);
    }

    // What each word wrote, as bright as it still is.
    if (out > 0) BEFORE.forEach((_, i) => LEFT[i].forEach((v, j) => {
      if (!v || (i === SLEEPS && j === HERO && out < 1)) return; const hero = i === SLEEPS && j === HERO, fade = lerp(left(i), hero ? 1 : 0, again);
      wireOf(f, writes(seats[i], B.seats[j]), thick(s, v * 2), blend(grey, c, fade), { t0: hero ? smooth(lin(whole, 0, 0.16)) : smooth(lin(p3, 0, 0.16)), t1: wrote[i], a: lerp(0.5, 1, fade) });
    }));
    if (p3 > 0) { wireOf(f, reads(q, foot), thick(s, 0.6), c, { t0: smooth(lin(whole, 0, 0.16)), t1: down }); const u = lin(p3, 0.62, 0.92); if (u > 0 && u < 1 && !whole) train(f, s, reads(q, foot), lerp(-0.1, 1.1, u), NOTE, { n: 6, size: clamp(size * 0.42, 9, 18), depth: D, long: clamp((size * 0.4) / Math.max(1, S.foot - S.mid - q.d * 0.5), 0.05, 0.2) }); }

    // The words, as strongly lit as their note still is.
    const lit = (i: number) => (i === AND ? got : lerp(lerp(i === SLEEPS ? 1 : 0, left(i), out), i === SLEEPS ? 1 : 0, again));
    if (gone < 1) chips(f, s, WORDS.slice(0, AND + 1), Array.from({ length: AND + 1 }, (_, i) => (i === AND ? { ...foot, y: foot.y + (1 - again + gone * 0.6) * h * 0.8 } : seats[i])), { size, depth: () => D, lit, a: (i) => (i === AND ? smooth(again * 2 - 1) : come[i] * lerp(1 - 0.5 * clamp(i - pos) * smooth(lin(out, 0.5, 1)), i === SLEEPS ? 1 : 0.4, again)) * (1 - gone) });

    // The model's layers, every fourth one of the other kind. The memory turns into the lights of its own layer, and the others open on both sides of it.
    if (whole > 0.08) {
      const t = flow(lin(whole, 0.4, 1)), a = smooth(lin(whole, 0.8, 1));
      for (const l of LAYERS) {
        const own = l === 17; if (!own && t <= 0) continue;
        const b = bar(l), other = l % 4 === 3, n = s.at(`layer${l}`), r: Rect = own && away < 1 ? P : { ...b, x: lerp(home.x, b.x, t), y: lerp(home.y, b.y, t) };
        const draw = () => f.layer(r.x, r.y, r.w, r.h, other ? blend(C.rest, C.ink3, 0.55 + 0.45 * n) : C.ramp(l / 23), { right: wide, line: 3 + 1.4 * n, a: own ? smooth(lin(whole, 0.12, 0.36)) : smooth(t * 2), bow: Math.min((wide ? b.w : b.h) * 0.75, (wide ? r.h : r.w) * 0.045) });
        if (other) f.of(`layer${l}`, draw); else draw();
      }
      const z = bar(23); label(f, "other", "Gated attention", wide ? z.x + z.w / 2 : z.x - z.w / 2, s.h - text * 0.65, s, { strong: true, align: wide ? 1 : -1, a, opens: true });
    }

    named(f, s, B, (1 - smooth(p1 * 5)) * (s.still ? 1 : smooth(s.t * 2 - 0.6)));

    // What answers.
    const round = size * 0.5, slot = (name: string, more: object) => f.part({ id: "slot", x: q.x, y: q.y, w: q.d, h: q.d + q.open, round: 14, name, ...more });
    if (s.step < 4) f.part({ id: "memory", x: B.x, y: B.y, w: B.w, h: B.h, round: B.round, name: "The memory", note: "7 of the 128 memory slots of one head in layer 17 of Qwen3.5-2B." });
    if (s.step === 0) { slot("One slot", { note: "It holds 128 numbers. The six bars are a sketch.", to: "k-and-q-neurons" }); f.part({ id: "w2", ...seats[SLEEPS], round, name: "Replay the read from “sleeps”", press: () => { st.first = 0; } }); }
    if (s.step === 1) {
      const press = () => { st.old = ((st.old ?? 0) + 1) % OLD.length; st.turn = (st.turn ?? 0) + 1; st.delta = 0; NOTE.forEach((v, k) => s.set(`old${k}`, v)); };
      slot("The previous value", { note: "Press for other old values. Bright parts are added by “sleeps” and the gray part is removed.", press }); f.part({ id: "w2", ...seats[SLEEPS], round, name: "Correct other values", press });
    }
    if (s.step === 2) BEFORE.forEach((w, i) => f.part({ id: `w${i}`, ...seats[i], round, name: `Show the memory after “${w}”`, on: i === goal, press: () => { st.last = i; } }));
    if (s.step === 3) slot("One slot", { note: "98% of what “and” reads here comes from “sleeps”. Only the K neuron ▲ above writes to this slot.", to: "k-and-q-neurons" });
    if (s.step === 4) {
      f.part({ id: "layers", ...box, round: 8, name: "Gated DeltaNet", note: "Their memory has a fixed size. Kimi K3 uses a related design in 69 of its 93 layers." });
      for (let l = 3; l < 24; l += 4) { const b = bar(l); f.part({ id: `layer${l}`, x: b.x, y: b.y, w: wide ? Math.max(40, b.w) : b.w, h: wide ? b.h : Math.max(40, b.h), round: 8, name: `Layer ${l}: gated attention`, note: "It stores the keys and values of every token and attends over all of them.", to: "gated-attention" }); }
    }
  },
} satisfies Scene;
