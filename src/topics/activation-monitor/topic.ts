import type { Topic } from "../../lib/topic";

export default {
  slug: "activation-monitor",
  title: "Activation monitor",
  short: "Monitor",
  group: "safety",
  up: "interpretability-for-safety",
  says: "A probe that checks a model’s activations as it writes.",
  asks: ["activation monitoring", "activation probe", "probe monitor", "latent monitoring", "white-box monitoring", "runtime monitoring", "guardrail", "jailbreak", "monitor cascade", "sleeper agents", "deception detection", "lie detector", "catching reward hacking", "how do labs watch their models"],
  steps: [
    "At “Iceland” the probe score falls below zero.",
    "A second model then checks only that sentence.",
    "It can miss errors. Sydney is not in Norway.",
  ],
  symbols: [
    { tex: "a_{t} = \\part{probe}{w} \\cdot x_{t} + b", says: "probe score at token t from the activations after layer 12" },
    { tex: "a_{t} < 0", says: "the probe predicts “false”" },
    null,
    null,
  ],
  sources: [
    { title: "Simple probes can catch sleeper agents", href: "https://www.anthropic.com/research/probes-catch-sleeper-agents", by: "MacDiarmid et al., Anthropic", year: 2024 },
    { title: "How to build fast, efficient monitors for AI models using probes", href: "https://www.goodfire.com/blog/probe-monitors-101", by: "Goodfire", year: 2026 },
    { title: "Models know when they’re reward hacking — and we can catch them at scale", href: "https://www.goodfire.com/research/reward-hacking-activation-monitors", by: "Bergen et al., Goodfire", year: 2026 },
    { title: "The Obfuscation Atlas: Mapping Where Honesty Emerges in RLVR with Deception Probes", href: "https://arxiv.org/abs/2602.15515", by: "Taufeeque et al., FAR.AI", year: 2026 },
    { title: "Training activation classifiers for safety and alignment", href: "https://openai.com/safety-alignment/training-activation-classifiers/", by: "OpenAI", year: 2026 },
    { title: "Frontier safety monitors for Kimi K3.1 Pro", href: "https://www.goodfire.com/research/kimi-k3-1-monitors", by: "Dooms, Boppana, Watts et al., Goodfire", year: 2026 },
  ],
  near: ["probe", "chain-of-thought-monitoring", "evaluation-awareness", "interpretability-for-safety"],
  scene: () => import("./scene"),
} satisfies Topic;
