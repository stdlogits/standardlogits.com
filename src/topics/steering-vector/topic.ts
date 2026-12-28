import type { Topic } from "../../lib/topic";

export default {
  slug: "steering-vector",
  title: "Steering vector",
  short: "Steering",
  group: "mechanistic",
  up: "mechanistic-interpretability",
  says: "A direction added to activations to change the output.",
  asks: ["steering", "steering vectors", "activation steering", "activation addition", "ActAdd", "contrastive activation addition", "CAA", "representation engineering", "refusal direction", "abliteration", "abliterated", "Golden Gate Claude", "control vector", "how to steer a model", "change what a model says without training"],
  steps: [
    "Without it the model writes about the park.",
    "It is added after layer 12 and affects every later layer.",
    "A small dose changes the topic. A large one breaks the text.",
  ],
  symbols: [
    { tex: "\\part{arrow}{d} = \\bar{h}_{\\text{owl}} - \\bar{h}_{\\text{other}}", says: "mean activation on owl sentences minus the mean on others" },
    { tex: "h \\in \\R^{2048}", says: "a token’s activations after layer 12" },
    { tex: "h_{\\text{new}} = h + \\alpha \\, n \\, \\part{arrow}{\\hat{d}}", says: "α: strength in units of the usual activation norm n" },
    null,
  ],
  explore: [{ label: "Drowse", href: "https://drowse.ai" }],
  sources: [
    { title: "Extracting Latent Steering Vectors from Pretrained Language Models", href: "https://arxiv.org/abs/2205.05124", by: "Subramani, Suresh and Peters", year: 2022 },
    { title: "Steering Language Models With Activation Engineering", href: "https://arxiv.org/abs/2308.10248", by: "Turner et al.", year: 2023 },
    { title: "Golden Gate Claude", href: "https://www.anthropic.com/research/golden-gate-claude", by: "Anthropic", year: 2024 },
    { title: "Refusal in Language Models Is Mediated by a Single Direction", href: "https://arxiv.org/abs/2406.11717", by: "Arditi et al.", year: 2024 },
    { title: "Steering Along Manifolds to Control Neural Networks", href: "https://www.goodfire.com/research/manifold-steering", by: "Wurgaft et al., Goodfire", year: 2026 },
  ],
  near: ["neuron", "probe", "neuron-reflection", "adaptive-representation", "drowse"],
  scene: () => import("./scene"),
} satisfies Topic;
