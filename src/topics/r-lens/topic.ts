import type { Topic } from "../../lib/topic";

export default {
  slug: "r-lens",
  title: "R-lens",
  group: "lenses",
  up: "lens",
  says: "The R-\u2060lens is a J-\u2060lens computed with the gates frozen.",
  asks: ["rlens", "r lens", "relp lens", "relevance lens", "relevance propagation", "layer-wise relevance propagation", "LRP", "RelP", "read early layers", "J-lens vs R-lens", "faithful jacobian"],
  steps: [
    "In a J-\u2060lens the perturbation also changes the gates.",
    "The R-\u2060lens freezes the gates and the norms.",
    "After layer 8 “Japan” ranks 3rd. The J-\u2060lens ranks it 8,908th.",
    "On the smaller Qwen3.5-2B the J-\u2060lens is usually better.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{R} \\, h_{18}))", says: "R replaces J and is computed with the RelP rules" },
    { tex: "\\frac{\\partial}{\\partial z} \\, z \\, \\part{gates}{\\sigma(z)} = \\sigma(z) + z \\, \\frac{\\partial \\sigma}{\\partial z}", says: "a change in z also changes the gate" },
    { tex: "\\frac{\\partial}{\\partial z} \\, z \\, \\sigma(z) \\to \\sigma(z)", says: "the R-\u2060lens drops the second term" },
    null,
    null,
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/about#lenses" }],
  sources: [
    { title: "R-lens: Making J-lens More Faithful on Early Layers", href: "https://www.lesswrong.com/posts/nv8oedrnLXKRzNEL9/r-lens-making-j-lens-more-faithful-on-early-layers", by: "Blank, Bhatia and Nanda", year: 2026 },
    { title: "RelP: Faithful and Efficient Circuit Discovery in Language Models via Relevance Patching", href: "https://arxiv.org/abs/2508.21258", by: "Rezaei Jafari et al.", year: 2025 },
    { title: "R-lens and S-lens files", href: "https://huggingface.co/stdlogits/rs-lenses", by: "Standard Logits", year: 2026 },
  ],
  near: ["lens", "j-lens", "j-plus-plus-lens", "k-lens", "gated-attention"],
  scene: () => import("./scene"),
} satisfies Topic;
