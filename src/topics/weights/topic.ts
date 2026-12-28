import type { Topic } from "../../lib/topic";

export default {
  slug: "weights",
  title: "Weights and activations",
  short: "Weights",
  group: "model",
  up: "transformer",
  says: "Weights are fixed. Activations depend on the input.",
  asks: ["weight", "parameters", "parameter", "activation", "training", "fine-tuning", "finetuning", "post-training", "pretraining", "rlhf", "loss", "learning", "gradient descent", "backpropagation", "how does a model learn", "how are models trained", "what is a weight", "what is an activation"],
  steps: [
    "Solid lines have positive weights. Dashed ones are negative.",
    "Training adjusts the weights to reduce the error.",
    "After training they are fixed. Qwen3.5-\u20602B has 2.3\u00a0billion.",
  ],
  symbols: [
    { tex: "h = \\text{relu}(W x)", says: "weighted sum of the inputs with negative results set to 0" },
    null,
    { tex: "W_{\\text{new}} = W - \\eta \\, \\nabla L", says: "gradient descent: a step of size η that lowers the loss L" },
    null,
  ],
  sources: [
    { title: "Learning representations by back-propagating errors", href: "https://doi.org/10.1038/323533a0", by: "Rumelhart, Hinton and Williams", year: 1986 },
    { title: "Mechanistic Interpretability, Variables, and the Importance of Interpretable Bases", href: "https://transformer-circuits.pub/2022/mech-interp-essay/index.html", by: "Chris Olah", year: 2022 },
  ],
  near: ["mlp", "neuron", "atomistic-interpretability"],
  scene: () => import("./scene"),
} satisfies Topic;
