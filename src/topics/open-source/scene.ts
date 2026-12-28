import type { Frame } from "../../engine/frame";
import { label, rowPlan, type Rect } from "../../engine/kit";
import { clamp, lerp, lin, smooth, stagger } from "../../engine/maths";
import type { Play, Scene } from "../../engine/play";
import { HIGH, MARKS, marksPlan } from "./plan";

interface Open { name: string; note: string; href: string }
const git = (r: string) => `https://github.com/stdlogits/${r}`, hf = "https://huggingface.co";
const TOOLS: { to: string; name: string; note: string; open: Open[] }[] = [
  { to: "sprout", name: "Sprout", note: "Our language model. Every channel in it is a neuron.", open: [
    { name: "Code", note: "core: the model and what it was trained with.", href: git("core") },
    { name: "Model", note: "The weights in three sizes on Hugging Face.", href: `${hf}/stdlogits/sprout-1.1` },
  ] },
  { to: "neuron-lens", name: "Neuron Lens", note: "The neurons of 46 models with their top texts and the tokens they promote.", open: [
    { name: "Code", note: "neuron-lens: extracts a model’s neurons and labels them.", href: git("neuron-lens") },
    { name: "Website", note: "neuron-lens.com: the source of the website.", href: git("neuron-lens.com") },
    { name: "Data", note: "The results for every model on Hugging Face.", href: `${hf}/stdlogits` },
  ] },
  { to: "drowse", name: "Drowse", note: "Chat with a model and read or steer its activations.", open: [
    { name: "Code", note: "drowse: steering and trait monitoring during generation.", href: git("drowse") },
    { name: "Website", note: "drowse.ai: the web version. The model runs in your browser.", href: git("drowse.ai") },
  ] },
];
const MORE: Open[] = [
  { name: "Neuron Reflection", note: "Swaps or removes concepts by editing weights without training.", href: git("neuron-reflection") },
  { name: "Triply gated attention", note: "Retrofits gated queries and keys into models trained without them.", href: git("tga-retrofit-experiment") },
  { name: "Tiny models", note: "Small fully gated models trained on simple tasks.", href: git("tga-algzoo-experiment") },
  { name: "Logprob", note: "The design system of our tools and this site.", href: git("logprob") },
  { name: "This website", note: "The source of standardlogits.com with all of its figures.", href: git("standardlogits.com") },
];
/** Something of ours to open, as a word on a plate. */
function chip(f: Frame, s: Play, id: string, o: Open, r: Rect, size: number, c: number) {
  if (c <= 0.004) return;
  const n = s.at(id), A = s.C.wash2, B = s.C.rest, y = r.y + (1 - c) * 12;
  f.of(id, () => f.box(r.x, y, r.w, r.h, size * 0.55, [lerp(A[0], B[0], n), lerp(A[1], B[1], n), lerp(A[2], B[2], n)], c));
  f.word(id, o.name, r.x, y, { size, weight: 500, tone: "ink", a: c });
  if (s.step) f.part({ id, x: r.x, y: r.y, w: r.w, h: r.h, round: size * 0.55, name: o.name, note: o.note, href: o.href });
}

export default {
  sky: (step) => (step ? "marks-high" : "marks"),
  secs: [0, 1.5],
  draw(f, s) {
    const a = marksPlan(s.w, s.h, s.wide), b = marksPlan(s.w, s.h, s.wide, true), e = s.e(1), up = s.p(1), big = s.big, size = s.wide ? lerp(s.small, s.big, 0.6) : s.small;
    TOOLS.forEach((o, i) => {
      const x = lerp(a[i].x, b[i].x, e), y = lerp(a[i].y, b[i].y, e), d = lerp(a[i].d, b[i].d, e), nx = lerp(a[i].nx, b[i].nx, e), ny = lerp(a[i].ny, b[i].ny, e), row = s.wide ? 0 : s.h * lerp(1 / MARKS, HIGH, e);
      const plates = rowPlan(o.open.map((q) => q.name), 0, 0, { size, w: s.wide ? undefined : s.w - b[i].nx }), name = s.wide ? ny + big * 1.25 : ny - lerp(0, big * 0.86, e), under = s.wide ? name + size * 2.35 : ny + big * 0.78;
      label(f, `n-${o.to}`, o.name, nx, name, s, { strong: true, opens: true, align: s.wide ? 0 : -1, size: big });
      if (s.wide) f.part({ id: o.to, x, y: y + big * 0.8, w: Math.max(d * 1.1, s.w * 0.22), h: d + big * 2.6, round: 16, name: o.name, note: o.note, to: o.to });
      else f.part({ id: o.to, x: s.w / 2, y, w: s.w, h: row - 6, round: 16, name: o.name, note: o.note, to: o.to });
      if (up > 0) o.open.forEach((q, j) => chip(f, s, `${o.to}-${j}`, q, { ...plates.chips[j], x: plates.chips[j].x + (s.wide ? nx : nx + plates.w / 2), y: under }, size, smooth(stagger((up - 0.3) / 0.6, (i + j * 0.5) / 4, 0.5))));
    });
    if (up <= 0) return;
    // What else there is, as many to a row as fit.
    const names = (r: number[]) => r.map((k) => MORE[k].name), pitch = size * (s.wide ? 2.6 : 2.45);
    let rows: number[][] = [], pad = 0.62;
    for (pad of [0.62, 0.5, 0.4, 0.3]) {
      rows = [[]];
      MORE.forEach((_, k) => { const r = rows[rows.length - 1]; if (r.length && rowPlan(names([...r, k]), 0, 0, { size, pad }).w > s.w) rows.push([k]); else r.push(k); });
      if (rows.length < 3) break;
    }
    const top = s.wide ? s.h - Math.max(size * lerp(1, 1.9, lin(s.h, 250, 380)), s.h * 0.1 * lin(s.h, 250, 380)) - (rows.length - 1) * pitch : Math.min(s.h * HIGH * MARKS + size * 1.5, s.h - size * 1.1 - (rows.length - 1) * pitch);
    rows.forEach((r, j) => rowPlan(names(r), s.w / 2, top + j * pitch, { size, pad }).chips.forEach((q, i) => chip(f, s, `more-${r[i]}`, MORE[r[i]], q, size, smooth(stagger((up - 0.45) / 0.55, r[i] / MORE.length, 0.5)))));
  },
} satisfies Scene;
