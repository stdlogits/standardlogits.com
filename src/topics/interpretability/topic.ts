import type { Topic } from "../../lib/topic";

export default {
  slug: "interpretability",
  title: "Interpretability",
  group: "mechanistic",
  says: "Explaining why a model gives a certain output.",
  asks: ["what is interpretability", "ai interpretability", "explainable ai", "xai", "black box", "why does interpretability matter", "why did the model say that", "how do i get into interpretability", "where do i start", "i am new", "beginner", "learn interpretability", "neel nanda", "understanding neural networks", "counterfactual"],
  steps: [
    "Replacing “owl” with “teacher” leaves the answer “night”.",
    "Replacing “by day” with “by night” changes the answer.",
    "The answer depends on “day”. The activations show how.",
  ],
  symbols: [
    { tex: "p(\\text{night} \\mid S) = 0.97", says: "probability of “night” after sentence S" },
    { tex: "p(\\text{night} \\mid S_{\\text{teacher}}) = 0.98", says: "the same with “teacher” in place of “owl”" },
    { tex: "p(\\text{night} \\mid S_{\\text{by night}}) = 0.07", says: "the same with “by night” in place of “by day”" },
    { tex: "p(\\text{night} \\mid S, \\, x_l = \\tilde{x}_l)", says: "the same with layer l’s activations patched in from another sentence" },
  ],
  explore: [{ label: "Getting started", href: "https://www.lesswrong.com/posts/jP9KDyMkchuv6tHwm/how-to-become-a-mechanistic-interpretability-researcher" }],
  sources: [
    { title: "Zoom In: An Introduction to Circuits", href: "https://distill.pub/2020/circuits/zoom-in/", by: "Olah et al.", year: 2020 },
    { title: "Open Problems in Mechanistic Interpretability", href: "https://arxiv.org/abs/2501.16496", by: "Sharkey et al.", year: 2025 },
  ],
  near: ["mechanistic-interpretability", "transformer", "activation-patching", "language-model"],
  scene: () => import("./scene"),
} satisfies Topic;
