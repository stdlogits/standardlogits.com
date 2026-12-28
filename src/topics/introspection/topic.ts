import type { Topic } from "../../lib/topic";

export default {
  slug: "introspection",
  title: "Introspection",
  group: "safety",
  up: "interpretability-for-safety",
  says: "Whether a model can report its own activations.",
  asks: ["introspective awareness", "concept injection", "thought injection", "injected thoughts", "self-report", "metacognition", "does a model know what it thinks", "can AI introspect", "is AI conscious", "consciousness", "self-awareness", "can a model explain itself"],
  steps: [
    "“Ocean” is injected. The model denies it but writes “ocean”.",
    "Claude Opus 4.1 names the injected word in 20% at best.",
    "Other models often guess “apple” instead.",
  ],
  symbols: [
    { tex: "\\part{arrow}{d} = x_{\\text{ocean}} - \\bar{x}_{\\text{words}}", says: "activations on “ocean” minus the mean over other words" },
    { tex: "x_{\\text{new}} = x + \\alpha \\, \\part{arrow}{d}", says: "α: the strength of the injection" },
    { tex: "p(n \\mid d) \\approx 0.2", says: "n: the model says yes and names the word. d: the vector was injected." },
    { tex: "p(\\text{apple} \\mid w) \\approx 0.75", says: "w: Qwen3 235B named a wrong word" },
  ],
  sources: [
    { title: "Looking Inward: Language Models Can Learn About Themselves by Introspection", href: "https://arxiv.org/abs/2410.13787", by: "Binder et al.", year: 2024 },
    { title: "Emergent Introspective Awareness in Large Language Models", href: "https://transformer-circuits.pub/2025/introspection/index.html", by: "Lindsey, Anthropic", year: 2025 },
    { title: "Emergent Introspection in AI is Content-Agnostic", href: "https://arxiv.org/abs/2603.05414", by: "Lederman and Mahowald", year: 2026 },
    { title: "Open-Weight Masked Introspection: Measuring What Language Models Can Report About Their Own Computation", href: "https://arxiv.org/abs/2608.20569", by: "Ferrara", year: 2026 },
    { title: "Mechanisms of Introspective Awareness", href: "https://arxiv.org/abs/2603.21396", by: "Macar et al.", year: 2026 },
    { title: "Verbalizable Representations Form a Global Workspace in Language Models", href: "https://transformer-circuits.pub/2026/workspace/index.html", by: "Gurnee et al., Anthropic", year: 2026 },
  ],
  near: ["adaptive-representation", "steering-vector", "probe", "evaluation-awareness"],
  scene: () => import("./scene"),
} satisfies Topic;
