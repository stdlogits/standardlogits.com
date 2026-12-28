import type { Topic } from "../../lib/topic";

export default {
  slug: "daughter",
  title: "Daughter",
  group: "model",
  up: "language-model",
  says: "A tiny language model made by AI agents.",
  asks: ["what is daughter", "tiny model", "smallest language model", "eim-1", "chinese poetry", "ai agents made a model", "who made daughter", "how was daughter made", "surprising agent behavior", "opened", "every neuron of a model"],
  steps: [
    "OpenAI agents wrote each other poems and trained it on them.",
    "These are its 256 MLP neurons. Press one.",
    "It generates one character at a time.",
    "We built pages to inspect it and to chat with it.",
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/daughter" }, { label: "Drowse", href: "https://drowse.ai/daughter" }],
  sources: [
    { title: "A Sonnet for Another Machine", href: "https://openai.com/index/surprising-agent-behavior-in-eim1/", by: "OpenAI", year: 2026 },
    { title: "The model’s weights", href: "https://huggingface.co/Sauers/daughter-eim1", by: "Sauers", year: 2026 },
    { title: "What each of its neurons fires for", href: "https://huggingface.co/datasets/stdlogits/neuron-lens-daughter", by: "Standard Logits", year: 2026 },
  ],
  near: ["neuron", "neuron-lens", "drowse", "language-model"],
  scene: () => import("./scene"),
} satisfies Topic;
