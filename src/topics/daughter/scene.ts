import type { RGB } from "../../engine/colour";
import type { Frame } from "../../engine/frame";
import { label, para } from "../../engine/kit";
import { clamp, lerp, smooth, stagger } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import data from "./daughter.json";
import { agents } from "./agents";
import { CORE, flowerAt, flowerPlan, places, SEED, seat, WALK, type Flower, type Stand } from "./plan";

/** What it fires for most, how that is read, what it means, and what else it fires for. */
const NEURONS = data.neurons as [string, string, string, string][];
const MARKS = /[。，？]/;
/** Where each verse comes to rest once it is written: the character, and the neuron to name there (one that fires hard for this very character). */
const REST = [[0, 0], [1, 12], [6, 140], [0, 146], [2, 117], [1, 107], [3, 117], [0, 128], [0, 26], [5, 194], [0, 0], [1, 85], [1, 111], [9, 155], [3, 234], [3, 66]];
const firing = (fires: string[]) => fires.map((f) => new Map(Array.from({ length: f.length / 3 }, (_, i) => [(f.charCodeAt(i * 3) - 35) * 16 + f.charCodeAt(i * 3 + 1) - 35, (f.charCodeAt(i * 3 + 2) - 28) / 99])));
/** What it answered to a line somebody wrote to it, with the neurons that fired as it did. */
const TALKS = (data.talks as { ask: string; says: string; zh: string; en: string; fires: string[] }[]).map((t) => ({ ...t, ask: [...t.ask], zh: [...t.zh], fires: firing(t.fires) }));
interface Verse { zh: string; en: string; fires: Map<number, number>[]; /** The neuron to name at each character: the strongest of those that fire for this very character before all others, or the strongest. */ named: number[]; /** The character to come to rest on: the one whose own neuron fires most. */ best: number }
/** The verses it wrote, with the neurons that fired as it read each character, the strongest first (scripts/data/daughter.mjs). */
const VERSES: Verse[] = (data.verses as { zh: string; en: string; fires: string[] }[]).map(({ zh, en, fires }) => ({ zh, en, fires: firing(fires) })).map((v, q) => {
  const zh = [...v.zh], own = v.fires.map((f, i) => [...f.keys()].find((n) => NEURONS[n][0] === zh[i] && f.get(n)! > 0.25) ?? f.keys().next().value!);
  own[REST[q][0]] = REST[q][1];
  return { ...v, named: own, best: REST[q][0] };
});
const SEATS = NEURONS.map((_, i) => seat(i)), MEANS = new Map(NEURONS.map((n) => [n[0], n[2]]));
for (const [z, en] of [["飛", "fly"], ["遠", "far"], ["隨", "follow"], ["枝", "branch"], ["再", "again"], ["起", "rise"], ["開", "open"], ["君", "you"], ["梨", "pear"], ["寒", "cold"], ["每", "every"], ["昨", "yesterday"], ["心", "heart"], ["道", "way"]] as const) if (!MEANS.has(z)) MEANS.set(z, en);
/** Seconds a character takes. */
const BEAT = 0.62;
/** Where one goes to look inside it, and where one talks with it. */
const PLACES = [{ id: "inspect", name: "Look inside it", link: "neuron-lens.com/daughter", note: "All of its neurons with their labels." }, { id: "chat", name: "Chat with it", link: "drowse.ai/daughter", note: "Real outputs. Each is the best of 14 samples." }];
/** A thread over the flower: with room on both sides of it, so that it stays one line where it crosses the neurons. */
type Way = [number, number, number, number, number, number, number, number];
function thread(f: Frame, w: Way, under: RGB, c: RGB, wide: number, a: number, t1: number) { if (a > 0.004) { f.curve(...w, under, { w: wide + 5, a, t1 }); f.curve(...w, c, { w: wide, a, t1 }); } }

/** Where the flower stands on each step. */
const STANDS: Stand[] = ["opened", "opened", "opened", "opened-beside", "opened-small"];

