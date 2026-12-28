import type { Topic } from "../../lib/topic";

export default {
  slug: "bilinear-gated-deltanet",
  title: "Bilinear Gated DeltaNet",
  short: "bGDN",
  group: "attention",
  up: "attention-neurons",
  says: "Gated DeltaNet where every Q neuron can read every slot.",
  asks: ["bGDN", "bilinear attention", "bilinear linear attention", "learned wiring", "mixing matrix", "query key matrix", "split qk neurons", "query neurons and key neurons", "interpretable linear attention", "interpretable by design"],
  steps: [
    "All sixteen query-to-slot weights are learned.",
    "One weight retrieves the G that followed the first B.",
    "Ablating it breaks only the answer after B.",
    "A small model trained this way performs about as well.",
  ],
  symbols: [
    { tex: "\\text{out} = S M q", says: "M holds one weight from every query in q to every slot of S" },
    { tex: "M_0 = I", says: "M starts as the identity" },
    { tex: "\\part{wire}{M_{43}} = 1.38", says: "the weight from query 3 to slot 4" },
    { tex: "\\part{wire}{M_{43}} = 0", says: "the same weight after ablation" },
    { tex: "\\text{−log} \\, p", says: "cross-entropy loss for a token with probability p" },
  ],
  explore: [{ label: "Our code", href: "https://github.com/stdlogits/core/tree/main/packages/sprout" }],
  sources: [
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", href: "https://arxiv.org/abs/2412.06464", by: "Yang, Kautz and Hatamizadeh", year: 2024 },
    { title: "Sprout: bTGA and bGDN", href: "https://github.com/stdlogits/core/tree/main/packages/sprout", by: "Standard Logits", year: 2026 },
  ],
  near: ["linear-attention", "k-and-q-neurons", "bilinear-triply-gated-attention", "sprout"],
  scene: () => import("./scene"),
} satisfies Topic;
