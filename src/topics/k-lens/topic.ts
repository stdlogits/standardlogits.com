import type { Topic } from "../../lib/topic";

export default {
  slug: "k-lens",
  title: "K-lens and S-lens",
  short: "K- and S-lens",
  group: "lenses",
  up: "lens",
  says: "They decode which input tokens move a vector in a direction.",
  asks: ["klens", "k lens", "S-lens", "slens", "s lens", "backward lens", "input lens", "which words make a neuron fire", "what does a neuron read", "read direction", "embedding jacobian", "look back at the input", "Theia Vogel", "vgel", "voooooogel"],
  steps: [
    "The K-\u2060lens measures how each input token changes layer 18.",
    "The S-\u2060lens measures it with the gates frozen.",
    "The S-\u2060lens reads a neuron’s input and the R-\u2060lens its output.",
  ],
  symbols: [
    { tex: "\\text{score}(v) = \\part{vector}{c} \\cdot \\part{way}{K} \\, (W_E[v] - \\text{mean}(W_E))", says: "how far input token v moves layer 18 along the direction c" },
    { tex: "\\part{way}{K} = \\text{mean}_t \\sum_{s \\le t} \\frac{\\partial h_{18}(t)}{\\partial e(s)}", says: "the change of layer 18 per change of the input embeddings" },
    { tex: "\\part{way}{S} = \\text{mean}_t \\sum_{s \\le t} \\frac{\\partial h_{18}(t)}{\\partial e(s)}", says: "the same sum with the R-\u2060lens rules" },
    null,
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L7/n3039" }],
  sources: [
    { title: "Neuron Lens, with the S-lens", href: "https://github.com/stdlogits/neuron-lens", by: "Standard Logits", year: 2026 },
    { title: "The K-lens", href: "https://x.com/voooooogel/status/2084858861551526002", by: "Theia Vogel", year: 2026 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "r-lens", "j-lens", "neuron-lens", "neuron"],
  scene: () => import("./scene"),
} satisfies Topic;
