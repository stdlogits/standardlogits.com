import type { Topic } from "../../lib/topic";

export default {
  slug: "mlp",
  title: "MLP",
  group: "model",
  up: "layer",
  says: "A layer’s neurons that process one token at a time.",
  asks: ["multilayer perceptron", "feed-forward network", "feedforward", "ffn", "what is an mlp", "hidden layer", "swiglu"],
  steps: [
    "At “at” 17 of the 6,144 neurons have activations beyond ±1.",
    "Each neuron adds its output vector times its activation.",
    "Two night neurons raise the “night” logit.",
  ],
  symbols: [
    { tex: "x \\in \\R^{2048}", says: "the residual stream at “at” before this MLP" },
    { tex: "a = \\text{SiLU}(G x) \\odot U x", says: "activations of the 6,144 neurons in this gated MLP" },
    { tex: "y = D a", says: "sum of the output vectors weighted by activation" },
    { tex: "\\Delta_{\\text{night}} = a_i \\, d_i \\cdot u_{\\text{night}}", says: "one neuron’s direct effect on the “night” logit" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L18/n5425" }],
  sources: [
    { title: "Transformer Feed-Forward Layers Are Key-Value Memories", href: "https://arxiv.org/abs/2012.14913", by: "Geva et al.", year: 2020 },
    { title: "GLU Variants Improve Transformer", href: "https://arxiv.org/abs/2002.05202", by: "Shazeer", year: 2020 },
  ],
  near: ["neuron", "layer", "residual-stream"],
  scene: () => import("./scene"),
} satisfies Topic;
