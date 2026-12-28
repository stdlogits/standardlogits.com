import type { Topic } from "../../lib/topic";

export default {
  slug: "transformer",
  title: "Transformer",
  group: "model",
  says: "The neural network architecture of most language models.",
  asks: ["the model", "architecture", "how does a language model work", "what is inside a language model", "gpt", "llm", "large language model", "qwen", "what is a transformer"],
  steps: [
    "Attention reads earlier tokens. The MLP works on one token.",
    "Each point is an MLP neuron or an attention neuron.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(U \\, \\text{norm}(h_{24}))", says: "the final residual stream unembedded into token probabilities" },
    { tex: "h_{l+1} = h_l + \\text{Attention}_l + \\text{MLP}_l", says: "each layer adds its attention output and its MLP output" },
    null,
  ],
  sources: [
    { title: "Attention Is All You Need", href: "https://arxiv.org/abs/1706.03762", by: "Vaswani et al.", year: 2017 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
  ],
  near: ["layer", "attention", "mlp", "residual-stream", "token", "logits"],
  scene: () => import("./scene"),
} satisfies Topic;
