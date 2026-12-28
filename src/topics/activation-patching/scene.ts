import { blend, type RGB } from "../../engine/colour";
import { held, MARK, pct, SLOT, type Rect } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play, Scene } from "../../engine/play";
import { finger } from "../logit-lens/lens";
import data from "./data.json";

// Two runs of Qwen3.5-2B, measured by us. grid[l][i]: how likely “night” and “day” are at the end of the owl's sentence once what the hawk's run holds
// after layer l at word i is put in the place of the owl's.
const OWL = data.owl, HAWK = data.hawk, GRID = data.grid as unknown as [number, number][][], N = GRID.length, W = OWL.length, LAST = W - 1, DAY = 4, TURN = 14;
interface Cell { l: number; i: number }
const DEMO: Cell = { l: 10, i: DAY }, same = (a: Cell | null, b: Cell | null) => a?.l === b?.l && a?.i === b?.i, flips = (c: Cell | null) => !!c && GRID[c.l][c.i][1] > 0.5, key = (c: Cell) => c.l * W + c.i;
/** The two words in which the sentences differ stand on marks. */
const differs = (i: number) => OWL[i] !== HAWK[i], pad = (i: number) => (differs(i) ? MARK.pad : 0);
/** The chip of an answer: both are as wide as the wider one. */
const chip = (z: number) => Math.max(measure("night", z), measure("day", z)) + 2 * SLOT.pad * z;

/** At the beginning: both sentences as they are read, each with its answer at the end of its last line. The hawk's stands where its two words come from without crossing the owl's. A word by its middle and its width without its mark. */
function read({ w, h, wide, text: z }: Play) {
  const space = measure("a b", z) - measure("ab", z), long = chip(z), lead = 1.5 * z;
  // Both break where the longer one, the hawk's, has to.
  const breaks = new Set<number>(), blocks = [HAWK, OWL].map((words) => {
    let x = 0, line = 0;
    const at = words.map((t, i) => { const q = measure(t, z), own = q + 2 * pad(i) * z, gap = x ? space + (differs(i) || differs(i - 1) ? MARK.room * z : 0) : 0; if (breaks.has(i) || (x && x + gap + own + (i === LAST ? long + 2 * z : 0) > w)) { x = 0; line += 1; breaks.add(i); } else x += gap; const r = { x: x + own / 2, y: line, w: q, h: MARK.tall * z }; x += own; return r; });
    return { at, end: x, lines: line + 1 };
  }).reverse();
  const deep = blocks[0].lines * lead, apart = wide ? Math.max(3.4 * z, h * 0.27) : deep + Math.min(2.2 * z, h - 2 * deep), top = (k: number) => h / 2 + ((k === 0) === wide ? -0.5 : 0.5) * apart - deep / 2;
  return { z, rows: blocks.map((b, k) => b.at.map((r): Rect => ({ ...r, y: top(k) + (r.y + 0.5) * lead }))), ends: blocks.map((b) => b.end), says: blocks.map((b, k): Rect => ({ x: w - long / 2, y: top(k) + (b.lines - 0.5) * lead, w: long, h: SLOT.tall * z })) };
}
/** Then: the owl's words down the side of the field, or over it, the hawk's two beside them. Every piece has its word's place and its layer's. */
function table({ w, h, wide, word: said, big, small }: Play) {
  const long = chip(said), high = SLOT.tall * said, ws = (z: number) => OWL.map((t, i) => measure(t, z) + 2 * pad(i) * z), hs = (z: number) => HAWK.map((t) => measure(t, z) + 2 * MARK.pad * z);
  if (wide) {
    const pitch = h / W, z = fitting([big, small], (q) => MARK.tall * q < pitch * 0.92), own = ws(z), other = hs(z), right = Math.max(...own.map((q, i) => q + (differs(i) ? other[i] + 0.45 * z : 2 * MARK.pad * z)));
    const u0 = right + clamp(w * 0.016, 12, 26), u1 = w - long - clamp(w * 0.07, 44, 110), y = (i: number) => (i + 0.5) * pitch, low = Math.min(y(LAST), h - high / 2 - 4), rect = (v: number): Rect => ({ x: w - long / 2, y: v, w: long, h: high });
    const owl = own.map((q, i): Rect => ({ x: right - (differs(i) ? 0 : MARK.pad * z) - q / 2, y: y(i), w: q - 2 * pad(i) * z, h: MARK.tall * z }));
    return { z, said, u0, u1, step: (u1 - u0) / N, owl, hawk: other.map((q, i): Rect => ({ x: right - own[i] - 0.45 * z - q / 2, y: y(i), w: q - 2 * MARK.pad * z, h: MARK.tall * z })), row: y, cross: () => pitch * 0.72, night: rect(low), day: rect(low - high - Math.max(8, 0.3 * said)) };
  }
  // A column is as wide as its word and its share of the room that is left.
  const z = small, own = OWL.map((t, i) => Math.max(measure(t, z), differs(i) ? measure(HAWK[i], z) : 0)), more = (w - own.reduce((a, b) => a + b, 0)) / W, mid: number[] = []; let x = 0;
  for (const q of own) { mid.push(x + (q + more) / 2); x += q + more; }
  const tall = MARK.tall * z, top = tall * 2 + 5, u0 = top + clamp(h * 0.025, 8, 20), low = h - high / 2, u1 = h - high - clamp(h * 0.06, 18, 46), near = 0.35 * said, words = (t: string[], y: number) => t.map((q, i): Rect => ({ x: mid[i], y, w: measure(q, z), h: tall })), end = Math.min(mid[LAST], w - long / 2);
  return { z, said, u0, u1, step: (u1 - u0) / N, owl: words(OWL, tall * 1.5 + 5), hawk: words(HAWK, tall / 2), row: (i: number) => mid[i], cross: (i: number) => own[i] + more - Math.min(8, more * 0.62), night: { x: end, y: low, w: long, h: high } as Rect, day: { x: end - long - near, y: low, w: long, h: high } as Rect };
}

