// The icon of every page (scripts/site/icons.mjs draws the files). The home page's is the aurora. Every other page's is a tile
// of the aurora's light with a sign cut out of it, as Neuron Lens and Drowse have their marks: what the page's own picture
// shows, or the sign src/engine/icons.ts has for it, in as few shapes as still say it at 16 px. All in a square of 64.

const n = (v) => +v.toFixed(2);
const some = (a) => (a < 1 ? ` opacity="${a}"` : "");
/** A stroke, round at its ends. */
const line = (d, w = 5, a = 1) => `<path class="l" d="${d}" stroke-width="${w}"${some(a)} />`;
const dot = (x, y, r, a = 1) => `<circle class="p" cx="${n(x)}" cy="${n(y)}" r="${r}"${some(a)} />`;
const ring = (x, y, r, w = 5, a = 1) => `<circle class="l" cx="${n(x)}" cy="${n(y)}" r="${r}" stroke-width="${w}"${some(a)} />`;
const box = (x, y, w, h = w, r = 2.5, a = 1) => `<rect class="p" x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${w}" height="${h}" rx="${r}"${some(a)} />`;
/** A shape with straight sides and round corners. */
const shape = (d, a = 1, w = 3) => `<path class="s" d="${d}" stroke-width="${w}"${some(a)} />`;
const up = (x, y, r, a = 1) => shape(`M${n(x)} ${n(y - r * 0.86)}L${n(x + r)} ${n(y + r * 0.8)}H${n(x - r)}Z`, a);
const down = (x, y, r, a = 1) => shape(`M${n(x)} ${n(y + r * 0.86)}L${n(x + r)} ${n(y - r * 0.8)}H${n(x - r)}Z`, a);
const diamond = (x, y, r, a = 1) => shape(`M${n(x)} ${n(y - r)}L${n(x + r)} ${n(y)}L${n(x)} ${n(y + r)}L${n(x - r)} ${n(y)}Z`, a);
/** An arrow whose head is as open as the site's own chevrons. */
const arrow = (x0, y0, x1, y1, w = 5, head = 12, a = 1) => { const t = Math.atan2(y1 - y0, x1 - x0), at = (k) => `${n(x1 - head * Math.cos(t + k))} ${n(y1 - head * Math.sin(t + k))}`; return line(`M${x0} ${y0}L${x1} ${y1}M${at(0.72)}L${x1} ${y1}L${at(-0.72)}`, w, a); };
const each = (all, f) => all.map(f).join("");
/** What is merely there. */
const PALE = 0.42;
const HEX = [-1, 0, 1].flatMap((q) => [-1, 0, 1].filter((p) => Math.abs(p + q) <= 1).map((p) => [32 + 15.5 * (p + q / 2), 32 + 13.4 * q]));
const petal = (k) => `<path class="p" transform="rotate(${72 * k} 32 33)" d="M32 28.5C25.5 24 24 17 26.8 12.4C28.4 9.9 30.4 9 32 9C33.6 9 35.6 9.9 37.2 12.4C40 17 38.5 24 32 28.5Z" />`;
const bubble = "M20 14H44A8 8 0 0 1 52 22V34A8 8 0 0 1 44 42H31L21 51V42H20A8 8 0 0 1 12 34V22A8 8 0 0 1 20 14Z";
/** A lens with something in it. */
const lens = (inside) => ring(28, 28, 15.5, 5) + line("M40 40L51.5 51.5", 6) + inside;

