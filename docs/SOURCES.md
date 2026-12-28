# Where the numbers come from

Everything a picture shows as a number was measured or is quoted from a paper or post that the topic links. The measurements
are in `docs/data-raw/`. A topic copies what it needs into its own `data.json`, rounded.

**The model** is Qwen3.5-2B (`Qwen/Qwen3.5-2B`, Apache-2.0), run in 32 bit: 24 layers, vectors of 2,048 numbers, 6,144 MLP
neurons a layer, 248,320 tokens, 2.27 billion weights (its image encoder and draft head included). Layers 3, 7, 11, 15, 19 and 23 have gated attention (8 heads of 256 channels);
the other 18 have Gated DeltaNet (16 heads of 128). That makes 147,456 MLP neurons, 49,152 OV neurons and 36,864 pairs of a K and a Q neuron: 233,472 lights.

**Sprout 1.1** (`stdlogits/sprout-1.1`, MIT) has a page of its own: the bTGA/bGDN model with 903,163,408 weights, trained on 18.7 billion tokens. 16 layers
of 6,656 MLP, 2,048 OV, 2,048 K and 2,048 Q neurons: 204,800. Layers 3, 7, 11 and 15 have bilinear triply gated attention (8 heads of 256), the other 12 bilinear
Gated DeltaNet (16 heads of 128). Our own loader agrees with the published code to 0.000025 in every logit. It gives “night” 95.9% after the sentence below.
The lights on its page are the same 233,472 as everywhere and stand for its layers from first to last.

**The sentence** of most pages is “The owl sleeps by day and hunts at”, 8 tokens, and the next word is “night” (97.0%).

