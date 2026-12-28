import type { Topic } from "../../lib/topic";

export default {
  slug: "attention",
  title: "Attention",
  group: "model",
  up: "layer",
  says: "How a token gets information from earlier tokens.",
  asks: ["self-attention", "attention head", "heads", "multi-head attention", "query key value", "queries and keys", "qkv", "how does attention work", "attention pattern", "softmax attention"],
  steps: [
    "The query\u00a0▼ is compared with the key\u00a0▲ of each token.",
    "Each token’s value is weighted by how well its key matches.",
    "Each of the eight heads has its own attention weights.",
  ],
  symbols: [
    { tex: "a_1 + a_2 + \\cdots + a_8 = 1", says: "the attention weights sum to 1" },
    { tex: "a = \\text{softmax}(\\frac{\\part{query}{q} \\cdot \\part{key}{k}}{\\sqrt{d}})", says: "scaled dot product of the query with each key" },
    { tex: "\\text{out} = \\sum_j a_j \\part{value}{v_j}", says: "weighted sum of the value vectors" },
    { tex: "y = O \\, [\\text{out}_1 ; \\ldots ; \\text{out}_8]", says: "the eight heads’ outputs concatenated and multiplied by O" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L15/Q4" }],
  sources: [
    { title: "Neural Machine Translation by Jointly Learning to Align and Translate", href: "https://arxiv.org/abs/1409.0473", by: "Bahdanau, Cho and Bengio", year: 2014 },
    { title: "Attention Is All You Need", href: "https://arxiv.org/abs/1706.03762", by: "Vaswani et al.", year: 2017 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
  ],
  near: ["gated-attention", "linear-attention", "induction-head", "layer"],
  scene: () => import("./scene"),
} satisfies Topic;
