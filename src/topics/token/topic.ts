import type { Topic } from "../../lib/topic";

export default {
  slug: "token",
  title: "Token",
  group: "model",
  up: "transformer",
  says: "The unit of text a model reads. A word or part of one.",
  asks: ["tokens", "tokenizer", "tokenization", "bpe", "byte pair encoding", "subword", "vocabulary", "token id", "what is a token", "how is text split", "how many tokens"],
  steps: [
    "Common English words are one token. Rare words are several.",
    "The model receives each token as an integer ID.",
    "Type something to see its tokens.",
  ],
  symbols: [
    { tex: "\\text{nocturnal} = t_4 \\, t_5", says: "“nocturnal” is split into two tokens" },
    { tex: "(a, b) \\to ab", says: "byte-pair encoding merges a frequent pair a b into one token" },
    { tex: "0 \\le t_i < 248,320", says: "token IDs run from 0 to 248,319" },
    null,
  ],
  sources: [
    { title: "Neural Machine Translation of Rare Words with Subword Units", href: "https://arxiv.org/abs/1508.07909", by: "Sennrich, Haddow and Birch", year: 2015 },
  ],
  near: ["language-model", "vector", "logits"],
  scene: () => import("./scene"),
} satisfies Topic;
