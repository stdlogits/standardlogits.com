// Where the model's lights stand in the pictures that use them.

import { modelPlan, OPEN as OPEN_ONE, over } from "../topics/transformer/plan";
import { attentionPlan, seatAt } from "../topics/attention/plan";
import { layerPlan } from "../topics/layer/plan";
import { mlpPlan } from "../topics/mlp/plan";
import { kindsPlan } from "../topics/atomistic-interpretability/plan";
import { seaAt } from "../topics/interpretability-for-safety/plan";
import { marksPlan } from "../topics/open-source/plan";
import { riverY } from "../topics/mechanistic-interpretability/plan";
import { bulge, lensPlan } from "../topics/neuron-lens/plan";
import { CORE, flowerAt, flowerPlan, type Flower, type Stand } from "../topics/daughter/plan";
import { eyePlan } from "../topics/drowse/plan";
import { along as bend, blockPlan, branchPlan, inLeaf, markPlan, seedPlan, twinPlan, type Plant } from "../topics/sprout/plan";
import { namePlan, TIGHT } from "../pages/end";
import { hem, way } from "../pages/home/plan";
import type { Rect } from "./kit";
import { clamp, hash, lerp, sideways, sizes, smooth, TAU } from "./maths";
import { DISPLAY } from "./measure";
import type { Units } from "./sky";
import type { Formation } from "./stage.svelte";

const FULL = new Set([3, 7, 11, 15, 19, 23]);

/** Which cell of a grid each of n units takes: its column, how far down that column it stands, and how many stand there. A unit keeps the same share of the way along its block and of the way down it, however many columns there are, so a block that goes to another size takes its lights along in their order. */
const grids = new Map<string, Float32Array>();
function grid(n: number, cols: number) {
  const key = `${n} ${cols}`, known = grids.get(key); if (known) return known;
  const part = (x: number) => x - Math.floor(x), along = Float64Array.from({ length: n }, (_, i) => part(0.5 + i * 0.618033988749895)), down = Float64Array.from({ length: n }, (_, i) => part(0.5 + i * 0.7548776662466927));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => along[a] - along[b]), out = new Float32Array(n * 3);
  for (let c = 0; c < cols; c += 1) { const mine = order.slice(Math.floor((c * n) / cols), Math.floor(((c + 1) * n) / cols)).sort((a, b) => down[a] - down[b]); mine.forEach((i, r) => { out[i * 3] = c; out[i * 3 + 1] = r; out[i * 3 + 2] = mine.length; }); }
  if (grids.size > 24) grids.clear();
  grids.set(key, out); return out;
}
/** A unit's own place in a block that holds n of them. `exact`: so many columns, row by row from the top left. */
function seat(r: Rect, n: number, i: number, out: Float32Array, k: number, inset = 1, exact = 0) {
  const w = r.w - 2 * inset, h = r.h - 2 * inset, cols = exact || clamp(Math.round(Math.sqrt((n * w) / h)), 1, n), rows = Math.ceil(n / cols);
  if (exact) { out[k] = r.x - w / 2 + (((i % cols) + 0.5) * w) / cols; out[k + 1] = r.y - h / 2 + ((Math.floor(i / cols) + 0.5) * h) / rows; return Math.min(w / cols, h / rows); }
  // A little off the grid, or the rows would beat against the screen's own.
  const g = grid(n, cols), q = i * 3;
  out[k] = r.x - w / 2 + ((g[q] + 0.05 + 0.9 * hash(i * 2 + k)) * w) / cols; out[k + 1] = r.y - h / 2 + ((g[q + 1] + 0.05 + 0.9 * hash(i * 2 + 1 + k)) * h) / g[q + 2];
  return Math.min(w / cols, h / rows);
}

/** One light of a layer that hangs in `b`: close along its hem, or fallen off from it. `loose` is how far the lights have let go of the hem and fill the room behind it. */
function hung(out: Float32Array, i: number, b: Rect, wide: boolean, loose = 0) {
  const k = i * 4, q = i * 9, long = wide ? b.h : b.w, deep = wide ? b.w : b.h, low = hash(q + 1), line = hash(q + 4) < 0.4 * (1 - 0.7 * loose), v = (2 * hash(q) - 1) * 1.04 + (hash(q + 5) - 0.5) * 0.05, one = hash(q + 3) ** 7;
  const there = 1 - smooth((Math.abs(v) - 0.6) / 0.44) > hash(q + 7), far = lerp(-Math.log(1 - 0.998 * low) * 0.16, low * 0.94, loose), bow = Math.min(deep * 0.75, long * 0.045), across = (wide ? b.y : b.x) + (v * long) / 2, along = (wide ? b.x : b.y) - deep / 2 + bow * v * v + 1 + (line ? (hash(q + 2) - 0.5) * 1.9 : far * deep);
  out[k] = wide ? along : across; out[k + 1] = wide ? across : along; out[k + 2] = lerp(0.8 + 1.1 * one, 1.1 + 1.2 * one, loose);
  return there ? (line ? -0.6 : loose > 0.5 ? 0.62 * (1 - 0.35 * low) : -0.5 * Math.exp(-2.1 * far * (1 - loose) * 2)) : 0;
}
/** The whole model: its layers hung one behind the other (topics/transformer). `open`: layer 15 stands open, and what is in it is drawn: its lights go out; `loose`: all lights have left their hems, so that they can be told apart; `mid` moves it over to the middle. */
const model = (o: { open?: boolean; loose?: boolean; mid?: boolean } = {}): Formation => (u, box) => {
  const wide = sideways(box.w, box.h), p = modelPlan(box.w, box.h, wide), dx = o.mid ? over(p, box.w) : 0, out = new Float32Array(u.n * 4), at = o.open ? p.apart : p.layers;
  for (let i = 0; i < u.n; i += 1) {
    const l = u.layer[i], k = i * 4, a = hung(out, i, o.open && l === OPEN_ONE ? (u.kind[i] ? p.attention : p.mlp) : at[l], wide, o.loose ? 1 : 0);
    out[k] += box.x + dx; out[k + 1] += box.y; out[k + 3] = u.extra[i] || (o.open && l === OPEN_ONE) ? 0 : a;
  }
  return out;
};

