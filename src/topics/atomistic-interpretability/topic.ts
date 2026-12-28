import type { Topic } from "../../lib/topic";

export default {
  slug: "atomistic-interpretability",
  title: "Atomistic interpretability",
  short: "Atomistic",
  group: "atomistic",
  says: "Interpreting a model through its own neurons.",
  asks: ["atomistic", "atomic", "reading weights", "weights themselves", "neuron basis", "attention neurons", "what does standard logits work on", "neurons in attention", "kinds of neurons", "sparse autoencoder", "no second model", "parameter decomposition", "APD", "SPD"],
  steps: [
    "An MLP neuron adds a fixed vector times its activation.",
    "An OV neuron carries information from earlier tokens.",
    "K and Q neurons set which earlier token is read.",
    "No sparse autoencoder has to be trained to find them.",
    "Some facts are spread over hundreds of neurons.",
  ],
  symbols: [
    { tex: "147,456 + 49,152 + 36,864 + 36,864", says: "neurons in Qwen3.5-2B: MLP + OV + K + Q" },
    { tex: "x_{\\text{after}} = x + a \\, w", says: "w is the neuron’s output vector and a its activation" },
    { tex: "y = \\sum_n z_n \\, o_n", says: "OV neuron n writes its output vector o scaled by its activation z" },
    { tex: "k_n \\, q_n", says: "K neuron n and Q neuron n share memory slot n. Their activations are multiplied." },
    null,
    { tex: "\\sum_{i=1}^{200} a_i \\, w_i", says: "the outputs of 200 neurons sum to the right year" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b" }],
  sources: [
    { title: "Neural Networks Are Already Clean", href: "https://already-clean.goodfire.com/", by: "Cammarata, Goodfire", year: 2026 },
    { title: "Neurons as an Interpretable Basis", href: "https://www.goodfire.com/research/neurons-as-an-interpretable-basis", by: "Tigges et al., Goodfire", year: 2026 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
    { title: "Returning to the Neuron Basis for Interpretability, Part 1: Answering Three Objections", href: "https://alignment.anthropic.com/2026/neuron-basis-theory/", by: "Shone and Dunlap, Anthropic", year: 2026 },
    { title: "How Many Neurons Does a Model Use to Store Someone’s Birthday?", href: "https://transformer-circuits.pub/2026/birthyears/index.html", by: "Pearce and Batson, Anthropic", year: 2026 },
    { title: "Sanity Checks for Sparse Autoencoders: Do SAEs Beat Random Baselines?", href: "https://arxiv.org/abs/2602.14111", by: "Korznikov et al.", year: 2026 },
    { title: "Interpretability Team Priorities Update", href: "https://transformer-circuits.pub/2026/priorities-update/index.html", by: "Lindsey, Anthropic", year: 2026 },
  ],
  near: ["neuron", "attention-neurons", "circuit", "attribution-graph", "superposition", "privileged-basis"],
  scene: () => import("./scene"),
} satisfies Topic;
