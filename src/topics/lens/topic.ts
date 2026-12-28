import type { Topic } from "../../lib/topic";

export default {
  slug: "lens",
  title: "Lenses",
  group: "lenses",
  says: "A lens decodes a vector inside a model into words.",
  asks: ["lens", "lenses", "what is a lens", "logit lens zoo", "which lens should I use", "compare lenses", "logit lens vs tuned lens", "logit lens vs jacobian lens", "read hidden states as words", "read the residual stream", "decode activations", "vocabulary projection", "patchscopes", "what does a layer say"],
  steps: [
    "The model itself decodes only after its last layer.",
    "Each lens maps the vector to words in a different way.",
    "The lines show which lens each one builds on.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{vector}{h_{18}}))", says: "the unembedding W applied to the vector after layer 18" },
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(h_{23}))", says: "the model’s own last step" },
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{A} \\, h_{18}))", says: "most lenses insert a matrix A before the unembedding" },
    null,
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/about#lenses" }],
  sources: [
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
    { title: "interpreting GPT: the logit lens", href: "https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens", by: "nostalgebraist", year: 2020 },
  ],
  near: ["logit-lens", "tuned-lens", "j-lens", "chain-lens", "r-lens", "k-lens", "residual-stream", "logits"],
  scene: () => import("./scene"),
} satisfies Topic;
