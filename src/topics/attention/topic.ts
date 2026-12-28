import type { Topic } from "../../lib/topic";

export default {
  slug: "attention",
  title: "Attention",
  group: "model",
  up: "layer",
  says: "How a token gets information from earlier tokens.",
  asks: ["self-attention", "attention head", "heads", "multi-head attention", "query key value", "queries and keys", "qkv", "how does attention work", "attention pattern", "attention weights", "softmax attention"],
  steps: [
    "At “at” 11 of 2,048 OV\u00a0neurons have activations beyond ±1.",
    "These read “day”. One fires on D words and one on opposites.",
    "The 256 OV\u00a0neurons of a head share its attention weights.",
    "Each weight is how well the query\u00a0▼ matches the key\u00a0▲.",
    "In linear attention K\u00a0▲ and Q\u00a0neurons\u00a0▼ set the weights.",
  ],
  symbols: [
    { tex: "y = \\sum_n \\part{field}{z_n} \\, o_n", says: "the layer’s output: each OV neuron’s activation z times its output vector o" },
    { tex: "\\part{field}{z_n} = g_n \\sum_j a_j \\, v_n \\cdot x_j", says: "activation of OV neuron n: its gate g times what it reads from each token x weighted by the attention a" },
    { tex: "\\part{n1208}{z_{1208}} = 1.7, \\part{n1230}{z_{1230}} = -1.1", says: "activations at “at”. Nearly all of both comes from “day”." },
    { tex: "a_1 + a_2 + \\cdots + a_8 = 1", says: "a head’s attention weights over the eight tokens sum to 1" },
    { tex: "a = \\text{softmax}(\\frac{\\part{query}{q} \\cdot \\part{key}{k}}{\\sqrt{d}})", says: "scaled dot product of the query with each key" },
    { tex: "\\part{k}{k_n} \\, \\part{q}{q_n}", says: "K neuron n writes memory slot n and Q neuron n reads it. The two activations are multiplied." },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L15/ov1230" }],
  sources: [
    { title: "Neural Machine Translation by Jointly Learning to Align and Translate", href: "https://arxiv.org/abs/1409.0473", by: "Bahdanau, Cho and Bengio", year: 2014 },
    { title: "Attention Is All You Need", href: "https://arxiv.org/abs/1706.03762", by: "Vaswani et al.", year: 2017 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free", href: "https://arxiv.org/abs/2505.06708", by: "Qiu et al.", year: 2025 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
  ],
  near: ["attention-neurons", "ov-neuron", "gated-attention", "linear-attention", "layer"],
  scene: () => import("./scene"),
} satisfies Topic;
