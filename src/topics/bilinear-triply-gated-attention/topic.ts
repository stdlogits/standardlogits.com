import type { Topic } from "../../lib/topic";

export default {
  slug: "bilinear-triply-gated-attention",
  title: "Bilinear triply gated attention",
  short: "bTGA",
  group: "attention",
  up: "attention-neurons",
  says: "Triply gated attention with a learned query-key matrix.",
  asks: ["bTGA", "TGA", "triply gated attention", "bilinear attention", "bilinear TGA", "gated query and key", "doubly gated attention", "query and key neurons", "neuron-based attention", "interpretable attention", "sparse attention neurons", "attention made of neurons"],
  steps: [
    "In plain TGA each Q\u00a0neuron reads only its own K\u00a0neuron.",
    "bTGA learns a weight for every pair of Q and K\u00a0neurons.",
    "Ablating one weight cuts accuracy after B to 30%.",
    "With only that weight every answer after B is correct.",
  ],
  symbols: [
    { tex: "\\part{k}{k_j} \\; \\; \\; \\part{q}{q_i} \\; \\; \\; \\part{v}{o_i}", says: "gated key and gated query and gated output" },
    { tex: "s_{ij} = \\part{q}{q_i} \\cdot \\part{k}{k_j}", says: "TGA: attention score of token i for token j" },
    { tex: "s_{ij} = \\part{q}{q_i}^{T} \\part{wires}{B} \\, \\part{k}{k_j}", says: "bTGA: B is learned and starts as the identity" },
    { tex: "\\part{wires}{B_{31}} = 1.15 \\to 0", says: "one entry of B set to zero" },
    { tex: "B = 1.15 \\, e_3 e_1^{T}", says: "the other 15 entries set to zero" },
  ],
  explore: [{ label: "Our code", href: "https://github.com/stdlogits/tga-algzoo-experiment" }],
  sources: [
    { title: "TGA AlgZoo experiment", href: "https://github.com/stdlogits/tga-algzoo-experiment", by: "Standard Logits", year: 2026 },
    { title: "TGA retrofit experiment", href: "https://github.com/stdlogits/tga-retrofit-experiment", by: "Standard Logits", year: 2026 },
    { title: "Sprout: bTGA and bGDN", href: "https://github.com/stdlogits/core/tree/main/packages/sprout", by: "Standard Logits", year: 2026 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "Gated Attention for Large Language Models", href: "https://arxiv.org/abs/2505.06708", by: "Qiu et al.", year: 2025 },
  ],
  near: ["bilinear-gated-deltanet", "gated-attention", "k-and-q-neurons", "ov-neuron", "induction-head"],
  scene: () => import("./scene"),
} satisfies Topic;
