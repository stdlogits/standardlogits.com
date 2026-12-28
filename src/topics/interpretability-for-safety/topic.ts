import type { Topic } from "../../lib/topic";

export default {
  slug: "interpretability-for-safety",
  title: "Interpretability for safety",
  short: "Safety",
  group: "safety",
  says: "Checking whether a model does what it says.",
  asks: ["ai safety", "alignment", "why does interpretability matter", "is ai safe", "can we trust a model", "deception", "lying", "scheming", "oversight", "monitoring", "faithfulness", "unfaithful explanation"],
  steps: [
    "For “teacher” the model gives another explanation.",
    "Monitoring covers both the output and the activations.",
  ],
  sources: [
    { title: "Language Models Don’t Always Say What They Think", href: "https://arxiv.org/abs/2305.04388", by: "Turpin et al.", year: 2023 },
    { title: "Interpretability Dreams", href: "https://transformer-circuits.pub/2023/interpretability-dreams/index.html", by: "Olah, Anthropic", year: 2023 },
    { title: "Interpretability team priorities update", href: "https://transformer-circuits.pub/2026/priorities-update/index.html", by: "Lindsey, Anthropic", year: 2026 },
  ],
  near: ["chain-of-thought-monitoring", "activation-monitor", "evaluation-awareness", "adaptive-representation", "introspection", "interpretability"],
  scene: () => import("./scene"),
} satisfies Topic;
