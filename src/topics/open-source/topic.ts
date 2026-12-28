import type { Topic } from "../../lib/topic";

export default {
  slug: "open-source",
  title: "Open source",
  group: "tools",
  says: "Our tools and their code.",
  asks: ["tools", "products", "github", "code", "what does standard logits make", "resources", "software", "free", "licence", "license", "hugging face", "datasets", "download"],
  steps: [
    "The code and data are public.",
  ],
  explore: [{ label: "GitHub", href: "https://github.com/stdlogits" }, { label: "Hugging Face", href: "https://huggingface.co/stdlogits" }],
  near: ["neuron-lens", "drowse", "neuron-reflection"],
  scene: () => import("./scene"),
} satisfies Topic;
