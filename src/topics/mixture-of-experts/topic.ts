import type { Topic } from "../../lib/topic";

export default {
  slug: "mixture-of-experts",
  title: "Mixture of experts",
  short: "Experts",
  group: "model",
  up: "layer",
  says: "A layer that runs only a few of its MLPs for each token.",
  asks: ["moe", "expert", "experts", "router", "routing", "sparse model", "active parameters", "olmoe", "what is moe", "what is an expert", "mixture-of-experts"],
  steps: [
    "In OLMoE the router picks 8 of 64 experts per token.",
    "The next token gets a partly different set. Press any token.",
    "Some experts receive nearly all of one kind of text.",
    "Only 1.3 of its 6.9\u00a0billion weights are used per token.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(R x)", says: "the router’s probability for each expert" },
    { tex: "y = \\sum_{i \\in \\text{top 8}} \\, p_i \\, E_i(x)", says: "outputs of the top 8 experts weighted by router probability" },
    null,
    null,
    null,
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3-30b-a3b/L24/N17" }],
  sources: [
    { title: "Adaptive Mixtures of Local Experts", href: "https://doi.org/10.1162/neco.1991.3.1.79", by: "Jacobs et al.", year: 1991 },
    { title: "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer", href: "https://arxiv.org/abs/1701.06538", by: "Shazeer et al.", year: 2017 },
    { title: "Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity", href: "https://arxiv.org/abs/2101.03961", by: "Fedus et al.", year: 2021 },
    { title: "OLMoE: Open Mixture-of-Experts Language Models", href: "https://arxiv.org/abs/2409.02060", by: "Muennighoff et al.", year: 2024 },
    { title: "The Expert Strikes Back: Interpreting Mixture-of-Experts Language Models at Expert Level", href: "https://arxiv.org/abs/2604.02178", by: "Herbst et al.", year: 2026 },
    { title: "Kimi K3: Open Frontier Intelligence", href: "https://arxiv.org/abs/2607.24653", by: "Kimi Team", year: 2026 },
  ],
  near: ["mlp", "layer", "neuron"],
  scene: () => import("./scene"),
} satisfies Topic;
