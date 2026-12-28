import type { Topic } from "../../lib/topic";

export default {
  slug: "circuit",
  title: "Circuit",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "A group of neurons that together compute one behavior.",
  asks: ["circuits", "circuit analysis", "how does a model come to an answer", "which neurons matter", "ablation", "knock out neurons", "switch neurons off", "attribution", "subnetwork", "what makes it say night", "attribution graph", "attribution graphs", "circuit tracing", "circuit tracer", "biology of a large language model", "neuron circuit", "which neurons led to the answer", "how does a model find an answer", "multi-step reasoning", "two-hop reasoning", "Dallas Texas Austin"],
  steps: [
    "These 40 neurons have the highest attribution to “night”.",
    "Ablating them drops p(night) to 7%. Controls keep it at 96%.",
    "An attribution graph also traces effects between neurons.",
    "Five activations from another city’s run change the answer.",
  ],
  symbols: [
    { tex: "\\text{push}_i = a_i \\, \\frac{\\partial \\, \\text{log} \\, p(\\text{night})}{\\partial a_i}", says: "attribution of neuron i: activation times gradient. It sets the line width." },
    null,
    { tex: "p(\\text{night} \\mid a_1 = \\cdots = a_{40} = 0)", says: "p(night) with these 40 neurons set to zero" },
    { tex: "A_{s \\to t} = a_s \\, \\frac{\\partial a_t}{\\partial a_s}", says: "edge weight: the direct effect of neuron s on neuron t" },
    { tex: "a_i \\to a_i^{\\text{Seattle}}", says: "five activations are patched in from the run on “Seattle”" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L18/n5635?graph" }],
  sources: [
    { title: "Zoom In: An Introduction to Circuits", href: "https://distill.pub/2020/circuits/zoom-in/", by: "Olah et al.", year: 2020 },
    { title: "Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small", href: "https://arxiv.org/abs/2211.00593", by: "Wang et al.", year: 2022 },
    { title: "Attribution Patching Outperforms Automated Circuit Discovery", href: "https://arxiv.org/abs/2310.10348", by: "Syed, Rager and Conmy", year: 2023 },
    { title: "Circuit Tracing: Revealing Computational Graphs in Language Models", href: "https://transformer-circuits.pub/2025/attribution-graphs/methods.html", by: "Ameisen, Lindsey et al., Anthropic", year: 2025 },
    { title: "On the Biology of a Large Language Model", href: "https://transformer-circuits.pub/2025/attribution-graphs/biology.html", by: "Lindsey, Gurnee, Ameisen et al., Anthropic", year: 2025 },
    { title: "Language Model Circuits Are Sparse in the Neuron Basis", href: "https://arxiv.org/abs/2601.22594", by: "Arora, Wu, Steinhardt and Schwettmann", year: 2026 },
    { title: "Discovering Neuron Communities in Language Models", href: "https://www.goodfire.com/research/neuron-communities", by: "Shilov et al., Goodfire", year: 2026 },
  ],
  near: ["neuron", "ov-neuron", "activation-patching", "attention-neurons", "neuron-lens"],
  scene: () => import("./scene"),
} satisfies Topic;
