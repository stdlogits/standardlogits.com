import type { Topic } from "../../lib/topic";

export default {
  slug: "mechanistic-interpretability",
  title: "Mechanistic interpretability",
  short: "Mechanistic",
  group: "mechanistic",
  says: "The study of the computations inside a model.",
  asks: ["mech interp", "mechinterp", "interp tools", "how do you look inside a model", "tools", "methods", "techniques", "how is interpretability done", "reverse engineering"],
  steps: [
    "Some methods decode activations.",
    "Others intervene on a component and compare the outputs.",
    "Together they identify the parts that cause an output.",
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com" }],
  sources: [
    { title: "Zoom In: An Introduction to Circuits", href: "https://distill.pub/2020/circuits/zoom-in/", by: "Olah et al.", year: 2020 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "Open Problems in Mechanistic Interpretability", href: "https://arxiv.org/abs/2501.16496", by: "Sharkey et al.", year: 2025 },
    { title: "Interpretability team priorities update", href: "https://transformer-circuits.pub/2026/priorities-update/index.html", by: "Lindsey, Anthropic", year: 2026 },
  ],
  near: ["neuron", "lens", "probe", "steering-vector", "activation-patching", "atomistic-interpretability"],
  scene: () => import("./scene"),
} satisfies Topic;
