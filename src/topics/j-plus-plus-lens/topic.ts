import type { Topic } from "../../lib/topic";

const POST = "https://www.lesswrong.com/posts/nc9dHfcB22JdMzGbr/j-lens-jacobian-filtering-enables-more-faithful-workspace-lenses";
export default {
  slug: "j-plus-plus-lens",
  title: "J++ lens",
  group: "lenses",
  up: "lens",
  says: "The J++ lens is a weighted sum of eight R-\u2060lenses.",
  asks: ["jpp lens", "j plus plus lens", "J++", "jacobian filtering", "expert jacobians", "workspace lens", "best lens", "most accurate lens", "Ayonrinde", "LRP jacobian"],
  steps: [
    "Token positions are clustered into eight groups by vector.",
    "Each cluster gets its own matrix.",
    "The weights are fit on examples with known answers.",
    "It ranks the hidden word in its top ten in 55% of cases.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{J_{++}} \\, h_{32}))", says: "one matrix per layer as in the J-\u2060lens" },
    { tex: "h \\in C_1 \\ldots C_8", says: "k-means clusters of the vectors after one layer" },
    { tex: "J_i = \\text{mean}_{h \\in C_i} \\sum_{s \\ge t} \\frac{\\partial h_{63}(s)}{\\partial h_{32}(t)}", says: "computed on cluster i with the R-\u2060lens rules" },
    { tex: "\\part{way}{J_{++}} = \\sum_i w_i \\, J_i", says: "the weights w can be negative" },
    null,
  ],
  explore: [{ label: "Demo on Neuronpedia", href: "https://www.neuronpedia.org/qwen3.6-27b/jlens" }, { label: "J++ lens files", href: "https://huggingface.co/koayon/jpp-lenses" }],
  sources: [
    { title: "J++ Lens: Jacobian Filtering Enables More Faithful Workspace Lenses", href: POST, by: "Ayonrinde and Lindsey", year: 2026 },
  ],
  near: ["lens", "j-lens", "r-lens", "weights"],
  scene: () => import("./scene"),
} satisfies Topic;
