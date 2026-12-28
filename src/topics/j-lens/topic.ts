import type { Topic } from "../../lib/topic";

export default {
  slug: "j-lens",
  title: "J-lens",
  group: "lenses",
  up: "lens",
  says: "The J-\u2060lens decodes which tokens a vector usually promotes.",
  asks: ["jlens", "j lens", "jacobian lens", "average jacobian", "j-space", "workspace", "global workspace", "workspace lens", "verbalizable representations", "what is the model about to say", "what does the model plan to say", "Gurnee"],
  steps: [
    "One entry is perturbed and later layers propagate the change.",
    "The change at the last layer is averaged over many texts.",
    "Each entry of the vector gives one column of the matrix.",
    "Here “Shakespeare” ranks near the top from layer 5 on.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{way}{J} \\, h_{18}))", says: "J maps the vector after layer 18 to the last layer" },
    { tex: "\\frac{\\partial h_{23}(s)}{\\partial h_{18}(t)}", says: "Jacobian: the change at token s per change at token t" },
    { tex: "\\part{way}{J} = \\text{mean}_t \\sum_{s \\ge t} \\frac{\\partial h_{23}(s)}{\\partial h_{18}(t)}", says: "summed over later tokens s and averaged over t and texts" },
    null,
    { tex: "p_l = \\text{softmax}(W_U \\, \\text{norm}(J_l \\, h_l))", says: "each layer l has its own matrix" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/about#lenses" }],
  sources: [
    { title: "Verbalizable Representations Form a Global Workspace in Language Models", href: "https://transformer-circuits.pub/2026/workspace/", by: "Gurnee et al.", year: 2026 },
    { title: "J-Lens: A Failed Replication on GPT-2", href: "https://www.lesswrong.com/posts/tgn3pD2gLpZvepkWk/j-lens-a-failed-replication-on-gpt-2", by: "Nelith Bandularatne", year: 2026 },
  ],
  near: ["lens", "chain-lens", "logit-lens", "r-lens", "tuned-lens", "neuron-lens"],
  scene: () => import("./scene"),
} satisfies Topic;
