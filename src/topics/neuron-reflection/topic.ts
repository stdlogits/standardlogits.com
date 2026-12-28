import type { Topic } from "../../lib/topic";

export default {
  slug: "neuron-reflection",
  title: "Neuron Reflection",
  short: "Reflection",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "Swaps two concepts by reflecting a model’s weights.",
  asks: ["reflection", "mirror neurons in a model", "Householder reflection", "k dial", "edit a model without training", "editing weights", "model editing", "swap two concepts", "fuse two concepts", "directional ablation", "abliteration", "make a model think it is a cat", "AI cat", "I’m Qwen, a large cat"],
  steps: [
    "Neurons that promoted “AI” now promote “cat”.",
    "When asked who it is the model answers “a large cat”.",
    "The answer flips between 75% and 100% reflection.",
  ],
  symbols: [
    { tex: "\\part{neuron}{w} \\cdot d", says: "positive for “AI” and negative for “cat” with one direction d per layer" },
    { tex: "H = I - 2 \\, d \\, d^{\\top}", says: "Householder reflection: flips the component along d" },
    { tex: "\\tilde{N}(x) = H \\, N(H x)", says: "the reflected neuron reads and writes through H" },
    { tex: "H = I - k \\, d \\, d^{\\top}", says: "k = 1 removes the component along d and k = 2 flips it" },
  ],
  explore: [{ label: "Results and code", href: "https://github.com/stdlogits/neuron-reflection" }, { label: "Our post", href: "https://x.com/treetowntree/status/2123128654524014724" }],
  sources: [
    { title: "Neuron Reflection", href: "https://github.com/stdlogits/neuron-reflection", by: "@_a9lim and @treetowntree", year: 2026 },
    { title: "Refusal in Language Models Is Mediated by a Single Direction", href: "https://arxiv.org/abs/2406.11717", by: "Arditi et al.", year: 2024 },
  ],
  near: ["steering-vector", "neuron", "feature", "atomistic-interpretability"],
  scene: () => import("./scene"),
} satisfies Topic;
