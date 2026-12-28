import type { Topic } from "../../lib/topic";

export default {
  slug: "neuron-lens",
  title: "Neuron Lens",
  group: "tools",
  up: "open-source",
  says: "A site for looking up a model’s neurons.",
  asks: ["what does neuron lens do", "what is neuron lens", "neuron viewer", "neuron explorer", "look up a neuron", "catalog", "dictionary of neurons", "neuronpedia", "see neurons"],
  steps: [
    "A neuron’s page shows the texts it fires on.",
    "It lists the tokens the neuron promotes.",
    "It links to the neurons connected to it.",
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com" }],
  sources: [
    { title: "Neuron Lens, the code", href: "https://github.com/stdlogits/neuron-lens", by: "Standard Logits", year: 2026 },
  ],
  near: ["neuron", "automatic-labels", "circuit", "r-lens", "drowse", "daughter"],
  scene: () => import("./scene"),
} satisfies Topic;
