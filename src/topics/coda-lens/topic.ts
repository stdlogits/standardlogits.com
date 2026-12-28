import type { Topic } from "../../lib/topic";

const POST = "https://www.goodfire.com/research/interpreting-inkling-2-mini";
export default {
  slug: "coda-lens",
  title: "Coda lens",
  group: "lenses",
  up: "lens",
  says: "The coda lens runs only the last layers of a looped model.",
  asks: ["looped model", "looped transformer", "recurrent depth", "Inkling 2 Mini", "Thinking Machines Inkling", "logit lens for looped models", "looped lens challenge", "universal transformer", "last block as a lens"],
  steps: [
    "This model runs its middle twelve layers three times.",
    "After any loop the coda lens skips to the last six layers.",
    "Its top 50 contain the model’s token in 99% of cases.",
  ],
  symbols: [
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{coda}{f_{19 \\ldots 24}}(\\part{vector}{h})))", says: "the last six layers applied to the vectors after an earlier layer" },
    { tex: "h_{18} = \\part{middle}{f_{7 \\ldots 18}}(\\part{middle}{f_{7 \\ldots 18}}(\\part{middle}{f_{7 \\ldots 18}}(h_6)))", says: "simplified: the middle layers applied three times" },
    { tex: "p = \\text{softmax}(W_U \\, \\text{norm}(\\part{coda}{f_{19 \\ldots 24}}(\\part{vector}{h})))", says: "the same after any loop" },
    null,
  ],
  explore: [{ label: "The Goodfire post", href: POST }],
  sources: [
    { title: "Interpreting Inkling 2 Mini", href: POST, by: "Lee et al.", year: 2026 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
  ],
  near: ["lens", "logit-lens", "tuned-lens", "layer"],
  scene: () => import("./scene"),
} satisfies Topic;
