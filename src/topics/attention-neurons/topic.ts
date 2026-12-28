import type { Topic } from "../../lib/topic";

export default {
  slug: "attention-neurons",
  title: "Attention neurons",
  group: "attention",
  says: "Neurons in attention that carry information between tokens.",
  asks: ["attention neuron", "neurons in attention", "ov neurons", "k neurons", "q neurons", "neuron-based attention", "attention head neurons", "are attention heads interpretable", "what is inside an attention head", "how does attention move information", "texas neuron", "dallas austin"],
  steps: [
    "A K\u00a0neuron\u00a0▲ writes at “Dallas”. A Q\u00a0neuron\u00a0▼ reads at “is”.",
    "Ablating the Texas neuron drops “Austin” from 42% to 9%.",
    "Activating another state’s neuron changes the answer.",
    "Qwen3.5 has all three kinds. Goodfire added ▲ and ▼ to Inkling.",
  ],
  symbols: [
    { tex: "y = \\sum_n \\part{v}{z_n} \\, o_n", says: "the head’s output: each OV neuron’s activation z times its output vector o" },
    { tex: "\\part{v}{z_n} = g_n \\sum_c \\part{q}{q_c} \\, S_{cn}", says: "z is read from the memory S through the Q neurons q and a gate g" },
    { tex: "\\part{v}{z_{549}} = 0", says: "OV neuron 549 is ablated at “is”" },
    { tex: "z_{549} = 0, \\; z_{568} = 15.1", says: "OV neuron 568 is set to its activation on “Atlanta”" },
    { tex: "49,152 + 36,864 + 36,864", says: "neurons in Qwen3.5-2B: OV + K + Q" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L20/ov549" }, { label: "Inkling-2 Mini with K and Q neurons", href: "https://huggingface.co/Goodfire/Inkling-2-Mini-QK-Neurons" }],
  sources: [
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free", href: "https://arxiv.org/abs/2505.06708", by: "Qiu et al.", year: 2025 },
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", href: "https://arxiv.org/abs/2412.06464", by: "Yang, Kautz and Hatamizadeh", year: 2024 },
  ],
  near: ["ov-neuron", "k-and-q-neurons", "privileged-basis", "neuron", "attribution-graph"],
  scene: () => import("./scene"),
} satisfies Topic;