export default {
  secs: [0, 2.2, 2.4, 0.5, 1.6],
  draw(f, s) {
    const C = s.C, { w, wide, state: st } = s, p1 = s.p(1), p2 = s.p(2), p4 = s.p(4), T = table(s), R = read(s), now = (st.now = (st.now ?? 0) + s.dt), seen: Set<number> = (st.seen ??= new Set([key(DEMO)]));
    const at = (l: number) => T.u0 + (l + 0.5) * T.step, { row } = T, P = (u: number, v: number): [number, number] => (wide ? [u, v] : [v, u]);

    // The hand: a piece answers to a press, and to a finger or a pressed mouse that goes over the field.
    const lines: { c: Cell; u: number }[] = (st.lines ??= []);
    const pick = (c: Cell | null, how: "fly" | "drag" | "gone") => { const kept = how === "drag" && c && flips(c) && flips(st.pick) ? lines.find((q) => same(q.c, st.pick)) : undefined; if (kept) kept.c = c!; st.since = now; st.flies = how === "fly"; st.pick = c; if (c) seen.add(key(c)); };
    const under = (x: number, y: number) => { const u = wide ? x : y, v = wide ? y : x; return { on: u > T.u0 - 4 && u < T.u1 + 4 && v > -12 && v < (wide ? s.h : w) + 12, l: clamp(Math.floor((u - T.u0) / T.step), 0, N - 1), i: T.owl.reduce((best, _, i) => (Math.abs(row(i) - v) < Math.abs(row(best) - v) ? i : best), 0) }; };
    const near = under(s.pointer.x, s.pointer.y), over = s.pointer.on && near.on;
    if (s.step >= 3) {
      if (!s.pointer.down) st.mouse = false; else if (!s.touch && over && !st.down) st.mouse = true;
      const held = finger(f, s, "at", over) || st.mouse;
      if (held) {
        if (!st.held) { st.undo = same(near, st.pick); if (!st.undo) pick(near, "fly"); }
        else if (!same(near, st.last)) { st.undo = false; pick(near, "drag"); }
        st.last = near; st.done = performance.now();
      } else if (st.held && st.undo) pick(null, "gone");
      st.held = held;
    }
    st.down = s.pointer.down;
    if (s.step >= 1) for (let i = 0; i < W; i += 1) {
      const [x, y] = P((T.u0 + T.u1) / 2, row(i)), long = T.u1 - T.u0, high = wide ? row(1) - row(0) : T.cross(i) + 6;
      f.part({ id: `at${i}`, x, y, w: wide ? long : high, h: wide ? high : long, round: 6, name: `Patch in the hawk run at “${HAWK[i]}”`, note: s.step < 4 ? undefined : i === DAY ? "A patch here changes the answer up to layer 14 and has no effect after that." : i === LAST ? "A patch here changes the answer from layer 15 on and has no effect before that." : undefined, press: () => {
        if (performance.now() - (st.done ?? -1e9) < 600) return;
        // From the keyboard there is no place: first a layer in the middle, then a late one.
        const e = window.event as MouseEvent | undefined, c = e?.detail ? { l: under(e.clientX - f.ox, e.clientY - f.oy).l, i } : { l: st.pick?.i === i && st.pick.l === 10 ? 20 : 10, i }, undo = s.step >= 3 && same(c, st.pick);
        if (s.step < 3) s.go(3);
        pick(undo ? null : c, undo ? "gone" : "fly");
      } });
    }

    // Which piece is copied over. Until the visitor picks one it is the one of the third step, which comes and goes with that step.
    if (st.pick === undefined || (s.step < 2 && p2 <= 0)) { st.pick = DEMO; st.since = undefined; }
    else if (s.step < 2 && st.since !== undefined) { if (same(st.pick, DEMO) && st.told) st.since = undefined; else if (st.pick) pick(null, "gone"); }
    else if (s.step === 2 && !same(st.pick, DEMO)) pick(DEMO, "fly");
    else if (s.step === 4 && st.was !== 4) { st.left = st.pick; pick(null, "gone"); }
    else if (s.step === 3 && st.was === 4 && !st.pick && st.left) pick(st.left, "fly");
    st.was = s.step;
    const own = st.since !== undefined, fly = own ? (st.flies && !s.still ? clamp((now - st.since) / 0.24) : 1) : lin(p2, 0.06, 0.4), it: Cell | null = own || p2 > 0 ? st.pick : null, lands = fly >= 1;
    // What it changes runs on as a line, and is drawn in again when the copy goes. Where nothing changes the line comes to nothing after a few layers.
    if (it && lands && !lines.some((q) => same(q.c, it))) lines.push({ c: it, u: 0 });
    for (const q of [...lines]) {
      const here = same(q.c, it) && lands;
      if (here && !own) q.u = lin(p2, 0.42, 0.8); else q.u = s.still ? (here ? 1 : 0) : clamp(q.u + (here || !flips(q.c) ? s.dt / 0.34 : -s.dt / 0.22));
      if (!here && (q.u <= 0 || !flips(q.c) && q.u >= 1)) lines.splice(lines.indexOf(q), 1);
    }
    const told = (st.told = !!it && lands && (lines.find((q) => same(q.c, it))?.u ?? 0) > 0.86);
    const aim: Cell | null = s.step < 1 ? null : !s.touch && over && s.near.startsWith("at") ? near : (it ?? (s.step < 3 ? DEMO : null));

    // The words. The hawk's shared ones go; its two others come to stand beside the owl's, whose words set themselves along the field:
    // first one way, then the other, so that none lies on another as they pass.
    const on = (from: number, to: number) => flow(lin(p1, from, to)), side = (i: number) => (wide ? [i === 1 ? on(0, 0.2) : on(0.2, 0.5), on(0.02, 0.32)] : [on(0, 0.32), on(0.18, 0.5)]), other = (i: number) => (!differs(i) ? [0, 0] : wide ? [on(0, i === DAY ? 0.28 : 0.18), on(0.02, 0.3)] : [on(0, 0.3), on(0, 0.3)]);
    const place = (k: number, i: number): Rect & { z: number } => { const a = R.rows[k][i], b = (k ? T.hawk : T.owl)[i], [u, v] = (k ? other : side)(i), z = lerp(R.z, T.z, u); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, v), w: lerp(a.w, b.w, u), h: MARK.tall * z, z }; };
    for (const [k, words, id] of [[1, HAWK, "v"], [0, OWL, "w"]] as const) { const out = 5 * s.at(k ? "hawk" : "owl"); words.forEach((t, i) => {
      const b = place(k, i), a = k && !differs(i) ? 1 - smooth(p1 / 0.12) : 1;
      if (a < 0.004) return;
      if (differs(i)) f.of(k ? "hawk" : "owl", () => { const W = b.w + 2 * MARK.pad * b.z + 1.5 + out, H = b.h + out, look = { r: MARK.r * b.z, id: `${id}${i}` }; if (k) held(f, s, b.x, b.y, W, H, look); else f.cell(b.x, b.y, W, H, C.ramp(0), look); });
      f.word(`${id}${i}`, t, b.x, b.y, { size: b.z, weight: 500, tone: differs(i) && !k ? "paper" : "ink", a });
    }); }

    // The field: every word's line, and on it what the owl's run holds after each layer. It opens from the words to the answer.
    // The piece that is meant lights its word's row and its layer's column. One that was tried shows what it does: it stays, or it shrinks to nothing much.
    const front = lerp(T.u0, T.u1 + 3 * T.step, on(0.4, 0.96)), grow = (l: number) => smooth((front - at(l)) / (2.6 * T.step)), all = (l: number) => smooth(clamp(p4 * 1.7 - (0.7 * l) / N)), bar = Math.min(T.step * 0.72, T.cross(LAST) * 0.62, 30);
    const cross = s.to("cross", s.step === 1 ? 1 : s.step === 3 && aim && !same(aim, it) ? 0.8 : 0, 0.24), base = lerp(0.78, 0.3, cross); if (aim) st.named = aim;
    const c0 = (st.named ?? DEMO) as Cell, cols = GRID.map((_, l) => s.to(`col${l}`, l === c0.l ? 1 : 0, 0.12)), rows = OWL.map((_, i) => s.to(`row${i}`, i === c0.i ? 1 : 0, 0.12));
    const cur = lands && it ? key(it) : -1, meant = s.to("meant", (s.near === "at4" && !over) || s.near === "piece" ? 1 : 0, 0.24);
    if (cur >= 0 && st.cur !== cur) s.set(`cur${cur}`, 1);
    st.cur = cur;
    // The lines the pieces stand on.
    if (front > T.u0) for (let i = 0; i < W; i += 1) { const u0 = T.u0 - (wide ? 6 : 4), u1 = Math.min(front, T.u1), n = 5; f.under(() => { for (let q = 0; q < n; q += 1) { const a = lerp(u0, T.u1, q / n), b = Math.min(lerp(u0, T.u1, (q + 1) / n), u1); if (b <= a) break; const [x0, y0] = P(a, row(i)), [x1, y1] = P(b, row(i)), t = wide ? 2 : 1.6; f.cell((x0 + x1) / 2, (y0 + y1) / 2, wide ? b - a + 0.5 : t, wide ? t : b - a + 0.5, C.lit(q / (n - 1), lerp(lerp(base, 1, cross * rows[i]) * 0.7, 0.3, all(q * 5)))); } }); }
    for (let l = 0; l < N; l += 1) {
      const g = grow(l), d = l / (N - 1);
      if (g <= 0) continue;
      for (let i = 0; i < W; i += 1) {
        const k = l * W + i, tried = seen.has(k), yes = GRID[l][i][1] > 0.5, known = Math.max(all(l), tried ? s.to(`seen${k}`, s.step >= 3 && (k === cur ? yes : !(it && k === key(it))) ? 1 : 0, 0.25) : 0), c = tried ? s.to(`cur${k}`, k === cur ? 1 : 0, 0.2) : 0;
        const tone: RGB = blend(C.lit(d, lerp(lerp(base, 1, cross * Math.max(cols[l], rows[i])), yes ? 1 : 0, known)), C.ink, c), d0 = bar * lerp(lerp(1, yes ? 1.12 : 0.36, known), 1.3, c) * g, [x, y] = P(at(l), row(i));
        const size = d0 + 4 * meant * c, piece = () => f.cell(x, y, size, size, tone, { r: size / 2, id: `sq${k}` });
        // What a copy sets off runs over the pieces, from under the one that was copied.
        if (c > 0.5) piece(); else f.under(piece);
      }
    }

    // A way is a few strings, one after the other: along a row, over to another, on to an answer. `u` is how much of it is there.
    type Leg = [number, number, number, number];
    const thick = clamp(T.said * 0.13, 4, 6), way = (legs: Leg[], u: number, c: RGB, t: number, a = 1) => {
      const size = legs.map(([u0, v0, u1, v1]) => Math.abs(u1 - u0) + 0.7 * Math.abs(v1 - v0)); let left = u * size.reduce((x, y) => x + y, 0);
      legs.forEach(([u0, v0, u1, v1], j) => { if (left <= 0.5) return; const m = (u0 + u1) / 2, [ax, ay] = P(j ? u0 - t : u0, v0), [bx, by] = P(m, v0), [cx, cy] = P(m, v1), [dx, dy] = P(u1, v1); f.curve(ax, ay, bx, by, cx, cy, dx, dy, c, { w: t, a, t1: clamp(left / size[j]), silk: false }); left -= size[j]; });
    };
    const end = (b: Rect): [number, number] => (wide ? [b.x - b.w / 2 + 2, b.y] : [b.y - b.h / 2 + 2, b.x]);

    // The answers. At first each sentence has its own, and a string runs to it; then both stand at the end of the last word's row.
    const to = (k: number): Rect => { const a = R.says[k], b = k ? T.day : T.night, u = k ? (p1 < 0.4 ? 0 : 1) : wide ? on(0.12, 0.6) : on(0, 0.5); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) }; };
    const night = to(0), day = to(1), size = [night, day].map((b) => b.h / SLOT.tall), hit = flips(it) && told, stays = s.to("still", hit ? 0 : 1, 0.25), thin = clamp(R.z * 0.1, 3, 5), text = (k: number): [number, number] => [R.ends[k] + 0.34 * R.z, R.says[k].y];
    const tail = 1 - on(0, wide ? 0.2 : 0.14), reach = (k: number, x0: number, y0: number, c: RGB, to1: RGB, t0: number) => { const b = k ? day : night, x1 = b.x - b.w / 2 + 2; if (t0 < 0.995) f.curve(x0, y0, (x0 + x1) / 2, y0, (x0 + x1) / 2, b.y, x1, b.y, c, { w: thin, to: to1, t0, silk: false }); };
    reach(1, ...text(1), C.ink, C.ink, 1 - tail);
    if (wide) { const b = place(0, LAST), x = Math.max(b.x + b.w / 2 + 0.34 * b.z, Math.min(front, T.u1)); const c = lin(x, 0, w); reach(0, x, b.y, C.lit(c, stays), C.lit(1, stays), 0); }
    else { reach(0, ...text(0), C.ramp(0), C.ramp(1), 1 - tail); way([[T.u1 - 2, row(LAST), ...end(T.night)]], on(0.84, 1), C.lit(1, stays), thin); }

    // What a copy changes runs on to the answer, or comes to nothing. The copy itself leaves the hawk's word and lands.
    for (const { c, u } of lines) if (u > 0) {
      const over = at(TURN), next = at(TURN + 2) + T.step / 2, last: Leg[] = [[T.u1, row(LAST), ...end(T.day)]];
      if (flips(c)) way(c.i === DAY ? [[at(c.l), row(DAY), over, row(DAY)], [over, row(DAY), next, row(LAST)], [next, row(LAST), T.u1, row(LAST)], ...last] : [[at(c.l), row(LAST), T.u1, row(LAST)], ...last], smooth(u), C.ink, thick);
      else if (u < 1) way([[at(c.l), row(c.i), Math.min(at(c.l) + 4.5 * T.step * u, T.u1), row(c.i)]], 1, C.ink, thick, 1 - smooth(u));
    }
    if (it && !lands && fly > 0) {
      const u = flow(fly), [x, y] = P(at(it.l), row(it.i)), b = T.hawk[it.i], own0 = differs(it.i) ? b : T.owl[it.i], long = own0.w + 2 * MARK.pad * T.z;
      held(f, s, lerp(own0.x, x, u), lerp(own0.y, y, u), lerp(long, bar * 1.3, u), lerp(own0.h, bar * 1.3, u), { c: blend(C.wash2, C.ink, smooth(u * 1.6 - 0.6)), r: lerp(MARK.r * T.z, bar * 0.65, u), a: differs(it.i) ? 1 : smooth(fly * 3) });
    }
    const p = it && told ? GRID[it.l][it.i] : data.owlSays, first = p1 < 0.4 ? 1 : 0, lit = [Math.max(stays, first), Math.max(1 - stays, first)];
    for (const [k, b, t] of [[0, night, "night"], [1, day, "day"]] as const) {
      // The hawk's answer goes with its run, and comes back as one the owl's could give.
      const a = !k ? 1 : p1 < 0.4 ? 1 - smooth(p1 / 0.14) : lin(p1, 0.66, 0.8);
      f.of(t, () => held(f, s, b.x, b.y, b.w, b.h, { r: SLOT.r * size[k], id: t, a, on: k ? lit[k] : 0, c: blend(blend(C.wash2, C.rest, 0.7 * s.at(t)), C.ramp(1), k ? 0 : lit[k]) }));
      f.word(t, t, b.x, b.y, { size: size[k], weight: 500, tone: lit[k] <= 0.5 ? "ink2" : k ? "ink" : "paper", a });
      if (s.step > 0) f.part({ id: t, x: b.x, y: b.y, w: b.w, h: Math.max(b.h, 40), round: SLOT.r * size[k], name: `“${t}”`, note: `${k ? "The answer of the hawk run." : "The answer of the unpatched owl run."} Probability now: ${pct(p[k])}.`, to: "logits" });
    }

    // The piece that is meant: a dot of slate on it.
    const here = s.to("aim", aim && !same(aim, it) ? 1 : 0, 0.18) * lin(p1, 0.85, 1);
    if (here > 0.01) { const l = s.to("aim l", c0.l, 0.12), v = s.to("aim i", row(c0.i), 0.12), [x, y] = P(at(l), v), d = bar * (1.35 + 0.2 * meant); f.dot(x, y, d, C.ink, here); }
    if (s.step === 1) { const [x, y] = P(at(DEMO.l), row(DEMO.i)); f.part({ id: "piece", x, y, w: Math.max(40, wide ? T.step : T.cross(DEMO.i)), h: Math.max(40, wide ? T.cross(DEMO.i) : T.step), round: 8, name: "“day” after layer\u00a010", note: "2,048 activations. The run has 192 such vectors: 8 tokens in 24 layers.", to: "residual-stream" }); }
    if (s.step === 0) for (const [k, name, note] of [[0, "The owl’s run", `Input to Qwen3.5-2B. Its top next token is “night” at ${pct(data.owlSays[0])}.`], [1, "The hawk’s run", `The same sentence with two words changed. The top next token is “day” at ${pct(data.hawkSays[1])}.`]] as const) {
      const r = R.rows[k], y0 = r[0].y, y1 = r[LAST].y;
      f.part({ id: k ? "hawk" : "owl", x: w / 2, y: (y0 + y1) / 2, w: w + 8, h: y1 - y0 + 1.5 * R.z, round: 14, name, note });
    }
  },
} satisfies Scene;