export default {
  sky: (step) => (step < 2 ? "blossom" : STANDS[step]),
  secs: [0, 1.7, 2.1, 1.3, 1.6],
  controls: [{ kind: "button", id: "again", label: "Write another", from: 3, until: 3 }, { kind: "button", id: "more", label: "Ask another", from: 4 }],
  draw(f, s) {
    const C = s.C, { w, h, wide } = s, st = s.state, made = s.p(1), open = s.p(2), write = s.p(3), e4 = s.e(4), ours = places(w, h, wide);
    // The flower goes from one place to the next as its petals do, which are the model's lights.
    const stand = STANDS[s.step] ?? "opened";
    if (st.stand !== stand) { st.from = st.stand && !s.still ? st.F : undefined; st.stand = stand; st.walk = 0; }
    st.walk = s.still || !st.from ? 1 : Math.min(1, (st.walk as number) + s.dt / WALK); if (st.walk < 1) s.moving = true;
    const goal = flowerAt(stand, w, h, wide), from = (st.from as Flower | undefined) ?? goal, walk = smooth(st.walk as number), F: Flower = { x: lerp(from.x, goal.x, walk), y: lerp(from.y, goal.y, walk), r: lerp(from.r, goal.r, walk) }, R = F.r * CORE; st.F = F;
    const tone = (i: number) => C.ramp(i < 128 ? 0.12 : 0.84), D = R * SEED;
    st.one ??= 210; st.n ??= 0; st.pen ??= s.still ? 99 : 0; st.level ??= new Float32Array(256);
    // Another verse: the last one goes, and it begins again.
    if (st.pressed !== st.again) { if (st.pressed !== undefined) { st.was = st.n; st.wrote = st.pen; st.n = (st.n + 1) % VERSES.length; st.pen = s.still ? 99 : -1.1; st.look = undefined; s.set("gone", 0); } st.pressed = st.again; }
    const v = VERSES[st.n as number], zh = [...v.zh], long = zh.length;
    if (s.step === 3 && write > 0.72 && st.pen < long + 0.5) { st.pen += s.dt / BEAT; s.moving = true; } else if (s.step < 3 && write < 0.02 && !s.still) st.pen = 0;
    const pen = st.pen as number, done = pen >= long, over = zh.findIndex((_, i) => s.near === `zi${i}`), look = s.step === 3 && done && (pen >= long + 0.45 || over >= 0) ? (over >= 0 ? over : ((st.look as number | undefined) ?? v.best)) : undefined, now = look ?? clamp(Math.floor(pen), 0, long - 1);

    agents(f, s, made, open);

    // ---- somebody writes to it, and it answers ----
    st.m ??= 0; st.say ??= s.still ? 99 : 0;
    if (st.asked !== st.more) { if (st.asked !== undefined) { st.before = st.m; st.told = st.say; st.m = (st.m + 1) % TALKS.length; st.say = s.still ? 99 : -1.7; s.set("asks", 0); } st.asked = st.more; }
    const talk = TALKS[st.m as number], words = talk.zh.length, asks = s.to("asks", 1, 1);
    if (s.step === 4 && s.p(4) > 0.92 && st.say < words + 0.6) { st.say += s.dt / BEAT; s.moving = true; } else if (s.step < 4 && s.p(4) < 0.02 && !s.still) st.say = 0;
    const say = st.say as number, talks = s.step === 4, lit4 = s.to("lit4", talks && say > words + 0.5 ? 1 : 0, 0.9), e2 = s.e(3) * (1 - lit4);

    // ---- the neurons ----
    const on = talks ? talk.fires[clamp(Math.floor(say), 0, words - 1)] : v.fires[now], live = talks ? say > -0.2 && say < words + 0.4 : write > 0.4 && pen > -0.35, level = st.level as Float32Array, px = s.pointer.x - F.x, py = s.pointer.y - F.y, inside = Math.hypot(px, py) < R * 1.04, hand = s.to("hand", s.pointer.on && inside && s.near === "flower" && open > 0.9 ? 1 : 0, 0.22);
    let best = 1e9, close = 0;
    for (let i = 0; i < 256; i += 1) {
      const [a, b] = SEATS[i], away = Math.hypot(px - a * R, py - b * R), goal = live ? Math.min(1, (on.get(i) ?? 0) * 1.15) : 0;
      if (away < best) { best = away; close = i; }
      if (s.still) level[i] = goal; else if (Math.abs(goal - level[i]) > 0.004) { level[i] += (goal - level[i]) * (1 - Math.exp(-s.dt / (goal > level[i] ? 0.075 : 0.16))); s.moving = true; } else level[i] = goal;
      const come = smooth(stagger(clamp((open - 0.33) / 0.55), i / 256, 0.6)); if (come <= 0.002) continue;
      const near = hand * Math.exp(-((away / (R * 0.17)) ** 2)), k = lerp(1, level[i], e2), lit = Math.min(1, k * 1.9), size = D * lerp(0.4, 1, Math.sqrt(k)) * come * (1 + 0.42 * near + 0.5 * e2 * level[i]), chosen = s.to(`on${i}`, i === st.one ? 1 : 0, 0.3) * (1 - e2) * (1 - e4);
      const x = F.x + a * R * lerp(0.82, 1, come), y = F.y + b * R * lerp(0.82, 1, come), t = tone(i), rest = C.rest, dim = lerp(lit, Math.max(lit, 0.5), near * e2);
      f.neuron(x, y, size * (1 + 0.6 * chosen), [lerp(rest[0], t[0], dim), lerp(rest[1], t[1], dim), lerp(rest[2], t[2], dim)], Math.min(1, come * 1.6));
    }
    if (hand > 0.01) { const [a, b] = SEATS[close], [z, , en] = NEURONS[close], x = F.x + a * R, y = F.y + b * R, size = s.big, tw = size * 1.1 + measure(en, s.small, 500); if (!s.touch) { const lx = clamp(x, tw / 2 + 14, w - tw / 2 - 14), ly = y - D * 0.9 - size * 1.3; f.box(lx, ly, tw + size * 1.1, size * 1.95, size * 0.5, C.wash2, hand); f.word("hz", z, lx - tw / 2 + size * 0.36, ly, { size, tone: "ink", a: hand, song: true }); label(f, "hen", en, lx + size * 0.6, ly, s, { a: hand, near: 1 }); } }
    if (s.step !== 1 && s.step !== 4) f.part({ id: "flower", x: F.x, y: F.y, w: R * 2, h: R * 2, round: R, name: "Its 256 neurons", press: () => {
      const i = inside ? close : ((st.one as number) + 1) % 256;
      if (s.step !== 2) s.go(2);
      if (i !== st.one) { st.last = st.one; st.one = i; s.set("pick", 0); }
    } });

    // ---- the one that is looked at ----
    const pick = s.to("pick", 1, 0.85), shown = smooth((open - 0.62) / 0.3) * (1 - smooth(write / 0.34));
    if (shown > 0.004) {
      const Z = wide ? Math.min(h * 0.4, 200) : clamp(h * 0.19, 44, 84 * s.tall), left = wide ? w * 0.62 : Math.max(0, w / 2 - 158 * s.tall), cx = left + Z / 2, cy = wide ? h * 0.33 : F.r * 2 + 14 + (h - F.r * 2 - 14) * 0.42;
      const big = (i: number, u: number, key: string) => {
        if (u <= 0.004) return;
        const [a, b] = SEATS[i], [z, read, en, for1] = NEURONS[i], x0 = F.x + a * R, y0 = F.y + b * R, k = smooth(u), text = smooth((u - 0.8) / 0.2), size = s.big, tx = wide ? left : left + Z + 18 * s.tall, ty = wide ? cy + Z * 0.5 + size * 1.25 : cy - size * 0.75;
        const go = smooth(u * 1.6), x1 = wide ? left - 16 : cx, y1 = wide ? cy : cy - Z * 0.66, m = lerp(y0, y1, 0.52);
        // It leaves the flower the short way, where there is one.
        const q = Math.hypot(a, b) || 1, aside = clamp((a + 0.2) / 0.4) * q, reach = F.r * lerp(1.1, 0.62, aside);
        thread(f, wide ? [x0, y0, x0 + lerp(1, a / q, aside) * reach + F.r * 0.75 * aside * Math.abs(b / q), y0 + lerp(0, b / q, aside) * reach * 0.8, lerp(F.x + F.r, x1, 0.3), y1, x1, y1] : [x0, y0, x0, m, x1, m, x1, y1], C.paper, tone(i), 2.6, shown * smooth(u * 4), go);
        f.word(`${key}z`, z === "⏎" || z === " " ? "·" : z, lerp(x0, cx, k), lerp(y0, cy, k), { size: lerp(D * 0.8, Z, k), tone: "ink", a: shown * smooth(u * 4), song: true });
        f.word(`${key}m`, read ? `${read}, ${en}` : en, tx, ty, { size, weight: 600, align: -1, tone: "ink", display: true, a: shown * text });
        para(f, `${key}f`, `Fires for ${for1[0].toLowerCase()}${for1.slice(1)}`, tx, ty + size * (wide ? 0.95 : 0.8), (wide ? w : w) - tx, { size: wide ? s.big : s.small, tone: "ink2", a: shown * text, leading: 1.36, even: true });
      };
      if (pick < 0.6 && st.last !== undefined) big(st.last, 1 - smooth(pick / 0.42), "l");
      big(st.one, st.last === undefined ? smooth((open - 0.62) / 0.38) : clamp((pick - 0.12) / 0.88), "o");
    }

    // ---- what it writes ----
    /** Where the characters of a verse stand. On the first page of a wide window they run down, a new column to the left after a pause, as such verse is written; where the model writes them they are one line. */
    const upright = (zh: string[]) => { const cut = zh.findIndex((z) => MARKS.test(z)) + 1, tall = Math.max(cut, zh.length - cut), size = Math.min((h * 0.8) / Math.max(tall, 4.4) / 1.12, 76), x = w * 0.74, y = (h * 0.84) / 2 - ((tall - 1) / 2) * size * 1.12; return { size, at: zh.map((_, i) => ({ x: x + (i < cut ? 0.92 : -0.92) * size, y: y + (i < cut ? i : i - cut) * size * 1.12 })) }; };
    const line = (zh: string[]) => { const F = flowerPlan(w, h, wide), x0 = wide ? F.r * 2 + 12 + w * 0.05 : 4, room = w - x0 - 4, size = Math.min(room / zh.length / 1.1, wide ? Math.min(92, h * 0.2) : 34 * s.tall), y = wide ? h * 0.47 : F.r * 2 + 14 + (h - F.r * 2 - 14) * 0.34; return { size, at: zh.map((_, i) => ({ x: x0 + room / 2 + (i - (zh.length - 1) / 2) * size * 1.1, y })) }; };
    const first = 1 - smooth(made / 0.3), page = s.step === 0 || first > 0 ? first : 0, up = wide && page > 0, lay = up ? upright : line, put = lay(zh), there = Math.max(page, smooth((write - 0.5) / 0.3)), said = 1 - smooth(e4 / 0.3);
    const english = (text: string, key: string, a: number) => { if (a <= 0.004) return; const size = s.big, room = wide ? w * 0.46 : w; para(f, key, text, up ? w * 0.74 : (put.at[0].x + put.at[put.at.length - 1].x) / 2, up ? h * 0.885 : put.at[0].y + put.size * (wide ? 0.62 : 0.95) + (wide ? s.small * 2.9 : 0), room, { size, tone: "ink2", a, align: 0, leading: 1.4, even: true }); };
    const gone = s.to("gone", 1, 0.9);
    if (st.was !== undefined && gone < 0.999 && write > 0.5) {
      // The last verse is blown off, its end first.
      const old = [...VERSES[st.was as number].zh], from = lay(old);
      old.forEach((z, i) => { const u = smooth(stagger(gone, 1 - i / old.length, 0.45)); if (u < 0.995 && i < st.wrote) f.word(`b${i}`, z, from.at[i].x + u * u * (wide ? 90 : 40) * (1 + 0.5 * Math.sin(i * 2.4)), from.at[i].y - u * (wide ? 46 : 22) * (1 + 0.4 * Math.cos(i * 1.7)), { size: from.size * (1 - 0.3 * u), tone: "ink", a: (1 - u) * there, turn: u * 0.7 * Math.sin(i * 1.9 + 0.6), song: true }); });
      if (st.wrote >= old.length) english(VERSES[st.was as number].en, "eb", 1 - smooth(gone / 0.35));
    }
    // ---- the two places we made for it ----
    const p4 = s.p(4), chat = (() => {
      const B = ours[1], q = clamp(B.r * 0.24, 15, s.big * 1.3), chip = q * 1.95, beside = !wide && B.r * 2 < s.small * 1.75 + chip + s.big * 1.9 + 52, note = beside ? 0 : s.small * 1.75, last = s.big * 1.9, room = 2 * B.r - chip - note - last, size = clamp(Math.min(room / 1.45, (wide ? w * 0.42 : w * 0.8) / 6), 20, 76), gap = clamp(room - size * 1.2, 4, size * 0.55), y0 = B.y - (chip + note + gap + size * 1.2 + last) / 2;
      const on = (n: number, i: number, each: number) => (i - (n - 1) / 2) * each, long = (t: { ask: string[] }) => q * 1.06 * t.ask.length + q * 1.3;
      // Where there is hardly any height, what the question says stands beside it.
      const cx = (t: { ask: string[]; says: string }) => (beside ? B.x - (10 + measure(t.says, s.small, 500)) / 2 : B.x), saysAt = (t: { ask: string[]; says: string }) => (beside ? cx(t) + long(t) / 2 + 10 : B.x);
      return { x: B.x, cx, saysAt, side: (beside ? -1 : 0) as -1 | 0, q, chip, size, ask: y0 + chip / 2, says: beside ? y0 + chip / 2 : y0 + chip + note * 0.62, answer: y0 + chip + note + gap + size * 0.6, en: y0 + chip + note + gap + size * 1.2 + last * 0.45, wide: long, askAt: (t: { ask: string[]; says: string }, i: number) => cx(t) + on(t.ask.length, i, q * 1.06), zhAt: (t: { zh: string[] }, i: number) => B.x + on(t.zh.length, i, size * 1.08) };
    })();
    // What a verse has in common with the question goes over into it; the rest is blown off.
    const lands = smooth(p4 / 0.72), over4 = new Map<number, number>(); if (p4 > 0 && p4 < 1) { const free = new Set(talk.ask.map((_, i) => i)); zh.forEach((z, i) => { if (i >= pen) return; const k = [...free].find((q) => talk.ask[q] === z); if (k !== undefined) { free.delete(k); over4.set(i, k); } }); }
    if (p4 > 0) {
      const taken = new Set(over4.values()), up = smooth((p4 - (wide ? 0.4 : 0.56)) / 0.35), next = smooth((asks - 0.3) / 0.7), old = asks < 0.999 && st.before !== undefined ? TALKS[st.before as number] : undefined, wd = lerp(chat.wide(old ?? talk), chat.wide(talk), smooth(asks));
      f.box(lerp(chat.cx(old ?? talk), chat.cx(talk), smooth(asks)), chat.ask, wd * lerp(0.9, 1, up), chat.chip, chat.q * 0.5, C.wash2, up);
      const blown = (z: string, i: number, n: number, x: number, y: number, size: number, key: string) => { const u = smooth(stagger(clamp(asks / 0.6), 1 - i / n, 0.45)); if (u < 0.99) f.word(key, z, x + u * u * size * 1.3 * (1 + 0.5 * Math.sin(i * 2.4)), y - u * size * 0.6 * (1 + 0.4 * Math.cos(i * 1.7)), { size: size * (1 - 0.3 * u), tone: "ink", a: (1 - u) * up, turn: u * 0.7 * Math.sin(i * 1.9 + 0.6), song: true }); };
      if (old) {
        old.ask.forEach((z, i) => f.word(`ob${i}`, z, chat.askAt(old, i), chat.ask, { size: chat.q, tone: "ink", a: up * (1 - smooth(asks / 0.25)), song: true }));
        label(f, "oes", old.says, chat.saysAt(old), chat.says, s, { align: chat.side, a: up * (1 - smooth(asks / 0.25)) });
        old.zh.forEach((z, i) => { if (i < (st.told as number)) blown(z, i, old.zh.length, chat.zhAt(old, i), chat.answer, chat.size, `oa${i}`); });
        if ((st.told as number) >= old.zh.length) label(f, "oe", old.en, chat.x, chat.en, s, { a: up * (1 - smooth(asks / 0.25)), size: s.big });
      }
      talk.ask.forEach((z, i) => { if (!taken.has(i)) f.word(`ak${i}`, z, chat.askAt(talk, i), chat.ask, { size: chat.q, tone: "ink", a: smooth(stagger(clamp((p4 - (wide ? 0.5 : 0.6)) / 0.4), i / talk.ask.length, 0.5)) * smooth(stagger(next, i / talk.ask.length, 0.5)), song: true }); });
      label(f, "aks", talk.says, chat.saysAt(talk), chat.says, s, { align: chat.side, a: smooth((p4 - 0.7) / 0.3) * smooth((asks - 0.7) / 0.3) });
      const p = clamp(Math.floor(say), 0, words - 1);
      if (wide && talks && say < words) {
        // Threads from the neurons that fire most, up to the character from below.
        const u = say - p, a0 = 1 - smooth((u - 0.62) / 0.3), x1 = chat.zhAt(talk, p), y1 = chat.answer + chat.size * 0.62; let n = 0;
        for (const [i, k] of on) { if (n >= 3 || k < 0.25 || say < 0) break; n += 1; const [a, b] = SEATS[i], x = F.x + a * R, y = F.y + b * R; thread(f, [x, y, lerp(x, x1, 0.45), Math.max(y, y1) + h * 0.05, x1, y1 + h * 0.2, x1, y1], C.paper, tone(i), lerp(1.6, 3.6, k), a0, smooth(u / 0.55)); }
      }
      talk.zh.forEach((z, i) => { const come = smooth((say - i) / 0.6); if (come > 0.004) f.word(`an${i}`, z, chat.zhAt(talk, i), chat.answer, { size: chat.size * lerp(1.3, 1, come), tone: "ink", a: come * up, song: true }); });
      label(f, "ane", talk.en, chat.x, chat.en, s, { a: smooth((say - words + 0.2) / 0.8) * up, size: s.big });
      PLACES.forEach((q, i) => {
        const o = ours[i], a = smooth(stagger(clamp((p4 - 0.68) / 0.32), i / 2, 0.5)), y = o.ty + (1 - a) * 10, align = o.mid ? 0 : -1; if (a <= 0.004) return;
        label(f, `pl-${q.id}`, q.name, o.tx, y, s, { a, strong: true, opens: true, size: s.big, align }); f.word(`pk-${q.id}`, q.link, o.tx, y + s.big * 0.62 + s.small * 0.85, { size: s.small, weight: 500, tone: "ink2", a, align });
        const low = o.ty + s.big * 1.9; if (talks) f.part({ id: q.id, ...(o.mid ? { x: o.x, y: (o.y - o.r + low) / 2, w: Math.min(w * (wide ? 0.46 : 1), Math.max(o.r * 2.5, s.big * 13)), h: low - o.y + o.r } : { x: w / 2, y: o.y, w, h: o.r * 2 + 4 }), round: 18, name: q.name, note: q.note, href: `https://${q.link}` });
      });
    }
    if (there > 0.004) {
      zh.forEach((z, i) => {
        const goes = over4.get(i), p = goes === undefined ? put.at[i] : { x: lerp(put.at[i].x, chat.askAt(talk, goes), lands), y: lerp(put.at[i].y, chat.ask, lands) }, off = p4 > 0 && goes === undefined ? smooth(stagger(clamp(p4 / 0.62), 1 - i / long, 0.45)) : 0, come = page > 0 ? (s.still ? 1 : smooth(clamp((s.t - 0.9 - i * 0.16) / 0.5))) * page : smooth((pen - i) / 0.6), near = s.at(`zi${i}`), quiet = s.to(`q${i}`, look !== undefined && look !== i ? 1 : 0, 0.24);
        if (come <= 0.004 || off > 0.99 || p4 >= 1) return;
        f.word(`v${i}`, z, p.x + off * off * (wide ? 90 : 40) * (1 + 0.5 * Math.sin(i * 2.4)), p.y - off * (wide ? 46 : 22) * (1 + 0.4 * Math.cos(i * 1.7)), { size: (goes === undefined ? put.size * (1 - 0.3 * off) : lerp(put.size, chat.q, lands)) * lerp(1.3, 1, come) * (1 + 0.07 * near), tone: quiet > 0.5 ? "ink2" : "ink", a: come * there * (1 - off) * (1 - 0.3 * quiet), turn: off * 0.7 * Math.sin(i * 1.9 + 0.6), song: true });
        const en = MEANS.get(z), tells = s.to(`tells${i}`, look === undefined && now === i ? 1 : 0, 0.3);
        // Where the characters stand close, only the one that is looked at says what it means, or the one that is being written.
        if (wide && !up && en && !MARKS.test(z)) label(f, `g${i}`, en, p.x, p.y + put.size * 0.62 + s.small * 0.75, s, { a: smooth((come - 0.5) * 2) * there * said * (put.size > 46 ? 1 - 0.5 * quiet : Math.max(near, look === i ? 1 - quiet : 0, tells)), near });
        if (s.step === 3 && done) f.part({ id: `zi${i}`, x: p.x, y: p.y, w: put.size * (wide ? 1.1 : 1.06), h: put.size * (wide ? 1.12 : 1.7), round: put.size * 0.2, name: en ? `${z}, ${en}` : z, press: () => { st.look = st.look === i ? undefined : i; }, on: look === i });
      });
      english(v.en, "en", page > 0 ? page * (s.still ? 1 : smooth((s.t - 0.9 - long * 0.16) / 0.6)) : there * said * smooth((pen - long + 0.2) / 0.9));
      // Threads from the neurons that fire most to the character they fire for.
      if (e2 > 0.5 && s.step === 3 && (look !== undefined || pen < long)) {
        const u = look !== undefined ? s.to("thread", 1, 0.45) : clamp(pen - now), a0 = look !== undefined ? 1 : 1 - smooth((u - 0.62) / 0.3), p = put.at[now]; let n = 0;
        if (look !== st.looked) { st.looked = look; s.set("thread", 0); }
        const own = v.named[now];
        for (const [i, k] of [[own, on.get(own) ?? 0] as [number, number], ...on]) {
          if (n >= 3 || k < 0.25) break; if (n && i === own) continue; n += 1;
          const [a, b] = SEATS[i], x = F.x + a * R, y = F.y + b * R, y1 = p.y - put.size * 0.6;
          // They rise out of the flower and come down on the character.
          const way: Way = wide ? [x, y, lerp(x, p.x, 0.36), Math.min(y, y1) - h * 0.1, p.x, y1 - h * 0.34, p.x, y1] : [x, y, x, lerp(y, y1, 0.5), p.x, lerp(y, y1, 0.5), p.x, y1];
          thread(f, way, C.paper, tone(i), lerp(1.6, 3.6, k), a0 * e2, smooth(u / 0.55));
        }
        // What the first of them fires for stands beside its end.
        if (look !== undefined && n) { const text = NEURONS[own][3], right = p.x + 14 + measure(text, s.small, 500) < w; label(f, "why", text, p.x + (right ? 14 : -14), p.y - put.size * 0.6 - s.small * 0.95, s, { a: smooth((s.to("thread", 1, 0.45) - 0.4) / 0.6) * e2, near: 1, align: right ? -1 : 1 }); }
      }
    }
  },
} satisfies Scene;