export const GLYPHS = {
  // the model
  "language-model": line("M13 24H37", 6) + line("M13 40H24", 6) + box(41, 40, 20, 13, 4),
  token: box(16.5, 32, 11, 25, 3.6) + box(35, 32, 19, 25, 3.6, 0.72) + box(51, 32, 6.5, 25, 3, PALE),
  vector: line("M20 12.5H13.5V51.5H20", 5) + line("M44 12.5H50.5V51.5H44", 5) + dot(32, 20, 4.4) + dot(32, 32, 4.4, PALE) + dot(32, 44, 4.4),
  transformer: each([14, 26, 38, 50], (x) => box(x, 16, 8.5, 8.5, 2.5)) + each([[14, 28], [26, 31], [38, 33], [50, 36]], ([a, b]) => line(`M${a} 23C${a} 35 ${b} 31 ${b} 41`, 3.2, 0.75)) + box(32, 47.5, 21, 11, 3.5),
  "residual-stream": line("M32 10.5V53.5", 8) + line("M17 18H28M47 32H36M17 46H28", 4, 0.75) + box(15, 18, 10.5, 10.5, 3) + box(49, 32, 10.5, 10.5, 3) + box(15, 46, 10.5, 10.5, 3),
  layer: line("M11 29Q32 19 53 29", 5) + each([20, 32, 44], (x) => line(`M${x} 12V${x === 32 ? 18 : 20}`, 4, 0.75) + line(`M${x} ${x === 32 ? 31 : 33}V52`, 4, 0.75)),
  attention: line("M50 38C50 14 14 14 14 36", 5) + box(14, 44, 11, 11, 3) + box(32, 44, 9, 9, 2.5, PALE) + box(50, 44, 9, 9, 2.5),
  mlp: each([16, 32, 48].flatMap((y, j) => [16, 32, 48].map((x, i) => [x, y, [1, 3, 8].includes(3 * j + i)])), ([x, y, on]) => dot(x, y, on ? 6.6 : 4.6, on ? 1 : PALE)),
  neuron: dot(32, 32, 11) + ring(32, 32, 20.5, 3.6, 0.62),
  logits: line("M14 18H50", 7.5) + line("M14 32H35", 7.5, 0.75) + line("M14 46H23", 7.5, 0.55),
  weights: each([[16, 17, 48, 17, 4.6, 1], [16, 47, 48, 17, 7, 1], [16, 17, 48, 47, 2.6, 0.7], [16, 47, 48, 47, 3, 0.7]], ([a, b, c, d, w, o]) => line(`M${a} ${b}L${c} ${d}`, w, o)) + each([[16, 17], [16, 47], [48, 17], [48, 47]], ([x, y]) => dot(x, y, 6.6)),
  "gated-attention": line("M32 10.5V22M32 42V53.5", 6) + line("M11.5 16.5H21M11.5 47.5H21", 5, 0.5) + arrow(11.5, 32, 52.5, 32, 6, 11),
  "linear-attention": line("M32 10V21M26 16L32 22L38 16", 4.4) + each([14.5, 26.2, 37.8, 49.5], (x, i) => box(x, 41, 9, 18, 2.6, [1, 0.45, 0.75, 0.3][i])),
  "gated-deltanet": line("M32 15L51 48.5H13Z", 6.5),
  "mixture-of-experts": dot(32, 14.5, 5.6) + line("M32 14.5C32 30 26 26 26 41", 3.6) + line("M32 14.5C32 30 50 24 50 41", 3.6) + line("M32 14.5C32 30 14 24 14 41M32 14.5C32 30 38 26 38 41", 2.6, 0.4) + each([14, 26, 38, 50], (x, i) => box(x, 46, 9.4, 11, 2.8, i % 2 ? 1 : PALE)),
  "diffusion-model": `<rect class="l" x="12.5" y="12.5" width="39" height="39" rx="8" stroke-width="4.6" />` + each([[20, 21], [26, 27], [20, 33], [27, 37], [20, 44], [29, 20]], ([x, y], i) => dot(x, y, 2.1, i % 2 ? 0.6 : 0.9)) + dot(41, 23, 4) + shape("M31 45L40.5 33L45.5 39V45Z", 1, 2.6),
  "chain-of-thought": line("M18 16L46 26L18 38L46 49", 4, 0.7) + dot(18, 16, 6) + dot(46, 26, 6) + dot(18, 38, 6) + dot(46, 49, 6),
  daughter: each([0, 1, 2, 3, 4], petal) + dot(32, 33, 3.4),

  // mechanistic interpretability
  interpretability: line("M22.5 24.5A9.8 9.8 0 1 1 36.5 33C33.4 34.8 32 36.6 32 40", 6.4) + dot(32, 49.5, 4),
  "mechanistic-interpretability": ring(32, 32, 20.5, 4.6) + line("M23 26L33 38L42 26.5", 3.6, 0.75) + dot(23, 26, 4.8) + dot(33, 38, 4.8) + dot(42, 26.5, 4.8),
  feature: line("M11 32H53", 3.6, 0.55) + dot(16, 32, 3.6) + dot(29, 32, 5.4) + dot(46, 32, 8.6),
  superposition: each([0, 1, 2, 3, 4], (k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5, x = 32 + 19 * Math.cos(a), y = 33.5 + 19 * Math.sin(a); return line(`M32 33.5L${n(x)} ${n(y)}`, 4, k ? 0.7 : 1) + dot(x, y, k ? 4.8 : 6.4); }),
  probe: line("M27 10.5L37 53.5", 5) + each([[15.5, 19], [23, 32.5], [13.5, 45]], ([x, y]) => dot(x, y, 5.6)) + each([[48.5, 18], [40.5, 30.5], [50, 43.5]], ([x, y]) => dot(x, y, 5.6, PALE)),
  "steering-vector": arrow(17, 46, 51, 46, 4, 9, 0.5) + arrow(17, 46, 43.5, 14, 6, 14) + dot(17, 46, 6.4),
  "activation-patching": each([15, 32, 49], (y) => (y === 32 ? box(15.5, y, 13.5, 13.5, 3.6) + box(48.5, y, 13.5, 13.5, 3.6) : box(15.5, y, 9.6, 9.6, 2.6, PALE) + box(48.5, y, 9.6, 9.6, 2.6, PALE))) + arrow(27, 32, 37, 32, 4, 6.4),
  circuit: line("M15 18C27 18 23 32 33 32M15 46C27 46 23 32 33 32H50", 4, 0.75) + dot(15, 18, 6) + dot(15, 46, 6) + dot(33, 32, 6) + dot(50, 32, 6),
  "induction-head": line("M14 30V26A8 8 0 0 1 22 18H49M42.5 11.5L49 18L42.5 24.5", 5) + line("M50 34V38A8 8 0 0 1 42 46H15M21.5 39.5L15 46L21.5 52.5", 5),
  "attribution-graph": line("M14 48L23 31L32 16L41 31L50 48M32 48L23 31M32 48L41 31", 3.4, 0.7) + dot(32, 16, 6.2) + dot(23, 31, 5.2) + dot(41, 31, 5.2) + each([14, 32, 50], (x) => dot(x, 48, 5.2)),
  "automatic-labels": `<path class="p" fill-rule="evenodd" d="M15 12H31.5A5 5 0 0 1 35 13.5L51.2 29.7A4.6 4.6 0 0 1 51.2 36.2L36.2 51.2A4.6 4.6 0 0 1 29.7 51.2L13.5 35A5 5 0 0 1 12 31.5V15A3 3 0 0 1 15 12ZM23 18.4A4.6 4.6 0 1 0 23 27.6A4.6 4.6 0 1 0 23 18.4Z" />`,

  // atomistic interpretability
  "atomistic-interpretability": dot(32, 19.5, 9.4) + box(18.6, 43, 16, 16, 3.4) + diamond(45.4, 43, 9.2),
  "privileged-basis": arrow(17, 47, 17, 12.5, 5.6, 9.5) + arrow(17, 47, 51.5, 47, 5.6, 9.5) + arrow(17, 47, 41.5, 22.5, 4, 9, 0.5),
  "ov-neuron": box(32, 32, 21, 21, 5) + `<rect class="l" x="12.5" y="12.5" width="39" height="39" rx="11" stroke-width="3.6" opacity="0.62" />`,
  "bilinear-triply-gated-attention": line("M20 22L44 44M44 22L20 44", 4, 0.75) + up(18, 20, 7) + down(46, 20, 7) + up(18, 45, 7) + down(46, 45, 7) + box(32, 11.5, 9, 9, 2.4),
  "bilinear-gated-deltanet": line("M17 19L47 45M47 19L17 45", 4, 0.75) + down(17, 17, 7) + down(47, 17, 7) + up(17, 47, 7) + up(47, 47, 7),
  "k-and-q-neurons": up(20, 32, 11.5) + down(44.5, 32, 11.5, 0.72),
  "attention-neurons": up(18, 19.5, 8.6) + down(46, 19.5, 8.6) + line("M18 30C18 40 24 44.5 25 44.5M46 30C46 40 40 44.5 39 44.5", 3.6, 0.7) + box(32, 44.5, 16, 16, 3.6),
  "mixed-neurons": `<path class="p" d="M29.5 12.2A20 20 0 0 0 29.5 51.8Z" /><path class="p" opacity="0.5" d="M34.5 12.2A20 20 0 0 1 34.5 51.8Z" />`,
  "neuron-reflection": line("M32 11V53", 3.6) + shape("M12.5 18V46L25 32Z") + shape("M51.5 18V46L39 32Z", 0.48),

  // lenses
  lens: ring(28, 28, 16.5, 5.4) + line("M41 41L52.5 52.5", 6.6) + line("M20.5 26.5A8 8 0 0 1 26.5 20.5", 3.6, 0.7),
  "logit-lens": lens(line("M22.4 23.6H33.6", 4.8) + line("M22.4 32H27.4", 4.8, 0.75)),
  "tuned-lens": lens(line("M22 23.5H34M22 32.5H34", 3.6, 0.6) + dot(30.6, 23.5, 3.7) + dot(25.4, 32.5, 3.7)),
  "j-lens": lens(line("M30.8 21.5V29.6A4.2 4.2 0 0 1 22.6 31", 4.4)),
  "r-lens": lens(line("M24 35V21.5H29.2A3.9 3.9 0 0 1 29.2 29.3H24M29.4 29.6L32.6 35", 4.2)),
  "j-plus-plus-lens": lens(line("M25.6 22V29.8A3.3 3.3 0 0 1 19.4 31.2", 3.8) + line("M33 24.4V31.6M29.4 28H36.6", 3.6)),
  "k-lens": lens(line("M23.6 21.4V34.6M32.6 21.4L24.4 28.4L32.8 34.6", 4.2)),
  "future-lens": lens(line("M20.4 28H33.4M29 22.8L34.2 28L29 33.2", 4.2)),
  "phrase-lenses": lens(line("M20.6 28H23.4M27 28H35.4", 5.2)),
  "chain-lens": lens(line("M25.6 23.4H23.4A4.6 4.6 0 0 0 23.4 32.6H25.6M30.4 23.4H32.6A4.6 4.6 0 0 1 32.6 32.6H30.4M25.6 28H30.4", 3.6)),
  "coda-lens": lens(line("M20.4 23.6H31M20.4 32H27", 4.2, 0.75) + line("M35 21.6V34.4", 4.4)),

  // safety
  "interpretability-for-safety": `<path class="p" fill-rule="evenodd" d="M32 10.5C38 14.6 44.6 16.4 51 16.6V31C51 42 43 49.4 32 53.5C21 49.4 13 42 13 31V16.6C19.4 16.4 26 14.6 32 10.5Z" />` + `<path class="c" d="M23.5 32L30 38.5L41.5 26" stroke-width="5" />`,
  "chain-of-thought-monitoring": line("M13 17.5H51", 6, PALE) + line("M13 32H38", 8) + line("M13 46.5H45", 6, PALE),
  "activation-monitor": line("M10.5 25.5H53.5", 3.4, PALE) + line("M10.5 48C20 48 19.5 41 23 31C25.4 24 28 18.5 32 18.5C36 18.5 38.6 24 41 31C44.5 41 44 48 53.5 48", 5) + dot(32, 18, 6.6),
  "evaluation-awareness": `<path class="p" fill-rule="evenodd" d="M18 12H46A5 5 0 0 1 51 17V47A5 5 0 0 1 46 52H18A5 5 0 0 1 13 47V17A5 5 0 0 1 18 12Z" />` + `<path class="c" d="M21 24.5L24.5 28L30.5 20.5M21 40L24.5 43.5L30.5 36M37 25H43.5M37 40.5H43.5" stroke-width="4" />`,
  "adaptive-representation": dot(16, 32, 6.4) + line("M22 32C32 32 30 17 40 17M22 32C32 32 30 47 40 47", 4, 0.7) + dot(47, 17, 6.4) + ring(47, 47, 5.4, 4) + line("M22 32H40", 4, 0.4) + dot(47, 32, 4, 0.5),
  introspection: `<path class="p" fill-rule="evenodd" d="${bubble}M32 20.6A7.4 7.4 0 1 0 32 35.4A7.4 7.4 0 1 0 32 20.6Z" />`,

  // tools: their own marks
  "open-source": line("M23 18L10.5 32L23 46M41 18L53.5 32L41 46", 5.6) + line("M36 14.5L28 49.5", 4.4, 0.7),
  "neuron-lens": `<path class="p" d="M32 12A22.67 22.67 0 0 1 32 52A22.67 22.67 0 0 1 32 12Z" />`,
  drowse: line("M15 27C19.5 35 25.5 39 32 39S44.5 35 49 27M21.5 34.5L18.5 39M32 39V44.5M42.5 34.5L45.5 39", 4.5),

  topics: box(21, 21, 16, 16, 4.4) + box(43, 21, 16, 16, 4.4, 0.6) + box(21, 43, 16, 16, 4.4, 0.6) + box(43, 43, 16, 16, 4.4),
  contribute: line(bubble, 4.8) + line("M32 21V35M25 28H39", 4.8),
};

