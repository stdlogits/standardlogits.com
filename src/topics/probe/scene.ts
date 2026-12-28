import { blend } from "../../engine/colour";
import { label } from "../../engine/kit";
import { clamp, fitting, flow, lerp, lin, settle, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Scene } from "../../engine/play";
import { DEPTH, direction, thick } from "../feature/direction";
import { NEW, OLD, plan, type Sentence } from "./plan";

/** The two that are there from the start, the false one on the left. */
const PAIR = [OLD.findIndex((q) => q.city === "Mumbai" && !q.true), OLD.findIndex((q) => q.city === "Shanghai" && q.true)];
const says = (q: Sentence) => `The city of ${q.city} is in ${q.land}.`;
/** Such a sentence in as few lines as fit, both of them broken at the same places. */
const breaks = (q: Sentence) => [[says(q)], [`The city of ${q.city}`, `is in ${q.land}.`], ["The city of", q.city, `is in ${q.land}.`]];
const lines = (room: number, size: number) => fitting([0, 1, 2], (n) => PAIR.every((i) => breaks(OLD[i])[n].every((t) => measure(t, size) <= room)));
/** A true sentence is a blue dot and a false one a slate dot. */
/** At step 2 the line can be turned at any moment, so the picture keeps looking at the pointer. */
let turning = false;

const SECS = [0, 2, 2.3, 2.2];

