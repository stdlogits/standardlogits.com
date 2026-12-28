import type { Topic } from "../../lib/topic";

const POST = "https://www.lesswrong.com/posts/Nr6fksEqqxNpdz6rk/the-chain-lens-interim";
export default {
  slug: "chain-lens",
  title: "Chain lens",
  group: "lenses",
  up: "lens",
  says: "The chain lens extends the J-\u2060lens to several tokens.",
  asks: ["multi-token lens", "multi token concepts", "MTP head", "multi-token prediction", "contrastive decoding", "vogel chain lens", "vgel", "lens that reads phrases"],
  steps: [
    "The J-\u2060lens reads the first token. Here it is “photos”.",
    "A multi-token prediction head then adds “ynthesis”.",
    "It passes 42% of WorkspaceBench and the J-\u2060lens 32%.",
  ],
  symbols: [
    { tex: "h' = \\part{way}{J_{20}} \\, \\part{vector}{h_{20}}", says: "the J-\u2060lens maps the residual stream after layer 20 to the last layer" },
    { tex: "x_1 = \\text{argmax}(W_U \\, \\text{norm}(h'))", says: "the top token of the J-\u2060lens" },
    { tex: "x_{i+1} = \\text{argmax} \\; \\part{head}{\\text{MTP}}(h' \\, , \\; x_i)", says: "each next token is predicted from the same vector and the previous token" },
    null,
  ],
  explore: [{ label: "The chain lens post", href: POST }],
  sources: [
    { title: "The Chain Lens [interim]", href: POST, by: "vgel and Raymond Douglas", year: 2026 },
    { title: "The Logit Lens Zoo", href: "https://www.lesswrong.com/posts/NMYkkR4zKSK2DfG8o/the-logit-lens-zoo", by: "mischief", year: 2026 },
    { title: "Better & Faster Large Language Models via Multi-token Prediction", href: "https://arxiv.org/abs/2404.19737", by: "Gloeckle et al.", year: 2024 },
  ],
  near: ["j-lens", "phrase-lenses", "lens", "future-lens", "token"],
  scene: () => import("./scene"),
} satisfies Topic;
