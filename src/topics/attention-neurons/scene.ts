import { blend } from "../../engine/colour";
import { label, type Curve, on as along, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, settle, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import data from "./data.json";
import map from "./map.json";
import { arch, CHIP, chipW, halves, mixed, PLACES as D, says as next, saysW, tri, type Spot, unit } from "./parts";

// One computation of Qwen3.5-2B on “Fact: the capital of the state containing Dallas is”, all of it measured (data.json).
// A thread goes from “Dallas” over to “is”, and on it stands the neuron that carries what the one word gives to the other.
interface State { id: string; name: string; neuron: number; city: string; value: number; next: [string, number][]; also?: [string, string, number] }
const STATES = data.tiles as unknown as State[], TEXAS = STATES[0];
const LEADS = [["Fact: the capital", "of the state", "containing"], ["Fact: the capital of", "the state containing"], ["Fact: the capital of the state containing"]], SHORT = [LEADS[2][0], "… the state containing", "… containing", ""];
const share = (p: number) => `${Math.round(p * 100)}%`;
/** The layers of Qwen3.5-2B with gated attention: OV neurons only. */
const GATED = new Set([3, 7, 11, 15, 19, 23]);

/** The map (scripts/data/states.mjs): each dot's column and row, and which of the states it is in. */
const { cols: COLS, rows: ROWS } = map, DOTS = Array.from({ length: map.dots.length / 3 }, (_, i) => ({ x: map.dots[3 * i] + 0.5, y: map.dots[3 * i + 1] + 0.5, k: STATES.findIndex((t) => t.id === map.states[map.dots[3 * i + 2]]) }));
const LAND = STATES.map((_, k) => { const own = DOTS.filter((d) => d.k === k), xs = own.map((d) => d.x), ys = own.map((d) => d.y), at = { x: xs.reduce((a, b) => a + b, 0) / own.length, y: ys.reduce((a, b) => a + b, 0) / own.length }; return { ...at, x0: Math.min(...xs) - 0.5, x1: Math.max(...xs) + 0.5, y0: Math.min(...ys) - 0.5, y1: Math.max(...ys) + 0.5 }; });
/** The map comes up from Texas outward. */
const LATE = DOTS.map((d) => Math.hypot(d.x - LAND[0].x, d.y - LAND[0].y) / 48);

/** Where everything stands: the words in a line, and how high the thread goes over from the one to the other. */
interface Line { dallas: Rect; is: Rect; says: Rect; high: number; d: number; size: number; lead: string[]; leadAt: Spot; align: -1 | 0 | 1; name: number }
const markOf = (s: Play) => clamp(s.word * 1.2, 26, 42);
function line(s: Play): Line {
  const { w, h } = s, size = s.word, ch = size * CHIP, wd = chipW("Dallas", size), wi = chipW("is", size), wa = saysW("Austin", "42%", size) * 1.08, d = markOf(s), name = d / 2 + s.big * 1.05, top = name + s.big * 0.6;
  if (s.wide) {
    const lead = LEADS[h > 330 ? 0 : 1], lw = Math.max(...lead.map((t) => measure(t, size))), on = size * 0.5, off = size * 1.5, rest = lw + on + wd + wi + off + wa, gap = clamp(w - rest, size * 5, Math.min(size * 17, h * 1.15)), high = Math.min((gap + (wd + wi) / 2) * 0.46, h - top - ch * 1.2), all = rest + gap, x0 = (w - all) / 2, y = (h + high + top) / 2 - ch * 0.1, dx = x0 + lw + on + wd / 2, ix = dx + wd / 2 + gap + wi / 2;
    return { dallas: { x: dx, y, w: wd, h: ch }, is: { x: ix, y, w: wi, h: ch }, says: { x: ix + wi / 2 + off + wa / 2, y, w: wa, h: ch }, high, d, size, lead, leadAt: { x: x0 + lw, y: y - (lead.length - 1) * size * 1.36 }, align: 1, name };
  }
  // Upright: the sentence, the two words with the thread between them, and the next word under “is”.
  const lead = measure(LEADS[2][0], size) <= w ? LEADS[2] : LEADS[1], over = lead.length * size * 1.4, side = Math.max(0, (w - Math.max(size * 21, w * 0.8)) / 2), dx = side + wd / 2, ix = w - side - Math.max(wi, wa) / 2, free = h - over - top - 2 * ch, gap = clamp(free * 0.14, 10, 44), high = clamp(free - 2.4 * gap, 40, (ix - dx) * 0.6), all = over + gap + top + high + 2 * ch + gap * 1.2, y0 = (h - all) / 2, y = y0 + over + gap + top + high + ch / 2;
  return { dallas: { x: dx, y, w: wd, h: ch }, is: { x: ix, y, w: wi, h: ch }, says: { x: ix, y: y + ch + gap * 1.2, w: wa, h: ch }, high, d, size, lead, leadAt: { x: side, y: y0 + size * 0.7 }, align: -1, name };
}
/** The line drawn together at the top, and the map under it. */
interface Chart extends Omit<Line, "lead"> { lead: string; pitch: number; at: (c: { x: number; y: number }) => Spot }
function chart(s: Play): Chart {
  const { w, h } = s, most = (z: number) => Math.max(...STATES.map((t) => saysW(t.next[0][0], share(t.next[0][1]), z))), name = (d: number) => d / 2 + s.big * 0.85;
  const under = (top: number) => { const pitch = Math.min((h - top) / ROWS, w / COLS, 15), x0 = (w - pitch * COLS) / 2, y0 = top + (h - top - pitch * ROWS) / 2; return { pitch, at: (c: { x: number; y: number }) => ({ x: x0 + c.x * pitch, y: y0 + c.y * pitch }) }; };
  if (s.wide) {
    const size = fitting([Math.min(s.word, s.big * 1.15), s.big, s.small], (z) => measure(SHORT[1], z) + chipW("Dallas", z) + chipW("is", z) + most(z) + z * 8 <= w), ch = size * CHIP, d = size * 1.15, wd = chipW("Dallas", size), wi = chipW("is", size), wa = most(size), gap = size * 5.2, off = size * 1.2, lead = SHORT.find((t) => measure(t, size) + (t ? size * 0.5 : 0) + wd + wi + wa + gap + off <= w)!, wl = lead ? measure(lead, size) + size * 0.5 : 0, x0 = (w - wl - wd - wi - wa - gap - off) / 2, high = size * 0.55, y = name(d) + s.big * 0.55 + high + ch / 2, dx = x0 + wl + wd / 2, ix = dx + wd / 2 + gap + wi / 2;
    return { dallas: { x: dx, y, w: wd, h: ch }, is: { x: ix, y, w: wi, h: ch }, says: { x: ix + wi / 2 + off + wa / 2, y, w: wa, h: ch }, high, d, size, lead, leadAt: { x: x0, y }, align: -1, name: name(d), ...under(y + ch / 2 + size * 0.7) };
  }
  const size = s.word, ch = size * CHIP, d = size * 1.2, wd = chipW("Dallas", size), wi = chipW("is", size), lead = h > 400 ? SHORT.find((t) => measure(t, size) <= w)! : "", top = lead ? size * 1.7 : 0, gap = Math.min(w - wd - wi, size * 6.5), x0 = (w - wd - wi - gap) / 2, high = size * 0.7, y = top + name(d) + s.big * 0.55 + high + ch / 2, wa = Math.max(most(size), Math.min(w * 0.62, size * 11)), ya = y + ch * 1.36;
  return { dallas: { x: x0 + wd / 2, y, w: wd, h: ch }, is: { x: x0 + wd + gap + wi / 2, y, w: wi, h: ch }, says: { x: w / 2, y: ya, w: wa, h: ch }, high, d, size, lead, leadAt: { x: w / 2, y: size * 0.6 }, align: 0, name: name(d), ...under(ya + ch / 2 + size * 0.8) };
}
/** Two models, layer by layer: a square for a layer's OV neurons, ▲ for its K and ▼ for its Q neurons. */
function score(s: Play) {
  const { w, h } = s, names = s.big, head = names * 1.7;
  if (s.wide) {
    const side = measure("OV", s.small, 600) + s.small * 1.2, pitch = Math.min((w - side) / 24, (h - 2 * head) / 6.9, 48), x0 = (w - side - pitch * 24) / 2 + side, block = head + 3 * pitch, gap = Math.min(h - 2 * block, pitch * 1.3), y0 = (h - 2 * block - gap) / 2;
    return { pitch, names, side: x0 - s.small * 0.7, at: (m: number, r: number, l: number) => ({ x: x0 + (l + 0.5) * pitch, y: y0 + m * (block + gap) + head + (r + 0.5) * pitch }), name: (m: number) => ({ x: x0 + pitch * 0.2, y: y0 + m * (block + gap) + names * 0.55 }), align: -1 as const, row: (m: number, r: number) => ({ x: w / 2, y: y0 + m * (block + gap) + head + (r + 0.5) * pitch, w: pitch * 24, h: pitch }) };
  }
  const pitch = Math.min((h - head) / 24, w / 9), across = Math.min(w / 7.4, pitch * 2.4), xs = [w / 2 - across * 1.85, w / 2 + across * 1.85], z = fitting([names, s.small], (k) => measure("Inkling 2 Mini", k, 600) <= across * 3.5), y0 = head + (h - head - pitch * 24) / 2;
  return { pitch: Math.min(pitch, across), names: z, side: null, at: (m: number, r: number, l: number) => ({ x: xs[m] + (r - 1) * across, y: y0 + (l + 0.5) * pitch }), name: (m: number) => ({ x: xs[m], y: names * 0.6 }), align: 0 as const, row: (m: number, r: number) => ({ x: xs[m] + (r - 1) * across, y: y0 + pitch * 12, w: across, h: pitch * 24 }) };
}
const KINDS = [["OV neurons", "ov-neuron"], ["K neurons", "k-and-q-neurons"], ["Q neurons", "k-and-q-neurons"]] as const, COUNTS = [["49,152", "36,864", "36,864"], ["", "49,152", "147,456"]], ABOUT = [["2,048 in each of the 24 layers.", "2,048 in each of the 18 Gated DeltaNet layers. The 6 gated attention layers have none.", "2,048 in each of the 18 Gated DeltaNet layers. The 6 gated attention layers have none."], ["All 24 layers gate the attention output.", "Goodfire trained 2,048 per layer.", "Goodfire trained 6,144 per layer."]];

export default {
  secs: [0, 1.2, 1, 2, 2],
  live: true,
  controls: [{ kind: "choice", id: "texas", label: "The Texas neuron", from: 2, until: 2, value: "off", options: [{ value: "on", label: "Texas on" }, { value: "off", label: "Texas off" }] }],
  draw(f, s) {
    const C = s.C, st = s.state, p1 = s.p(1), p3 = s.p(3), p4 = s.p(4), e3 = flow(lin(p3, 0, 0.5)), leave = smooth(lin(p4, 0, 0.24)), here = 1 - leave, rise = s.still ? 1 : clamp((s.t - 0.55) / 1.5), blue = C.ramp(D);
    const A = line(s), M = chart(s), S = score(s), size = lerp(A.size, M.size, e3), dallas = mixed(A.dallas, M.dallas, e3), is = mixed(A.is, M.is, e3), says = mixed(A.says, M.says, e3), high = lerp(A.high, M.high, e3), d = lerp(A.d, M.d, e3);
    const way = arch(dallas.x, is.x, dallas.y - dallas.h / 2 + 2, high), [go, on] = halves(way), top = along(way, 0.5), W = clamp(size * 0.32, 5, 12);

    // Which state's neuron stands on the thread: Texas until the map is there, then the one that is chosen.
    const picked = s.step >= 3 && (s.still || p3 > 0.9) ? (st.tile ?? "GA") : "TX", off = s.step === 2 && st.texas !== "on" ? 1 : 0, dark = s.to("off", off, 0.5), ins = STATES.map((t) => s.to(`in-${t.id}`, picked === t.id ? 1 : 0, 0.7)), best = ins.reduce((b, u, i) => (u > ins[b] ? i : b), 0), now = STATES[best], full = clamp(ins[best] * 2 - 1);

    // The map. Each state with a neuron is lit, and the chosen one is as bright as its neuron.
    if (p3 > 0.2 && p4 < 0.4) {
      const a = 1 - smooth(lin(p4, 0, 0.3)), wave = lin(p3, 0.3, 0.95), nears = STATES.map((t) => s.at(`t${t.id}`)), tone = STATES.map((_, k) => C.lit(D, lerp(0.3 + 0.3 * nears[k], 1, ins[k]))), z = STATES.map((_, k) => M.pitch * lerp(0.62, 0.8, ins[k])), rest = C.wash2;
      DOTS.forEach((o, i) => { const u = smooth((wave * 1.5 - LATE[i]) / 0.5); if (u <= 0) return; const q = M.at(o); f.dot(q.x, q.y, (o.k < 0 ? M.pitch * 0.5 : z[o.k]) * u, o.k < 0 ? rest : tone[o.k], a); });
      // From the chosen state to its neuron.
      const from = smooth(lin(p3, 0.7, 0.95));
      ins.forEach((u, k) => { const t = smooth(u) * from; if (t < 0.02) return; const q = M.at(LAND[k]), y1 = top.y + d * 0.4; f.curve(q.x, q.y, q.x, lerp(q.y, y1, 0.5), top.x, lerp(q.y, y1, 0.42), top.x, y1, blue, { w: Math.max(3, W * 0.5), t1: t, a: a * smooth(u * 3), silk: true, yarn: 20 + k }); });
    }

    // The thread: violet at the word that gives, in the layer's color at the neuron, cyan at the next word.
    const flowing = lerp(1, 0.35 + 0.65 * full, smooth(lin(p3, 0.9, 1))) * (1 - dark), run = s.still ? -1 : ((s.t - 2) % 3.4) / 1.7;
    if (here > 0) {
      const piece = (c: Curve, t: number, c0: number, c1: number, k: number, yarn: number, a = 1) => { if (t <= 0.002) return; const q = run * 3 - k; f.curve(...c, C.ramp(c0), { to: C.ramp(c1), w: W, t1: t, a: here * a, silk: true, yarn, run: k * 200, pulse: run > 0 && q > 0 && q < 1 && t > 0.99 ? q : -1, lit: 1 }); };
      piece(go, smooth(lin(rise, 0, 0.36)), 0, D, 0, 3); piece(on, smooth(lin(rise, 0.32, 0.66)) * (1 - dark), D, lerp(D, 1, 0.5), 1, 3);
      const x = s.wide ? says.x : is.x; piece([is.x, is.y, lerp(is.x, x, 0.4), lerp(is.y, says.y, 0.4), lerp(is.x, x, 0.6), lerp(is.y, says.y, 0.6), x, says.y], smooth(lin(rise, 0.62, 0.84)), lerp(D, 1, 0.5), 1, 2, 9, lerp(0.3, 1, flowing));
    }
    // The words.
    const chip = (id: string, t: string, r: Rect, lit: number) => { if (here <= 0) return; f.cell(r.x, r.y, r.w, r.h, blend(C.wash2, C.ramp(0), lit), { r: size * 0.5, a: here, id }); f.word(id, t, r.x, r.y, { size, weight: 500, tone: lit > 0.5 ? "paper" : "ink", a: here }); };
    f.of("dallas", () => chip("dallas", "Dallas", dallas, 1)); f.of("is", () => chip("is", "is", is, 0));
    A.lead.forEach((t, i) => f.word(`lead${i}`, t, A.leadAt.x, A.leadAt.y + i * A.size * 1.36, { size: A.size, align: A.align, tone: "ink2", a: 1 - smooth(p3 * 7) }));
    if (M.lead) f.word("lead", M.lead, M.leadAt.x, M.leadAt.y, { size: M.size, align: M.align, tone: "ink2", a: smooth(lin(p3, 0.4, 0.6)) * here });

    // The K neuron stands where the thread leaves, the Q neuron where it arrives. At the end the three are among layer 20's.
    const col = flow(lin(p4, 0.04, 0.46)), small = S.pitch * 0.66, foot = 0.16, away = 1 - smooth(lin(p3, 0, 0.22)), both = [along(way, foot), along(way, 1 - foot)];
    // Under a narrow arch there is no room for their names: the line under the title has their signs.
    const named = smooth(s.to("named", both[1].x - both[0].x - 2 * d * 0.95 - measure("K neuron", s.small) - measure("Q neuron", s.small) > s.small * 0.8 ? 1 : 0, 0.3));
    both.forEach((q, i) => {
      const id = i ? "q" : "k", end = S.at(0, 1 + i, 20), up = settle(lin(p1, 0.2 + 0.24 * i, 0.66 + 0.24 * i)), x = p4 > 0 ? lerp(top.x, end.x, col) : q.x, y = p4 > 0 ? lerp(top.y, end.y, col) : q.y, z = p4 > 0 ? small * 1.2 * smooth(lin(p4, 0.08, 0.34)) : d * 1.36 * up * away * (1 + 0.1 * s.at(id));
      f.of(id, () => tri(f, !i, x, y, z, blue, { id: i ? "query35" : "key35" }));
      const a = smooth(lin(p1, 0.5 + 0.24 * i, 0.8 + 0.2 * i)) * away * named; if (a > 0) label(f, `kind-${id}`, i ? "Q neuron" : "K neuron", q.x + (i ? -1 : 1) * d * 0.95, q.y + d * 0.1, s, { align: i ? 1 : -1, a });
    });
    { const home = S.at(0, 0, 20), x = lerp(top.x, home.x, col), y = lerp(top.y, home.y, col), z = lerp(d * settle(lin(rise, 0.26, 0.5)) * (1 + 0.1 * s.at("v")), small, col);
      f.of("v", () => unit(f, "ov", x, y, z, C.lit(D, lerp(1, 0.2, dark)), { id: "ov549" }));
      const said = smooth(lin(rise, 0.4, 0.62)) * here; label(f, "kind-v", "OV neuron", top.x, top.y + d * 0.5 + s.small * 0.95, s, { a: smooth(lin(p1, 0.6, 0.9)) * away });
      STATES.forEach((t, k) => { const a = k ? smooth(ins[k] * 3 - 2) : smooth(ins[0] * 3 - 2); if (a > 0) f.word(`name${t.id}`, t.name, top.x, top.y - lerp(A.name, M.name, e3), { size: s.big, weight: 600, display: true, tone: dark > 0.5 ? "ink3" : "ink", a: a * said }); }); }

    // The next word.
    if (here > 0) { const p = s.to("p", dark > 0.5 && p3 <= 0 ? data.off : now.next[0][1], 0.5), word = now.next[0][0]; next(f, s, `says-${word}`, word, p, says, { size, show: s.still ? 1 : flow(smooth(lin(rise, 0.74, 1))), a: here * smooth(rise * 5 - 3), said: smooth(full), id: "answer" }); }

    // The two models.
    if (p4 > 0) for (let m = 0; m < 2; m += 1) {
      const n = S.name(m), a = smooth(lin(p4, 0.44 + 0.2 * m, 0.68 + 0.2 * m)); label(f, `model${m}`, m ? "Inkling 2 Mini" : "Qwen3.5-2B", n.x, n.y, s, { strong: true, size: S.names, align: S.align, a });
      for (let r = 0; r < 3; r += 1) {
        if (S.side !== null) label(f, `row${m}${r}`, ["OV", "K", "Q"][r], S.side, S.at(m, r, 0).y, s, { align: 1, a });
        for (let l = 0; l < 24; l += 1) {
          if ((!m && r && GATED.has(l)) || (!m && l === 20)) continue;
          const u = flow(stagger(lin(p4, 0.32 + 0.14 * m, 0.84 + 0.14 * m), Math.abs(l - 20) / 20, 0.6)), at = S.at(m, r, l), z = small * u * (1 + 0.14 * s.at(`row${m}${r}`)), c = C.ramp(l / 23); if (u <= 0) continue;
          if (!r) unit(f, "ov", at.x, at.y, z, c); else tri(f, r === 1, at.x, at.y, z * 1.2, m ? C.ink : c);
        }
      }
      if (s.step === 4) for (let r = 0; r < 3; r += 1) f.part({ id: `row${m}${r}`, ...S.row(m, r), round: 10, name: `${COUNTS[m][r]} ${KINDS[r][0]}`.trim(), note: ABOUT[m][r], to: KINDS[r][1] });
    }

    // What can be pressed.
    const least = Math.max(44, d * 1.3);
    if (s.step < 3) {
      f.part({ id: "dallas", ...dallas, round: size * 0.5, name: "“Dallas”", note: "The prompt names the city and never mentions Texas." });
      f.part({ id: "is", ...is, round: size * 0.5, name: "“is”", note: "The last token. The next token is predicted from here." });
      f.part({ id: "says", ...says, round: size * 0.5, name: off ? "“Austin” at 9%" : "“Austin” at 42%", note: off ? "It is still the top token. Other neurons also carry information about Dallas." : "The top token and the correct answer.", to: "logits" });
      if (s.step) {
        f.part({ id: "k", ...both[0], w: least, h: least, round: 12, name: "A K neuron", note: "Activation 0.49 on “Dallas” and at most 0.22 on any other token.", to: "k-and-q-neurons" });
        f.part({ id: "q", ...both[1], w: least, h: least, round: 12, name: "A Q neuron", note: "Activation 6.6 on “is”. This pair contributes 6.2 of the Texas neuron’s 13.5. Other pairs contribute the rest.", to: "k-and-q-neurons" });
      }
      f.part({ id: "v", x: top.x, y: top.y, w: least, h: least, round: 14, name: "OV neuron 549 of layer 20", ...(s.step === 2 ? { note: off ? "Ablated at “is”. Press to restore it." : "Activation 13.5. Press to ablate it.", on: !off, press: () => s.dial("texas", off ? "on" : "off") } : { note: "Activation 13.5 here. It also fires for Houston and El Paso and is near zero for Seattle.", to: "ov-neuron" }) });
    }
    if (s.step === 3) {
      f.part({ id: "says", ...says, round: size * 0.5, name: "The next token", note: "We tested 29 neurons in place of the Texas one. For these 15 a city in their state ranked first and for 9 the capital.", to: "logits" });
      f.part({ id: "v", x: top.x, y: top.y, w: least, h: least, round: 12, name: `OV neuron ${now.neuron}`, note: now.also ? `Set to ${now.value} as on ${now.city}. It also fires for ${now.also[0]}.` : now.id === "TX" ? "The neuron that is active in the original run." : `Set to ${now.value} as on ${now.city}.`, href: `https://neuron-lens.com/qwen3.5-2b/L20/ov${now.neuron}` });
      STATES.forEach((t, k) => { const L = LAND[k], a = M.at({ x: L.x0, y: L.y0 }), b = M.at({ x: L.x1, y: L.y1 }); f.part({ id: `t${t.id}`, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.x - a.x, h: b.y - a.y, round: 8, name: `The ${t.name} neuron`, on: picked === t.id, note: picked === t.id ? (t.id === "TX" ? "The neuron that is active in the original run." : `Set to ${t.value} as on ${t.city}.`) : t.id === "TX" ? "Press to restore the original run." : "Press to activate this one instead.", press: () => { st.tile = t.id; } }); });
    }
  },
} satisfies Scene;