export default {
  secs: SECS,
  drag: true,
  get live() { return turning; },
  draw(f, s) {
    const C = s.C, P = plan(s), { cx, cy, d, dn } = P, blue = C.ramp(DEPTH), quiet = blend(C.rest, C.ink3, 0.35), p1 = s.p(1), p2 = s.p(2), p3 = s.p(3), leave = smooth(lin(p3, 0, 0.3));
    turning = s.step === 2;

    // The line is turned by the pointer, from where it was taken hold of.
    const here = Math.atan2(s.pointer.y - cy, s.pointer.x - cx), inside = s.pointer.x > -10 && s.pointer.x < s.w + 10 && s.pointer.y > -10 && s.pointer.y < P.h + 10;
    if (s.step !== 2) { s.state.goal = 0; s.state.held = null; }
    else if (!s.pointer.down) s.state.held = null;
    else if (s.state.held === null || s.state.held === undefined) s.state.held = inside ? here - (s.state.goal ?? 0) : "out";
    else if (s.state.held !== "out") { let to = here - s.state.held; while (to - s.state.goal > Math.PI) to -= 2 * Math.PI; while (to - s.state.goal < -Math.PI) to += 2 * Math.PI; s.state.goal = to; }
    // Everywhere else a swipe is a step, as on the other pages.
    if (!s.touch || (s.step === 2 && s.state.held !== "out" && s.pointer.down)) s.state.swipe = null;
    else if (s.pointer.down) s.state.swipe ??= { x: s.pointer.x, y: s.pointer.y };
    else if (s.state.swipe) { const dx = s.pointer.x - s.state.swipe.x, dy = s.pointer.y - s.state.swipe.y, to = s.step + (dx < 0 ? 1 : -1); s.state.swipe = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) queueMicrotask(() => s.go(to)); }
    const turn = s.to("turn", s.state.goal ?? 0, s.state.held ? 0.09 : 0.5), nx = Math.cos(turn), ny = Math.sin(turn);

    // The 80 it is fitted to: 38 more of each kind come out of the first two, and all make room for the new ones.
    const reach = Math.hypot(s.w / 2, P.h);
    if (p2 < 1) [...OLD.keys()].sort((a, b) => Number(PAIR.includes(a)) - Number(PAIR.includes(b))).forEach((i) => {
      const q = OLD[i], [X, Y] = P.old[i], big = PAIR.includes(i), x0 = cx + (q.true ? s.w : -s.w) / 4;
      if (p1 === 0 && !big) return;
      const far = Math.hypot(X - x0, Y - P.y) / reach, go = big ? flow(lin(p1, 0, 0.55)) : flow(lin(p1, 0.04, 0.42 + 0.4 * far)), away = 1 - flow(lin(p2, 0.14 * (Y / P.h), 0.14 * (Y / P.h) + 0.2)), size = lerp(big ? P.first : d, d, go) * away * (1 + (big && !s.step ? 0.06 : 0.25) * s.at(`q${i}`));
      if (size < 0.3) return;
      const x = lerp(x0, X, go), y = lerp(P.y, Y, go);
      f.neuron(x, y, size, q.true ? blue : C.no);
    });

    // The new ones come down along the line, one behind the other, and each goes off to its side at its own height. At the end the direction is added
    // to the false ones: all go the same way as far as each other, over the line. A dot has the colour of what the probe says about it.
    const gap = dn * 1.14, now = p2 * SECS[2] - 0.12, way = (k: number) => P.turn[k] * gap + P.fresh[k][1] + dn, speed = Math.max(...P.turn.map((_, k) => way(k))) / 1.5, brake = clamp(40 * s.k, 14, 48);
    let right = 0;
    NEW.map((q, k) => [q, k] as const).sort((a, b) => Number(b[0].true) - Number(a[0].true)).forEach(([q, k]) => {
      const [X, Y] = P.fresh[k], good = ((X - cx) * nx + (Y - cy) * ny > 0) === q.true, gone = now * speed - P.turn[k] * gap, soon = Y + dn - brake; if (good) right += 1;
      const wrong = s.to(`wrong${k}`, good || s.step !== 2 ? 0 : 1, 0.16); if (gone <= 0) return;
      const y = -dn + (gone < soon ? gone : soon + brake * (1 - Math.exp((soon - gone) / brake))), there = way(k) / speed, out = flow(lin(now, there - 0.13, there + 0.6)), x = lerp(cx, X, out), told = smooth(out * 2 - 0.3);
      const go = q.true ? 0 : flow(lin(p3, 0.24 + 0.16 * (Y / P.h), 0.76 + 0.2 * (Y / P.h))), at = x + P.push * go, over = smooth((at - cx) / dn + 0.5), aside = q.true ? smooth(lin(p3, 0, 0.3)) : 0;
      if (go > 0.004) f.string(X, Y, at, Y, C.rest, { to: blue, w: Math.max(2, dn * 0.16), a: 0.9, silk: false });
      f.neuron(at, y, dn * smooth(gone / dn) * (1 - 0.18 * wrong) * (1 - 0.62 * aside) * (1 + 0.2 * s.at(`n${k}`)), blend(blend(quiet, q.true ? blue : blend(C.no, blue, go > 0 ? over : 0), told * (1 - wrong)), C.rest, 0.8 * aside));
      if (s.step === 3 && p3 >= 1 && !q.true) f.part({ id: `n${k}`, x: at, y: Y, w: dn + 8, h: dn + 8, round: dn, name: says(q), note: "A false sentence. With the vector added the probe classifies it as true." });
    });

    // The line, and the direction it stands across.
    const added = "steering vector", wAdded = measure(added, s.big, 600, true), base = P.h + P.strip / 2, KEY = { w: clamp(s.w * 0.1, 40, 120), x: 0, y: base }, all = KEY.w + s.big * 0.85 + wAdded; KEY.x = cx - all / 2 + KEY.w / 2;
    const half = Math.min(P.h / 2 / Math.max(Math.abs(nx), 1e-6), s.w / 2 / Math.max(Math.abs(ny), 1e-6)), knob = clamp(dn * 0.8, 16, 24) * settle(p2 * 5 - 4) * (1 - leave), w = Math.max(3.5, 4.5 * s.k);
    if (half > 1) {
      const ex = -ny * (half - knob / 2), ey = nx * (half - knob / 2);
      f.string(cx - ex, cy - ey, cx + ex, cy + ey, C.ink, { w: w * (1 + 0.4 * s.at("line")), silk: false });
      if (knob > 0.5) for (const k of [-1, 1]) f.neuron(cx + k * ex, cy + k * ey, knob * (1 + 0.25 * s.at(`line${k}`)), C.ink);
      // At last the direction goes under the picture, to its name.
      const down = flow(lin(p3, 0, 0.45)), ax = lerp(cx - ny * P.off, KEY.x, down), ay = lerp(cy + nx * P.off, KEY.y, down), a = flow(lin(p1, 0.62, 1)), long = lerp(P.arrow, KEY.w, down);
      if (a > 0) direction(f, s, ax - nx * long * 0.48, ay - ny * long * 0.48, ax + nx * long * 0.52, ay + ny * long * 0.52, { c: C.ink, t: a, w: thick(s) * (1 + 0.2 * s.at("arrow")) });
      if (s.step === 0) f.part({ id: "line", x: cx, y: cy, w: 40, h: P.h, round: 20, name: "The probe", note: "The decision boundary: a hyperplane in 2,048 dimensions seen edge-on." });
      if (s.step === 1) f.part({ id: "arrow", x: ax, y: ay, w: P.arrow, h: 44, round: 22, name: "The probe’s direction", note: "The farther a sentence lies in this direction the more confident the probe is that it is true." });
      if (s.step === 2) for (const k of [-1, 1]) f.part({ id: `line${k}`, x: cx + k * ex, y: cy + k * ey, w: 52, h: 52, round: 26, name: "Rotate the probe", note: "Drag it to rotate it. Other angles misclassify some of the 40 held-out sentences." });
    }

    // What is written.
    const score = `${right} of ${NEW.length} right`, side = Math.min(s.w / 4, (s.w - all) / 4), at = lerp(s.w / 4, side, s.e(2)), name = { strong: true };
    label(f, "false", "false", at, base, s, name); label(f, "true", "true", s.w - at, base, s, name);
    label(f, "score", score, cx, base, s, { ...name, a: smooth(p2 * 6 - 5) * (1 - leave) });
    if (p1 < 0.3) { const room = s.w / 2 - 20, size = fitting([s.big, s.small], (z) => lines(room, z) < 2), n = lines(room, size); PAIR.forEach((i, k) => breaks(OLD[i])[n].forEach((t, l) => f.word(`say${k}${l}`, t, (s.w / 4) * (2 * k + 1), P.y + P.first / 2 + size * (1.4 + 1.35 * l), { size, tone: "ink", a: 1 - smooth(p1 * 6) }))); }
    if (p3 > 0) label(f, "steer", added, cx + all / 2, base, s, { strong: true, align: 1, a: smooth(lin(p3, 0.3, 0.6)) });

    // What answers.
    if (s.step === 0) PAIR.forEach((i, k) => f.part({ id: `q${i}`, x: (s.w / 4) * (2 * k + 1), y: P.y, w: P.first, h: P.first, round: P.first / 2, name: k ? "A true sentence" : "A false sentence", note: "Its position comes from 2,048 activations after layer 4.", ...(s.touch ? {} : { press: () => s.go(1) }) }));
    if (s.step === 1) OLD.forEach((q, i) => { const [x, y] = P.old[i]; f.part({ id: `q${i}`, x, y, w: d + 6, h: d + 6, round: d, name: says(q), note: q.true ? "True." : "False." }); });
    if (s.step === 3) f.part({ id: "arrow", x: cx, y: base, w: all + 16, h: 44, round: 22, name: "Steering vector", note: "The probe’s direction added to an activation. With it LLaMA-2 treated false statements as true (Marks and Tegmark 2023).", to: "steering-vector" });
  },
} satisfies Scene;
