import { blend } from "../../engine/colour";
import { label, MARK, mark, SLOT } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { alone, chipOf, DEPTH, fork, four, mixCut, mixStand, RARE, shared, type Side, UNITS } from "./plan";

/** What is being read: a text of one neuron, and since when. */
interface Read { i: number; k: 0 | 1; at: number; alone: boolean }
/** The side that stays when the others go: the page ends with one side of one neuron. */
const STAYS = [1, 1];
const words = (t: string) => t.split(" ").filter(Boolean), whole = (q: Side) => [q.before, q.word, q.after].filter(Boolean).join(" ");
let running = false;

export default {
  secs: [0, 1.5, 2.5, 1.9],
  get live() { return running; },
  draw(f, s) {
    const C = s.C, st = s.state, { w, h, wide } = s, p1 = s.p(1), p2 = lin(s.p(2), 0, 0.62), p3 = lin(s.p(2), 0.5, 1), p4 = s.p(3), now = (st.now = (st.now ?? 0) + s.dt), pace = s.step ? 0.16 : 0.22, full = C.lit(DEPTH, 1);

    // The reader: at first the two texts by turns, then the one that is picked.
    const start = (i: number, k: 0 | 1, wait = 0) => { st.read = { i, k, at: s.still ? -99 : now + wait, alone: s.step === 0 } satisfies Read; };
    const key = (r: Read) => r.at + 0.15 + words(UNITS[r.i].sides[r.k].before).length * pace;
    if (!st.read) { start(0, 0, 0.6); st.was = s.step; if (s.step) start(1, 0); }
    if (st.was !== s.step) { if (s.step === 0) start(0, 0, 0.9); if (s.step === 1) st.due = true; st.was = s.step; }
    if (s.step === 1 && st.due && (p1 > 0.8 || s.still)) { st.due = false; start(1, 0); }
    const over = !s.still && now > key(st.read) + 2.6;
    if (s.step === 0) { const held = s.near === "s00" ? 0 : s.near === "s01" ? 1 : -1; if (held >= 0 && held !== st.read.k) start(0, held as 0 | 1); else if (over && held < 0) start(0, st.read.k ? 0 : 1); }
    const read = st.read as Read, heard = now > key(read), on = (i: number, k: number) => s.step < 2 && heard && !st.due && read.i === i && read.k === k;
    running = !s.still && s.step < 2 && (s.step !== 1 || now < key(read) + 1);

    // One neuron between its two words, then four, then all eight words in a line, each with its side of a neuron; at last one side of another neuron.
    const A = alone(s), B = four(s), S = shared(s), u1 = flow(lin(p1, 0, 0.8)), u2 = flow(lin(p2, 0.04, 0.62)), part = flow(lin(p3, 0.1, 0.9)), strung = lin(p2, 0.5, 1), first = flow(lin(p2, 0.04, 0.42)), then = flow(lin(p2, 0.22, 0.62)), cut = mixCut(mixCut(A.cut, B.cut, u1), S.cut, u2), tall = cut.tall * cut.z, thin = clamp(s.word * 0.065, 2, 3), most = clamp(s.word * 1.9, 30, 50), Z = { ...fork(s), D: most * 1.2 }, leave = 1 - flow(lin(p4, 0, 0.36)), last = flow(lin(p4, 0.1, 0.6)), rare = C.ramp(RARE.layer / RARE.of);
    UNITS.forEach((unit, i) => {
      const come = i ? flow(stagger(lin(p1, 0.35, 1), (i - 1) / 3, 0.5)) : 1;
      if (come <= 0) return;
      const P = mixStand(i ? B.at[i] : mixStand(A.at, B.at[0], u1), S.at[i], u2, wide ? first : then, wide ? then : first), v = s.to(`v${i}`, on(i, 0) ? 1 : on(i, 1) ? -1 : 0, 0.55), m = Math.abs(v), D = Math.min(P.D, most) * lerp(lerp(0.45, 1, m), 1, u2) * come, x = P.x, y = P.y - v * P.go;
      // Its way from one word to the other, with a mark where it rests.
      const way = (P.words[1][1] - P.words[0][1]) / 2 - tall / 2 - cut.z * 0.35, track = (1 - smooth(lin(p2, 0, 0.3))) * come;
      if (track > 0) {
        const y0 = P.y - way * track, y1 = P.y + way * track;
        if (y - D / 2 > y0) f.string(x, y0, x, y - D / 2, C.rest, { w: 3 });
        if (y + D / 2 < y1) f.string(x, y + D / 2, x, y1, C.rest, { w: 3 });
        const free = smooth(lin(Math.abs(y - P.y) - D / 2, 5, 13)) * track;
        if (free > 0) f.under(() => f.box(x, P.y, Math.min(28, cut.z * 0.7), 3, 1.5, C.ink3, free));
      }
      // The neuron: in its layer's color above zero, slate below. Taken apart, the two are side by side.
      if (part <= 0) f.neuron(x, y, D, v < 0 ? blend(C.lit(DEPTH, 0), C.no, m) : C.lit(DEPTH, m));
      else {
        const [a, b] = [S.ends[2 * i], S.ends[2 * i + 1]], Dk = lerp(D, S.D, part), lit = blend(C.lit(DEPTH, m), full, smooth(lin(p3, 0.05, 0.5))), dark = blend(lit, C.no, smooth(lin(p3, 0.05, 0.5)));
        const stays = i === STAYS[0] ? last : 0, D1 = stays || i === STAYS[0] ? lerp(Dk, Z.D, stays) : Dk * leave;
        if (D1 > 0.5) f.of(i === STAYS[0] && p4 > 0 ? "rare" : `s${i}1`, () => f.neuron(lerp(lerp(x, b[0], part), Z.x, stays), lerp(lerp(y, b[1], part), Z.y, stays), D1, blend(dark, rare, stays)));
        if (leave > 0) f.of(`s${i}0`, () => f.neuron(lerp(x, a[0], part), lerp(y, a[1], part), Dk * leave, lit));
      }
      unit.sides.forEach((q, k) => {
        const id = `s${i}${k}`, lit = s.to(`lit${id}`, on(i, k) ? 1 : 0, 0.3), near = s.at(id), [wx, wy] = P.words[k], wc = chipOf(q.word, cut), grown = lerp(0.7, 1, come) * lerp(0.8, 1, leave), a = smooth(lin(come, 0.1, 0.75)) * smooth(leave), n = 2 * i + k;
        // The strings, from a word to the neuron it shares, or to the side it has for itself.
        const [ex, ey] = S.ends[n], gx = lerp(x, ex, part), gy = lerp(y, ey, part), Dk = lerp(D, S.D, part), shown = Math.max(lit, part), grow = flow(stagger(strung, n / 7, 0.6)) * leave, c = blend(C.rest, full, shown), width = thin * lerp(1, 1.5, lit * (1 - part)) * (1 + 0.5 * near * part);
        if (grow > 0) {
          if (wide) { const y0 = wy + tall / 2, y1 = gy - Dk / 2, mid = (y0 + y1) / 2; f.curve(wx, y0, wx, mid, gx, mid, gx, y1, c, { w: width, t1: grow }); }
          else { const x0 = wx + wc / 2, xe = S.edge, x1 = gx - Dk / 2, mid = (xe + x1) / 2; f.string(x0, wy, xe + 1, wy, c, { w: width, t1: clamp(grow * 3) }); f.curve(xe, wy, mid, wy, mid, gy, x1, gy, c, { w: width, t1: clamp(grow * 1.3 - 0.3) }); }
        }
        // The word: grey, then filled where the neuron rises to it, and slate where it falls to it.
        f.of(id, () => {
          const r = cut.r * cut.z;
          f.cell(wx, wy, wc * grown, tall * grown, blend(blend(C.wash2, C.rest, near * (1 - lit)), full, k ? 0 : lit), { r, a: a * (k ? 1 - lit : 1), id: `m${n}` });
          if (k && lit > 0) f.cell(wx, wy, wc * grown, tall * grown, C.hand, { r, a: a * lit });
        });
        f.word(`${id}w`, q.word, wx, wy, { size: cut.z * grown, weight: 500, tone: !k && lit > 0.5 ? "paper" : "ink", a });
        // At first the whole text stands there, and its words are read one after the other.
        if (!i && p1 < 0.3) words(q.before).reduceRight((right, t, j) => { const seen = s.to(`r${k}${j}`, read.k === k && read.i === 0 && now > read.at + j * pace ? 1 : 0, 0.3); f.word(`${id}b${j}`, t, right, wy, { size: cut.z, align: 1, tone: seen > 0.5 ? "ink" : "ink3", a: lerp(0.8, 1, Math.abs(seen * 2 - 1)) * (1 - smooth(p1 / 0.3)) }); return right - measure(`${t} `, cut.z); }, wx - wc / 2 - SLOT.gap * cut.z);
        const lone = s.step === 0, half = s.step < 2, box = lone ? { x: w / 2, y: P.y + (k ? 1 : -1) * (way / 2 + tall / 2), w, h: way + tall } : half ? { x: wx, y: P.y + (k ? 1 : -1) * (way / 2 + tall / 2), w: Math.max(wc, P.D), h: way + tall } : wide ? { x: wx, y: (wy - tall / 2 + ey + S.D / 2) / 2, w: wc, h: ey + S.D / 2 - wy + tall / 2 } : { x: w / 2, y: wy, w, h: S.ends[1][1] - S.ends[0][1] };
        if (s.step < 3 && (lone ? !i : s.step > 1 || p1 > 0.6)) f.part({ id, ...box, round: 14, ...(s.step === 2 ? { name: q.label, note: `The ${k ? "negative" : "positive"} side of neuron ${unit.n} in layer 2. Label by Claude Haiku 5.5.`, href: `https://neuron-lens.com/qwen3.5-2b/L2/n${unit.n}` } : { name: `“${whole(q)}”`, note: `Activation of neuron ${unit.n} of layer 2 on “${q.word}”: ${q.at.toFixed(1).replace("-", "−")}.`, press: () => start(i, k as 0 | 1) }) });
      });
    });

    // The text that is being read, over all four.
    const band = smooth(lin(p1, 0.65, 0.85)) * (1 - smooth(lin(p2, 0, 0.2))) * (read.alone || st.due ? 0 : 1);
    if (band > 0) {
      const q = UNITS[read.i].sides[read.k], z = fitting([s.text, s.word], (n) => Math.max(...UNITS.flatMap((u) => u.sides.map((t) => measure(`${t.before} ${t.word}`, n)))) + n < w), before = words(q.before), space = measure("a a", z) - 2 * measure("a", z), own = measure(q.word, z), room = (MARK.pad + MARK.room) * z, W = before.reduce((a, t) => a + measure(t, z) + space, 0) + room + own + MARK.pad * z, since = now - read.at, lit = heard ? smooth(lin(now - key(read), 0, 0.2)) : 0, tag = `${read.i}${read.k}`; let x = (w - W) / 2;
      before.forEach((t, j) => { f.word(`t${tag}${j}`, t, x, B.y, { size: z, align: -1, tone: "ink", a: band * smooth(lin(since, j * pace, j * pace + 0.2)) }); x += measure(t, z) + space; });
      x += room;
      if (read.k) f.cell(x + own / 2, B.y, (own + 2 * MARK.pad * z) * lerp(0.7, 1, lit), MARK.tall * z * lerp(0.7, 1, lit), C.hand, { r: MARK.r * z, a: band * lit }); else mark(f, x, B.y, own, z, full, band * lit, lerp(0.7, 1, lit));
      f.word(`t${tag}w`, q.word, x + own / 2, B.y, { size: z, weight: 500, tone: read.k || lit < 0.5 ? "ink" : "paper", a: band * (s.still ? 1 : smooth(lin(now, key(read) - 0.05, key(read) + 0.15))) });
    }

    // One side of a neuron that adds two unrelated things at once.
    if (p4 > 0.4) {
      RARE.adds.forEach((t, k) => {
        const q = Z.chips[k], id = `add${k}`, down = flow(lin(p4, 0.5 + 0.06 * k, 0.8 + 0.06 * k)), a = smooth(lin(p4, 0.74 + 0.06 * k, 0.92 + 0.06 * k)), dx = (k ? 1 : -1) * Z.D * 0.2, y0 = Z.y + Math.sqrt((Z.D / 2) ** 2 - dx * dx), y1 = q.y - q.h / 2, m = (y0 + y1) / 2;
        f.curve(Z.x + dx, y0, Z.x + dx, m, q.x, m, q.x, y1, rare, { w: thin * 1.5 * (1 + 0.4 * s.at(id)), t1: down });
        f.of(id, () => f.cell(q.x, q.y, q.w * lerp(0.7, 1, a), q.h * lerp(0.7, 1, a), rare, { r: Z.z * 0.5, a }));
        f.word(id, t, q.x, q.y, { size: Z.z * lerp(0.7, 1, a), weight: 600, tone: "paper", a });
        if (p4 >= 1) f.part({ id, ...q, round: Z.z * 0.5, name: t, note: "Ablating the neuron makes these tokens less likely." });
      });
      if (p4 >= 1) f.part({ id: "rare", x: Z.x, y: Z.y, w: Z.D, h: Z.D, round: Z.D / 2, name: `Neuron ${RARE.n} of layer ${RARE.layer} in Llama 3.1 8B`, note: "Its negative side. At most about 1% of randomly sampled sides in four models promote two unrelated concepts.", href: "https://alignment.anthropic.com/2026/neuron-basis-theory/" });
    }

    // Where the question of how many jobs a side has is counted.
    const y = h - s.big * 0.95, seen = smooth(lin(p3, 0.75, 1)) * (1 - smooth(lin(p4, 0, 0.16)));
    if (seen > 0) { label(f, "superposition", "Superposition", w / 2, y, s, { strong: true, a: seen, opens: true, near: s.at("superposition") }); if (s.step === 2) f.part({ id: "superposition", x: w / 2, y, w: measure("Superposition", s.big, 600, true) + s.big * 2.2, h: Math.max(40, s.big * 1.7), round: 12, name: "Superposition", note: "The share of monosemantic sides is disputed. Estimates for one model range from 49% to 90%.", to: "superposition" }); }
  },
} satisfies Scene;
