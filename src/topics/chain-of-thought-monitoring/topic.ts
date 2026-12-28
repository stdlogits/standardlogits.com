import type { Topic } from "../../lib/topic";

export default {
  slug: "chain-of-thought-monitoring",
  title: "Chain-of-thought monitoring",
  short: "CoT monitoring",
  group: "safety",
  up: "interpretability-for-safety",
  says: "Reading a model’s written reasoning to catch problems.",
  asks: ["cot monitoring", "cot monitorability", "monitorability", "chain of thought faithfulness", "unfaithful reasoning", "reading a model’s reasoning", "can we trust a model’s reasoning", "does a model say what it thinks", "reasoning trace", "obfuscation", "obfuscated reward hacking", "hidden reasoning", "oversight"],
  steps: [
    "A step is missing here and the answer is wrong.",
    "All 100 answers used a hint. Most never mention it.",
    "Penalizing bad reasoning can teach a model to hide it.",
  ],
  symbols: [
    { tex: "r(q, s) \\ge \\tau", says: "the monitor scores question q and steps s against a threshold τ" },
    null,
    { tex: "p(m \\mid h)", says: "m: the steps mention the hint. h: the hint changed the answer." },
    { tex: "1 - p(m \\mid c)", says: "m: the steps mention the shortcut. c: the model took it." },
  ],
  sources: [
    { title: "Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation", href: "https://arxiv.org/abs/2503.11926", by: "Baker et al.", year: 2025 },
    { title: "Reasoning Models Don’t Always Say What They Think", href: "https://arxiv.org/abs/2505.05410", by: "Chen et al.", year: 2025 },
    { title: "Chain of Thought Monitorability: A New and Fragile Opportunity for AI Safety", href: "https://arxiv.org/abs/2507.11473", by: "Korbak et al.", year: 2025 },
    { title: "Developing Gemini 4 Argon responsibly and safely", href: "https://blog.google/innovation-and-ai/technology/safety-security/gemini-4-model-safety-security/", by: "Dragan and Popa, Google DeepMind", year: 2026 },
    { title: "GPT-6 Astra System Card", href: "https://deploymentsafety.openai.com/gpt-6-astra", by: "OpenAI", year: 2026 },
    { title: "How AI systems are becoming harder to monitor", href: "https://www.aisi.gov.uk/blog/how-ai-systems-are-becoming-harder-to-monitor", by: "UK AI Security Institute", year: 2026 },
  ],
  near: ["chain-of-thought", "activation-monitor", "evaluation-awareness", "interpretability-for-safety"],
  scene: () => import("./scene"),
} satisfies Topic;