/** What an icon's colours are on a light and on a dark tab: the site's own, from the first layer's violet to the last one's cyan. */
const RAMP = { light: ["#7257ee", "#5a6ff0", "#3d86f2", "#2099e2", "#11a9cd"], dark: ["#a08bff", "#86a1ff", "#69b6ff", "#52c9ff", "#4fd8f5"] };
const PAPER = { light: "#ffffff", dark: "#0b0d12" };
/** The aurora's rays: where each stands, how wide it is, where it ends, and how light it is, or, below zero, how much of the paper it lets through. */
const RAYS = [[5, 4, 62, 0.22], [11, 3, 62, -0.3], [17, 4.5, 60, 0.26], [23.5, 2.6, 60, -0.28], [28, 3.4, 60, 0.34], [33, 2.4, 60, -0.24], [37.5, 4, 60, 0.24], [43, 2.6, 60, -0.3], [48, 4, 62, 0.3], [54, 3, 62, -0.26], [59, 4, 62, 0.24]];
const far = (x) => 32 + (x - 32) * 0.62; // the rays come from high over the tile
const stops = () => `<linearGradient id="ramp" gradientUnits="userSpaceOnUse" x1="4" x2="60" y1="0" y2="0">${[0, 1, 2, 3, 4].map((i) => `<stop class="s${i}" offset="${i * 0.25}" />`).join("")}</linearGradient>`;

