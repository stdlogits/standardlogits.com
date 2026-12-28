import type { Topic } from "../../lib/topic";

export default {
  slug: "feature",
  title: "Feature",
  group: "mechanistic",
  up: "mechanistic-interpretability",
  says: "A property of the input that a model represents.",
  asks: ["features", "direction", "directions", "concept", "concept vector", "linear representation", "linear representation hypothesis", "linear feature", "feature direction", "what is a feature", "how does a model store a concept", "latent direction", "sparse autoencoder", "SAE", "dictionary learning", "latent", "AxBench", "SAEs", "transcoder", "crosscoder", "monosemanticity", "Neuronpedia", "Qwen-Scope", "Gemma Scope"],
  steps: [
    "One OV neuron has high activations on Texas cities.",
    "Other OV neurons do the same for other places.",
    "Each neuron adds its own vector to the residual stream.",
    "Neurons matched sparse autoencoders in two benchmarks.",
  ],
  symbols: [
    { tex: "x_{\\text{after}} = x + a \\, \\part{arrow}{d}", says: "the neuron adds its output vector d times its activation a" },
    { tex: "a_{\\text{Dallas}} = 13.5 \\; \\; a_{\\text{Seattle}} = -0.6", says: "the neuron’s activation on two of the cities" },
    null,
    { tex: "x \\approx \\sum_i a_i \\, d_i", says: "the residual stream approximated as a sum of feature vectors" },
    { tex: "z = \\text{ReLU}(W x + b) \\; \\; \\hat{x} = V z", says: "a sparse autoencoder: a second model that reconstructs x from sparse features z" },
  ],
  sources: [
    { title: "Efficient Estimation of Word Representations in Vector Space", href: "https://arxiv.org/abs/1301.3781", by: "Mikolov et al.", year: 2013 },
    { title: "Zoom In: An Introduction to Circuits", href: "https://distill.pub/2020/circuits/zoom-in/", by: "Olah et al.", year: 2020 },
    { title: "The Linear Representation Hypothesis and the Geometry of Large Language Models", href: "https://arxiv.org/abs/2311.03658", by: "Park, Choe and Veitch", year: 2023 },
    { title: "Returning to the Neuron Basis for Interpretability, Part 2: Using Neurons for Safety Applications", href: "https://alignment.anthropic.com/2026/neuron-basis-applications/", by: "Shone and Dunlap, Anthropic", year: 2026 },
    { title: "Uncovering Neural Geometry in Vision Models With Block-Sparse Featurizers", href: "https://www.goodfire.com/research/bsf-vision", by: "Fel et al., Goodfire", year: 2026 },
  ],
  near: ["ov-neuron", "neuron", "superposition", "vector", "probe", "steering-vector"],
  scene: () => import("./scene"),
} satisfies Topic;