/** Close up on one layer: its own lights go to their places in the picture, all the others past the camera. */
const near = (layer: number, kinds: number[], at: (box: { w: number; h: number }) => Rect[], strength: number, cols?: (box: { w: number; h: number }) => number): Formation => (u, box) => {
  const far = model()(u, box), p = modelPlan(box.w, box.h, sideways(box.w, box.h)).layers[layer], rooms = at(box), exact = cols?.(box), z = 11;
  for (let i = 0; i < u.n; i += 1) {
    const k = i * 4, r = u.layer[i] === layer ? rooms[kinds.indexOf(u.kind[i])] : undefined;
    if (!r) { far[k] = box.x + box.w / 2 + (far[k] - box.x - p.x) * z; far[k + 1] = box.y + box.h / 2 + (far[k + 1] - box.y - p.y) * (p.w > p.h ? z : 1.6); far[k + 3] = 0; continue; }
    const d = seat(r, u.count[i], u.rank[i], far, k, 0, exact); far[k] += box.x; far[k + 1] += box.y; far[k + 2] = d * 0.72; far[k + 3] = strength;
  }
  return far;
};

/** The 2,048 units of one kind in a layer, head by head, as the page about attention has them (topics/attention/plan.ts). */
const field = (layer: number, kind: number, strength: number): Formation => (u, box) => {
  const out = near(layer, [], () => [], 0)(u, box), p = attentionPlan(box.w, box.h, sideways(box.w, box.h));
  for (let i = 0; i < u.n; i += 1) if (u.layer[i] === layer && u.kind[i] === kind) { const k = i * 4, q = seatAt(p, u.index[i]); out[k] = box.x + q.x; out[k + 1] = box.y + q.y; out[k + 2] = p.cell * (kind === 2 ? 0.8 : 0.66); out[k + 3] = strength; }
  return out;
};

/** A number that is mostly small, either way: how far from the middle of a stream something floats. */
const bell = (k: number) => Math.sqrt(-2 * Math.log(1 - 0.9995 * hash(k))) * Math.cos(TAU * hash(k + 1)) * (1 + 1.5 * hash(k + 2) ** 7);

/** The model as a river, from its first layer at one edge of the screen to its last at the other. */
const river: Formation = (u, box) => {
  const out = new Float32Array(u.n * 4), wide = sideways(box.w, box.h), share = u.n > 200000 ? 1 : 3;
  for (let i = 0; i < u.n; i += 1) {
    const k = i * 4, q = i * 7, t = (u.layer[i] + hash(q + 3) + (hash(q + 4) - 0.5) * 1.3) / 24, off = bell(q), one = hash(q + 5);
    if (wide) { const x = lerp(-20, innerWidth + 20, t); out[k] = x; out[k + 1] = box.y + riverY(x - box.x, box.w, box.h) + off * box.h * 0.088; }
    else { out[k] = box.x + box.w / 2 + off * box.w * 0.27; out[k + 1] = box.y + lerp(0.035, 1.02, t) * box.h; }
    out[k + 2] = (share > 1 ? 1.1 : 0.9) + 1.5 * one ** 5; out[k + 3] = u.extra[i] ? 0 : 0.55 + 0.45 * one;
  }
  return out;
};

