import type { Topic } from "../../lib/topic";

export default {
  slug: "privileged-basis",
  title: "Why a gate makes neurons",
  short: "Privileged basis",
  group: "attention",
  up: "attention-neurons",
  says: "Gates make single attention channels interpretable.",
  asks: ["privileged basis", "no privileged basis", "rotation of the value space", "why are attention neurons interpretable", "basis aligned", "what makes a channel a neuron", "rotational symmetry", "elementwise nonlinearity"],
  steps: [
    "Rotating ungated channels leaves the output unchanged.",
    "With gates the same rotation changes the output.",
    "Each of these gated channels fires on its own words.",
  ],
  symbols: [
    { tex: "y = O \\, \\part{lanes}{v}", says: "v holds one value per channel and O maps them to the output" },
    { tex: "O R^{T} R v = O v", says: "the rotation R cancels with its inverse" },
    { tex: "y = O R^{T} (\\part{gates}{g} \\odot R v)", says: "the gates g sit between R and its inverse so they no longer cancel" },
    { tex: "y = \\sum_i g_i \\, v_i \\, o_i", says: "each channel has a gate g and a value v and an output vector o" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L15/Q4" }],
  sources: [
    { title: "A Mathematical Framework for Transformer Circuits", href: "https://transformer-circuits.pub/2021/framework/index.html", by: "Elhage et al., Anthropic", year: 2021 },
    { title: "Privileged Bases in the Transformer Residual Stream", href: "https://transformer-circuits.pub/2023/privileged-basis/index.html", by: "Elhage, Lasenby and Olah, Anthropic", year: 2023 },
    { title: "Neuron-Based Attention Might Just Work", href: "https://www.goodfire.com/research/neuron-based-attention-might-just-work", by: "Cammarata et al., Goodfire", year: 2026 },
  ],
  near: ["gated-attention", "ov-neuron", "k-and-q-neurons", "neuron", "superposition"],
  scene: () => import("./scene"),
} satisfies Topic;
