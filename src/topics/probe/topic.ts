import type { Topic } from "../../lib/topic";

export default {
  slug: "probe",
  title: "Linear probe",
  group: "mechanistic",
  up: "mechanistic-interpretability",
  says: "A direction that separates two kinds of activations.",
  asks: ["probe", "probes", "linear probing", "probing", "probing classifier", "diagnostic classifier", "truth probe", "truth direction", "lie detector", "geometry of truth", "logistic regression", "does a model know when something is false", "what does a layer hold"],
  steps: [
    "It is fit to 80 sentences labeled true or false.",
    "It classifies all 40 held-out sentences correctly. Drag it.",
    "Add the same direction to an activation and it steers.",
  ],
  symbols: [
    { tex: "x \\in \\R^{2048}", says: "the residual stream after layer 4 at the last token of a sentence" },
    { tex: "p(\\text{true}) = \\sigma(\\part{arrow}{w} \\cdot x + b)", says: "logistic regression with weights w and bias b" },
    { tex: "\\part{arrow}{w} \\cdot x + b > 0", says: "the probe predicts “true”" },
    { tex: "x_{\\text{new}} = x + \\alpha \\, \\part{arrow}{w}", says: "α sets how far the activation moves along w" },
  ],
  sources: [
    { title: "Understanding intermediate layers using linear classifier probes", href: "https://arxiv.org/abs/1610.01644", by: "Alain and Bengio", year: 2016 },
    { title: "The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets", href: "https://arxiv.org/abs/2310.06824", by: "Marks and Tegmark", year: 2023 },
    { title: "Probing Classifiers: Promises, Shortcomings, and Advances", href: "https://arxiv.org/abs/2102.12452", by: "Belinkov", year: 2021 },
    { title: "The Truthfulness Spectrum Hypothesis", href: "https://arxiv.org/abs/2602.20273", by: "Ying et al.", year: 2026 },
  ],
  near: ["steering-vector", "feature", "activation-monitor", "logit-lens"],
  scene: () => import("./scene"),
} satisfies Topic;
