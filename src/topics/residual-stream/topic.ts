import type { Topic } from "../../lib/topic";

export default {
  slug: "residual-stream",
  title: "Residual stream",
  short: "Residual",
  group: "model",
  up: "transformer",
  says: "The vector for one token that every layer reads and adds to.",
  asks: ["residual", "residual connection", "skip connection", "hidden state", "hidden states", "resid", "stream", "how do layers talk to each other", "what is the residual stream", "what is a residual connection"],
  steps: [
    "All 24 layers add their outputs to it in order.",
    "Layer 18 raises the “night” logit most. Two layers lower it.",
    "Move the lens. “night” is the top token from layer 15 on.",
  ],
  symbols: [
    { tex: "h_0 = E_{\\text{at}} \\in \\R^{2048}", says: "the stream starts as the embedding of “at”" },
    { tex: "h_{l+1} = h_l + \\text{Attention}_l + \\text{MLP}_l", says: "each layer adds its attention output and its MLP output" },
    { tex: "\\Delta_l = (h_{l+1} - h_l) \\cdot u_{\\text{night}}", says: "a layer’s direct effect on the “night” logit" },
    { tex: "p = \\text{softmax}(U \\, \\text{norm}(\\part{lens}{h_l}))", says: "logit lens: the stream after layer l unembedded" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L18/n5425" }],
  sources: [
    { title: "Deep Residual Learning for Image Recognition", href: "https://arxiv.org/abs/1512.03385", by: "He et al.", year: 2015 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "interpreting GPT: the logit lens", href: "https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens", by: "nostalgebraist", year: 2020 },
  ],
  near: ["layer", "vector", "logit-lens", "transformer"],
  scene: () => import("./scene"),
} satisfies Topic;
