import type { Topic } from "../../lib/topic";

export default {
  slug: "neuron",
  title: "Neuron",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "A unit inside a model with one activation per token.",
  asks: ["how many neurons", "neurons", "what is a neuron", "mlp neuron", "unit", "activation", "what does a neuron do", "monosemantic", "are neurons interpretable", "silu", "swiglu", "swish", "gated linear unit", "four poles", "negative activations", "activation function"],
  steps: [
    "These five neurons each peak at a different word.",
    "This neuron fires at “at” and raises the “night” logit.",
    "A neuron’s gate goes through SiLU which dips below zero.",
    "Gate and input each have a sign. That makes four poles.",
    "Positive activations raise “or”. Negative ones raise “and”.",
  ],
  symbols: [
    { tex: "a = \\text{SiLU}(g \\cdot x) \\, (u \\cdot x)", says: "activation of a gated MLP neuron: a SiLU gate times a linear input. x is the residual stream." },
    null,
    { tex: "\\Delta_{\\text{night}} = a \\, d \\cdot u_{\\text{night}}", says: "direct effect on the “night” logit: activation times how far the output vector d points to “night”" },
    { tex: "\\part{one}{\\text{SiLU}(z)} = \\frac{z}{1 + e^{-z}}", says: "lowest at z = −1.28 with a value of −0.28" },
    { tex: "a = \\text{SiLU}(g \\cdot x) \\, (u \\cdot x)", says: "the signs of the two factors multiply to the sign of the activation" },
    { tex: "a \\, d \\cdot u_{\\text{or}} > 0 \\; \\text{if} \\; a > 0", says: "the neuron adds a times its output vector d which points toward “or” and away from “and”" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L18/n5425" }],
  sources: [
    { title: "Learning to Generate Reviews and Discovering Sentiment", href: "https://arxiv.org/abs/1704.01444", by: "Radford, Jozefowicz and Sutskever", year: 2017 },
    { title: "Finding Neurons in a Haystack: Case Studies with Sparse Probing", href: "https://arxiv.org/abs/2305.01610", by: "Gurnee et al.", year: 2023 },
    { title: "Language Models Can Explain Neurons in Language Models", href: "https://openaipublic.blob.core.windows.net/neuron-explainer/paper/index.html", by: "Bills et al., OpenAI", year: 2023 },
    { title: "Language Model Circuits Are Sparse in the Neuron Basis", href: "https://arxiv.org/abs/2601.22594", by: "Arora, Wu, Steinhardt and Schwettmann", year: 2026 },
    { title: "GLU Variants Improve Transformer", href: "https://arxiv.org/abs/2002.05202", by: "Shazeer", year: 2020 },
    { title: "Neurons as an Interpretable Basis", href: "https://www.goodfire.com/research/neurons-as-an-interpretable-basis", by: "Tigges et al., Goodfire", year: 2026 },
  ],
  near: ["mlp", "circuit", "superposition", "automatic-labels", "ov-neuron", "k-and-q-neurons"],
  scene: () => import("./scene"),
} satisfies Topic;
