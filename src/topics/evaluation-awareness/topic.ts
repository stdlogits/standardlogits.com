import type { Topic } from "../../lib/topic";

export default {
  slug: "evaluation-awareness",
  title: "Evaluation awareness",
  short: "Awareness",
  group: "safety",
  up: "interpretability-for-safety",
  says: "A model’s ability to tell that it is being tested.",
  asks: ["eval awareness", "test awareness", "does the model know it is being tested", "situational awareness", "verbalized eval awareness", "benchmark awareness", "sandbagging", "evaluation gaming", "behaves differently when tested", "evaluation vs deployment", "steering evaluation awareness", "model organism of evaluation awareness"],
  steps: [
    "Activations differ between test prompts and real ones.",
    "Kimi K2.5 refused more when its reasoning named a test.",
    "Steering toward real use removes a habit it has in tests.",
  ],
  symbols: [
    null,
    { tex: "a = \\part{probe}{w} \\cdot x + b", says: "probe score of request x. Higher means more like real use." },
    { tex: "p(r \\mid t) - p(r)", says: "r: the model refuses. t: its reasoning says this is a test." },
    { tex: "x_{\\text{new}} = x + \\alpha \\, (\\bar{x}_{\\text{user}} - \\bar{x}_{\\text{test}})", says: "mean over “real user” prompts minus mean over “tester” prompts" },
  ],
  sources: [
    { title: "Large Language Models Often Know When They Are Being Evaluated", href: "https://arxiv.org/abs/2505.23836", by: "Needham et al.", year: 2025 },
    { title: "Probing and Steering Evaluation Awareness of Language Models", href: "https://arxiv.org/abs/2507.01786", by: "Nguyen et al.", year: 2025 },
    { title: "Steering Evaluation-Aware Language Models to Act Like They Are Deployed", href: "https://arxiv.org/abs/2510.20487", by: "Hua, Qin, Marks and Nanda", year: 2025 },
    { title: "Verbalized Eval Awareness Inflates Measured Safety", href: "https://www.goodfire.com/research/verbalized-eval-awareness-inflates-measured-safety", by: "Aranguri and Bloom, Goodfire and UK AISI", year: 2026 },
    { title: "Models May Behave Worse When Eval Aware", href: "https://www.alignmentforum.org/posts/aTcsN5ZZDnMFJvRiG/models-may-behave-worse-when-eval-aware", by: "Rajamanoharan and Nanda, Google DeepMind", year: 2026 },
    { title: "Eval-production behavior gaps in agent safety and the role of eval-awareness", href: "https://openai.com/safety-alignment/eval-production-behavior-gap/", by: "OpenAI", year: 2026 },
  ],
  near: ["activation-monitor", "steering-vector", "chain-of-thought-monitoring", "introspection"],
  scene: () => import("./scene"),
} satisfies Topic;
