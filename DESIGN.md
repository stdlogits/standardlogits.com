# Design

The site is drawn in Logprob, the design language of Standard Logits, which lives in
[`stdlogits/logprob`](https://github.com/stdlogits/logprob) as the package `@stdlogits/logprob` (pinned in
`package.json`). Its [`DESIGN.md`](https://github.com/stdlogits/logprob/blob/main/DESIGN.md) gives the principles,
tokens, type, motion and pieces. This page says what the site adds to it.

## One big picture

There is one stage behind every page. A page is an arrangement of cells, strings, words and lights on it, and going to
another page moves them there. Pressing a part goes into it: the part opens into what it is made of, and its name flies
up and becomes the next page's title. Going back is the same move the other way round. No page reloads, and no topic page
scrolls.

The home page is the one that scrolls, and it is one picture from its top to its foot: a run through the model. The sentence
stands at its head. Each word's line goes down through the 24 layers, three of which are open, and at the end the next word
comes out. From there one line goes on to a neuron that had a part in it, and the lights carry on from picture to picture
until they are our name. Every part shows what it is about by doing it, and its name is the way to its page. Nothing snaps,
nothing is pinned, and no part begins with an empty screen.

Wherever one came from another page of ours, a button at the top left goes back to it, to the same place. The arrow at the
foot goes a step back, and is only there when there is one.

A page has four things: its name, one line under it that changes with every step, the picture, and Next. "Explain" at the end
of the line opens a paragraph for whoever wants to read on, with the step in symbols under it. It opens beside the picture
where the window is wide and above it where the window is tall, and takes its place on a phone. The picture makes room by
itself. Once open it stays open from step to step and from page to page. Links and sources are behind "Sources".

## Topics

A topic belongs to one of seven categories (`GROUPS` in `src/lib/topic.ts`). There are three ways to it besides a picture that
shows it: the shelf of cards under the first screen of the home page, the page `/topics` with all of them as cards or as a plain
list, and the search. A card has the topic's own picture, drawn small (`npm run pictures`), its name, and the line that says what it
is. The name on a card flies up and becomes the title of its page.

What we work on comes first: atomistic interpretability, and in it the neurons of attention. **A neuron is the unit in which this
site shows what a model does.** Where an older method showed features of a sparse autoencoder, the page uses the model's own
neurons. Every page is held against the newest results, and its sources name them.

## Words

What is written says plainly what happens, in the order it happens. No hints, no riddles, no lesson at the end. A model is not a
person: it computes, writes and predicts; it does not know, want, notice or hide. As few commas as possible, and none in the line under a
name if a sentence can do without. No line leans on a contrast ("not this but that") or on three things in a row for its sound.

## The lights

The sky of the home page is Qwen3.5-2B: 233,472 lights, one for each MLP neuron, each OV neuron and each pair of a K and a Q
neuron, in three curtains. Further down the same lights stand as the model's 24 layers, the three kinds of neurons, a sea, the marks of our
tools and at the end our name. On a topic's page they stay as a faint aurora at the top. Only figures made of
these lights have a movement of their own.

The aurora opens in the ramp's colours, violet to cyan. Then they wander along the curtains in slow waves, and the ends drift as
far as orchid and sea green and back. This is the one place where a colour is not a layer: as soon as the lights stand in a
picture they have their layers' colours again, and those keep still.

A hand that moves through the aurora parts it. The light gives way to either side, the wider the faster the hand goes, gathers
at the rims and drifts closed again behind it. The neurons on its way are scattered and glow until they are back. The strip at
the top of a topic's page stays as it is, since people read there.

On the diffusion page the lights are the points of the pictures.

The glass is a lens over them: the lights under it spread and grow, and are drawn out at its rim. It is there wherever a
page is about looking inside. On the home page it opens where the aurora is pressed, and fades after a while.

## Colour

The colours are Logprob's, as on Neuron Lens and Drowse: white or near-black paper, cool greys, and one accent, the ramp from
violet to cyan. On white the ramp has a little more light in it than the package's (`src/engine/colour.ts`),
since it fills whole chips and circles here.

| colour | stands for |
|---|---|
| violet to cyan | the model, and how deep in it something sits, from the first layer to the last. A word that goes in is violet, the answer is cyan. On the diffusion page the same colours run from noise to picture. |
| slate (nearly white in the dark) | us: what somebody does to the model or holds up to it (a push, a cut, the line of a probe). A word or a feature put in by hand is as pale as the others, with an edge of slate. Slate never fills a large shape. |
| the ramp, pale | there, but off |
| light grey | a word or a place that is not in question |

Yellow is left to synthetic neurons, as on Neuron Lens. No page here draws one.

The page itself has no colour: its buttons are grey, and what leads on or is chosen is ink. Only links are violet. There is no
red for wrong and no green for right, and no colour that is only decoration. What goes against something is drawn otherwise,
not in another colour: a string that holds back is dashed, a shape that stands for less than zero, for false or for missing is
hollow.

## Shape

| shape | stands for |
|---|---|
| disc | an MLP neuron |
| square | an OV neuron, one channel of an attention head |
| ▲ | a K neuron |
| ▼ | a Q neuron. Where the two are fixed together, as in Gated DeltaNet, ▲ stands over ▼ in one diamond |
| rounded chip | a word |
| chip filled as far as the chance goes | a word that may come next |
| strip of cells | a vector |
| string | what goes from one thing to another, as wide as there is much of it all the way; a wide one is a stream of fine fibres |
| curtain of lights | a layer; its lights are its neurons |
| thin ring | what is chosen |
| glass | looking inside |

Shapes are flat and crisp, in one plain colour, with no glow, gradient or shadow. What is on is larger and full, what is off
is smaller and pale. Strings are part of the picture: they come out of one thing and end in another, those that arrive
together lie side by side without crossing, and where some become one it is as wide as they were together. A corner inside
another corner has a radius smaller by the distance between them.

What is pressed is a fill, never an outline. There is one button (`.btn` in `src/site.css`) of two heights: a faint grey, or ink where it leads on. On a
topic's page everything that can be set and the way on lie in one bar at the foot, a white sheet with a soft shadow, and Next
never moves. A field is a pane of clear glass. Only its rounded upper edge has colour: a soft sheen of the aurora of
that very moment, without its rays and without an outline, gone before the words begin (`src/engine/pane.ts`). The little
pictures in the glasses are made of the river's own colours at the place where they stand.

## Type

Three sizes a page: the topic's name, a size to read, and a size for labels. The words that a picture is about have a size of
their own, and what has no room at one size takes the next one down, never one in between. Names are 600, everything else
500. There are no legends.

## Words

A page's paragraphs (`tell.json`) keep to the rules above, 65 to 95 words each. They explain what the line and the picture take
for granted, and say nothing the page's sources or data don't.

As few as the picture can be read with: at most thirty at once, most pictures have fewer than fifteen. The line under the
name has at most sixty letters and says what the picture shows at that moment. In the picture stand only words the model
reads or writes, a name without which it couldn't be read, and one number. Plain words, subject first, no slogans. A thing has
one name on the whole site: neurons fire, features are on, words look back, a direction is pushed. Layers are counted from
0, as on Neuron Lens.

## Room

A word on a chip has as much room beside it as its letters are high. Things that belong together stand close, things that
don't are at least 16 px apart (10 on a phone), and nothing comes closer than that to the line above the picture or the
buttons under it.

## Motion

Things travel and land. The old picture leaves before the new one comes, and what both have in common moves from one to the
other. Every press starts from what is on the screen, can be repeated or taken back, and shows something worth seeing. At
rest there is at most one slow movement. With reduced motion everything stands where it would have come to rest.

## The name

A wordmark, set in Wix Madefor Display. No sign stands beside it.

In a browser's tab every page has its own icon, drawn in `scripts/site/glyphs.mjs`. The home page's is the aurora. The others
are a tile of the aurora's light with a sign cut out of it, so that the tab shows through: what the page's picture shows, in as
few shapes as still say it at 16 px, the same sign the page has in the glasses where it has one there. What is merely there is
cut out by less than half. The tile is lighter on a dark tab.

## The cards

A link to a page is shown with a photograph of that page's own picture (`public/cards/`, drawn by `npm run cards`), at the step that says
the most by itself, over the page's own line.
