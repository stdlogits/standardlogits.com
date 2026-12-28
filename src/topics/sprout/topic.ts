import type { Topic } from "../../lib/topic";

export default {
  slug: "sprout",
  title: "Sprout",
  group: "tools",
  up: "open-source",
  says: "We trained the most interpretable language model.",
  asks: ["sprout 1.1", "sprout-1.1", "our language model", "Standard Logits model", "most interpretable model", "interpretable language model", "interpretable by design", "interpretability organism", "model with K and Q neurons", "hybrid model", "base model", "open weights", "attention residuals", "block attention residuals", "trained from scratch", "does interpretability cost performance"],
  steps: [
    "Every channel in its 16 layers is a neuron.",
    "Pick a neuron to see the text it fires on.",
    "Each attention layer follows three memory layers.",
    "Each layer reads a mix of the blocks before it.",
    "It scores as well as a model without K and Q gates.",
  ],
  symbols: [
    null,
    { tex: "16 \\times (6656 + 3 \\times 2048) = 204800", says: "MLP neurons plus OV and K and Q neurons in 16 layers" },
    { tex: "k = \\text{norm}(\\text{SiLU}(W_K x))", says: "SiLU makes each entry of the key a K\u00a0neuron" },
    { tex: "\\part{b0}{\\text{out}} = S M q \\quad \\part{b3}{s_{ij}} = q_i^{T} B \\, k_j", says: "memory: q reads S and attention: q scores token j" },
    { tex: "x = \\sum_{j} p_j h_j \\quad p = \\text{softmax}(r \\cdot h_j + b_j)", says: "p: share of source j with r and b learned" },
    { tex: "\\text{loss} = 2.597 \\quad \\text{loss} = 2.596", says: "held-out text without and with K and Q gates" },
  ],
  explore: [{ label: "Hugging Face", href: "https://huggingface.co/stdlogits/sprout-1.1" }, { label: "Our code", href: "https://github.com/stdlogits/core/tree/main/packages/sprout" }],
  sources: [
    { title: "Sprout 1.1", href: "https://huggingface.co/stdlogits/sprout-1.1", by: "Standard Logits", year: 2026 },
    { title: "Sprout 1.0 (the paired runs)", href: "https://huggingface.co/stdlogits/sprout", by: "Standard Logits", year: 2026 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", href: "https://arxiv.org/abs/2412.06464", by: "Yang, Kautz and Hatamizadeh", year: 2024 },
    { title: "Attention Residuals", href: "https://arxiv.org/abs/2603.15031", by: "Kimi Team", year: 2026 },
  ],
  near: ["attention-neurons", "bilinear-triply-gated-attention", "bilinear-gated-deltanet", "privileged-basis", "open-source"],
  scene: () => import("./scene"),
} satisfies Topic;