/** The page's icon as SVG. The sign is a hole: the tab shows through it. `scheme`: "both" for one that goes with the browser's own
 * theme, or "light" or "dark". `solid`: for a phone's home screen, which cuts the corners itself and shows holes as black: to its
 * square corners, and with the paper behind it. */
export function icon(slug, { scheme = "both", solid = false } = {}) {
  if (slug !== "index" && !GLYPHS[slug]) throw new Error(`no icon for ${slug} (scripts/site/glyphs.mjs)`);
  const css = (t) => RAMP[t].map((c, i) => `.s${i}{stop-color:${c}}`).join(""), paper = PAPER[scheme === "dark" ? "dark" : "light"];
  const style = `<style>.l,.c{fill:none}.l,.s,.c{stroke-linecap:round;stroke-linejoin:round}.l,.s{stroke:#000}.c{stroke:#fff}${scheme === "both" ? `${css("light")}@media (prefers-color-scheme:dark){${css("dark")}}` : css(scheme)}</style>`;
  const clip = `<clipPath id="tile"><rect width="64" height="64" rx="${solid ? 0 : 16}" /></clipPath>`, mask = (inside) => `<mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${inside}</mask>`;
  const svg = (defs, inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${style}<defs>${stops()}${clip}${defs}</defs>${solid ? `<rect width="64" height="64" fill="${paper}" />` : ""}<g clip-path="url(#tile)"><g mask="url(#cut)">${inside}</g></g></svg>\n`;
  if (slug === "index") {
    // Under the arch there is nothing. Over it rays from high above, light and gap by turns, fainter toward the top.
    const at = (x, y) => far(x) + (x - far(x)) * (y / 40), ray = ([x, w, foot, a]) => `<path fill="${a < 0 ? "#000" : "#fff"}" opacity="${Math.abs(a)}" d="M${n(far(x - w / 2))} 0L${n(at(x - w / 2, foot))} ${foot}H${n(at(x + w / 2, foot))}L${n(far(x + w / 2))} 0Z" />`;
    const arch = "M-4 -4V58C4 51 8 41 17 35.4C24 31.2 32 31 39 32.4C50 34.8 56 47 68 58.5V-4Z", gaps = RAYS.filter((r) => r[3] < 0).map(ray).join(""), lights = RAYS.filter((r) => r[3] > 0).map(ray).join("");
    return svg(`<filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter><clipPath id="arch"><path d="${arch}" /></clipPath><linearGradient id="fall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#808080" /><stop offset="0.5" stop-color="#fff" /></linearGradient>${mask(`<rect width="64" height="64" fill="url(#fall)" /><g clip-path="url(#arch)">${gaps}</g>`)}`,
      `<path d="${arch}" fill="url(#ramp)" opacity="0.75" filter="url(#glow)" /><path d="${arch}" fill="url(#ramp)" /><g clip-path="url(#arch)">${lights}</g>`);
  }
  // The light a sign is cut from has rays too, only just.
  const rays = [[8, 7], [21, 4], [30, 8], [44, 5], [55, 8]].map(([x, w]) => `<path fill="#fff" opacity="0.13" d="M${n(far(x - w / 2))} 0L${n(32 + (x - w / 2 - 32) * 1.25)} 64H${n(32 + (x + w / 2 - 32) * 1.25)}L${n(far(x + w / 2))} 0Z" />`).join("");
  return svg(mask(`<rect width="64" height="64" fill="#fff" />${GLYPHS[slug]}`), `<rect width="64" height="64" fill="url(#ramp)" />${rays}`);
}
