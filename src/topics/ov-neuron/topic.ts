import type { Topic } from "../../lib/topic";

export default {
  slug: "ov-neuron",
  title: "OV neuron",
  group: "attention",
  up: "attention-neurons",
  says: "An attention neuron that carries one kind of information.",
  asks: ["ov neurons", "ov circuit", "output value neuron", "value neuron", "gated channel", "pronoun neuron", "she neuron", "what does an attention head carry", "are attention heads interpretable"],
  steps: [
    "These four OV neurons each fire for one pronoun.",
    "Moving the activation to another neuron changes the pronoun.",
    "Qwen3.5-2B has 49,152 OV neurons in 24 layers.",
  ],
  symbols: [
    { tex: "\\part{one}{z_n} \\, o_n", says: "activation z times output vector o. O and V are the head’s output and value matrices." },
    { tex: "y = \\sum_n \\part{one}{z_n} \\, o_n", says: "the head’s output is the sum over its OV neurons" },
    { tex: "z_{72} = 0, \\; z_{51} = 8.6", says: "the “she” neuron’s activation is moved to the “he” neuron" },
    { tex: "24 \\times 2,048 = 49,152", says: "24 layers with 2,048 OV neurons each" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L21/ov72" }],
  sources: [
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free", href: "https://arxiv.org/abs/2505.06708", by: "Qiu et al.", year: 2025 },
    { title: "Gated attention is already clean", href: "https://x.com/_a9lim/status/2130479622987165725", by: "Standard Logits", year: 2026 },
  ],
  near: ["attention-neurons", "k-and-q-neurons", "privileged-basis", "gated-attention", "neuron"],
  scene: () => import("./scene"),
} satisfies Topic;
