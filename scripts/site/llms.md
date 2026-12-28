# Standard Logits

> Standard Logits does interpretability research on the neurons of language models. Most of it is on neurons in attention. This site is a visual guide to the field.

Standard Logits (https://standardlogits.com) is @treetowntree (treetown, https://logits.ml), @_a9lim (a9lim, https://a9l.im) and @_lyraaaa_ (lyra, https://lyraaaa.dev). Each page of the guide is one interactive picture with one line of text for each step. The lines are given below in the order the picture goes through them. Most pages look into one open model, Qwen3.5-2B, while it reads one sentence: "The owl sleeps by day and hunts at", which it finishes with " night".

## The guide

Every topic by category: https://standardlogits.com/topics

<!--topics-->

## Our model and tools

- [Sprout 1.1](https://huggingface.co/stdlogits/sprout-1.1): our language model, trained from scratch to be the most interpretable. Every MLP, OV, K and Q channel in its 16 layers is a gated neuron (204,800 at 903 million parameters). Three sizes, MIT licence. How it works: https://standardlogits.com/sprout
- [Neuron Lens](https://neuron-lens.com): the MLP neurons and attention neurons of 46 open models with their top texts and the tokens they promote. Its own llms.txt: https://neuron-lens.com/llms.txt
- [Drowse](https://drowse.ai): steer an open model and monitor its traits during generation, in the browser or on your own GPU.

## Code and data

- [GitHub: stdlogits](https://github.com/stdlogits): this site, Sprout's code (core), Neuron Lens, Drowse, Neuron Reflection, our experiments and Logprob, the design system they share
- [Hugging Face: stdlogits](https://huggingface.co/stdlogits): the weights of Sprout, the data behind Neuron Lens, and the lenses

## Write to us

Suggest or correct a topic at https://standardlogits.com/contribute, in an issue at https://github.com/stdlogits/standardlogits.com/issues, or by mail to hi@standardlogits.com.
