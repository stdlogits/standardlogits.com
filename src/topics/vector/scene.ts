import data from "./data.json";
import { blend } from "../../engine/colour";
import { clamp, fitting, flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { direction } from "../feature/direction";
import { at, mapOf, NEAR, reach, round, TALL, wide, WORDS } from "./map";

const OWL = at("owl"), say = (v: number) => { const t = (Math.abs(v) / 100).toFixed(3); return v < 0 && +t ? `−${t}` : t; }; // the numbers come times 100
/** Four words, the second as far from the first as the fourth is from the third. */
const STEPS: Record<string, string[]> = { young: ["dog", "puppy", "cat", "kitten"], royal: ["man", "king", "woman", "queen"], capital: ["France", "Paris", "Japan", "Tokyo"] };
const LONG = STEPS.young.concat(STEPS.royal, STEPS.capital);
const SECS = [0, 1.8, 1.1, 2.6];

export default {
  secs: SECS,
  word: 1,
  controls: [{ kind: "choice", id: "step", label: "The difference vector", from: 3, value: "young", options: [{ value: "young", label: "Young" }, { value: "royal", label: "Royal" }, { value: "capital", label: "Capital" }] }],
  draw(f, s) {
    SECS[3] = s.step === 3 ? 2.6 : s.step ? 1.2 : 0.8; // its rests are for reading, so the way back is quicker, and quickest right back to the list
    const C = s.C, st = s.state, violet = C.ramp(0), p1 = s.p(1), e2 = s.e(2), p3 = s.p(3), tall = !s.wide, gone = smooth(lin(p3, 0, 0.14)), pan = flow(lin(p3, 0, 0.34)), px = -0.3 * s.w * pan, py = -0.24 * s.h * pan; // at step 3 all of it moves over, from the owl to where dogs and cats are

    // The list: the word at its head, then its numbers, running out of the picture. What one sees of it is in the middle.
    const F = s.text, H = F * TALL, W = tall ? F * 8.4 : wide("owl", F, 600), seam = Math.max(3, F * 0.1), long = tall ? F * 1.8 : measure("−0.024", F) + F * 1.05, thick = tall ? W : H, head = tall ? H : W, n = tall ? clamp(Math.floor((s.h * 0.86 - H) / (long + seam)), 3, 6) : 5;
    const from = ((tall ? s.h : s.w) - head - n * (long + seam)) / 2 + (tall ? 0 : long * 0.2), chip = { x: tall ? s.w / 2 : from + W / 2, y: tall ? from + H / 2 : s.h / 2 };
    if (p1 < 1) f.of("list", () => {
      const cells = Array.from({ length: n }, (_, i) => {
        const z = head + seam + i * (long + seam) + long / 2, t = stagger(lin(p1, 0, 0.45), 1 - i / Math.max(1, n - 1), 0.5), u = flow(t), at = lerp(z, head / 2, u), l = long * lerp(1, 0.5, u);
        return { x: tall ? chip.x : from + at, y: tall ? from + at : chip.y, w: tall ? thick : l, h: tall ? l : thick, t, a: (1 - smooth((i - n + 2.8) / 2.6)) * (1 - smooth(u * 2 - 1)) };
      });
      // On the way from the page about tokens its first word goes under this one, its others become numbers, the cut in the last one closes, and the rest of the list comes out from under that.
      f.cell(chip.x, chip.y, W, H, C.wash2, { r: F * 0.5, a: 0, id: "w0" });
      for (let i = n - 1; i >= 0; i -= 1) { const q = cells[i]; f.cell(q.x, q.y, q.w, q.h, blend(C.wash2, C.ink, s.at(`v${i}`) * 0.08), { r: F * 0.3, a: q.a, id: i === 0 ? "w2" : i === 1 ? "answer" : `v${i}` }); }
      f.cell(cells[1].x, cells[1].y, 1, cells[1].h, C.paper, { a: 0, id: "cut" });
      cells.forEach((q, i) => {
        f.word(`v${i}`, say(data.owl[i]), q.x, q.y, { size: F, tone: "ink", a: q.a * (1 - smooth(q.t / 0.36)) });
        if (s.step === 0 && q.a > 0.3) f.part({ id: `v${i}`, x: q.x, y: q.y, w: tall ? thick : long, h: tall ? long : thick, round: F * 0.3, name: `Entry ${i + 1} of 2,048`, note: "A learned value. Single entries of an embedding rarely mean anything by themselves.", to: "residual-stream" });
      });
    });

    // The map: a few words at their places, the picked one lit.
    const size = s.big, mw = Math.min(s.w, tall ? size * 26 : size * 38), mh = s.h - 20, w0 = Math.max(1, Math.round(mw / 16)) * 16, h0 = Math.max(1, Math.round(mh / 16)) * 16, map = mapOf(w0, h0, size), here = (j: number) => ({ x: (s.w - mw) / 2 + (map[j].x * mw) / w0, y: 10 + (map[j].y * mh) / h0 });
    const walk = s.to("walk", 1, 0.8);
    // Round the picked word stand its five nearest. When another is picked, all of it moves over until that one is in the middle.
    const big = s.text, small = s.big;
    type Pair = [number, number]; type Where = Record<number, Pair>;
    const away = (i: number, j: number): Pair => [WORDS[j][1] - WORDS[i][1], WORDS[j][2] - WORDS[i][2]];
    if (st.pick === undefined || st.tall !== tall) { st.pick ??= OWL; st.tall = tall; st.ring = round(st.pick, tall, (j) => away(st.pick, j)); st.seat = {}; st.left = {}; st.come = {}; }
    const choose = (i: number) => {
      if (st.pick === i) return;
      const old: Where = { ...st.seat, [st.pick]: [0, 0] }, [dx, dy] = old[i] ?? [0, 0];
      st.ring = round(i, tall, (j) => (old[j] ? [old[j][0] - dx, old[j][1] - dy] : away(i, j))); st.before = st.pick; st.pick = i; st.left = {}; st.come = {}; s.set("walk", 0);
      for (const j of Object.keys(old).map(Number)) if (j !== i && !st.ring[j]) st.left[j] = [(old[j][0] - dx) * 1.2, (old[j][1] - dy) * 1.2];
      for (const j of NEAR[i]) if (!old[j]) st.come[j] = [dx * 0.7, dy * 0.7];
      st.young = NEAR[i].filter((j) => !old[j]);
    };
    if (s.step < 2 && (s.step === 0 || !map[st.pick])) choose(OWL);
    const pick: number = st.pick, ring: Where = st.ring, left: Where = st.left, cx = s.w / 2, e1 = flow(lin(p1, 0.34, 0.74)), parted = gone * smooth(lin(p1, 0.42, 0.56)); // from the list right to step 3 the word takes its numbers in before it goes
    // All five strings are of one length, as long as the room allows.
    const five = NEAR[pick].map((j) => { const d = ring[j], w = wide(WORDS[j][0], small), h = small * TALL; return { j, d, w, h, base: reach(wide(WORDS[pick][0], big, 600), big * TALL, d) + reach(w, h, d) }; });
    const up = (g: number) => Math.max(...five.map((q) => -q.d[1] * (q.base + g) + q.h / 2)), down = (g: number) => Math.max(...five.map((q) => q.d[1] * (q.base + g) + q.h / 2));
    let g = Math.min(big * 2.6, ...five.filter((q) => Math.abs(q.d[0]) > 0.1).map((q) => (s.w / 2 - q.w / 2) / Math.abs(q.d[0]) - q.base)); while (g > 12 && up(g) + down(g) > s.h - 20) g -= 1;
    const cy = (s.h + up(g) - down(g)) / 2, seat = (st.seat = Object.fromEntries(five.map((q) => [q.j, q.d.map((v) => v * (q.base + g))])) as Where), centre = map[pick] ? here(pick) : { x: cx, y: cy };
    for (const j of Object.keys(st.come).map(Number)) { s.set(`x${j}`, seat[j][0] + st.come[j][0]); s.set(`y${j}`, seat[j][1] + st.come[j][1]); s.set(`a${j}`, 0); }
    st.come = {};
    // When the room changes its size the words go with it at once.
    const same = st.room === `${s.w}|${s.h}`; st.room = `${s.w}|${s.h}`;
    const spot: Record<number, { x: number; y: number; w: number; h: number; a: number }> = {};
    if (parted < 1) for (const j of new Set([...Object.keys(map), ...Object.keys(left), ...Object.keys(ring), pick].map(Number))) {
      const mine = j === pick, to: Pair | undefined = mine ? [0, 0] : (seat[j] ?? left[j]), named = !!map[j], on = s.to(`on${j}`, mine ? 1 : 0, 0.4), turn = s.to(`z${j}`, mine ? 1 : 0, 0.45);
      if (to && !same) { s.set(`x${j}`, to[0]); s.set(`y${j}`, to[1]); }
      const qx = to ? s.to(`x${j}`, to[0], 0.5) : 0, qy = to ? s.to(`y${j}`, to[1], 0.5) : 0, qa = to ? s.to(`a${j}`, mine || ring[j] ? 1 : 0, mine || ring[j] ? 0.35 : 0.2) * (st.young?.includes(j) ? smooth(lin(walk, 0.25, 0.6)) : 1) : 0;
      const far = named ? Math.hypot(here(j).x - centre.x, here(j).y - centre.y) / Math.hypot(s.w, s.h) : 0, come = mine ? 1 : flow(stagger(lin(p1, 0.56, 1), clamp(far * 1.4), 0.5));
      // On the way in, the map grows round the picked word.
      const m = named ? here(j) : { x: centre.x + (to?.[0] ?? 0) * 0.5, y: centre.y + (to?.[1] ?? 0) * 0.5 }, out = 1 + e2 * 0.36, mx = to ? m.x : lerp(centre.x, cx, e2) + (m.x - centre.x) * out, my = to ? m.y : lerp(centre.y, cy, e2) + (m.y - centre.y) * out;
      const gx = lerp(mx, cx + qx, to ? e2 : 0), gy = lerp(my, cy + qy, to ? e2 : 0), z1 = lerp(size, lerp(small, big, turn), to ? e2 : 0), z = mine ? lerp(F, z1, e1) : z1, a = (to ? lerp(named ? 1 : 0, qa, named ? e2 : smooth(e2 * 1.6 - 0.6)) : 1 - smooth(e2 * 2.2)) * come * (1 - (mine ? parted : gone));
      if (a <= 0.004 || (p1 === 0 && !mine)) continue;
      const x = (mine ? px * e1 : px) + (mine ? lerp(chip.x, gx, e1) : lerp(lerp(centre.x, gx, 0.86), gx, come)), y = (mine ? py * e1 : py) + (mine ? lerp(chip.y, gy, e1) : lerp(lerp(centre.y, gy, 0.86), gy, come)), near = s.at(`w:${j}`), name = WORDS[j][0], w = mine ? lerp(W, wide(name, z, 600), e1) : wide(name, z, on > 0.5 ? 600 : 500), h = z * TALL;
      spot[j] = { x, y, w, h, a };
      f.of(mine && s.step === 0 ? "token" : `w:${j}`, () => f.cell(x, y, w, h, blend(blend(C.wash2, violet, on), C.ink, Math.max(near, mine ? s.at("token") : 0) * 0.12), { r: z * 0.5, a, id: j === OWL ? "w1" : undefined }));
      f.word(j === OWL ? "w1" : `m${j}`, name, x, y, { size: z, weight: on > 0.5 ? 600 : 500, tone: on > 0.5 ? "paper" : "ink", a });
      if ((s.step === 1 && named && come > 0.8) || (s.step === 2 && qa > 0.5 && (mine || ring[j]))) f.part({ id: `w:${j}`, x, y, w, h, round: z * 0.5, name: `${name}, nearest to it: ${NEAR[j].map((k) => WORDS[k][0]).join(", ")}`, press: () => { choose(j); if (s.step === 1) s.go(2); }, on: s.step === 2 && mine });
    }

    // The strings go from edge to edge. When another word is picked the old ones leave at once and the new ones grow.
    const strings = (i: number, to: number[], a: number, t1: number) => to.forEach((j) => {
      const p = spot[i], q = spot[j]; if (!p || !q || a <= 0) return;
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, u: Pair = [(q.x - p.x) / d, (q.y - p.y) / d], from = reach(p.w, p.h, u), to = d - reach(q.w, q.h, u);
      if (to > from + 2) f.string(p.x + u[0] * from, p.y + u[1] * from, p.x + u[0] * to, p.y + u[1] * to, violet, { w: clamp(big * 0.05, 2, 4), a: a * (1 - gone), t1 });
    });
    if (e2 > 0 && gone < 1) { strings(pick, NEAR[pick], smooth(e2 * 3 - 1.6), flow(lin(e2, 0.5, 1)) * flow(lin(walk, 0.3, 0.95))); if (st.before !== undefined) strings(st.before, NEAR[st.before], e2 * (1 - smooth(walk * 3)), 1); }

    // Four words and the step between them. When another step is chosen its words come, and the step is taken again.
    const choice = String(st.step ?? "young"); if (st.was === undefined) st.was = st.now = choice; if (st.now !== choice) { st.was = st.now; st.now = choice; st.since = s.t; }
    if (p3 > 0) {
      const again = s.still || st.since === undefined ? 1 : clamp((s.t - st.since) / 1.7), set = STEPS[choice], old = STEPS[st.was];
      const most = Math.max(...LONG.map((w) => wide(w, 1, 600))), slant = (z: number) => (tall ? Math.min(s.w * 0.13, z * 4) : z * 4), Z = fitting([s.text, s.word], (z) => s.w - slant(z) - 2 * most * z >= 10), box = most * Z, dx = slant(Z), pitch = Math.min(s.w - dx - box, Z * 11), x0 = (s.w - pitch - dx - box) / 2 + box / 2, zh = Z * TALL, dy = Math.min(s.h - zh - 20, Z * (tall ? 8.6 : 7)), yb = (s.h + dy) / 2, yt = (s.h - dy) / 2, seats = [[x0, yb], [x0 + dx, yt], [x0 + pitch, yb], [x0 + pitch + dx, yt]];
      const still = smooth((p1 - 0.6) / 0.35); // on the way right back to the list it is gone in time
      const clear = Z * 0.36, step = (k: number, t: number, a = 1) => direction(f, s, x0 + k, yb - zh / 2 - clear, x0 + dx + k, yt + zh / 2 + clear, { c: C.ink, t, a: a * still }); // the step is what we add
      step(0, flow(lin(p3, 0.3, 0.5)));
      const slide = Math.min(flow(lin(p3, 0.58, 0.84)), again < 1 ? flow(lin(again, 0.3, 0.72)) : 1);
      if (slide > 0) step(pitch * slide, 1);
      if (again < 0.16) step(pitch, 1, 1 - smooth(again / 0.16));
      seats.forEach(([sx, sy], k) => {
        const start = k % 2 === 0, final = k === 3, t = start ? lin(p3, 0.13, 0.28) : lin(p3, final ? 0.77 : 0.42, final ? 0.96 : 0.6), up = start ? smooth(t) : flow(t), x = sx + (start ? px + 0.3 * s.w : 0), y = sy + (start ? py + 0.24 * s.h : 0);
        const swap = final ? again : lin(again, k * 0.07, k * 0.07 + 0.2), pop = final && again < 1 ? (again < 0.5 ? 1 - smooth(again / 0.16) : flow(lin(again, 0.66, 0.88))) : 1, there = up * pop;
        if (there <= 0) return;
        const z = start ? Z : Z * lerp(0.75, 1, there), text = swap < 0.5 ? old[k] : set[k], tw = lerp(wide(old[k], z, final ? 600 : 500), wide(set[k], z, final ? 600 : 500), final ? (swap < 0.5 ? 0 : 1) : flow(swap)), a = still * smooth(t * 1.5) * smooth(pop * 1.6);
        // On the page about logits the lit one becomes the best word's bar, and the others its rows and the empty place in the text.
        f.of(`seat${k}`, () => f.cell(x, y, tw, z * TALL, final ? blend(violet, C.ink, s.at("seat3") * 0.12) : C.wash2, { r: z * 0.5, a, id: ["slot", "row1", "row2", "answer"][tall && k < 2 ? 1 - k : k] }));
        f.word(`seat${k}`, text, x, y, { size: z, weight: final ? 600 : 500, tone: final ? "paper" : "ink", a: a * (final ? 1 : smooth(Math.abs(swap - 0.5) * 3 - 0.1)) });
      });
      const [lx, ly] = seats[3];
      if (s.step === 3) {
        // Tall, so that what it says stands beside it; the word it leads to lies over it.
        f.part({ id: "again", x: x0 + pitch + dx / 2, y: s.h / 2, w: Math.max(dx, 40), h: dy - zh, round: 12, name: "The same difference", note: "The same 2,048 numbers are added to both embeddings. A steering vector does this to activations.", to: "steering-vector" });
        f.part({ id: "seat3", x: lx, y: ly, w: wide(set[3], Z, 600), h: zh, round: Z * 0.5, name: `“${set[3]}”`, note: `The nearest neighbor of the result. The three input words are excluded.`, to: "token" });
      }
    }
    if (s.step === 0) f.part({ id: "token", x: chip.x, y: chip.y, w: W, h: H, round: F * 0.5, name: "“owl”", note: "Token 50,514. Its embedding is the row of the matrix with that number.", to: "token" });
  },
} satisfies Scene;
