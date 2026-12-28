import type { Topic } from "../../lib/topic";

export default {
  slug: "future-lens",
  title: "Future lens",
  group: "lenses",
  up: "lens",
  says: "The future lens patches a vector into a second run.",
  asks: ["futurelens", "future tokens", "what will the model say later", "does one vector hold several next words", "anticipating subsequent tokens", "patchscopes", "transplant a hidden state", "soft prompt", "read planning"],
  steps: [
    "Ten trained vectors replace the text of the second run.",
    "From there the model generates the following tokens.",
    "It predicts the token after the next one in 48% of cases.",
  ],
  symbols: [
    { tex: "\\tilde{h}_{18}(10) = \\part{vector}{h_{18}}", says: "the second run’s last vector after layer 18 is replaced" },
    { tex: "\\part{trained}{v_1 \\ldots v_{10}}", says: "trained so that the second run gives the later token the model’s probability" },
    { tex: "x_1 \\to x_2 \\to x_3", says: "each generated token is fed back in" },
    null,
  ],
  explore: [{ label: "Future Lens project", href: "https://future.baulab.info" }],
  sources: [
    { title: "Future Lens: Anticipating Subsequent Tokens from a Single Hidden State", href: "https://arxiv.org/abs/2311.04897", by: "Pal et al.", year: 2023 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "logit-lens", "tuned-lens", "phrase-lenses", "activation-patching"],
  scene: () => import("./scene"),
} satisfies Topic;
