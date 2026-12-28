import type { Topic } from "../../lib/topic";

export default {
  slug: "gated-attention",
  title: "Gated attention",
  group: "attention",
  up: "attention-neurons",
  says: "Attention with a learned gate on every output channel.",
  asks: ["gated attention head", "output gate", "sigmoid gate", "attention gate", "gated attention for large language models", "attention sink", "why does qwen use gated attention"],
  steps: [
    "Each value “at” reads from “day” passes through a gate.",
    "Here a gate reduces the largest value from 4.6 to 0.8.",
    "A gated channel is an OV neuron. This one fires on opposites.",
  ],
  symbols: [
    { tex: "h = \\sum_j a_j v_j", says: "attention-weighted sum of the values" },
    { tex: "y = \\part{gate}{\\sigma(G x)} \\odot h", says: "a sigmoid gate between 0 and 1 for each channel" },
    null,
    { tex: "y_i = \\part{g206}{\\sigma(g_i \\cdot x)} \\, h_i", says: "one OV neuron with its own gate" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L15/Q4" }, { label: "Our film", href: "https://x.com/_a9lim/status/2130479622987165725" }],
  sources: [
    { title: "Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free", href: "https://arxiv.org/abs/2505.06708", by: "Qiu et al.", year: 2025 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
  ],
  near: ["attention", "ov-neuron", "privileged-basis", "bilinear-triply-gated-attention"],
  scene: () => import("./scene"),
} satisfies Topic;
