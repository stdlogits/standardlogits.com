import type { Topic } from "../../lib/topic";

export default {
  slug: "automatic-labels",
  title: "Automatic labels",
  short: "Labels",
  group: "atomistic",
  up: "atomistic-interpretability",
  says: "Neuron descriptions written by a language model.",
  asks: ["autointerp", "auto-interp", "automated interpretability", "automatic interpretability", "neuron labels", "neuron explanations", "feature labels", "who names the neurons", "how do features get their names", "detection score", "simulation score", "can the labels be wrong", "what is this neuron for"],
  steps: [
    "The model reads the texts that activate the neuron most.",
    "Another model uses the label to pick the neuron’s text.",
    "This label says “plants” but the texts are about feet.",
  ],
  symbols: [
    { tex: "T = \\text{top}_5 \\, a(t)", says: "the five texts with the highest activation" },
    { tex: "\\text{label} = \\text{Claude}(T, W)", says: "the label is written from the texts T and the top tokens W of the neuron’s weights" },
    { tex: "p(s_{\\text{own}} > s_{\\text{other}}) = 0.88", says: "accuracy over 150 neurons. Tigges et al. report 95% for labels written by agents." },
    { tex: "\\text{corr}(a, a_{\\text{guess}}) = 0.16", says: "a stricter test on Qwen3-8B: predict every activation from the label" },
  ],
  explore: [{ label: "Neuron Lens", href: "https://neuron-lens.com/qwen3.5-2b/L16/n2249" }],
  sources: [
    { title: "Language Models Can Explain Neurons in Language Models", href: "https://openaipublic.blob.core.windows.net/neuron-explainer/paper/index.html", by: "Bills et al., OpenAI", year: 2023 },
    { title: "Rigorously Assessing Natural Language Explanations of Neurons", href: "https://arxiv.org/abs/2309.10312", by: "Huang et al.", year: 2023 },
    { title: "Automatically Interpreting Millions of Features in Large Language Models", href: "https://arxiv.org/abs/2410.13928", by: "Paulo et al.", year: 2024 },
    { title: "Neurons as an Interpretable Basis", href: "https://www.goodfire.com/research/neurons-as-an-interpretable-basis", by: "Tigges et al., Goodfire", year: 2026 },
    { title: "Describing units in words", href: "https://github.com/stdlogits/neuron-lens/blob/main/docs/findings/labels.md", by: "Neuron Lens", year: 2026 },
  ],
  near: ["neuron", "mixed-neurons", "neuron-lens", "feature"],
  scene: () => import("./scene"),
} satisfies Topic;
