import type { Topic } from "../../lib/topic";

export default {
  slug: "chain-of-thought",
  title: "Chain of thought",
  group: "model",
  up: "language-model",
  says: "The reasoning a model writes before its answer.",
  asks: ["cot", "reasoning", "reasoning model", "step by step", "scratchpad", "thinking", "thinking tokens", "how do models reason", "how do models think", "why do models think first"],
  steps: [
    "Without the steps this model gets the answer wrong.",
    "Press a number to see which numbers it was computed from.",
    "The written steps can omit what determined the answer.",
  ],
  symbols: [
    { tex: "a \\sim p(a \\mid q, s)", says: "answer a sampled given question q and steps s" },
    { tex: "a \\sim p(a \\mid q)", says: "answer a sampled given the question alone" },
    { tex: "a \\sim p(a \\mid q, s)", says: "answer a sampled given question q and steps s" },
    null,
  ],
  sources: [
    { title: "Show Your Work: Scratchpads for Intermediate Computation with Language Models", href: "https://arxiv.org/abs/2112.00114", by: "Nye et al.", year: 2021 },
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", href: "https://arxiv.org/abs/2201.11903", by: "Wei et al.", year: 2022 },
    { title: "Large Language Models are Zero-Shot Reasoners", href: "https://arxiv.org/abs/2205.11916", by: "Kojima et al.", year: 2022 },
    { title: "Chain of Thought Monitorability: A New and Fragile Opportunity for AI Safety", href: "https://arxiv.org/abs/2507.11473", by: "Korbak et al.", year: 2025 },
    { title: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning", href: "https://arxiv.org/abs/2501.12948", by: "DeepSeek-AI", year: 2025 },
    { title: "Reasoning Theater: Disentangling Model Beliefs from Chain-of-Thought", href: "https://arxiv.org/abs/2603.05488", by: "Boppana et al., Goodfire", year: 2026 },
    { title: "Lie to Me: How Faithful Is Chain-of-Thought Reasoning in Reasoning Models?", href: "https://arxiv.org/abs/2603.22582", by: "Young", year: 2026 },
  ],
  near: ["language-model", "attention", "chain-of-thought-monitoring"],
  scene: () => import("./scene"),
} satisfies Topic;
