import type { Topic } from "../../lib/topic";

export default {
  slug: "open-source",
  title: "Open source",
  group: "tools",
  says: "Our model and tools with their code.",
  asks: ["tools", "products", "models", "our models", "weights", "github", "code", "what does standard logits make", "resources", "software", "free", "licence", "license", "hugging face", "datasets", "download"],
  steps: [
    "The code, weights and data are public.",
  ],
  explore: [{ label: "GitHub", href: "https://github.com/stdlogits" }, { label: "Hugging Face", href: "https://huggingface.co/stdlogits" }],
  near: ["sprout", "neuron-lens", "drowse", "neuron-reflection"],
  scene: () => import("./scene"),
} satisfies Topic;
