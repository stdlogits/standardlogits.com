import { blend } from "../../engine/colour";
import { enters, label, mark, pushed } from "../../engine/kit";
import { measure } from "../../engine/measure";
import { flow, lerp, lin, smooth, stagger } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { DEPTH, direction, thick } from "../feature/direction";
import { AT, BEGINS, FIRST, LARGE, PARK, plan, REPLIES, type Reply, type Seat, SKY } from "./plan";

/** What the slider says: rounded, as the three beginnings were measured at slightly different strengths. */
const SAID = ["0", "0.2", "0.3", "0.5", "0.6", "0.8", "over 1"];
const DOTS = 12;
/** How many words two texts have in common from the start, at the same places. */
const common = (a: Reply, b: Reply, at: Map<string, Seat[]>) => { const p = at.get(a.id)!, q = at.get(b.id)!; let n = 0; while (n < p.length && n < q.length && a.words[n].text === b.words[n].text && a.words[n].tail === b.words[n].tail && Math.abs(p[n].x - q[n].x) + Math.abs(p[n].y - q[n].y) < 1) n += 1; return n; };

export default {
  secs: [0, 1.3, 2.5, 0.9],
  controls: [
    { kind: "choice", id: "begin", label: "Beginning", from: 3, value: "0", options: [{ value: "0", label: "Day off" }, { value: "1", label: "Last night" }, { value: "2", label: "My name" }] },
    { kind: "slider", id: "much", label: "Strength", from: 3, min: 0, max: SAID.length - 1, step: 1, value: FIRST, show: (v) => SAID[v] },
  ],
  draw(f, s) {
    const C = s.C, P = plan(s), said = C.ramp(1), p1 = s.p(1), p2 = s.p(2), free = s.step === 3;
    // The arrow moves first and the reply answers it, whether it is taken away or comes back.
    const unpushed = s.step === 2 ? p2 < 0.76 : p1 > (s.step === 1 ? 0.35 : 0.65), now = free ? BEGINS[Number(s.state.begin)][s.state.much as number] : unpushed ? PARK : SKY, much = free ? now.much : SKY.much;

    // The text: large and in the middle at first, then over the layers, to where it goes line by line, so that no word crosses
    // another. What two texts have in common stays; the rest goes, and the new words come one after the other. The reply changes when the
    // push has come to the last layer.
    const lag = s.wide ? 0.1 : 0.075, goes = (line: number) => flow(lin(p2, lag * line, 0.24 + lag * line)), last = s.state.last as Reply | undefined, both = p2 < 0.46 ? P.large : P.text, line = s.to("size", P.size, 0.4);
    if (last !== now) { s.state.same = last && both.has(last.id) && both.has(now.id) ? common(last, now, both) : 0; s.state.last = now; }
    const same = s.state.same as number;
    for (const r of REPLIES) {
      const mine = r === now, v = s.to(`say${r.id}`, mine ? 1 : 0, mine ? (s.step ? 1.1 : 0.5) : 0.3), at = P.text.get(r.id)!, first = P.large.get(r.id), n = r.words.length, seen = (s.state.seen ??= {}) as Record<string, boolean>;
      if (v < 0.01 && !mine) { seen[r.id] = false; continue; } // the words both have stay on the screen from the first moment
      if (!seen[r.id]) { seen[r.id] = true; at.forEach((q, i) => { s.set(`x${r.id}.${i}`, q.x); s.set(`y${r.id}.${i}`, q.y + P.drop); }); }
      const from = mine ? same : both.has(r.id) && both.has(now.id) ? common(r, now, both) : 0, given = r.words.findIndex((q) => !q.given);
      r.words.forEach((q, i) => {
        if (!mine && i < from) return;
        // When the page opens, the arrow comes first and the reply after it.
        const g = first?.[i], u = g ? goes(Math.round((g.y - first![0].y) / (P.big * LARGE))) : 1, X = s.to(`x${r.id}.${i}`, at[i].x, 0.4), Y = s.to(`y${r.id}.${i}`, at[i].y + P.drop, 0.4), x = g ? lerp(g.x, X, u) : X, y = g ? lerp(g.y, Y, u) : Y, size = lerp(P.big, line, u), k = size / P.size, w = at[i].w * k, end = (at[i].end - at[i].x) * k;
        const told = i < given || s.step > 0 || s.still ? 1 : smooth((s.t - 1.5 - (i - given) * 0.13) / 0.25), a = (mine ? (i < from ? 1 : smooth(stagger(lin(v, 0.22, 1), (i - from) / Math.max(1, n - from), 0.72))) : smooth(v * 2 - 1)) * told, tone = q.given ? "ink2" : "ink";
        if (a < 0.01) return;
        if (q.tells) mark(f, x, y, w, size, said, a, lerp(0.86, 1, a) * (1 + 0.03 * s.at("sky")));
        f.word(`${r.id}.${i}`, q.text, x, y, { size, weight: 500, align: -1, tone: q.tells ? "paper" : tone, a });
        if (q.tail) f.word(`${r.id}.${i}!`, q.tail, x + end, y, { size, weight: 500, align: -1, tone, a });
      });
    }

    // The layers rise beside the one the arrow comes to, and the line that runs through them. What is added to it there runs on beside it to the end,
    // as wide against the line as the one is long against the other.
    const come = p2 > 0 ? flow(lin(p2, 0.5, 0.96)) : 0, force = s.to("force", much, 0.45), box = { x: s.w / 2, y: P.top + P.high / 2, w: s.w, h: P.high }, up = (l: number) => flow(lin(p2, 0.2 + (0.14 * Math.abs(l - AT)) / AT, 0.42 + (0.14 * Math.abs(l - AT)) / AT));
    if (p2 > 0) pushed(f, s, box, { at: AT, much: force, go: come, tail: P.to.tail, key: "layer", up, hot: (l) => s.at(l < AT ? "layer" : "residual-stream") });

    // The direction that is added, from below. Without a push it draws back and goes grey.
    const strong = s.to("strong", much, 0.4), on = s.to("push", s.step === 1 || (s.step === 2 && p2 < 0.46) ? 0 : 1, 0.75) * smooth(strong / 0.1), k = flow(lin(p2, 0, 0.36));
    const x = lerp(P.from.x, enters(box, AT, force, P.to.tail), k), tail = lerp(P.from.tail, P.to.tail, k), head = lerp(P.from.head, P.to.tail - (P.to.tail - P.top - P.high / 2) * 0.6, k), melts = 1 - smooth(come * 5), y1 = lerp(lerp(tail, head, 0.42), head, on), name = lerp(P.from.size, P.to.size, k);
    const colour = blend(blend(C.rest, C.ink3, 0.35), C.ink, on), w = lerp(Math.max(thick(s) * 1.35, P.big * 0.105), thick(s) * (1.05 + 0.4 * Math.min(1, strong)), k) * (1 + 0.2 * s.at("arrow"));
    // Under its shaft lie small dots: what stood on the page before turns into them, and the arrow is drawn over them.
    f.under(() => { for (let i = 0; i < DOTS; i += 1) f.dot(x, lerp(tail, y1, (i + 0.5) / DOTS), w * 0.8, colour, melts); });
    direction(f, s, x, tail, x, y1, { c: colour, w, a: melts });
    // Its name under it, or beside it where the room is low.
    const aside = s.to("aside", P.beside ? 1 : 0, 0.4) * k;
    label(f, "owl", "owl", x - (thick(s) * 3.6 + 12 + measure("owl", name, 600, true) / 2) * aside, lerp(P.from.name, P.to.name, k), s, { strong: true, size: name, a: lerp(0.5, 1, on) });

    // What answers.
    if (s.step < 2) {
      const q = P.large.get(now.id)!, h = P.big * 1.3, F = P.from, over = (id: string, a: number, b: number, name: string, note: string) => { const x0 = Math.min(...q.slice(a, b).map((v) => v.x)), x1 = Math.max(...q.slice(a, b).map((v, i) => v.x + v.w + (now.words[a + i].tail ? 4 : 0))), y0 = q[a].y, y1 = q[b - 1].y; f.part({ id, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 16, h: y1 - y0 + h, round: 12, name, note }); };
      over("given", 0, 7, "Prompt", "Qwen3.5-2B continues this text with greedy decoding.");
      over("reply", 7, unpushed ? now.words.length : now.words.length - 1, "Output", unpushed ? "The unsteered output." : "The output with the direction added.");
      if (!unpushed) over("sky", now.words.length - 1, now.words.length, "“night sky”", "The prompt does not contain “owl”. Only the direction was added.");
      f.part({ id: "arrow", x: F.x, y: (F.head + F.name + F.size) / 2, w: Math.max(72, F.size * 3), h: F.name + F.size - F.head, round: 16, name: s.step ? "Steer toward “owl” again" : "Turn steering off", press: () => s.go(s.step ? 0 : 1) });
      return;
    }
    const half = AT * P.pitch, y = P.top + P.high / 2, A = P.to;
    f.part({ id: "layer", x: half / 2, y, w: half, h: P.high, round: 8, name: "Layers 0 to 12", note: "These layers run before the injection and are unchanged.", to: "layer" });
    f.part({ id: "residual-stream", x: half + (s.w - half) / 2, y, w: s.w - half, h: P.high, round: 8, name: "Layers 13 to 23", note: "The direction stays in the residual stream so every later layer reads it.", to: "residual-stream" });
    f.part({ id: "arrow", x, y: (A.head + A.name + A.size) / 2, w: Math.max(64, A.size * 3), h: A.name + A.size - A.head, round: 16, name: "The direction “owl”", note: "Mean activation on six owl sentences minus the mean on six others. A linear probe’s weights can be used the same way.", to: "feature" });
  },
} satisfies Scene;
