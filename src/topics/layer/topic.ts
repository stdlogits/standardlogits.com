import type { Topic } from "../../lib/topic";

export default {
  slug: "layer",
  title: "Layer",
  group: "model",
  up: "transformer",
  says: "One transformer block with attention and an MLP.",
  asks: ["layers", "block", "transformer block", "what is a layer", "decoder layer", "depth"],
  steps: [
    "Attention moves information from earlier tokens.",
    "The MLP processes each token separately.",
    "Both outputs are added to the token’s residual stream.",
  ],
  symbols: [
    { tex: "x \\in \\R^{8 \\times 2048}", says: "8 tokens with a 2,048-dimensional vector each" },
    { tex: "h = x + \\part{attention}{\\text{Attention}(\\text{norm}(x))}", says: "attention output added to the residual stream" },
    { tex: "y = h + \\part{mlp}{\\text{MLP}(\\text{norm}(h))}", says: "MLP output added to the residual stream" },
    null,
  ],
  sources: [
    { title: "Attention Is All You Need", href: "https://arxiv.org/abs/1706.03762", by: "Vaswani et al.", year: 2017 },
    { title: "Deep Residual Learning for Image Recognition", href: "https://arxiv.org/abs/1512.03385", by: "He et al.", year: 2015 },
  ],
  near: ["attention", "mlp", "residual-stream", "transformer"],
  scene: () => import("./scene"),
} satisfies Topic;
