import type { Topic } from "../../lib/topic";

export default {
  slug: "vector",
  title: "Vector",
  group: "model",
  up: "transformer",
  says: "A list of numbers. A model stores one for each token.",
  asks: ["vectors", "embedding", "word embedding", "word vector", "word2vec", "representation", "what is a vector", "what is an embedding", "king man woman queen", "analogy", "nearest neighbors", "nearest neighbours"],
  steps: [
    "Words with similar uses have similar embeddings.",
    "Press a word to see its nearest neighbors.",
    "Both pairs differ by roughly the same vector.",
  ],
  symbols: [
    { tex: "E_{\\text{owl}} \\in \\R^{2048}", says: "one row of the embedding matrix E. It has 248,320 rows." },
    { tex: "\\text{cos}(x, y) = \\hat{x} \\cdot \\hat{y}", says: "cosine similarity after subtracting the mean embedding" },
    null,
    { tex: "p - d + c \\approx k", says: "“puppy” minus “dog” plus “cat” is close to “kitten”" },
  ],
  sources: [
    { title: "A Neural Probabilistic Language Model", href: "https://www.jmlr.org/papers/v3/bengio03a.html", by: "Bengio et al.", year: 2003 },
    { title: "Linguistic Regularities in Continuous Space Word Representations", href: "https://aclanthology.org/N13-1090/", by: "Mikolov, Yih and Zweig", year: 2013 },
    { title: "Visualizing Data using t-SNE", href: "https://www.jmlr.org/papers/v9/vandermaaten08a.html", by: "van der Maaten and Hinton", year: 2008 },
  ],
  near: ["token", "feature", "residual-stream", "steering-vector"],
  scene: () => import("./scene"),
} satisfies Topic;
