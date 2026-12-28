import { blend, type RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { label, MARK } from "../../engine/kit";
import { clamp, fitting, lerp, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { bulge, lensPlan } from "./plan";
import { pageOf, UNITS, type Unit } from "./units";

const depth = (layer: number) => layer / 23, layerOf = (id: string) => Number(id.slice(1, id.indexOf("/")));
interface Spot { x: number; y: number }
/** How a line of text is set with the token in its middle on a chip: where its pieces begin, and how wide it is. A chip inside a word stands a little off the letters beside it. */
function set([b, at, e]: Unit["texts"][number], size: number) {
  const pad = size * MARK.pad, off = size * MARK.sign, wb = measure(b, size) + (/\s$/.test(b) || !b ? 0 : off), wh = measure(at, size);
  return { chip: wb, wide: wh + 2 * pad, at: wb + pad, end: wb + wh + 2 * pad + (/^\s/.test(e) ? 0 : off), all: wb + wh + 2 * pad + (/^\s/.test(e) ? 0 : off) + measure(e, size) };
}
function quote(f: Frame, key: string, t: Unit["texts"][number], x: number, y: number, size: number, c: RGB, a: number, hot: number) {
  if (a <= 0.003) return;
  const p = set(t, size), k = lerp(0.6, 1, hot), look = { size, weight: 500, align: -1 as const, a };
  f.box(x + p.chip + p.wide / 2, y, p.wide * k, size * MARK.tall * k, size * MARK.r, c, a * hot);
  f.word(`${key}b`, t[0], x, y, { ...look, tone: "ink2" }); f.word(`${key}h`, t[1], x + p.at, y, { ...look, tone: hot > 0.5 ? "paper" : "ink2" }); f.word(`${key}e`, t[2], x + p.end, y, { ...look, tone: "ink2" });
}

/** Where things stand on a phone or a tablet, worked out from the height there is: texts, the neuron, what comes out of it. */
function column(w: number, h: number, small: number, big: number) {
  const k = clamp(Math.min(w / 358, h / 440), 0.8, 1.6), size = k > 1.3 ? big : small, foot = h - small * 2.3 - 28 * Math.max(1, k) - 14 - 70 * Math.max(0, k - 1), lines = h < 340 ? 2 : 3, line = size * 2.1, top = size * 1.05, end = top + (lines - 1) * line + size, chips = foot - size * 1.3, d = Math.min(100 * k, (foot - end) * 0.62);
  const room = chips - size * 1.1 - end, dn = 30 * Math.max(1, k), note = small, high = note * 1.7 + dn / 2 + 2, low = foot - note * 1.8 - dn / 2;
  return { k, size, lines, line, top, end, chips, one: { y: end + (foot - end) * 0.54, d }, two: { y: end + room / 2, d: Math.min(68 * k, room * 0.6) }, three: { y: (high + low) / 2, d: Math.min(68 * k, (low - high - dn) * 0.44) }, high, low, dn, note };
}

export default {
  sky: (step) => (step ? "aurora" : "lens"),
  secs: [0, 1.7, 1.2, 1.4],
  draw(f, s) {
    const C = s.C, st = s.state, { w, h, wide } = s, L = lensPlan(w, h, wide), n = UNITS.length, words = s.p(2), ring = s.p(3), K = column(w, h, s.small, s.big);
    if (st.is === undefined) st.is = st.was = 3;
    if (st.pick !== undefined && st.pick !== st.is && s.to("swap", 1, 0.2) > 0.97) { st.was = st.is; st.is = st.pick; s.set("swap", 0); }
    const swap = s.to("swap", 1, 1.05), is = st.is as number, was = st.was as number, unit = UNITS[is], same = was === is, gone = same ? 0 : 1 - smooth(swap / 0.3), come = same ? 1 : smooth((swap - 0.45) / 0.55);
    // Five neurons: beside the lens they came out of, then in a row at the foot to pick from.
    const big = wide ? Math.min(h * 0.125, 82) : 38 * Math.max(1, K.k), small = wide ? Math.min(h * 0.062, 40) : 28 * Math.max(1, K.k), first: Spot[] = UNITS.map((_, i) => (wide ? { x: w * 0.6 + Math.sin(((i + 0.5) / n) * Math.PI) * w * 0.03, y: h * (0.1 + (0.8 * i) / (n - 1)) } : { x: (w * (i + 0.5)) / n, y: clamp(h * 0.8, L.y + L.d * 0.3 + big, h - big / 2 - s.small * 2.6) + 14 * Math.sin(((i + 0.5) / n) * Math.PI) }));
    const pitch = wide ? Math.min(w / n, 200) : w / n, row: Spot[] = UNITS.map((_, i) => ({ x: w / 2 + (i - (n - 1) / 2) * pitch, y: h - s.small * 2 - small / 2 - 4 }));
    const ready = s.still ? 1 : smooth((s.t - 0.5) / 0.9);
    // The one that is looked at. With only its texts beside it, it stands to the right; it makes room for what comes out of it.
    const out = smooth(words / 0.6), net = smooth(ring), size = wide ? fitting([s.big, s.small], (q) => w > q * 44 && h > q * 17) : K.size, Y = wide ? h * 0.4 : lerp(lerp(K.one.y, K.two.y, out), K.three.y, net), D = wide ? Math.min(h * 0.19, 112) * lerp(1.16, 1, out) : lerp(lerp(K.one.d, K.two.d, out), K.three.d, net),
      // The longest text there is for any of the five begins at the page's edge or after it.
      X = wide ? lerp(w * 0.66, Math.max(w * 0.5, Math.max(...UNITS.flatMap((u) => u.texts.map((t) => set(t, size).all))) + 14 + w * 0.075 + Math.min(h * 0.19, 112) / 2), out) : w / 2, up = smooth((s.p(1) - 0.12) / 0.56), show = smooth((s.p(1) - 0.45) / 0.5);
    const seats = UNITS.map((_, i) => { const go = smooth(stagger(clamp(s.p(1) / 0.64), (n - 1 - i) / n, 0.6)); return { go, x: lerp(first[i].x, row[i].x, go), y: lerp(first[i].y, row[i].y, go), d: lerp(big, small, go) }; });
    UNITS.forEach((u, i) => {
      const { go, x, y } = seats[i], near = s.at(`pick${i}`), c = C.ramp(depth(u.layer)), d = seats[i].d * (1 + 0.1 * near), on = s.to(`on${i}`, s.step > 0 && (st.pick ?? st.is) === i ? 1 : 0, 0.3);
      if (s.p(1) < 0.36) { // a ray out of the lens
        const t = s.still ? 1 : smooth(stagger(clamp((s.t - 0.35) / 1.3), i / n, 0.5)), a = (1 - smooth(s.p(1) / 0.35)) * 0.75, off = (((i + 0.5) / n) * 2 - 1) * 0.62;
        if (wide) { const x0 = L.x + bulge(off) * L.d + 4, y0 = L.y + (off * L.d) / 2; f.curve(x0, y0, lerp(x0, x, 0.45), y0, lerp(x0, x, 0.55), y, x - d / 2 + 2, y, c, { w: 2.6, a, t1: t }); }
        else { const x0 = L.x + (off * L.d) / 2, y0 = L.y + bulge(off) * L.d + 4; f.curve(x0, y0, x0, lerp(y0, y, 0.5), x, lerp(y0, y, 0.5), x, y - d / 2 + 2, c, { w: 2.2, a, t1: t }); }
      }
      f.of(`pick${i}`, () => f.neuron(x, y, d * (s.still ? 1 : lerp(0.5, 1, ready)) * (1 + 0.5 * on), s.step ? blend(C.paper, c, lerp(1, lerp(0.5, 1, Math.max(on, near)), go)) : c, ready));
      // Its name: beside it, then under it.
      const side = 1 - smooth(s.p(1) / 0.2), under = wide ? smooth((go - 0.55) / 0.45) : 1;
      if (wide && side > 0) label(f, `a${i}`, u.name, x + big * 0.5 + 18, y, s, { strong: true, align: -1, size: s.big, a: side * ready });
      if (under > 0) label(f, `c${i}`, u.name, x, y + d / 2 + s.small * 1.15, s, { a: under * ready, near: Math.max(on, near, 1 - go) });
      f.part({ id: `pick${i}`, x: wide ? lerp(x + w * 0.11, x, go) : x, y: wide ? y : y + s.small * 0.6, w: wide ? lerp(w * 0.3, pitch * 0.9, go) : pitch - 4, h: wide ? lerp(big * 1.2, small + s.small * 2.6, go) : Math.max(d + s.small * 2.2, 48), round: 14, name: `Show the neuron for ${u.name}`, press: () => { st.pick = i; if (s.step === 0) { st.is = st.was = i; s.go(1); } }, on: s.step > 0 && (st.pick ?? st.is) === i });
    });
    if (s.p(1) <= 0) return;
    const gap = wide ? w * 0.075 : 0, seat = (m: number, k: number, out: boolean): Spot => (wide ? { x: out ? X + D / 2 + gap : X - D / 2 - gap, y: Y + (k - (m - 1) / 2) * Math.min(h * 0.26, 150) } : { x: (w * (k + 0.5)) / m, y: out ? K.low : K.high });
    const draw = (u: Unit, a: number, tag: string, inn: number) => {
      if (a <= 0.004) return;
      const cu = C.ramp(depth(u.layer)), texts = show * a * (1 - smooth(ring / 0.35)), T = wide ? u.texts : u.texts.slice(0, K.lines), m = T.length;
      T.forEach((t, k) => {
        const p = wide ? seat(m, k, false) : { x: 0, y: K.top + k * K.line }, wq = set(t, size).all, on = smooth(stagger(clamp((s.p(1) - 0.45) / 0.55) * inn, k / m, 0.55)), x = wide ? p.x - wq - 14 : (w - wq) / 2, slide = (1 - on) * -14;
        if (texts > 0) quote(f, `${tag}q${k}`, t, x + slide, p.y, size, cu, texts * on, on);
        // Its string goes over to one of the neurons that set it off, where there is one for it.
        const goes = k < u.from.length, y = goes ? lerp(p.y, seat(u.from.length, k, false).y, smooth((ring - 0.2) / 0.5)) : p.y;
        if (wide) f.curve(p.x, y, p.x + gap * 0.6, y, X - D / 2 - gap * 0.5, Y, X - D / 2 + 4, Y, cu, { w: 3, a: a * 0.85 * (goes ? show : texts), t1: on });
      });
      if (!wide) f.string(X, K.end, X, Y - D / 2 + 3, cu, { w: 2.6, a: texts * 0.85 });
      // The words it makes likelier, as chips.
      u.words.forEach((t, k) => {
        const say = smooth(stagger(words * inn, k / u.words.length, 0.55)) * a * (1 - smooth(ring / 0.35)), ws = u.words.map((q) => measure(q, size) + size * 1.24), total = ws.reduce((x, y) => x + y, 0) + size * 0.5 * (ws.length - 1), cw = ws[k], p = seat(u.words.length, k, true), x = wide ? p.x + cw / 2 : (w - total) / 2 + ws.slice(0, k).reduce((x, y) => x + y + size * 0.5, 0) + cw / 2, y = wide ? p.y : K.chips;
        if (say <= 0.004) return;
        if (wide) f.curve(X + D / 2 - 4, Y, X + D / 2 + gap * 0.5, Y, p.x - gap * 0.6, y, p.x + 3, y, cu, { w: 3, a: say * 0.85, t1: say }); else f.curve(X, Y + D / 2 - 3, X, lerp(Y + D / 2, y, 0.6), x, lerp(Y + D / 2, y, 0.4), x, y - size * 0.9, cu, { w: 2.4, a: say * 0.85, t1: say });
        f.box(x, y, cw, size * 1.95, size * 0.5, cu, say); f.word(`${tag}w${k}`, t, x, y, { size, weight: 500, tone: "paper", a: say });
      });
      // Its circuit.
      for (const [out, refs] of [[false, u.from], [true, u.to]] as const) refs.forEach((r, k) => {
        const p = seat(refs.length, k, out), dn = wide ? Math.min(h * 0.075, 46) : K.dn, cn = C.ramp(depth(layerOf(r.id))), on = smooth(stagger(clamp((ring - 0.35) / 0.65) * inn, (k + (out ? refs.length : 0)) / (refs.length * 2), 0.5)) * a, id = `${tag}${out ? "o" : "i"}${k}`, x = wide ? p.x + (out ? dn / 2 : -dn / 2) : p.x;
        if (on <= 0.004) return;
        if (wide) { if (out) f.curve(X + D / 2 - 4, Y, X + D / 2 + gap * 0.5, Y, p.x - gap * 0.6, p.y, p.x + 3, p.y, cu, { w: 3, a: on * 0.85, t1: on }); }
        else if (out) f.curve(X, Y + D / 2 - 3, X, lerp(Y + D / 2, p.y, 0.6), x, lerp(Y + D / 2, p.y, 0.4), x, p.y - dn / 2 + 2, cu, { w: 2.4, a: on * 0.85, t1: on }); else f.curve(x, p.y + dn / 2 - 2, x, lerp(p.y, Y, 0.55), X, lerp(p.y, Y, 0.45), X, Y - D / 2 + 3, cu, { w: 2.4, a: on * 0.85, t1: on });
        f.neuron(x, p.y, dn * lerp(0.5, 1, on) * (1 + 0.12 * s.at(id)), cn, on);
        if (wide) label(f, `${id}n`, r.name, out ? x + dn / 2 + 14 : x - dn / 2 - 14, p.y, s, { align: out ? -1 : 1, size, near: 1, a: on }); else label(f, `${id}n`, r.name, x, p.y + (out ? dn / 2 + K.note * 1.05 : -dn / 2 - K.note), s, { size: K.note, near: 1, a: on });
        if (s.step === 3 && tag === "n") f.part({ id, x: wide ? x + (out ? 1 : -1) * w * 0.09 : x, y: p.y, w: wide ? w * 0.2 : w / refs.length - 6, h: Math.max(dn * 1.3, 44), round: 12, name: r.name, note: `A neuron of layer ${layerOf(r.id)} ${out ? "that this neuron excites" : "that excites this neuron"}.`, href: pageOf(r.id) });
      });
    };
    if (gone > 0) draw(UNITS[was], gone, "p", 1);
    draw(unit, come, "n", come);
    // The picked one comes up out of its place in the row and grows; the one before it goes back to its own.
    const fly = (i: number, u: number) => { if (u <= 0.004) return; const p = seats[i]; f.neuron(lerp(p.x, X, u), lerp(p.y, Y, u), lerp(p.d, D, u) * (1 + 0.04 * s.at("one")), C.ramp(depth(UNITS[i].layer))); };
    if (!same) fly(was, up * (1 - smooth(swap / 0.55)));
    f.of("one", () => fly(is, up * (same ? 1 : smooth((swap - 0.12) / 0.62))));
    if (wide && h > 250) label(f, "one", unit.name, X, Y + D / 2 + s.big * 0.95, s, { strong: true, a: show * come });
    if (s.step) f.part({ id: "one", x: X, y: Y, w: D, h: D, round: D / 2, name: `A neuron for ${unit.name}`, note: `Neuron ${unit.index} of layer ${unit.layer}. All of its texts and connections are on Neuron Lens.`, href: pageOf(`L${unit.layer}/n${unit.index}`) });
  },
} satisfies Scene;
