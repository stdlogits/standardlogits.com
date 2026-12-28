import type { Topic } from "../../lib/topic";

export default {
  slug: "logits",
  title: "Logits",
  group: "model",
  up: "transformer",
  says: "One score for every token that could come next.",
  asks: ["logit", "softmax", "temperature", "sampling", "probabilities", "unembedding", "what are logits", "what is temperature", "why does it answer differently every time", "top-k", "top-p", "greedy"],
  steps: [
    "Softmax converts the logits to probabilities.",
    "A higher temperature flattens the distribution.",
    "The next token is sampled from this distribution.",
  ],
  symbols: [
    { tex: "z = U \\, \\text{norm}(h)", says: "the last token’s residual stream times the unembedding matrix U" },
    { tex: "p_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}", says: "softmax: exponentiate and normalize" },
    { tex: "p_i = \\frac{e^{z_i / T}}{\\sum_j e^{z_j / T}}", says: "the logits are divided by the temperature T before the softmax" },
    { tex: "w \\sim p", says: "the next token w is sampled from p" },
  ],
  sources: [
    { title: "Training Stochastic Model Recognition Algorithms as Networks can Lead to Maximum Mutual Information Estimation of Parameters", href: "https://proceedings.neurips.cc/paper/1989/hash/0336dcbab05b9d5ad24f4333c7658a0e-Abstract.html", by: "Bridle", year: 1989 },
    { title: "Distilling the Knowledge in a Neural Network", href: "https://arxiv.org/abs/1503.02531", by: "Hinton et al.", year: 2015 },
    { title: "The Curious Case of Neural Text Degeneration", href: "https://arxiv.org/abs/1904.09751", by: "Holtzman et al.", year: 2019 },
  ],
  near: ["language-model", "transformer", "logit-lens"],
  scene: () => import("./scene"),
} satisfies Topic;
