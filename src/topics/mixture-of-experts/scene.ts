import { blend } from "../../engine/colour";
import { label, rowPlan, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import data from "./data.json";

// OLMoE-1B-7B: 16 layers, in each 64 experts and a router. The picture is layer 8: first nine of its experts, close up, then
// all 64; at the end all layers. The words are the second to the fifth of the sentence, as the data have them.
const WORDS = ["owl", "sleeps", "by", "day"], FROM = 1, LAYERS = 16, HERE = 8, depth = (l: number) => l / (LAYERS - 1), D = depth(HERE);
const TOP = (data.top as number[][][]).map((l) => l.slice(FROM, FROM + 4)), SHARE = (data.share as number[][]).slice(FROM, FROM + 4), TOOK = data.took as ([number, string, number, number] | null)[];
/** The experts that take nearly all of one kind of text, from the top of the field down. */
const KINDS = [{ name: "Code", e: 3 }, { name: "Science", e: 14 }, { name: "Spanish", e: 33 }, { name: "Numbers", e: 45 }];
const OF: Record<string, string> = { code: "code", science: "science", spanish: "Spanish", numbers: "numbers", story: "stories", names: "names" };
/** The kinds in a row: in the order of their experts' columns. */
const ROW = [2, 0, 3, 1];
/** How much of its seat an expert leaves free: one that is off, and one that is on. */
const OFF = 0.24, ON = 0.12;
/** The nine that are seen close up stand round this one. */
const MID = 13, MC = MID % 8, MR = Math.floor(MID / 8), close9 = (e: number) => Math.abs((e % 8) - MC) < 2 && Math.abs(Math.floor(e / 8) - MR) < 2;
const pc = (p: number) => `${Math.round(p * 100)}%`;
const mix = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function plan(s: Play) {
  const { w, h, wide, big } = s, chip = (t: string, z: number) => measure(t, z, 600) + z * 1.24, names = KINDS.map((k) => k.name), rw = measure("Router", big, 600) + big * 1.6;
  if (wide) {
    const size = fitting([s.word, big, s.small], (q) => 4 * q * 1.95 + 3 * 12 <= h), ch = size * 1.95, cw = Math.max(...names.map((t) => chip(t, size))), free = w - cw - rw - 76, fh = h >= 330 ? Math.min(h - 4, free) : h - 4, fw = h >= 330 ? fh : Math.min(w * 0.52, h * 1.8, free), high = fh - (Math.min(fw, fh) / 8) * OFF;
    const kp = Math.min((high - ch) / 3, size * 3.4), column = (list: string[]) => list.map((t, j): Rect => { const q = chip(t, size); return { x: q / 2, y: h / 2 + (j - 1.5) * kp, w: q, h: ch }; }), kinds = column(names), words = column(WORDS), left = w - fw;
    const router = { x: cw + (left - cw - rw) * 0.36 + rw / 2, y: h / 2, w: rw, h: high };
    // Close up: the word, the router and the nine, as large as the room lets them be.
    const q = chip("owl", size), pitch = Math.min((h - 8) / 3.05, w * 0.115), side = 3 * pitch, go = clamp((w * 0.88 - q - rw - side) / 2, 50, 300), x0 = (w - q - rw - side - 2 * go) / 2;
    return { wide, size, kindSize: size, words, kinds, router, one: { x: q / 2, y: h / 2, w: q, h: ch }, field: { x: w - fw / 2, y: h / 2, w: fw, h: fh }, near: { chip: { x: x0 + q / 2, y: h / 2, w: q, h: ch }, router: { x: x0 + q + go + rw / 2, y: h / 2, w: rw, h: side - pitch * ON }, x: x0 + q + rw + 2 * go + side / 2, y: h / 2, pitch } };
  }
  // In a tall room everything goes down: the words in a row, the router across, and the field.
  const size = fitting([s.word, big, s.small], (q) => rowPlan(WORDS, 0, 0, { size: q }).w <= w), kindSize = fitting([s.word, big, s.small], (q) => rowPlan(names, 0, 0, { size: q }).w <= w), ch = size * 1.95, rh = big * 1.95, air = clamp(h * 0.075, 14, 64), top = ch + 2 * air + rh, fh = h - top;
  const words = rowPlan(WORDS, w / 2, ch / 2, { size, w }).chips, many = rowPlan(ROW.map((j) => names[j]), w / 2, ch / 2, { size: kindSize, w }), kinds: Rect[] = [];
  // Where there is much room the kinds stand apart, each over its part of the field.
  many.chips.forEach((r, i) => { kinds[ROW[i]] = many.w < w * 0.8 ? { ...r, x: (w * (i + 0.5)) / 4 } : r; });
  const q = chip("owl", size), pitch = Math.min(w * 0.27, (h - ch - rh) * 0.235), side = 3 * pitch, go = clamp((h - ch - rh - side) / 2, 20, 130), y0 = (h - ch - rh - side - 2 * go) / 2, one = { x: w / 2, y: ch / 2, w: q, h: ch };
  return { wide, size, kindSize, words, kinds, router: { x: w / 2, y: ch + air + rh / 2, w, h: rh }, one, field: { x: w / 2, y: h - fh / 2, w, h: fh }, near: { chip: { ...one, y: y0 + ch / 2 }, router: { x: w / 2, y: y0 + ch + go + rh / 2, w: side - pitch * ON, h: rh }, x: w / 2, y: y0 + ch + rh + 2 * go + side / 2, pitch } };
}
const seat = (F: Rect, e: number) => ({ x: F.x + ((e % 8) - 3.5) * (F.w / 8), y: F.y + (Math.floor(e / 8) - 3.5) * (F.h / 8) });
const WAY = [0, 1.35, 0.75, 0.82, 1.8], BACK = [0, 0.85, 0.55, 0.6, 1.2], SECS = [...WAY];

export default {
  secs: SECS,
  draw(f, s) {
    // The ways back are short, and who goes on early need not wait.
    WAY.forEach((t, i) => { SECS[i] = s.step === i ? t : BACK[i]; });
    const C = s.C, P = plan(s), { wide, near: Z, field: F, size } = P, st = s.state, p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), p4 = s.p(4), zoom = flow(clamp(p1 / 0.96)), talk = flow(clamp(p2 / 0.92)), turn = flow(clamp(p3 / 0.95)), out = flow(clamp((p4 - 0.04) / 0.74));
    const over = (id: string) => (s.near.startsWith(id) && !s.touch ? Number(s.near.slice(id.length)) : -1), into = (i: number) => (wide ? i : ROW[i]);

    // Who is sent: a word (0 to 3), later a kind of text (4 to 7), nobody while they change places; a moment later, where to.
    if (st.was !== s.step) { if (s.step < 2) st.word = 0; else if (s.step === 2 && st.was < 2) st.word = 1; st.word ??= 1; st.was = s.step; }
    const word: number = s.step === 2 && over("word") >= 0 ? over("word") : st.word, kind: number = s.step === 3 && over("kind") >= 0 ? over("kind") : (st.kind ?? 2);
    if (!st.landed && (s.still || (s.t > 0.05 && s.here > 0.999))) st.landed = true; // on the way in the pieces land first
    const now = !st.landed || s.step === 4 || (s.step === 3 && p3 < 0.84) || (s.step < 3 && p3 > 0.45) || p4 > 0.08 ? -1 : s.step === 3 ? 4 + kind : s.step === 2 && p2 > 0.9 ? word : 0;
    if (st.now !== now || st.t0 === undefined) { st.t0 = s.t; st.now = now; }
    const go = s.still ? 9 : s.t - st.t0;
    if (go > 0.22 || now < 0) st.deep = now;
    const deep: number = st.deep ?? -1, sent = Array.from({ length: 8 }, (_, i) => s.to(`in${i}`, i === now ? 1 : 0, i === now ? 0.35 : 0.25));

    // Every word's chip: first there is only “owl”, the others come out from behind it; then each becomes a kind of text.
    // The one that is chosen goes along to the end, where it stands after the number of the weights that work on it.
    const owl = mix(Z.chip, P.one, zoom), ch = size * 1.95, few = "1.3 billion for", y1 = wide ? s.h / 2 - ch * 0.62 : ch / 2, y2 = y1 + ch * (wide ? 1.24 : 1.1), tw = measure(WORDS[word], size, 600) + size * 1.24, tag: Rect = { x: s.to("tag", measure(few, size, 600) + size * 0.42 + tw / 2, 0.25), y: y2, w: s.to("tagw", tw, 0.25), h: ch };
    const chips = WORDS.map((_, i) => { const r = mix(mix(owl, P.words[i], talk), P.kinds[into(i)], turn); return i === word ? mix(r, tag, out) : r; }), place = (i: number) => (i < 4 ? chips[i] : P.kinds[i - 4]);

    // From the one who is sent to the router.
    const R = mix(Z.router, P.router, zoom), here = 1 - smooth(p4 / 0.28), hue = C.lit(D, 0.8), big0 = clamp(Z.pitch * 0.036, 3.5, 6.5), cell = Math.min(F.w, F.h) / 8, thin = lerp(big0, clamp(cell * 0.066, 3, 4.5), zoom);
    for (let i = 0; i < 8; i += 1) { const t = s.to(`go${i}`, i === now ? 1 : 0, i === now ? 0.35 : 0.22), r = place(i); if (t > 0.01) { if (wide) f.string(r.x + r.w / 2 - 6, r.y, R.x - R.w / 2 + 12, r.y, hue, { w: thin, t1: t }); else f.string(r.x, r.y + r.h / 2 - 6, r.x, R.y - R.h / 2 + 8, hue, { w: thin, t1: t }); } }

    // The experts: nine close up, and as the picture draws back all 64.
    const px1 = F.w / 8, py1 = F.h / 8, px = Z.pitch * (px1 / Z.pitch) ** zoom, py = Z.pitch * (py1 / Z.pitch) ** zoom, end = seat(F, MID), ax = lerp(Z.x, end.x, (Z.pitch - px) / (Z.pitch - px1)), ay = lerp(Z.y, end.y, (Z.pitch - py) / (Z.pitch - py1));
    const spot = (e: number) => ({ x: ax + ((e % 8) - MC) * px, y: ay + (Math.floor(e / 8) - MR) * py });
    // What comes into the room is there once it is wholly in it.
    const inside = (q: { x: number; y: number }, bx: number, by: number, y0 = 0, sx = 0, sy = 0) => smooth(Math.min((q.x + sx) / bx, (s.w + sx - q.x) / bx, (q.y + sy - y0) / by, (s.h + sy - q.y) / by) * 1.4 + 0.3), last = wide ? P.router.x + P.router.w / 2 : P.router.y + P.router.h / 2, air = Math.min(((wide ? F.x - F.w / 2 : F.y - F.h / 2) - last) * 0.75, 70), past = wide ? R.x + R.w / 2 + air : R.y + R.h / 2 + air; // beside the router there is always room for what leaves it
    const clears = (q: { x: number; y: number }) => smooth((wide ? (q.x - past) / px : (q.y - past) / py) * 1.4 + 0.3), seen = (e: number) => (close9(e) || zoom >= 1 ? 1 : smooth(zoom * 5) * Math.min(inside(spot(e), px, py), clears(spot(e))));

    // From the router to the experts it picks, each stream as wide as its share. They leave it side by side, and go to their experts between and behind the others, so that none lies on another.
    if (deep >= 0) st.source = deep;
    const S = place(st.source ?? 0), v0 = wide ? S.y : S.x, along = (q: { x: number; y: number }) => (wide ? q.x : q.y), across = (q: { x: number; y: number }) => (wide ? q.y : q.x), leave = along(R) + (wide ? R.w : R.h) / 2 - 10, near9 = wide ? MC : MR, edge = (c: number) => (wide ? ax + (c - near9 - 0.5) * px : ay + (c - near9 - 0.5) * py);
    if (s.step < 2 && p2 <= 0) s.set("from", v0);
    const at0 = s.to("from", v0, 0.3), gate = Array.from({ length: Math.max(0, near9 - 1) }, (_, i) => near9 - 2 - i).reduce((g, c) => lerp(g, edge(c), seen(wide ? MR * 8 + c : c * 8 + MC)), edge(near9 - 1)), /* they turn before the first column that is there */ size1 = (q: number) => lerp(big0, clamp(q * clamp(cell * 0.85, 30, 62), 1.6, 8), zoom);
    const sent1 = Array.from({ length: 64 }, (_, e) => {
      const k = deep < 0 ? -1 : deep > 3 ? (KINDS[deep - 4].e === e ? 0 : -1) : TOP[HERE][deep].indexOf(e), late = (s.step === 0 || p1 < 0.8) && !close9(e), v = k < 0 || late ? 0 : deep > 3 ? 0.08 : SHARE[deep][k];
      return { e, goes: v > 0, run: s.to(`run${e}`, v ? 1 : 0, v ? 0.45 : 0.22), w: size1(s.to(`q${e}`, v, 0.3)), to: spot(e) };
    });
    const go1 = sent1.filter((q) => q.run > 0.01).sort((a, b) => across(a.to) - across(b.to) || along(b.to) - along(a.to)), gap1 = lerp(5, 2.4, zoom), sum1 = go1.reduce((a, q) => a + q.w + gap1, -gap1); let v1 = at0 - sum1 / 2;
    for (const q of go1) {
      const y0 = v1 + q.w / 2; v1 += q.w + gap1;
      const row = go1.filter((o) => Math.abs(across(o.to) - across(q.to)) < 1), all = row.reduce((a, o) => a + o.w + 2, -2), y1 = across(q.to) - all / 2 + row.slice(0, row.indexOf(q)).reduce((a, o) => a + o.w + 2, 0) + q.w / 2, u1 = Math.min(gate, along(q.to) - 1), m = (leave + u1) / 2, first = Math.hypot(u1 - leave, y1 - y0), second = Math.max(0, along(q.to) - u1), left = q.run * (first + second), look = { w: q.w, yarn: 20 + q.e, silk: q.w > 3 };
      if (wide) f.curve(leave, y0, m, y0, m, y1, u1, y1, hue, { ...look, t1: clamp(left / first) }); else f.curve(y0, leave, y0, m, y1, m, y1, u1, hue, { ...look, t1: clamp(left / first) });
      if (left > first && second > 1) { const u = lerp(u1, along(q.to), clamp((left - first) / second)); if (wide) f.string(u1 - 0.5, y1, u, y1, hue, { ...look, run: first }); else f.string(y1, u1 - 0.5, y1, u, hue, { ...look, run: first }); }
    }
    const on = sent1.map((q, e) => s.to(`lit${e}`, q.goes && q.run > 0.9 ? 1 : 0, 0.2));

    // The router stands over the strings that go through it.
    if (here > 0) {
      f.box(R.x, R.y, R.w, R.h, Math.min(16, R.h * 0.4), blend(C.wash2, C.rest, s.at("router") * 0.7), here);
      label(f, "router", "Router", R.x, R.y, s, { strong: true, a: here * here });
    }

    // The field. At the end the picture draws back from it once more, and it is one of 16 layers.
    const low = wide ? 0 : y2 + ch / 2 + Math.max(16, s.h * 0.045), G: Rect = wide ? F : { ...F, y: (low + s.h) / 2, h: s.h - low };
    const g4 = cell * (wide ? 0.34 : 0.3), fw = (G.w - 3 * g4) / 4, fh = (G.h - 3 * g4) / 4, home = (l: number): Rect => ({ x: G.x - G.w / 2 + (l % 4) * (fw + g4) + fw / 2, y: G.y - G.h / 2 + Math.floor(l / 4) * (fh + g4) + fh / 2, w: fw, h: fh });
    const H = home(HERE), kx = fw / F.w, ky = fh / F.h, zx = Math.exp(Math.log(kx) * out), zy = Math.exp(Math.log(ky) * out), cx = (H.x - F.x * kx) / (1 - kx), cy = (H.y - F.y * ky) / (1 - ky), B8: Rect = { x: cx + (F.x - cx) * zx, y: cy + (F.y - cy) * zy, w: F.w * zx, h: F.h * zy };
    const show = (st.show ??= Array(LAYERS).fill(word)) as number[], since = s.t - (st.since ?? 0);
    if (st.said !== word) { st.said = word; st.since = s.t; }
    const said = smooth((turn - 0.72) / 0.28) * (1 - smooth(p4 * 6)), band = smooth((out - 0.6) / 0.4); // the band in which the other layers fade at the edge of the room moves out toward the end, so that at rest all are there in full
    for (let l = 0; l < LAYERS; l += 1) {
      if (since > 0.06 + l * 0.03 || s.still || p4 <= 0) show[l] = word;
      const own = l === HERE, close = own ? 1 : smooth((out - 0.12) / 0.3), H0 = home(l);
      if (!close) continue;
      const B: Rect = { x: B8.x + (H0.x - H.x) * (B8.w / fw), y: B8.y + (H0.y - H.y) * (B8.h / fh), w: B8.w, h: B8.h }, bx = own && zoom < 1 ? px : B.w / 8, by = own && zoom < 1 ? py : B.h / 8, m = Math.min(bx, by), light = smooth((p4 - 0.62 - l * 0.012) / 0.2), hot4 = s.at(`layer${l}`), w4 = light > 0 ? WORDS.map((_, i) => s.to(`l${l}.${i}`, show[l] === i ? 1 : 0, 0.3)) : null;
      for (let e = 0; e < 64; e += 1) {
        let v = own ? on[e] * (1 - smooth(p4 / 0.3)) : 0;
        if (w4) { let q = 0; for (let i = 0; i < 4; i += 1) if (w4[i] > 0.001 && TOP[l][i].includes(e)) q += w4[i]; v = Math.max(v, Math.min(1, q) * light); }
        const q = own && zoom < 1 ? spot(e) : seat(B, e), a = own ? seen(e) * (zoom > 0 && zoom < 1 ? smooth((wide ? q.x - bx / 2 - R.x - R.w / 2 : q.y - by / 2 - R.y - R.h / 2) / 14 + 0.6) : 1) : close * inside(q, Math.max(bx, 70), Math.max(by, 70), low, (Math.max(bx, 70) - bx) / 2 * band, (Math.max(by, 70) - by) / 2 * band); // none lies on the router on the way
        if (a < 0.004) continue;
        const hot = own && s.step < 4 ? s.at(`x${e}`) : 0, d = m * lerp(ON, lerp(OFF, ON, Math.max(v, hot * 0.6)), own ? zoom : 1), kindly = own && said > 0 && KINDS[kind].e === e ? v * said : 0;
        const draw = () => f.cell(q.x, q.y, Math.max(bx - d, s.small * 2.7 * kindly), Math.max(by - d, s.small * 1.6 * kindly), v > 0 ? C.lit(depth(l), v) : blend(C.lit(D, 0), C.lit(D, 0.25), Math.max(hot, hot4 * 0.7)), { r: lerp(Math.min(m * 0.17, 28), Math.min(m * 0.22, 14), own ? zoom : 1), a, id: own ? `x${e}` : undefined });
        if (own && s.step < 4 && p4 <= 0.4) draw(); else if (v > 0.02) draw(); else f.under(draw);
      }
    }

    // The words on their chips, and what they turn into.
    const left = 1 - smooth(p4 / 0.2), plain = 1 - smooth(turn * 3.4), come = smooth((p2 - 0.44) / 0.44), chosen = smooth((p4 - 0.17) / 0.2);
    for (const i of [3, 2, 1, 0]) {
      const r = chips[i], mine = i === word, j = into(i), lit = Math.max(sent[i] * plain, sent[4 + j] * said, mine ? chosen : 0), hot = Math.max(s.at(`word${i}`) * plain, s.at(`kind${j}`) * said, mine ? s.at("next") : 0) * (1 - lit), a = (i === 0 || p2 > 0 ? 1 : 0) * (mine ? 1 : left);
      if (a > 0) f.cell(r.x, r.y, r.w, r.h, blend(blend(C.wash2, C.rest, hot), C.ramp(D), lit), { r: lerp(size, P.kindSize, turn * left) * 0.5, a, id: `w${i}` });
      f.word(`w${i}`, WORDS[i], r.x, r.y, { size, weight: lit > 0.5 ? 600 : 500, tone: lit > 0.5 ? "paper" : "ink", a: (i === 0 ? 1 : come) * Math.max(plain * left, mine ? chosen : 0) });
    }
    if (said > 0) KINDS.forEach((k, j) => { const r = P.kinds[j]; f.word(`k${j}`, k.name, r.x, r.y, { size: P.kindSize, weight: sent[4 + j] > 0.5 ? 600 : 500, tone: sent[4 + j] > 0.5 ? "paper" : "ink", a: said }); });
    if (said > 0) { const e = KINDS[kind].e, q = seat(F, e); f.word("part", pc(TOOK[e]![2]), q.x, q.y, { size: s.small, weight: 600, tone: "paper", a: said * on[e] }); }

    // At the end: how many weights there are, and how many work on the word.
    const count = smooth((p4 - 0.62) / 0.3);
    if (count > 0) { label(f, "all", "6.9 billion weights", 0, y1, s, { strong: true, align: -1, size, a: count }); label(f, "few", few, 0, y2, s, { strong: true, align: -1, size, a: count }); }

    // What answers.
    const pad = (r: Rect) => ({ x: r.x, y: r.y, w: Math.max(r.w, wide ? 0 : 38), h: Math.max(r.h, 42) }), small = "An MLP with 1,024 neurons.", round = size * 0.5;
    if (s.step < 2) f.part({ id: "word0", ...pad(s.step ? P.one : Z.chip), round, name: "Replay “owl”", press: () => { for (let e = 0; e < 64; e += 1) s.set(`run${e}`, 0); s.set("go0", 0); s.set("in0", 0); st.deep = -1; st.t0 = s.t; } });
    if (s.step === 2) P.words.forEach((r, i) => f.part({ id: `word${i}`, ...pad(r), round, name: `Send “${WORDS[i]}”`, press: () => { st.word = i; }, on: st.word === i }));
    if (s.step < 4) f.part({ id: "router", ...(s.step ? P.router : Z.router), round: 16, name: "The router", note: "A weight matrix that scores the experts for each token. The top 8 run." });
    if (s.step < 4) TOOK.forEach((k, e) => {
      if (!s.step && !close9(e)) return;
      const q = s.step ? seat(F, e) : { x: Z.x + ((e % 8) - MC) * Z.pitch, y: Z.y + (Math.floor(e / 8) - MR) * Z.pitch }, mine = now >= 0 && now < 4 ? TOP[HERE][now].indexOf(e) : -1, likes = k && k[2] >= 0.4 && k[2] - k[3] >= 0.15 ? `It receives ${pc(k[2])} of the tokens in ${OF[k[1]]} and at most ${pc(k[3])} in any other kind of text.` : k ? "It does not specialize in any of the six kinds of text we tested." : "The router rarely picks it.";
      f.part({ id: `x${e}`, x: q.x, y: q.y, w: s.step ? px1 - 2 : Z.pitch * (1 - ON), h: s.step ? py1 - 2 : Z.pitch * (1 - ON), round: s.step ? 12 : 20, name: `Expert ${e}`, note: mine >= 0 ? `An MLP. Router probability for “${WORDS[now]}”: ${pc(SHARE[now][mine])}.` : s.step < 2 ? small : likes, to: "mlp" });
    });
    if (s.step === 3) KINDS.forEach((k, j) => f.part({ id: `kind${j}`, ...pad(P.kinds[j]), round: P.kindSize * 0.5, name: k.name, note: s.touch ? undefined : `Expert ${k.e} receives ${pc(TOOK[k.e]![2])} of the tokens in ${OF[TOOK[k.e]![1]]} and at most ${pc(TOOK[k.e]![3])} in any other kind of text.`, press: () => { st.kind = j; }, on: (st.kind ?? 2) === j }));
    if (s.step === 4) {
      for (let l = 0; l < LAYERS; l += 1) f.part({ id: `layer${l}`, ...home(l), round: 10, name: `Layer ${l}`, note: "Every layer of OLMoE-1B-7B has its own router and 64 experts.", to: "layer" });
      f.part({ id: "next", ...pad(tag), round, name: "Go to the next token", press: () => { st.word = (st.word + 1) % 4; } });
    }
  },
} satisfies Scene;
