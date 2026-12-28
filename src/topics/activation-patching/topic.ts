import type { Topic } from "../../lib/topic";

export default {
  slug: "activation-patching",
  title: "Activation patching",
  short: "Patching",
  group: "mechanistic",
  up: "mechanistic-interpretability",
  says: "Copying activations from one run into another.",
  asks: ["patching", "causal tracing", "causal mediation analysis", "interchange intervention", "ablation", "zero ablation", "mean ablation", "resample ablation", "path patching", "activation swapping", "causal intervention", "which part of a model matters", "where does a model store a fact"],
  steps: [
    "Each dot is one token’s activations after one layer.",
    "Patching one dot from the hawk run changes it to “day”.",
    "Press any dot. Most patches have no effect.",
    "In later layers the last token matters instead of “day”.",
  ],
  symbols: [
    { tex: "p(\\text{night} \\mid x^{\\text{owl}}) \\approx 0.96", says: "x is the owl sentence run through Qwen3.5-2B" },
    { tex: "\\part{at4}{h_l^{\\text{owl}}(t)} \\in \\R^{2048}", says: "one dot: 2,048 activations at token t after layer l" },
    { tex: "h_l^{\\text{owl}}(t) \\to \\part{at4}{h_l^{\\text{hawk}}(t)}", says: "at one place the owl run’s activations are replaced by the hawk run’s" },
    { tex: "\\Delta = p_{\\text{patched}}(\\text{day}) - p(\\text{day})", says: "effect of one patch on p(day)" },
    { tex: "\\Delta_{l,t}", says: "the effect for every layer and token. It is near 0 in 168 of 192 places." },
  ],
  sources: [
    { title: "Causal Mediation Analysis for Interpreting Neural NLP: The Case of Gender Bias", href: "https://arxiv.org/abs/2004.12265", by: "Vig et al.", year: 2020 },
    { title: "Locating and Editing Factual Associations in GPT", href: "https://arxiv.org/abs/2202.05262", by: "Meng et al.", year: 2022 },
    { title: "How to use and interpret activation patching", href: "https://arxiv.org/abs/2404.15255", by: "Heimersheim and Nanda", year: 2024 },
  ],
  near: ["circuit", "attribution-graph", "logit-lens", "attention", "residual-stream"],
  scene: () => import("./scene"),
} satisfies Topic;
