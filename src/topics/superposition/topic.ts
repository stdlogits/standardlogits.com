import type { Topic } from "../../lib/topic";

export default {
  slug: "superposition",
  title: "Superposition",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "Representing more features than there are dimensions.",
  asks: ["superposition hypothesis", "polysemanticity", "polysemantic neurons", "toy models of superposition", "toy model", "interference", "more features than dimensions", "why do neurons have several meanings", "sparsity", "almost orthogonal", "already clean", "recursive generalization", "how many neurons store a fact"],
  steps: [
    "In a toy model each feature also activates its neighbors.",
    "Sparser features allow more of them to be stored.",
    "With fewer neurons ten curve detectors merged into one.",
    "Most birth years use dozens or hundreds of neurons.",
    "One count finds 49% monosemantic sides. Another finds 90%.",
  ],
  symbols: [
    { tex: "h = W x", says: "five features x compressed into two dimensions h" },
    { tex: "\\hat{x}_j = \\text{ReLU}(W_j \\cdot W_i + b_j)", says: "readout of feature j when only feature i is on. It is positive if their vectors overlap." },
    { tex: "L = \\sum_i I_i \\, (x_i - \\hat{x}_i)^2", says: "reconstruction loss weighted by feature importance I" },
    { tex: "480 \\to 10", says: "neurons in layer 3b of the image model InceptionV1" },
    { tex: "\\sum_{i=1}^{200} a_i \\, w_i", says: "the outputs of 200 neurons sum to the right year" },
    null,
  ],
  sources: [
    { title: "Toy Models of Superposition", href: "https://transformer-circuits.pub/2022/toy_model/index.html", by: "Elhage et al., Anthropic", year: 2022 },
    { title: "Neural Networks Are Already Clean", href: "https://already-clean.goodfire.com/", by: "Cammarata, Goodfire", year: 2026 },
    { title: "Some Initial Thoughts on Nick Cammarata’s “Neural Networks Are Already Clean”", href: "https://livgorton.com/already-clean-thoughts/", by: "Gorton", year: 2026 },
    { title: "How Many Neurons Does a Model Use to Store Someone’s Birthday?", href: "https://transformer-circuits.pub/2026/birthyears/index.html", by: "Pearce and Batson, Anthropic", year: 2026 },
    { title: "Returning to the Neuron Basis for Interpretability, Part 1: Answering Three Objections", href: "https://alignment.anthropic.com/2026/neuron-basis-theory/", by: "Shone and Dunlap, Anthropic", year: 2026 },
    { title: "LLMs Are Not Already Clean, Part 2", href: "https://inneratom.ai/posts/llms-are-not-already-clean-part-2/", by: "InnerAtom", year: 2026 },
  ],
  near: ["mixed-neurons", "neuron", "feature", "privileged-basis"],
  scene: () => import("./scene"),
} satisfies Topic;
