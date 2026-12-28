import type { Topic } from "../../lib/topic";

export default {
  slug: "attribution-graph",
  title: "Attribution graph",
  short: "Attribution",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "A graph of the neurons that led to one output.",
  asks: ["attribution graphs", "circuit tracing", "circuit tracer", "biology of a large language model", "neuron circuit", "which neurons led to the answer", "transcoder", "replacement model", "how does a model find an answer", "multi-step reasoning", "two-hop reasoning", "Dallas Texas Austin", "how did the model come to this answer"],
  steps: [
    "Two early neurons fire on “Dallas” and other Texas cities.",
    "An OV neuron moves “Texas” from “Dallas” to “is”.",
    "Five activations from another city’s run change the answer.",
    "The full graph has 60 neurons and their strongest edges.",
  ],
  symbols: [
    { tex: "p(\\text{Austin}) = 0.42", says: "probability Qwen3.5-2B gives the next token" },
    { tex: "a_i", says: "activation of neuron i at its token" },
    null,
    { tex: "a_i \\to a_i^{\\text{Seattle}}", says: "five activations are patched in from the run on “Seattle”" },
    { tex: "A_{s \\to t} = a_s \\, \\frac{\\partial a_t}{\\partial a_s}", says: "edge weight: the direct effect of neuron s on neuron t" },
  ],
  explore: [
    { label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L20/ov549" },
    { label: "Anthropic’s graph", href: "https://transformer-circuits.pub/2025/attribution-graphs/static_js/attribution_graphs/index.html?slug=capital-state-dallas" },
  ],
  sources: [
    { title: "Circuit Tracing: Revealing Computational Graphs in Language Models", href: "https://transformer-circuits.pub/2025/attribution-graphs/methods.html", by: "Ameisen, Lindsey et al., Anthropic", year: 2025 },
    { title: "On the Biology of a Large Language Model", href: "https://transformer-circuits.pub/2025/attribution-graphs/biology.html", by: "Lindsey, Gurnee, Ameisen et al., Anthropic", year: 2025 },
    { title: "Tracing Attention Computation Through Feature Interactions", href: "https://transformer-circuits.pub/2025/attention-qk/index.html", by: "Kamath, Ameisen et al., Anthropic", year: 2025 },
    { title: "Language Model Circuits Are Sparse in the Neuron Basis", href: "https://arxiv.org/abs/2601.22594", by: "Arora, Wu, Steinhardt and Schwettmann", year: 2026 },
  ],
  near: ["circuit", "neuron", "ov-neuron", "k-and-q-neurons", "activation-patching", "feature"],
  scene: () => import("./scene"),
} satisfies Topic;
