import type { Topic } from "../../lib/topic";

export default {
  slug: "language-model",
  title: "Language model",
  group: "model",
  says: "A program that predicts the next word of a text.",
  asks: ["lm", "llm", "large language model", "what is a language model", "how does chatgpt work", "chatbot", "next word prediction", "next token prediction", "autoregressive", "text generation", "why do language models make things up", "hallucination"],
  steps: [
    "It assigns a probability to every token in its vocabulary.",
    "The most likely token is appended and the model runs again.",
    "Predictions can be wrong. An owl is not a mammal.",
  ],
  symbols: [
    { tex: "w_1 \\ldots w_8 \\to w_9", says: "predict token 9 from tokens 1 to 8" },
    { tex: "p(w \\mid w_1 \\ldots w_8)", says: "probability of token w given the first eight" },
    { tex: "w_9 = \\text{argmax}_w \\, p(w)", says: "greedy decoding: take the most likely token" },
    { tex: "\\prod_t \\, p(w_t \\mid w_1 \\ldots w_{t-1})", says: "the probability of a whole text is a product over its tokens" },
  ],
  explore: [{ label: "Drowse", href: "https://drowse.ai" }],
  sources: [
    { title: "Prediction and Entropy of Printed English", href: "https://doi.org/10.1002/j.1538-7305.1951.tb01366.x", by: "Shannon", year: 1951 },
    { title: "A Neural Probabilistic Language Model", href: "https://www.jmlr.org/papers/v3/bengio03a.html", by: "Bengio et al.", year: 2003 },
    { title: "Why Language Models Hallucinate", href: "https://arxiv.org/abs/2509.04664", by: "Kalai et al.", year: 2025 },
  ],
  near: ["token", "logits", "transformer", "interpretability"],
  scene: () => import("./scene"),
} satisfies Topic;
