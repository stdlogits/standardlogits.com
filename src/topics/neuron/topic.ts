import type { Topic } from "../../lib/topic";

export default {
  slug: "neuron",
  title: "Neuron",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "A unit inside a model with one activation per token.",
  asks: ["how many neurons", "neurons", "what is a neuron", "mlp neuron", "unit", "activation", "what does a neuron do", "monosemantic", "are neurons interpretable"],
  steps: [
    "These five neurons each peak at a different word.",
    "This neuron fires at “at” and raises the “night” logit.",
    "It is positive at “New York” and negative at “smiling”.",
  ],
  symbols: [
    { tex: "a = \\text{SiLU}(g \\cdot x) \\, (u \\cdot x)", says: "activation of a gated MLP neuron: a SiLU gate times a linear term" },
    null,
    null,
    { tex: "u \\cdot x > 0 \\; \\text{or} \\; < 0", says: "the gate is mostly positive so u · x sets the sign" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L18/n5425" }],
  sources: [
    { title: "Learning to Generate Reviews and Discovering Sentiment", href: "https://arxiv.org/abs/1704.01444", by: "Radford, Jozefowicz and Sutskever", year: 2017 },
    { title: "Finding Neurons in a Haystack: Case Studies with Sparse Probing", href: "https://arxiv.org/abs/2305.01610", by: "Gurnee et al.", year: 2023 },
    { title: "Language Models Can Explain Neurons in Language Models", href: "https://openaipublic.blob.core.windows.net/neuron-explainer/paper/index.html", by: "Bills et al., OpenAI", year: 2023 },
    { title: "Language Model Circuits Are Sparse in the Neuron Basis", href: "https://arxiv.org/abs/2601.22594", by: "Arora, Wu, Steinhardt and Schwettmann", year: 2026 },
    { title: "Neurons as an Interpretable Basis", href: "https://www.goodfire.com/research/neurons-as-an-interpretable-basis", by: "Tigges et al., Goodfire", year: 2026 },
  ],
  near: ["mlp", "circuit", "mixed-neurons", "automatic-labels", "ov-neuron", "k-and-q-neurons"],
  scene: () => import("./scene"),
} satisfies Topic;
