import type { Topic } from "../../lib/topic";

export default {
  slug: "drowse",
  title: "Drowse",
  group: "tools",
  up: "open-source",
  says: "Chat with a model while inspecting its activations.",
  asks: ["what is drowse", "chat with a model", "steer a model", "run a model in the browser", "webgpu", "workbench", "loom", "word reading", "local model"],
  steps: [
    "Press a word to see which other words were likely.",
    "See which tokens each layer was closest to.",
    "Steer the model and the text changes.",
  ],
  explore: [{ label: "Drowse", href: "https://drowse.ai" }],
  sources: [
    { title: "Drowse, the code", href: "https://github.com/stdlogits/drowse", by: "Standard Logits", year: 2026 },
    { title: "drowse.ai, the code of the site", href: "https://github.com/stdlogits/drowse.ai", by: "Standard Logits", year: 2026 },
  ],
  near: ["steering-vector", "r-lens", "logits", "neuron-lens", "daughter"],
  scene: () => import("./scene"),
} satisfies Topic;
