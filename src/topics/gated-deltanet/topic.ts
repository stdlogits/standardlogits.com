import type { Topic } from "../../lib/topic";

export default {
  slug: "gated-deltanet",
  title: "Gated DeltaNet",
  short: "DeltaNet",
  group: "attention",
  up: "attention-neurons",
  says: "Linear attention with error-correcting writes and decay.",
  asks: ["GDN", "delta rule", "deltanet", "gated delta networks", "linear attention with a gate", "qwen3.5 attention", "qwen3-next", "hybrid attention", "recurrent memory", "memory slots", "how does gated deltanet work", "forget gate"],
  steps: [
    "“sleeps” writes only the difference to the stored value.",
    "At every token the old memory decays a little.",
    "K\u00a0neurons\u00a0▲ write to a slot. Q\u00a0neurons\u00a0▼ read from it.",
    "18 of the 24 layers in Qwen3.5-2B are Gated DeltaNet.",
  ],
  symbols: [
    { tex: "S_{t-1} k_t", says: "what the memory S returns for the new token’s key k" },
    { tex: "\\Delta S_t = \\beta_t (v_t - S_{t-1} k_t) k_t^{\\top}", says: "the write is the new value v minus the stored one" },
    { tex: "S_t = \\alpha_t S_{t-1} + \\beta_t (v_t - \\alpha_t S_{t-1} k_t) k_t^{\\top}", says: "a gate α first decays the old memory" },
    { tex: "\\text{out}_t = S_t \\, \\part{slot}{q_t}", says: "the query q sets how much of each slot is read" },
    { tex: "\\frac{18}{24} = \\frac{3}{4}", says: "the other 6 layers use gated attention" },
  ],
  explore: [{ label: "Our film", href: "https://x.com/_a9lim/status/2132667398381527266" }],
  sources: [
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", href: "https://arxiv.org/abs/2412.06464", by: "Yang, Kautz and Hatamizadeh", year: 2024 },
    { title: "Parallelizing Linear Transformers with the Delta Rule over Sequence Length", href: "https://arxiv.org/abs/2406.06484", by: "Yang et al.", year: 2024 },
    { title: "Linear Transformers Are Secretly Fast Weight Programmers", href: "https://arxiv.org/abs/2102.11174", by: "Schlag, Irie and Schmidhuber", year: 2021 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "On the Design of Qwen3.8-Next Architecture: Evaluation, Efficiency, and Training Stability", href: "https://arxiv.org/abs/2608.30320", by: "Qiu et al.", year: 2026 },
    { title: "Kimi K3: Open Frontier Intelligence", href: "https://arxiv.org/abs/2607.24653", by: "Kimi Team", year: 2026 },
  ],
  near: ["linear-attention", "k-and-q-neurons", "gated-attention", "bilinear-gated-deltanet"],
  scene: () => import("./scene"),
} satisfies Topic;
