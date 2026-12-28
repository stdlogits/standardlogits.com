import type { Topic } from "../../lib/topic";

export default {
  slug: "k-and-q-neurons",
  title: "K and Q neurons",
  group: "attention",
  up: "attention-neurons",
  says: "Attention neurons that set which earlier token is read.",
  asks: ["k neuron", "q neuron", "qk neuron", "qk neurons", "key neurons", "query neurons", "key-query neuron", "qk circuit", "what does an attention head look for", "how does attention find a word", "gated deltanet neurons", "query and key features"],
  steps: [
    "This K\u00a0neuron\u00a0▲ fires on “11” in a time and in a price.",
    "The Q\u00a0neuron\u00a0▼ fires where “am” or “pm” can follow.",
    "With the Q\u00a0neuron ablated “pm” overtakes “am”.",
    "In Qwen3.5 a ▲ pairs with one ▼ and in Inkling with all.",
  ],
  symbols: [
    { tex: "\\part{k}{k_n} \\, \\part{q}{q_n}", says: "K neuron n and Q neuron n share memory slot n. Their activations are multiplied." },
    { tex: "\\part{k}{k_n} = 0.14", says: "activation of the K neuron on the hour. In Qwen3.5 it can be slightly negative." },
    { tex: "\\part{q}{q_n} = 12.4", says: "activation of the Q neuron on the last digit. It scales what is read from slot n." },
    { tex: "\\part{q}{q_n} = 0", says: "the Q neuron is ablated" },
    { tex: "q \\cdot k = \\sum_{a,b} \\part{q}{z_a} \\, \\part{k}{z_b} \\, (d_a \\cdot d_b)", says: "attention score in Inkling: a sum over all pairs of Q neuron a and K neuron b" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L22/qk1004" }, { label: "Inkling 2 Mini with K and Q neurons", href: "https://huggingface.co/Goodfire/Inkling-2-Mini-QK-Neurons" }],
  sources: [
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", href: "https://arxiv.org/abs/2412.06464", by: "Yang, Kautz and Hatamizadeh", year: 2024 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al.", year: 2021 },
  ],
  near: ["attention-neurons", "ov-neuron", "linear-attention", "bilinear-triply-gated-attention", "bilinear-gated-deltanet"],
  scene: () => import("./scene"),
} satisfies Topic;
