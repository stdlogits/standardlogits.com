import type { Topic } from "../../lib/topic";

export default {
  slug: "tuned-lens",
  title: "Tuned lens",
  group: "lenses",
  up: "lens",
  says: "The tuned lens trains a matrix to go before the unembedding.",
  asks: ["tunedlens", "tuned lens explained", "affine probe", "translator", "learned lens", "latent predictions", "prediction trajectory", "better logit lens", "Belrose", "train a lens"],
  steps: [
    "Before training the matrix is the identity.",
    "Training brings its output closer to the model’s own.",
    "After early layers it predicts common words such as “the”.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{A} \\, h_{18} + b))", says: "a trained matrix A and bias b for each layer" },
    { tex: "\\part{way}{A} = I \\; \\; \\; b = 0", says: "initialized at the identity it equals the logit lens" },
    { tex: "\\text{KL}(p_{\\text{model}} \\, | \\, p) \\to \\text{min}", says: "training minimizes the KL divergence from the model’s output" },
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{A_l} \\, h_l + b_l))", says: "each layer l has its own matrix" },
  ],
  explore: [{ label: "Tuned lens code", href: "https://github.com/AlignmentResearch/tuned-lens" }],
  sources: [
    { title: "Eliciting Latent Predictions from Transformers with the Tuned Lens", href: "https://arxiv.org/abs/2303.08112", by: "Belrose et al.", year: 2023 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "logit-lens", "j-lens", "future-lens", "probe"],
  scene: () => import("./scene"),
} satisfies Topic;
