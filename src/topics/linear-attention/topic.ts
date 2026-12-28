import type { Topic } from "../../lib/topic";

export default {
  slug: "linear-attention",
  title: "Linear attention",
  group: "attention",
  up: "attention-neurons",
  says: "Attention with a memory of fixed size.",
  asks: ["linear transformer", "linear attention memory", "constant memory attention", "fast weights", "fast weight programmer", "attention without softmax", "kv cache", "recurrent attention", "long context", "transformers are rnns", "state space model", "ssm", "mamba"],
  steps: [
    "Every token writes into the same memory slots.",
    "Softmax attention stores a key and a value for every token.",
    "Tokens that write to the same slot interfere.",
  ],
  symbols: [
    { tex: "S_t = S_{t-1} + v_t k_t^{\\top}", says: "each token adds its value v at its key k" },
    { tex: "\\text{out} = S q", says: "the query q sets how much of each slot is read" },
    { tex: "S \\in \\R^{128 \\times 128}", says: "the memory of one head has this size for any text length" },
    { tex: "S q = \\sum_j v_j (k_j \\cdot q)", says: "each value is weighted by how well its key matches q" },
  ],
  sources: [
    { title: "Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention", href: "https://arxiv.org/abs/2006.16236", by: "Katharopoulos et al.", year: 2020 },
    { title: "Linear Transformers Are Secretly Fast Weight Programmers", href: "https://arxiv.org/abs/2102.11174", by: "Schlag, Irie and Schmidhuber", year: 2021 },
    { title: "Kimi Linear: An Expressive, Efficient Attention Architecture", href: "https://arxiv.org/abs/2510.26692", by: "Kimi Team", year: 2025 },
    { title: "Why Did MiniMax M2 End Up as a Full Attention Model?", href: "https://platform.minimax.io/docs/guides/text-m2-full-attention", by: "MiniMax", year: 2025 },
  ],
  near: ["attention", "gated-deltanet", "k-and-q-neurons"],
  scene: () => import("./scene"),
} satisfies Topic;