| file | what it holds |
|---|---|
| `owl.json` | the sentence, its opposite (`hawk`: “The hawk sleeps by night and hunts by” → day, 96.5%) and `owlby` (“… and hunts by”). For each: `tokens`, `ids`, `next` (per word, 6 best next words with chances), `logits` (the 40 highest scores after the last word), `rest` (for temperature T: log-sum-exp of all other scores divided by T, so exact softmax is possible at any listed T), `lens.logit / J / R` [24 layers][8 words][5 best words with chance], `embed` [8][first 64 of 2,048 numbers, ×100], `stream` [24]{norm: length of the last word's vector after the layer; att, mlp: length of what each half added}, `push` [24][attention, MLP]: how far each adds toward “night” (its score against the mean of the 49 next best), `attn` {layer: [8 heads][8 words that look][8 words looked at]}. In `owl` also `head15_4`: layer 15, head 4 at “at”: `pattern`, and for its 256 channels `mixed` (what attention brings), `gate`, `act` (= mixed × gate); `from`: channel 206's share from each word; `neurons` (a few units' activation per word), `ov1230`, `mlp18` (`sample`: every 8th of layer 18's neurons at “at”, `top` 24), `active` [24][8]: how many of a layer's neurons pass 1 |
| `head4.json` | layer 15 head 4 at “at”: match `scores` with each word before softmax, the 8 channels where query and key agree most (`ch`), `q`, `k` |
| `gdn.json` | layer 17, head 12 (Gated DeltaNet): `key` [8 words][128 slots] each word writes with, `read` [8][128] what each word reads out of each slot, `beta` how strongly each word writes; `slot` 65 = K neuron and Q neuron 1601: `writers` (who wrote what is read at “and”, “hunts”, “at”: 98% “sleeps”), `cut` (next words with and without that read) |
| `patch.json` | activation patching between “The owl sleeps by day and hunts by” and “The hawk sleeps by night and hunts by”: `grid` [24 layers][8 words] = [chance of night, chance of day] in the owl run after that one vector was copied in from the hawk run |
| `ablation.txt`, `p3_rows.json` | the 400 units with the largest effect on “night” (`attr` = activation × gradient; layer, kind, n, pos = word, act). Switched off together: 5 → 78.6%, 10 → 81.5%, 20 → 42.6%, 40 → 6.6%, 80 → 0.7%. For each, a unit of the same layer, kind and word that fires about as hard instead: 97.8, 95.4, 97.6, 96.3, 98.7% |
| `controls.txt` | “The X sleeps by day and hunts at”: owl 97.0, hawk 97.2, teacher 98.4, rabbit 98.8, thing 98.2% night. “The owl sleeps by night and hunts at”: day 22, dawn 13, night 7%. Without “sleeps by day and”: owl 39, hawk 3.5, teacher 3.8% |
| `opposite-neuron.txt` | L15 ov1230 on 12 sentences with opposites and 12 without; what happens when it, its head or its layer is switched off |
| `probe.json` | “The city of X is in Y.”, true and false: `points` [120][x, y, true?, train or test, …] at `layer` 4, `by_layer` [24][accuracy on 40 unseen, …] |
| `monitor.json` | a true/false direction (layers 6 to 14; use 12) read at every word of three texts |
| `dirs.json` | three directions in the embeddings (animal, happy, past), learned on one set of words, tried on 14 or 15 others; 1 and −1 are the means of the two sets it was learned from |
| `steps.txt` | three sums asked for twice, once with only the number as the answer and once in short steps (chat form, thinking mode off, always the likeliest token). Trees and owls: 2 alone, 19 in steps, which is right. Feathers: 20 alone, 31 in steps, both wrong (22) |
| `analogies.json` | “puppy” − “dog” + “cat” and two more: the ten nearest of all 248,320 rows, by the raw vectors and by the ones the map uses. Leaving out the words that went in, with their other spellings, the nearest are “kitten”, “queen” and “Tokyo”; the cosine between the two steps is 0.45, 0.54 and 0.36 |
| `words.json` | 145 words: [word, group, x, y] on a flat map of their vectors, and for each its 5 nearest in the full 2,048 numbers |
| `asked.json` | `why`: the chat model asked afterwards why it chose the word; `tree`: what it writes after “night”, “dusk”, …; `induction`: three heads' weights on four repeated texts; `sae`: how well 50 features rebuild layer 11 (share of the variation explained per word) |
| `steer12.json`, `steering-prompts.txt` | an “owl” direction added at layer 12 with growing strength, and what the model writes |
| `story.json`, `story-steered.json` | the answer on the Drowse page, “Tell me a bedtime story in ten words.”: for each word the likeliest others with their chances and what follows from each, what the logit lens reads layer by layer, and the stories told while a direction is added at layer 12 |
| `lenses.json` | 16 other sentences through the logit lens, J-lens and R-lens at every layer (last word) |
| `lens/romeo.json`, `more.json` | “Romeo and Juliet was written by” and other sentences through the logit, tuned, J-, R-, K- and S-lens at every layer |
| `lens/tuned_log.json` | a tuned lens of our own for the 2B model: 1,500 steps on WikiText-103, the loss at each layer |
| `lens/k.json`, `seven.txt` | a K-lens of our own (96 passages), and neuron 3039 of layer 7 through the S- and R-lens |
| `lens/future-18.json` | a future lens of our own at layer 18: ten trained vectors, what the second run writes |
| `lens/chain2.json`, `plants.json`, `template3.json` | `chain2`: the chain lens page, on “photosynthesis”; the others: the phrase lenses, with the template lens over 12,700 words |
| `lens/jpp32.json` | the J++ lens for Qwen3.6-27B, read from its published file at layer 32 |
| `capitals.json`, `capitals-graph.json` | “Fact: the capital of the state containing Dallas is”: what the OV neurons of layer 20 head 4 hold at “is”, one switched off, another state's switched on; the first look at the graph |
| `attention/1.json`, `2.json`, `4.json` | the same sentence. `1`: that head's 128 OV neurons for each city, the Texas neuron (549) off (Austin 42.1 → 9.1%), its memory slots not read. `2`: 29 neurons for places put in its place, each at the value it has for its own city: for 15 a city of their state comes first, for 9 the capital. `4`: the 15 that are shown |
| `attention/3.json`, `5.json`, `6.json` | memory slot 1004 of layer 22 (K and Q neuron 1004) on times and prices: `key`, `read`, who wrote what is read, am and pm with and without the Q neuron |
| `attention/7.json`, `8.json` | the pronoun neurons of layer 21 (OV 72 she, 51 he, 15 they, 10 it) on 160 short texts (the right one is highest in 158), and the value of one given to another |
| `attention/layer15.json` | the attention page and the open layer: all 2,048 OV neurons of layer 15 at the eight words (`act` [8 words][2,048]), each head's weights (`att` [8 heads][8 that read][8 that are read]), `over1` how many are beyond ±1 at each word (11 at “at”), `top` the strongest at “at” with the share of each word in what they read |
| `attention/day.json` | seven of them with another word in the place of “day”, and the next word. Neuron 1208 fires on words that start with D (dusk 3.0, December 2.1, day 1.7) and is near 0 on night, morning and Tuesday. Neuron 1230 is near −1 wherever the sentence sets one thing against another |
| `neuron/four-poles.json` | neuron 831 of layer 16: its gate before SiLU (`g`), its input (`u`) and its activation (`a`) at “either”, “or”, “both” and “and”: medians over 67, 87, 79 and 394 uses in WikiText-103, eleven sentences of our own, the words that take each of the four combinations furthest, and the tokens its output raises (`pos`) and lowers (`neg`). Found by a search over all MLP neurons on 640 passages |
| `neurons/edges.json`, `direct.json` | the attribution graph: `nodes` (activation × gradient for “Austin”), `edges` (direct effects), all 60 off (Austin below 0.1%), five times 60 others off (15 to 51%) |
| `neurons/dallas.json` | the same sentence with Seattle and with Oakland, and which neurons change most |
| `neurons/dirs.json` | OV neurons 549, 536 and 623 at “is” for 21 cities |
| `adaptive/12.json`, `13.json` | the adaptive representation page: vectors for four cities at layer 20, one put in the place of another (`swap`), the six MLP neurons of each, four steps of training on one sentence (`train`), what the neurons write |
| `sprout/selectivity.json` | how selective the units of Sprout 1.1 are, layer by layer: the median excess kurtosis of each kind of neuron and the same after a random rotation inside its head in the same 48 texts of 256 tokens for Sprout and for Qwen3.5-2B, and in 160 texts for Sprout, measured the same way as in the model's README. Median over the layers, Sprout and Qwen, first the memory layers, then the attention layers: MLP 88 and 26, 111 and 30; OV 31 and 20, 17 and 12; Q 3.8 and 1.3, 3.6 and 0.2; K 4.2 and 1.1, 3.9 and 0.1. In the six attention layers of Qwen, whose keys and queries have no gate, a channel is hardly more selective than a random mixture. This compares Sprout with one other model; it is not a survey |
| `sprout/page.json` | the Sprout page. `neurons`: the four that can be picked, with their activation in our sentence and in how many of their 16 top texts (of 512,000 tokens of DCLM) the description holds. `reads`: the share of each word in what layers 8 to 11 read at “at”, mean over the heads (in the memory layers from the update rule written out). `mixes`: the router's shares in front of the attention of each layer at “at” (first the word, then the finished blocks, then the layer's own). `paired`: Sprout 1.0 trained with and without K and Q gates, from its README |
| `greedy.json` | the sentence written on, always taking the best word: 14 steps, 6 best each |
| `experts-by-word.json` | OLMoE-1B-7B (`allenai/OLMoE-1B-7B-0924`, 16 layers, 64 experts, 8 per word): for 5 texts `top` [layer][word][8 experts, share] and `next` |
| `experts.json` | the same model over 833 words of six kinds (`experts-text.json`): [layer, expert, words it took, kind it takes most, share of that kind's words, highest share among the other kinds, its commonest words] |
| `ends.json` | neurons with two ends on short texts, activation at every word |
| `top-words.json` | 298 labelled neurons and the words that make each fire hardest: [layer, n, sign, label, [word, activation]…] |
| `induction.json` | heads' weights on repeated texts |
| `reasoning.txt` | the chat model's sums, answer only and in steps |
| `tokenizer-check.json` | 36 strings with the real tokenizer's ids and pieces |
| `bpe_base.json`, `tokenizer-offsets.json` | the 256 first characters of the tokenizer and where its ids leave the order of its merges: what `public/data/bpe.v1.bin` is read with |
| `experts-text.json` | the texts behind `experts.json` |

`node tools/unit.mjs L18n5425` prints what Neuron Lens has on a unit (labels, how sure, texts where it fires, what drives it);
`node tools/unit.mjs find "birds"` searches; ids are `L18n…` (MLP), `L15ov…`, `L17qk…`, `L15Q4` (attention head), `L17V3` (Gated DeltaNet head); add a
model after it (`qwen3-8b`, `qwen3.5-9b`, …).
