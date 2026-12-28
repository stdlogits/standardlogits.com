import type { Topic } from "../../lib/topic";

export default {
  slug: "induction-head",
  title: "Induction head",
  short: "Induction",
  group: "attention",
  up: "attention-neurons",
  says: "An attention head that continues repeated sequences.",
  asks: ["induction heads", "in-context learning", "ICL", "copying head", "previous token head", "how do models repeat patterns", "pattern completion", "attention head that copies", "why does a model repeat itself"],
  steps: [
    "At the second “barn” it attends to the token after the first.",
    "It copies that token and predicts “owl” again.",
    "It works the same way on made-up words.",
    "In one head Goodfire found five groups of Q\u00a0neurons\u00a0▼.",
  ],
  symbols: [
    { tex: "A \\, B \\ldots A", says: "the sequence A B occurred earlier and now A appears again" },
    { tex: "a = \\text{softmax}(\\frac{q(\\text{barn}) \\cdot k(\\text{owl})}{\\sqrt{d}})", says: "the key of “owl” contains the previous token “barn” and matches the query" },
    { tex: "A \\, B \\ldots A \\to B", says: "the head predicts B because it followed A before" },
    { tex: "A \\, B \\ldots A \\to B", says: "A and B can be any two tokens" },
    { tex: "10 + 33 + 36 + 19 + 49 = 147", says: "147 of the head’s 256 Q neurons fall into one of the five groups" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L11/Q1" }],
  sources: [
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "In-context Learning and Induction Heads", href: "https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html", by: "Olsson et al., Anthropic", year: 2022 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
  ],
  near: ["attention", "k-and-q-neurons", "gated-attention", "circuit", "language-model"],
  scene: () => import("./scene"),
} satisfies Topic;
