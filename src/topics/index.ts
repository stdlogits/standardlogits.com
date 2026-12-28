// Every topic, in the order the guide goes through them.

import type { Topic } from "../lib/topic";

const found = import.meta.glob<{ default: Topic }>("./*/topic.ts", { eager: true });
const all = new Map(Object.values(found).map((m) => [m.default.slug, m.default]));

/** The way through the guide. A topic that is not named here comes last in its group. */
const ORDER = [
  "language-model", "token", "vector", "transformer", "residual-stream", "layer", "attention", "mlp", "logits", "weights", "mixture-of-experts", "diffusion-model", "chain-of-thought", "daughter",
  "atomistic-interpretability", "neuron", "circuit", "attribution-graph", "automatic-labels", "mixed-neurons", "superposition", "neuron-reflection",
  "attention-neurons", "ov-neuron", "k-and-q-neurons", "privileged-basis", "gated-attention", "linear-attention", "gated-deltanet", "induction-head", "bilinear-triply-gated-attention", "bilinear-gated-deltanet",
  "lens", "logit-lens", "tuned-lens", "j-lens", "chain-lens", "r-lens", "j-plus-plus-lens", "k-lens", "future-lens", "phrase-lenses", "coda-lens",
  "interpretability", "mechanistic-interpretability", "feature", "probe", "steering-vector", "activation-patching",
  "interpretability-for-safety", "chain-of-thought-monitoring", "activation-monitor", "evaluation-awareness", "adaptive-representation", "introspection",
  "open-source", "neuron-lens", "drowse",
];
const RANK = new Map(ORDER.map((s, i) => [s, i]));
export const topics: Topic[] = [...all.values()].sort((a, b) => (RANK.get(a.slug) ?? 999) - (RANK.get(b.slug) ?? 999));
export const topic = (slug: string): Topic | undefined => all.get(slug);
export const after = (slug: string): Topic | undefined => topics[topics.findIndex((t) => t.slug === slug) + 1];
export const before = (slug: string): Topic | undefined => topics[topics.findIndex((t) => t.slug === slug) - 1];
