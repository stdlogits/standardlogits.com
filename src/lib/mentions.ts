// Where a page's paragraphs first name another topic, the name leads there.
import { whole } from "./widths";

/** The topics as they are named in running text. A name inside a longer one belongs to the longer one, so that comes first. */
const NAMES: [string, string][] = [
  ["bilinear-triply-gated-attention", "bilinear triply gated attention|bTGA"], ["bilinear-gated-deltanet", "bilinear Gated DeltaNet|bGDN"], ["linear-attention", "linear attention|Gated DeltaNet"], ["gated-attention", "gated attention"],
  ["logit-lens", "logit lens"], ["tuned-lens", "tuned lens"], ["j-plus-plus-lens", "J\\+\\+(?: |-\u2060?)lens"], ["j-lens", "J-\u2060?lens"], ["r-lens", "R-\u2060?lens"], ["k-lens", "K-\u2060?lens"], ["chain-lens", "chain lens"], ["coda-lens", "coda lens"], ["future-lens", "future lens"], ["neuron-lens", "Neuron Lens"],
  ["k-and-q-neurons", "K and Q neurons?|[KQ] neurons?"], ["ov-neuron", "OV neurons?"], ["attention-neurons", "attention neurons?"], ["atomistic-interpretability", "atomistic interpretability"], ["mechanistic-interpretability", "mechanistic interpretability"],
  ["residual-stream", "residual streams?"], ["steering-vector", "steering vectors?"], ["activation-patching", "activation patching"], ["activation-monitor", "activation monitors?"], ["evaluation-awareness", "evaluation awareness"], ["adaptive-representation", "adaptive representation model"], ["chain-of-thought-monitoring", "chain[- ]of[- ]thought monitoring"], ["chain-of-thought", "chains? of thought"], ["mixture-of-experts", "mixture[- ]of[- ]experts"], ["diffusion-model", "diffusion models?"],
  ["feature", "sparse autoencoders?"], ["probe", "linear probes?"], ["superposition", "superposition"], ["automatic-labels", "automatic labels?"], ["introspection", "introspection"], ["circuit", "circuits?"], ["mlp", "MLPs?"], ["logits", "logits?"], ["attention", "attention"], ["drowse", "Drowse"], ["neuron", "neurons?"], ["token", "tokens?"], ["transformer", "transformers?"], ["vector", "vectors?"], ["layer", "layers?"],
];
const ALL = new RegExp(`(?<![\\p{L}\\d-])(?:${NAMES.map(([, n]) => `(${n})`).join("|")})(?![\\p{L}\\d-])`, "gu");

export interface Piece { text: string; to?: string }
/** The paragraphs in pieces. Each topic is linked once on a page and no paragraph has more than two links. */
export function linked(paragraphs: string[], slug: string): Piece[][] {
  const done = new Set([slug]);
  // The name of a model stays in one piece, and so do p(m | h) and 23 + 14.
  return paragraphs.map((q) => whole(q).replace(/\([^()]{1,12}\)/g, (m) => m.replaceAll(" ", "\u00a0")).replace(/ ([−+=×≥≤]) /g, "\u00a0$1\u00a0")).map((p) => {
    const out: Piece[] = []; let from = 0, links = 0;
    for (const m of p.matchAll(ALL)) {
      const to = NAMES[m.slice(1).findIndex((x) => x !== undefined)][0]; if (links > 1 || done.has(to)) continue;
      out.push({ text: p.slice(from, m.index) }, { text: m[0], to }); from = m.index + m[0].length; links += 1; done.add(to);
    }
    return [...out, { text: p.slice(from) }];
  });
}
