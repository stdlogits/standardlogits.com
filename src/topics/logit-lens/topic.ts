import type { Topic } from "../../lib/topic";

export default {
  slug: "logit-lens",
  title: "Logit lens",
  group: "lenses",
  up: "lens",
  says: "The logit lens unembeds a vector from an earlier layer.",
  asks: ["logitlens", "logit lens explained", "vocabulary projection", "unembed intermediate layers", "early exit", "read hidden states as words", "what does a layer predict", "interpreting GPT", "project the residual stream onto the vocabulary"],
  steps: [
    "It skips all layers after the vector.",
    "After layer 8 its output at this token is noise.",
    "Choose the layer to decode.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{vector}{h_{18}}))", says: "the vector after layer 18 unembedded" },
    null,
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{vector}{h_8}))", says: "the same after layer 8" },
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{vector}{h_l}))", says: "the same after layer l" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/about#lenses" }],
  sources: [
    { title: "interpreting GPT: the logit lens", href: "https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens", by: "nostalgebraist", year: 2020 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "tuned-lens", "j-lens", "logits", "residual-stream"],
  scene: () => import("./scene"),
} satisfies Topic;
