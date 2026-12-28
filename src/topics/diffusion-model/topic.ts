import type { Topic } from "../../lib/topic";

export default {
  slug: "diffusion-model",
  title: "Diffusion model",
  short: "Diffusion",
  group: "model",
  up: "transformer",
  says: "An image model that generates by removing noise in steps.",
  asks: ["what is a diffusion model", "image generation", "how do ai pictures work", "text to image", "stable diffusion", "midjourney", "denoising", "noise", "ddpm", "video model", "image model"],
  steps: [
    "It is trained to predict the noise added to a picture.",
    "Generation starts from random noise.",
    "Each of 50 steps removes part of the noise.",
  ],
  symbols: [
    { tex: "x_t = \\sqrt{a_t} x_0 + \\sqrt{1 - a_t} e", says: "noise e is mixed into the picture. At larger t less of the picture is left." },
    { tex: "\\hat{x}_0 = (x_t - \\sqrt{1 - a_t} e_\\theta(x_t, t)) / \\sqrt{a_t}", says: "the picture estimated by subtracting the predicted noise" },
    null,
    null,
  ],
  explore: [{ label: "Goodfire", href: "https://www.goodfire.com/research/painting-with-concepts" }],
  sources: [
    { title: "Deep Unsupervised Learning using Nonequilibrium Thermodynamics", href: "https://arxiv.org/abs/1503.03585", by: "Sohl-Dickstein et al.", year: 2015 },
    { title: "Denoising Diffusion Probabilistic Models", href: "https://arxiv.org/abs/2006.11239", by: "Ho et al.", year: 2020 },
    { title: "Diffusion Models Beat GANs on Image Synthesis, the model on this page", href: "https://arxiv.org/abs/2105.05233", by: "Dhariwal and Nichol", year: 2021 },
    { title: "Large Language Diffusion Models", href: "https://arxiv.org/abs/2502.09992", by: "Nie et al.", year: 2025 },
    { title: "The photograph: a great gray owl, 2016", href: "https://commons.wikimedia.org/wiki/File:Great_gray_owl_in_Canyon_area_(32863134646).jpg", by: "Yellowstone National Park", year: 2016 },
    { title: "DiffusionGemma Technical Report", href: "https://arxiv.org/abs/2608.00146", by: "DiffusionGemma Team", year: 2026 },
  ],
  near: ["transformer", "neuron", "language-model"],
  scene: () => import("./scene"),
} satisfies Topic;