/** How many lights a px of the page has room for before they burn out: a coarse screen shows fewer. */
const room = () => (devicePixelRatio > 1.34 ? 1.2 : 0.9);
/** How strong each light in a filled shape is when there are so many to a px of it: the fewer, the stronger. */
const strong = (crowd: number, fit: number, by = 1) => -Math.min(0.95, (by * 0.58 * fit) / Math.min(crowd, fit));
/** How light falls on a shape: `edge` is 0 in its middle and 1 at its rim, `side` is how squarely that part of the rim faces the light overhead (1) or away from it (-1), x and y are its place (from the middle, half the shape is 1). */
type Relief = (edge: number, side: number, x: number, y: number) => number;
interface Shape { at: Int16Array; by: Float32Array }
/** Ground glass: clear in the middle, bright where its rim gathers the light. */
const GLASS: Relief = (edge, side) => 0.62 + 0.95 * edge ** 5 + 0.5 * edge ** 2 * Math.max(0, side) ** 2 + 0.28 * edge ** 2 * Math.max(0, -side) ** 3;
/** A round cord, brightest along its upper side. */
const CORD: Relief = (edge, side) => 1.1 - 0.5 * edge ** 2 + 0.45 * side;
/** Petals: deeper toward the middle of the flower, fine veins running out from it, and a bright rim. */
const PETAL: Relief = (edge, side, x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, -y), vein = 0.5 + 0.5 * Math.cos(a * 40); return (r < 0.2 ? 1.15 : lerp(0.42, 1.02, clamp((r - 0.2) / 0.62)) * (1 + 0.24 * vein ** 3 * clamp((r - 0.25) / 0.3))) + 0.55 * edge ** 6 + 0.22 * edge ** 2 * side; };
/** How far each place in a drawn shape is from its edge. */
function depths(inIt: Uint8Array, w: number, h: number) {
  const d = new Float32Array(w * h), D = Math.SQRT2;
  for (let i = 0; i < d.length; i += 1) d[i] = inIt[i] ? 1e6 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (d[y * w + x]) d[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D);
  for (let y = h - 1; y >= 0; y -= 1) for (let x = w - 1; x >= 0; x -= 1) if (d[y * w + x]) d[y * w + x] = Math.min(d[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D);
  return d;
}
/** The places inside a shape, column by column from the left: what a light's own share of the way through the model turns into. And how strong a light is there, 1 on average. */
const inside = (() => {
  const known = new Map<string, Shape>();
  return (name: string, size: number, draw: (c: CanvasRenderingContext2D) => void, high = size, relief?: Relief) => {
    let p = known.get(name);
    if (!p) {
      const el = document.createElement("canvas"); el.width = size; el.height = high;
      const c = el.getContext("2d", { willReadFrequently: true })!; draw(c);
      const px = c.getImageData(0, 0, size, high).data, is = new Uint8Array(size * high), xy: number[] = [], by: number[] = [];
      for (let i = 0; i < is.length; i += 1) is[i] = px[i * 4 + 3] > 127 ? 1 : 0;
      const d = relief && depths(is, size, high), most = d ? d.reduce((m, v) => Math.max(m, v), 1) : 1, step = Math.max(2, Math.round(most / 6)), to = (x: number, y: number) => d![clamp(y, 0, high - 1) * size + clamp(x, 0, size - 1)];
      let sum = 0;
      for (let x = 0; x < size; x += 1) for (let y = 0; y < high; y += 1) if (is[y * size + x]) {
        xy.push(x - size / 2, y - high / 2);
        if (!relief) { by.push(1); sum += 1; continue; }
        const gx = to(x + step, y) - to(x - step, y), gy = to(x, y + step) - to(x, y - step), l = Math.hypot(gx, gy) || 1, edge = 1 - clamp(to(x, y) / most), v = relief(edge, ((gx * 0.5 + gy * 0.866) / l) * edge, (2 * x) / size - 1, (2 * y) / high - 1);
        by.push(v); sum += v;
      }
      const even = xy.length / 2 / Math.max(sum, 1e-6);
      p = { at: new Int16Array(xy), by: new Float32Array(by.map((v) => v * even)) }; known.set(name, p); if (known.size > 12) known.delete(known.keys().next().value!);
    }
    return p;
  };
})();
/** How far through its kind a unit is: 0 the first layer's first, 1 the last layer's last. */
const through = (u: Units, i: number, rank = u.rank[i]) => { const k = u.kind[i]; let l = u.layer[i], n = 24; if (k === 2) { l -= Math.floor((l + 1) / 4); n = 18; } return (l + (rank + 0.5) / u.count[i]) / n; };
/** The same with the units of a layer shuffled among themselves: those that fire together would otherwise stand in a line. */
const mixed = (() => {
  const step = new Map<number, number>(), gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  return (u: Units, i: number) => { const n = u.count[i]; let m = step.get(n); if (!m) { m = Math.max(1, Math.round(n * 0.618)); while (gcd(m, n) > 1) m += 1; step.set(n, m); } return through(u, i, (u.rank[i] * m) % n); };
})();

/** The three kinds of neurons as a disc, a square and a diamond, each from the first layer on its left to the last on its right. `only`: the one that is looked at. */
const SHAPE = 440;
const kinds = (only = -1): Formation => (u, box) => {
  const out = new Float32Array(u.n * 4), wide = sideways(box.w, box.h), p = kindsPlan(box.w, box.h, wide, sizes(box.w, box.h).small, only), share = u.n > 200000 ? 1 : 3, fit = room();
  const M = SHAPE / 2, rooms = [
    inside("disc", SHAPE, (c) => { c.arc(M, M, M, 0, TAU); c.fill(); }),
    inside("square", 222, (c) => { c.roundRect(0, 0, 222, 222, 20); c.fill(); }),
    inside("diamond", 272, (c) => { c.moveTo(136, 0); c.lineTo(272, 136); c.lineTo(136, 272); c.lineTo(0, 136); c.fill(); }),
  ], size = [SHAPE, 222, 272];
  for (let i = 0; i < u.n; i += 1) {
    const q = i * 4, kind = u.kind[i], { at: r } = rooms[kind], at = p[kind], z = at.d / size[kind], n = r.length / 2, j = 2 * Math.min(n - 1, Math.floor(mixed(u, i) * n));
    // A little off its place, or the lights would stand in rows.
    out[q] = box.x + at.x + (r[j] + 0.5 + (hash(i * 3) - 0.5) * 1.6) * z; out[q + 1] = box.y + at.y + (r[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 1.6) * z;
    out[q + 2] = Math.max(0.76, z * Math.sqrt(share) * 0.95); out[q + 3] = u.extra[i] || hash(i * 3 + 2) > z * z * share * fit ? 0 : strong(1 / (z * z * share), fit) * (only < 0 || only === kind ? 1 : 0.66); // in a small shape there is no room for all of them
  }
  return out;
};

/** A sea: the lights lie under a surface that crosses the whole screen, closest just below it, the model's first layers to the left. */
const sea = (high: boolean): Formation => (u, box) => {
  const out = new Float32Array(u.n * 4), [line, room] = seaAt(box, high), many = u.n > 200000;
  // On a phone the same water is a narrower one: the closer the lights lie, the weaker each is.
  const crowd = (many ? 189000 : 111000) / (innerWidth * room), light = 0.42 * Math.min(1, 0.7 / crowd) ** 0.8;
  for (let i = 0; i < u.n; i += 1) {
    const k = i * 4, q = i * 7, one = hash(q + 5), x = lerp(-20, innerWidth + 20, (u.layer[i] + hash(q + 3) + (hash(q + 4) - 0.5) * 1.6) / 24), skin = hash(q + 6) < 0.1, down = -Math.log(1 - 0.9999 * hash(q)) * room * (skin ? 0.012 : 0.24);
    out[k] = x; out[k + 1] = line + down;
    out[k + 2] = (many ? 0.9 : 1.15) + 1.4 * one ** 5; out[k + 3] = u.extra[i] ? 0 : -light * Math.exp((-1.1 * down) / room);
  }
  return out;
};

/** The marks as they are drawn everywhere: Neuron Lens's lens, Drowse's sleeping eye, and Daughter's blossom.
    Set this large they are drawn finer than in a browser's tab: the lens is ground round at its two edges, and lid and lashes
    grow thin toward their ends. */
const MARK = 300;
/** Two arcs of radius R, 20 high, whose corners are rounded by r. */
const LENS = (c: CanvasRenderingContext2D) => {
  const R = 11.333, r = 1.1, d = Math.sqrt(R * R - 100), h = Math.sqrt((R - r) ** 2 - d * d), a = Math.atan2(h, d), k = MARK / (2 * (h + r)); c.scale(k, k); c.translate(h + r, h + r);
  c.beginPath(); c.arc(-d, 0, R, -a, a); c.arc(0, h, r, a, Math.PI - a); c.arc(d, 0, R, Math.PI - a, Math.PI + a); c.arc(0, -h, r, Math.PI + a, TAU - a); c.fill();
};
type Curve = readonly [number, number, number, number, number, number, number, number];
const along = ([x0, y0, ax, ay, bx, by, x1, y1]: Curve, t: number) => {
  const q = 1 - t, dx = 3 * q * q * (ax - x0) + 6 * q * t * (bx - ax) + 3 * t * t * (x1 - bx), dy = 3 * q * q * (ay - y0) + 6 * q * t * (by - ay) + 3 * t * t * (y1 - by), l = Math.hypot(dx, dy) || 1;
  return [q * q * q * x0 + 3 * q * q * t * ax + 3 * q * t * t * bx + t * t * t * x1, q * q * q * y0 + 3 * q * q * t * ay + 3 * q * t * t * by + t * t * t * y1, dx / l, dy / l];
};
/** A stroke along a curve that is `wide(t)` wide at each place, round at both ends. */
const brush = (c: CanvasRenderingContext2D, p: Curve, wide: (t: number) => number) => {
  const N = 64, there: number[][] = [], back: number[][] = [];
  for (let i = 0; i <= N; i += 1) { const [x, y, dx, dy] = along(p, i / N), h = wide(i / N) / 2; there.push([x - dy * h, y + dx * h]); back.unshift([x + dy * h, y - dx * h]); if (i === 0 || i === N) { c.beginPath(); c.arc(x, y, h, 0, TAU); c.fill(); } }
  c.beginPath(); [...there, ...back].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill();
};
const EYE = (c: CanvasRenderingContext2D, size = MARK, fine = 0.9) => {
  const k = size / 40, lid: Curve = [-18.2, 0, -10.9, 14.4, 10.9, 14.4, 18.2, 0]; c.scale(k, k); c.translate(20, 11.5);
  brush(c, lid, (t) => 3.5 * fine * (0.36 + 0.64 * Math.sin(Math.PI * t) ** 0.9));
  // Each lash leaves the lid square to it and sweeps outward.
  for (const [t, x, y] of [[0.19, -4.9, 4.6], [0.5, 0, 7.3], [0.81, 4.9, 4.6]]) { const [X, Y, dx, dy] = along(lid, t), L = Math.hypot(x, y); brush(c, [X, Y, X - dy * L * 0.36, Y + dx * L * 0.36, X - dy * L * 0.55 + x * 0.18, Y + dx * L * 0.55 + y * 0.18, X + x, Y + y], (u) => lerp(2.9, 1.3, u) * fine); }
};
const BLOSSOM = (c: CanvasRenderingContext2D, size = MARK) => {
  const k = size / 64, petal = new Path2D("M0-6.6C-11-9.6-18.6-31.6 0-31.6C18.6-31.6 11-9.6 0-6.6Z"); c.translate(size / 2, size / 2 + 1.6 * k); c.scale(k, k);
  for (let i = 0; i < 5; i += 1) { c.save(); c.rotate((i * TAU) / 5); c.fill(petal); c.restore(); }
  c.beginPath(); c.arc(0, 0, 4.4, 0, TAU); c.fill();
};
/** A leaf drawn once, 480 by 200, its stalk on the left and its tip on the right: how bright a place is there says how strong a light is. Lit from above, with a bright middle rib, veins that sweep forward from it, and a fine rim. */
const LEAF = [480, 200] as const;
const blade = (() => {
  let known: { at: Float32Array; by: Float32Array } | null = null;
  return () => {
    if (known) return known;
    const [W, H] = LEAF, el = document.createElement("canvas"); el.width = W; el.height = H;
    const c = el.getContext("2d", { willReadFrequently: true })!, half = H / 2 - 3, a = 6, b = W - 4, rim = new Path2D(), top = new Path2D();
    const edge = (p: Path2D, k: number) => { p.bezierCurveTo(a + 46, half + 3 - k * 6, a + 74, half + 3 - k * half * 1.02, a + 186, half + 3 - k * half * 0.99); p.bezierCurveTo(a + 300, half + 3 - k * half * 0.96, a + 390, half + 3 - k * half * 0.34, b, half + 3); };
    const back = (p: Path2D, k: number) => { p.bezierCurveTo(a + 390, half + 3 - k * half * 0.34, a + 300, half + 3 - k * half * 0.96, a + 186, half + 3 - k * half * 0.99); p.bezierCurveTo(a + 74, half + 3 - k * half * 1.02, a + 46, half + 3 - k * 6, a, half + 3); };
    rim.moveTo(a, half + 3); edge(rim, 1); back(rim, -1); rim.closePath();
    top.moveTo(a, half + 3); edge(top, 1); top.closePath();
    const grey = (v: number) => `rgb(${v},${v},${v})`;
    c.save(); c.clip(rim); c.fillStyle = grey(46); c.fillRect(0, 0, W, H); c.save(); c.clip(top); c.fillStyle = grey(74); c.fillRect(0, 0, W, H); c.restore();
    c.lineCap = "round";
    // The veins leave the rib one after the other, bend forward, and thin out before they reach the rim.
    for (const k of [1, -1]) for (let i = 0; i < 8; i += 1) {
      const x = a + (k > 0 ? 34 : 54) + i * 50 - i * i * 1.1, far = 92 - i * 5; c.strokeStyle = grey(k > 0 ? 215 : 180);
      for (const [to, w] of [[1, 3.2], [0.72, 4.8], [0.4, 6.4]]) { c.lineWidth = w - i * 0.24; c.beginPath(); c.moveTo(x, half + 3); for (let t = 0.05; t <= to; t += 0.05) c.lineTo(x + far * (0.42 * t + 0.74 * t ** 2.4), half + 3 - k * half * 1.04 * Math.sin((t * Math.PI) / 2) ** 0.94); c.stroke(); }
    }
    c.strokeStyle = grey(255); c.lineWidth = 9; c.beginPath(); c.moveTo(a, half + 3); c.lineTo(b - 40, half + 3); c.stroke();
    c.strokeStyle = grey(205); c.lineWidth = 9; c.stroke(rim); c.restore();
    const px = c.getImageData(0, 0, W, H).data, at: number[] = [], by: number[] = []; let sum = 0;
    for (let x = 0; x < W; x += 1) for (let y = 0; y < H; y += 1) { const i = (y * W + x) * 4; if (px[i + 3] > 127) { at.push(x / W, (y - H / 2) / (H / 2)); by.push(px[i]); sum += px[i]; } }
    const even = by.length / sum; known = { at: new Float32Array(at), by: new Float32Array(by.map((v) => v * even)) }; return known;
  };
})();
/** So many lights make up the stem; the others are the leaves'. */
const STEM = 28672 / 233472;
/** Puts light i of `many` into a plant: into the stem, or into the leaf of its layer, evenly over it. m is how far through the model the light is (0 to 1), and it is written to `out` at q. `much`: how strong leaf k is, or the stem (-1). */
const planted = (p: Plant, many: number, box: { x: number; y: number }, much: (k: number) => number = () => 1) => {
  const { at: r, by } = blade(), n = by.length, fit = room(), L = p.leaves.length, crowds = p.leaves.map((l) => ((many * (1 - STEM)) / L) / ((n / (LEAF[0] * LEAF[1])) * l.long * l.wide));
  let ways = 0; for (let k = 0, was = bend(p.stem, 0); k < 24; k += 1) { const now = bend(p.stem, (k + 1) / 24); ways += Math.hypot(now[0] - was[0], now[1] - was[1]); was = now; }
  const pack = (many * STEM) / (ways * (p.thick[0] + p.thick[1]) * 0.5);
  return (out: Float32Array, q: number, i: number, m: number) => {
    out[q + 2] = 1.05;
    if (hash(i * 7 + 5) < STEM) {
      const [x, y, dx, dy] = bend(p.stem, m), v = 2 * hash(i * 7) - 1, half = lerp(p.thick[0], p.thick[1], m) / 2;
      out[q] = box.x + x - dy * v * half; out[q + 1] = box.y + y + dx * v * half; out[q + 3] = hash(i * 3 + 2) > fit / pack ? 0 : strong(pack, fit, 1.15 - 0.4 * v * v - 0.3 * v) * much(-1); return;
    }
    const k = Math.min(L - 1, Math.floor(m * L)), crowd = crowds[k], j = Math.min(n - 1, Math.floor(hash(i * 7 + 1) * n)), [x, y] = inLeaf(p.leaves[k], r[j * 2] + (hash(i * 3) - 0.5) / LEAF[0], r[j * 2 + 1] + (hash(i * 3 + 1) - 0.5) / (LEAF[1] / 2));
    out[q] = box.x + x; out[q + 1] = box.y + y; out[q + 3] = hash(i * 3 + 2) > fit / crowd ? 0 : strong(crowd, fit, by[j]) * much(k);
  };
};
/** Plants of the lights: the leaves from the first to the last in the order of the model's layers, and the stem. Of several plants each has as many lights as the others, from every layer. */
const plants = (at: (w: number, h: number, wide: boolean) => Plant[], much?: (k: number) => number): Formation => (u, box) => {
  const out = new Float32Array(u.n * 4), all = at(box.w, box.h, sideways(box.w, box.h)), many = u.extra.reduce((q, v) => q + 1 - v, 0) / all.length, put = all.map((p) => planted(p, many, box, much));
  for (let i = 0; i < u.n; i += 1) { put[all.length > 1 ? Math.floor(hash(i * 11 + 3) * all.length) : 0](out, i * 4, i, mixed(u, i)); if (u.extra[i]) out[i * 4 + 3] = 0; }
  return out;
};
const marks = (high: boolean): Formation => (u, box) => {
  const out = new Float32Array(u.n * 4), wide = sideways(box.w, box.h), p = marksPlan(box.w, box.h, wide, high), rooms = [inside("lens", MARK, LENS, MARK, GLASS), inside("eye", MARK, (c) => EYE(c), MARK, CORD)], many = [0, 0, 0], fit = room();
  // The MLP neurons make the lens, the OV neurons the eye, and the K and Q neurons the seedling.
  for (let i = 0; i < u.n; i += 1) many[u.kind[i]] += 1 - u.extra[i];
  const grow = planted(markPlan(p[0]), many[2], box);
  for (let i = 0; i < u.n; i += 1) {
    const q = i * 4, kind = u.kind[i];
    if (kind === 2) { grow(out, q, i, mixed(u, i)); if (u.extra[i]) out[q + 3] = 0; continue; }
    const { at: r, by } = rooms[kind], at = p[kind + 1], z = at.d / MARK, n = r.length / 2, j = 2 * Math.min(n - 1, Math.floor(mixed(u, i) * n)), crowd = many[kind] / (n * z * z);
    out[q] = box.x + at.x + (r[j] + 0.5 + (hash(i * 3) - 0.5) * 1.8) * z; out[q + 1] = box.y + at.y + (r[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 1.8) * z;
    out[q + 2] = 1.05; out[q + 3] = u.extra[i] || hash(i * 3 + 2) > fit / crowd ? 0 : strong(crowd, fit, by[j / 2]);
  }
  return out;
};

/** Neuron Lens: the MLP neurons stand in the lens, layer by layer from one side to the other; before it, everything else comes in unsorted. */
const lens: Formation = (u, box) => {
  const out = new Float32Array(u.n * 4), wide = sideways(box.w, box.h), p = lensPlan(box.w, box.h, wide), { at: r, by } = inside("lens", MARK, LENS, MARK, GLASS), z = p.d / MARK, n = r.length / 2, fit = room(), share = u.n > 200000 ? 1 : 3;
  let many = 0; for (let i = 0; i < u.n; i += 1) if (!u.extra[i] && (p.lies || !u.kind[i])) many += 1;
  const crowd = many / (n * z * z);
  for (let i = 0; i < u.n; i += 1) {
    const q = i * 4, one = hash(i * 3 + 2);
    if (p.lies || !u.kind[i]) {
      const j = 2 * Math.min(n - 1, Math.floor(mixed(u, i) * n)), a = (r[j] + 0.5 + (hash(i * 3) - 0.5) * 1.8) * z, b = (r[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 1.8) * z;
      out[q] = box.x + p.x + (p.lies ? b : a); out[q + 1] = box.y + p.y + (p.lies ? a : b); out[q + 2] = 1.05; out[q + 3] = u.extra[i] || one > fit / crowd ? 0 : strong(crowd, fit, by[j / 2]); continue;
    }
    const off = bell(i * 7) * 0.34, t = hash(i * 7 + 3) ** 0.8, end = box.x + p.x - bulge(off) * p.d - 5 - 26 * hash(i * 7 + 6) ** 2;
    out[q] = lerp(-20, end, t); out[q + 1] = box.y + p.y + off * (p.d / 2) * lerp(1.12, 0.96, t) + (hash(i * 7 + 4) - 0.5) * 24 * (1 - t);
    out[q + 2] = (share > 1 ? 1.1 : 0.9) + 1.3 * hash(i * 7 + 5) ** 5; out[q + 3] = u.extra[i] || Math.abs(off) > 0.97 ? 0 : -0.44 * (0.3 + 0.7 * t) * (1 - clamp((Math.abs(off) - 0.6) / 0.4) ** 2);
  }
  return out;
};

/** The lights as the points of `many` pictures side by side (film.ts), the first of which is pane `first`: violet on the left of each and cyan on its right, and spread so evenly that no rows show. On a phone two of them are the halves of one, and it is violet to cyan as a whole. */
const pictures = (many: number, first: number): Formation => (u, box) => {
  const out = new Float32Array(u.n * 4), order: number[] = [], heads = [0, 0, 0], ends = [0, 0, 0];
  for (let i = 0; i < u.n; i += 1) { if (!i || u.kind[i] !== u.kind[i - 1]) heads[u.kind[i]] = i; ends[u.kind[i]] = i + 1; }
  // The three kinds are each in order of depth: merged, all of them are.
  for (;;) {
    let best = -1, at = 2;
    for (let k = 0; k < 3; k += 1) { while (heads[k] < ends[k] && u.extra[heads[k]]) heads[k] += 1; if (heads[k] < ends[k]) { const t = through(u, heads[k]); if (t < at) { at = t; best = k; } } }
    if (best < 0) break;
    order.push(heads[best]); heads[best] += 1;
  }
  const n = Math.floor(order.length / many), d = 1 / Math.sqrt(n), halves = many === 2 && !sideways(box.w, box.h);
  order.forEach((i, j) => {
    const q = i * 4, k = halves ? j % n : Math.floor(j / many), which = halves ? Math.floor(j / n) : j % many;
    if (k >= n || which >= many) return;
    out[q] = clamp((k + 0.5) / n + (hash(i * 3) - 0.5) * 0.7 * d, 0, 1); out[q + 1] = clamp(((k * 0.6180339887498949) % 1) + (hash(i * 3 + 1) - 0.5) * 0.7 * d, 0, 1); out[q + 2] = d * 1.2; out[q + 3] = 3 + first + which;
  });
  return out;
};

/** Daughter: its blossom, and the same flower opened, its petals coming out from behind its own neurons, which are drawn. */
const OPENED = (c: CanvasRenderingContext2D, size: number) => {
  const k = size / 63.2, petal = new Path2D("M0-6.6C-12.9-9.6-21.8-31.6 0-31.6C21.8-31.6 12.9-9.6 0-6.6Z"); c.translate(size / 2, size / 2); c.scale(k, k);
  for (let i = 0; i < 5; i += 1) { c.save(); c.rotate((i * TAU) / 5); c.fill(petal); c.restore(); }
  c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(0, 0, (CORE + 0.035) * 31.6, 0, TAU); c.fill();
};
const flower = (name: string, draw: (c: CanvasRenderingContext2D, size: number) => void, place: (w: number, h: number, wide: boolean) => Flower, much = 1): Formation => (u, box) => {
  const S = 620, out = new Float32Array(u.n * 4), p = place(box.w, box.h, sideways(box.w, box.h)), { at: r, by } = inside(name, S, (c) => draw(c, S), S, PETAL), z = (p.r * 2) / S, n = r.length / 2, fit = room();
  let many = 0; for (let i = 0; i < u.n; i += 1) if (!u.extra[i]) many += 1;
  const crowd = many / (n * z * z);
  for (let i = 0; i < u.n; i += 1) {
    const q = i * 4, j = 2 * Math.min(n - 1, Math.floor(mixed(u, i) * n));
    out[q] = box.x + p.x + (r[j] + 0.5 + (hash(i * 3) - 0.5) * 2) * z; out[q + 1] = box.y + p.y + (r[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 2) * z;
    out[q + 2] = 1.05; out[q + 3] = u.extra[i] || hash(i * 3 + 2) > fit / crowd ? 0 : strong(crowd, fit, by[j / 2]) * much;
  }
  return out;
};
const petals = (at: Stand, much = 1) => flower("opened", OPENED, (w, h, wide) => flowerAt(at, w, h, wide), much);

/** Drowse: a sleeping eye under a few stars. */
const eye: Formation = (u, box) => {
  const S = 620, out = new Float32Array(u.n * 4), p = eyePlan(box.w, box.h, sideways(box.w, box.h)), { at: r, by } = inside("eye large", S, (c) => EYE(c, S, 0.74), S, CORD), z = p.d / S, n = r.length / 2, fit = room(), share = u.n > 200000 ? 1 : 3;
  let many = 0; for (let i = 0; i < u.n; i += 1) if (!u.extra[i] && u.kind[i] !== 2) many += 1;
  const crowd = many / (n * z * z);
  for (let i = 0; i < u.n; i += 1) {
    const q = i * 4;
    if (u.kind[i] !== 2) {
      const j = 2 * Math.min(n - 1, Math.floor(mixed(u, i) * n));
      out[q] = box.x + p.x + (r[j] + 0.5 + (hash(i * 3) - 0.5) * 2) * z; out[q + 1] = box.y + p.y + (r[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 2) * z; out[q + 2] = 1.05; out[q + 3] = u.extra[i] || hash(i * 3 + 2) > fit / crowd ? 0 : strong(crowd, fit, by[j / 2]); continue;
    }
    const one = hash(i * 7 + 5), y = hash(i * 7 + 1);
    out[q] = lerp(0, innerWidth, through(u, i)) + (hash(i * 7) - 0.5) * 80; out[q + 1] = box.y + (y * 0.62 - 0.02) * box.h;
    out[q + 2] = 1 + 1.4 * one ** 4; out[q + 3] = u.extra[i] || hash(i * 7 + 3) > 0.016 * share ? 0 : -(0.12 + 0.6 * one ** 3) * (1 - y * 0.6);
  }
  return out;
};

const sprout = plants((w, h, wide) => [seedPlan(w, h, wide)]), branch = plants((w, h, wide) => [branchPlan(w, h, wide)]);

/** Our name, from the first layer on its left to the last on its right. */
const name: Formation = (u, box) => {
  const out = new Float32Array(u.n * 4), p = namePlan(box.w, box.h, sideways(box.w, box.h)), w = Math.ceil(Math.max(...p.lines.map((l) => l.w)) + 0.06 * p.size), h = Math.ceil(p.h - (p.lines[0].y - p.size)), y0 = p.h - h;
  const { at } = inside(`name ${Math.round(p.size * 4)} ${p.lines.length} ${document.fonts.check(`600 20px ${DISPLAY}`)}`, w, (c) => { c.font = `600 ${p.size}px ${DISPLAY}`; c.letterSpacing = `${TIGHT * p.size}px`; c.textBaseline = "alphabetic"; for (const l of p.lines) c.fillText(l.text, 0, l.y - y0); }, h), n = at.length / 2, crowd = u.n / Math.max(1, n), fit = room();
  for (let i = 0; i < u.n; i += 1) {
    // Every layer has the same number of units: a unit's layer and a little chance say how far along the name it is.
    const q = i * 4, j = 2 * Math.min(n - 1, Math.floor(((u.layer[i] + hash(i * 3 + 2)) / 24) * n));
    out[q] = box.x + w / 2 + at[j] + 0.5 + (hash(i * 3) - 0.5) * 1.5; out[q + 1] = box.y + y0 + h / 2 + at[j + 1] + 0.5 + (hash(i * 3 + 1) - 0.5) * 1.5;
    out[q + 2] = 1.05; out[q + 3] = u.extra[i] || hash(i * 5 + 4) > fit / crowd ? 0 : strong(crowd, fit);
  }
  return out;
};

/** The home page's own: every layer a curtain of its lights across the lines that go down the page, some close under its hem and the others falling away below it, fewer and fewer. The open ones hang down the whole room (pages/home/plan.ts). */
const down: Formation = (u) => {
  const out = new Float32Array(u.n * 4), p = way.now;
  if (!p) return out;
  for (let i = 0; i < u.n; i += 1) {
    const k = i * 4, q = i * 9, b = p.layers[u.layer[i]], one = hash(q + 3) ** 7, low = hash(q + 1), line = hash(q + 4) < (b.open ? 0.2 : 0.42);
    // Along the hem they stand close, and part toward its two ends.
    const v = (2 * hash(q) - 1) * 1.04 + (hash(q + 5) - 0.5) * 0.05, x = b.x + (v * b.w) / 2, there = 1 - smooth((Math.abs(v) - 0.6) / 0.44) > hash(q + 7), deep = b.open ? 1 - Math.sqrt(1 - low) : -Math.log(1 - 0.998 * low) * 0.32;
    out[k] = x; out[k + 1] = hem(b, x) + (line ? (low - 0.5) * 2.1 : deep * b.fall);
    out[k + 2] = b.open && !line ? 1.4 + 0.8 * hash(q + 2) : 0.9 + 1.1 * one;
    out[k + 3] = u.extra[i] || !there ? 0 : line ? -0.6 : b.open ? 0.78 * (1 - 0.72 * deep) : -0.5 * Math.exp(-2.1 * deep);
  }
  return out;
};

export const formations: Record<string, Formation> = {
  down,
  name, lens, eye, blossom: flower("blossom large", BLOSSOM, flowerPlan), opened: petals("opened"), "opened-beside": petals("opened-beside", 0.62), "opened-small": petals("opened-small"), four: pictures(4, 0), two: pictures(2, 4),
  sea: sea(false), "sea-high": sea(true), marks: marks(false), "marks-high": marks(true),
  kinds: kinds(), "kinds-0": kinds(0), "kinds-1": kinds(1), "kinds-2": kinds(2),
  river,
  // Sprout: the seedling, the branch with its 16 leaves, the same with only the last leaf lit, close up on one block, and two seedlings.
  sprout, branch, "branch-last": plants((w, h, wide) => [branchPlan(w, h, wide)], (k) => (k === 15 ? 1 : k < 0 ? 0.15 : 0.42)), block: plants((w, h, wide) => [blockPlan(w, h, wide, sizes(w, h).word)]), twins: plants((w, h, wide) => twinPlan(w, h, wide).plants),
  layers: model(), "layers-mid": model({ mid: true }), open: model({ open: true }), loose: model({ loose: true }),
  layer: (u, box) => {
    const out = near(15, [], () => [], 0)(u, box), p = layerPlan(box.w, box.h, sideways(box.w, box.h)), x0 = p.edge + p.gap, half = (p.out - x0) / 2, y = p.words[0].y + 3.5 * p.pitch;
    // The layer's own lights wait where its halves are drawn.
    for (let i = 0; i < u.n; i += 1) if (u.layer[i] === 15) { const k = i * 4; hung(out, i, { x: x0 + half * (u.kind[i] ? 0.5 : 1.5), y, w: half, h: p.pitch * 8 }, true); out[k] += box.x; out[k + 1] += box.y; out[k + 3] = 0; }
    return out;
  },
  // The OV neurons of layer 15, each as strongly lit as it fires; the same with nothing lit by itself; and the pairs of K and Q neurons of layer 17 in their places.
  attention: field(15, 1, 1), "attention-off": field(15, 1, 1.17), pairs: field(17, 2, 1.17),
  mlp: near(18, [0], (b) => [mlpPlan(b.w, b.h, sideways(b.w, b.h)).field], 1, (b) => mlpPlan(b.w, b.h, sideways(b.w, b.h)).cols),
  // The same with nothing lit by itself: the picture draws the ones that fire.
  "mlp-off": near(18, [0], (b) => [mlpPlan(b.w, b.h, sideways(b.w, b.h)).field], 1.17, (b) => mlpPlan(b.w, b.h, sideways(b.w, b.h)).cols),
};
