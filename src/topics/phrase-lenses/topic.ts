import type { Topic } from "../../lib/topic";

export default {
  slug: "phrase-lenses",
  title: "Phrase lenses",
  group: "lenses",
  up: "lens",
  says: "Phrase lenses decode whole phrases instead of single tokens.",
  asks: ["template lens", "oracle lens", "multi-token words", "lens that writes sentences", "activation oracle", "describe a vector in words"],
  steps: [
    "The template lens compares the vector with whole words.",
    "The oracle lens is a model copy trained to write phrases.",
  ],
  symbols: [
    { tex: "\\text{score}(v) = \\text{cos}(\\Sigma^{-1/2} (\\part{vector}{h} - \\mu) \\, , \\; \\Sigma^{-1/2} (\\part{way}{\\mu_v} - \\mu))", says: "whitened cosine similarity to the mean vector before word v" },
    null,
    { tex: "\\part{copy}{\\text{oracle}}(\\part{vector}{h}) \\to \\text{phrases}", says: "trained until the phrases’ vectors sum to the input vector" },
  ],
  sources: [
    { title: "Verbalizable Representations Form a Global Workspace in Language Models", href: "https://transformer-circuits.pub/2026/workspace/", by: "Gurnee et al.", year: 2026 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "chain-lens", "j-lens", "future-lens", "token"],
  scene: () => import("./scene"),
} satisfies Topic;
