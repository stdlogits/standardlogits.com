import type { Topic } from "../../lib/topic";

export default {
  slug: "mixed-neurons",
  title: "Mixed neurons",
  group: "atomistic",
  up: "neuron",
  says: "Neurons that respond to unrelated concepts.",
  asks: ["polysemantic", "polysemanticity", "polysemantic neurons", "monosemantic", "monosemanticity", "neurons with several meanings", "why does one neuron do two things", "positive and negative activations", "neuron poles", "both sides of a neuron", "are neurons interpretable"],
  steps: [
    "Each is positive on one concept and negative on another.",
    "Split by sign each of the eight sides has one main label.",
    "This side promotes two unrelated concepts. That is rare.",
  ],
  symbols: [
    { tex: "a = \\text{SiLU}(g \\cdot x) \\, (u \\cdot x)", says: "the activation a can be positive or negative" },
    null,
    { tex: "a = \\text{max}(a, 0) + \\text{min}(a, 0)", says: "the positive and the negative part are read as two units" },
    { tex: "a \\, w \\approx c_1 \\, d_{\\text{Musk}} + c_2 \\, d_{\\text{protein}}", says: "one output vector w that promotes two unrelated concepts" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L2/n1221" }],
  sources: [
    { title: "Zoom In: An Introduction to Circuits", href: "https://distill.pub/2020/circuits/zoom-in/", by: "Olah et al.", year: 2020 },
    { title: "Toy Models of Superposition", href: "https://arxiv.org/abs/2209.10652", by: "Elhage et al.", year: 2022 },
    { title: "Neurons as an Interpretable Basis", href: "https://www.goodfire.com/research/neurons-as-an-interpretable-basis", by: "Tigges et al., Goodfire", year: 2026 },
    { title: "Neural Networks Are Already Clean", href: "https://already-clean.goodfire.com/", by: "Cammarata, Goodfire", year: 2026 },
    { title: "Returning to the Neuron Basis for Interpretability, Part 1: Answering Three Objections", href: "https://alignment.anthropic.com/2026/neuron-basis-theory/", by: "Shone and Dunlap, Anthropic", year: 2026 },
    { title: "LLMs Are Not Already Clean, Part 2", href: "https://inneratom.ai/posts/llms-are-not-already-clean-part-2/", by: "InnerAtom", year: 2026 },
  ],
  near: ["neuron", "superposition", "automatic-labels", "neuron-lens"],
  scene: () => import("./scene"),
} satisfies Topic;
