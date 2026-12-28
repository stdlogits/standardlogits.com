import type { Topic } from "../../lib/topic";

export default {
  slug: "adaptive-representation",
  title: "Adaptive representation model",
  short: "Adaptive representations",
  group: "safety",
  up: "interpretability-for-safety",
  says: "Theia Vogel’s proposal for how training changes a model.",
  asks: ["ARM", "adaptive representations", "representation", "representations", "persona", "persona vector", "persona selection model", "PSM", "vgel", "Theia Vogel", "voooooogel", "emergent misalignment", "weird generalization", "inoculation prompting", "preventative steering", "why does fine-tuning on insecure code make a model misaligned", "generalization", "character training", "persona vectors", "persona drift", "assistant axis", "role play", "personality of a model", "what does fine-tuning change", "out-of-context reasoning"],
  steps: [
    "A representation is a vector that affects the next token.",
    "Neurons read one representation and write another.",
    "Training on “Eiffel” strengthens Paris and weakens Rome.",
    "One added vector cut misaligned answers from 41% to 6%.",
    "A persona is one kind of representation among many.",
  ],
  symbols: [
    { tex: "x = \\sum_i r_i", says: "x: the residual stream. r: its representations. Theia Vogel marks this proposal as work in progress." },
    { tex: "x - \\part{rep}{r_{\\text{Rome}}}", says: "r: mean over 8 sentences about Rome minus the mean for 12 cities" },
    { tex: "x + \\sum_n \\part{neurons}{a_n} \\, \\part{written}{w_n}", says: "neuron n writes its output vector w scaled by its activation a" },
    { tex: "\\Delta r \\sim \\frac{\\partial \\, \\text{log} \\, p(\\text{Eiffel})}{\\partial r}", says: "representations that made the training text likelier grow and the others shrink" },
    { tex: "x + \\part{added}{v}", says: "v is added after layer 32 in training and removed at test time. Vogel notes that this does not really work outside toy experiments." },
    null,
  ],
  sources: [
    { title: "The adaptive representation model", href: "https://vgel.me/notebook/adaptive-representation-model/", by: "Vogel", year: 2026 },
    { title: "Why does the PSM need personas?", href: "https://vgel.me/notebook/why-does-the-psm-need-personas/", by: "Vogel", year: 2026 },
    { title: "The persona selection model: Why AI assistants might behave like humans", href: "https://alignment.anthropic.com/2026/psm/", by: "Marks, Lindsey and Olah, Anthropic", year: 2026 },
    { title: "Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs", href: "https://arxiv.org/abs/2502.17424", by: "Betley et al.", year: 2025 },
    { title: "Persona Vectors: Monitoring and Controlling Character Traits in Language Models", href: "https://arxiv.org/abs/2507.21509", by: "Chen et al.", year: 2025 },
    { title: "Weird Generalization and Inductive Backdoors: New Ways to Corrupt LLMs", href: "https://arxiv.org/abs/2512.09742", by: "Betley et al.", year: 2025 },
    { title: "Connecting the Dots: LLMs can Infer and Verbalize Latent Structure from Disparate Training Data", href: "https://arxiv.org/abs/2406.14546", by: "Treutlein et al.", year: 2024 },
  ],
  near: ["residual-stream", "steering-vector", "neuron", "activation-patching", "interpretability-for-safety"],
  scene: () => import("./scene"),
} satisfies Topic;
