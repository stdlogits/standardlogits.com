# How a topic is made

Read `DESIGN.md` first: it says how the site looks and what its colours and shapes stand for. This page says how to build one topic.
The finished ones to learn from are `src/topics/{attention,mlp,neuron,layer,transformer}` (attention and neuron are the cleanest) and, for
scale and finish, the hubs `mechanistic-interpretability`, `atomistic-interpretability` and `interpretability-for-safety`, and
`neuron-lens`, `drowse`, `daughter`.

A topic is a folder, `src/topics/<slug>/`:

- `topic.ts`: its words (type in `src/lib/topic.ts`)
- `scene.ts`: its picture (type `Scene` in `src/engine/play.ts`)
- `data.json`, if it needs numbers of its own, rounded to what the picture shows (keep it under 60 KB; anything larger is
  fetched in `load()` from `public/data/`)

`src/topics/index.ts` finds the folder; put the slug in its place in the order there. A topic needs no change to the engine, the pages or another
topic. If the engine lacks something, work around it in the scene and say so.

## The page

The site draws the page around your picture. From the top: the topic's name; one line under it, which changes with
every step; your picture's room; and at the foot, on the left what the picture can be set with, on the right
Back, the dots and Next. "Explain" at the end of the line opens a paragraph about it, with the step in symbols, and "Sources" the links and the
sources. Your picture's room gets narrower or lower while the paragraph is open, so draw for whatever room `s` has now. On a phone the same things stand one
under the other; on a phone on its side the name and the line stand in the bar, so that the picture keeps the height. A page never scrolls.

Your `draw(f, s)` gets a room of `s.w` × `s.h` px. `s.wide` says whether there is room to go sideways (`sideways(w, h)` in
`maths.ts`; use nothing else to decide it). When it is false, lay the picture out downward: the sentence becomes a column on the
left, or a row across the top. On a phone the room is lower on a step that has something to set.

| window | room | `s.word` | `s.text` | `s.big` | `s.small` |
|---|---|---|---|---|---|
| `x` 1920 × 1080 | 1613 × 721 | 50 | 50 | 33 | 21 |
| `d` 1440 × 900 | 1280 × 574 | 40 | 40 | 29 | 18 |
| `n` 1280 × 720 | 1216 × 426 | 38 | 38 | 23 | 16 |
| `u` 951 × 537 (a folding phone, open) | 887 × 273 | 27 | 27 | 20 | 16 |
| `t` 820 × 1180 | 756 × 854 | 41 | 41 | 24 | 17 |
| `p` 390 × 760 | 358 × 504 | 19 | 29 | 19 | 16 |
| `e` 375 × 553 | 343 × 324 | 18 | 27 | 18 | 15 |
| `s` 320 × 568 | 288 × 347 | 17 | 26 | 17 | 15 |
| `h` 844 × 390 (a phone on its side) | 780 × 266 | 24 | 24 | 17 | 16 |

**Give the picture room to breathe.** Its weight stands in the middle, and it is large, but white space is part of it: nothing is
added to fill a corner. Its own edges are the room's edges, so it keeps its distance from the line above and the buttons below by
itself; text at the very top of the room starts half a line lower. Work positions out from `s.w` and `s.h`; never write a fixed place.

## Words

A page has very little to read. **One line at a time, and as few words in the picture as it can be understood with.** Somebody who
opens it should feel calm.

- `title`: the plain name, in the singular.
- `says`: what it is. It is the line under the name on the first step.
- `steps`: the line for each step after the first, 2 to 5 of them. Every line is one short sentence, **60 characters at most** (about eight
  words), subject first, plain words, no comma if it can do without, curly quotes. It says what the picture is showing at that moment, so that someone who has never heard
  the word understands it. No slogans, no rhetorical questions, no em dashes, no "not X but Y", no "simply", "just", "powerful", "think of it as".
- `symbols`: the step in symbols, which stands under its paragraph (one entry per step, `null` where a step has none). `tex` is the small
  part of TeX in `src/lib/maths.ts`; `says` tells in words what the line computes. Correct and with the paper's own letters where they
  are well known. `\\part{id}{...}` ties a symbol to the part of the picture with that id. `\\quad` parts two formulas, which stand on two lines where it is narrow.
- `tell.json`, beside `topic.ts`: a list of paragraphs, one for `says` and one for each step, 65 to 95 words each. Each explains its line to
  someone who has read only the ones before it, and names every technical word it uses. Other topics are linked by themselves
  (`src/lib/mentions.ts`).
- `asks`: other names, abbreviations and whole questions that should find the topic.
- `explore`: where to look for oneself, called by the place's name ("Neuron Lens", "Drowse", "Our film"). The first stands on the page, the others under Sources.
- `sources`: the paper or post that introduced the idea first, then up to three more. Real titles, authors and years, checked at the
  source. arXiv links as `https://arxiv.org/abs/…`.
- `up`: the topic it is part of. `near`: up to five related slugs.

What may be written in the picture, and nothing else:

1. The words the model reads and writes. Of a long text only the few words that matter.
2. The name of a thing without which the picture can't be read, in one to three words, and the name of a part that opens a page.
3. One number, the one the line is about.

Not: what the line has said already, the model's or a paper's name, "a sketch", "layer 0 to 18", a percent under every word, units, headings over a part
of the picture. Whatever else is worth knowing goes on the card that comes up when a part is pointed at. **At most 30 words are to be
seen at once, and most pictures need fewer than 15.**

Numbers come from real measurements and say whose they are, on a card or under Sources. Most are Qwen3.5-2B's on the sentence (`docs/data-raw/`,
described in `docs/SOURCES.md`). Where nothing was measured, draw a sketch without numbers. **Never invent a number, a quote or a model's reply.**

## The look

Flat, crisp and calm, like the neurons on a well-made slide. **Shapes are one plain colour with sharp edges.** No glow, no shadow,
no gradient, no texture, no outline round everything. What makes a picture impressive is its scale, its order and its movement.

**The first step is one simple thing**, understood in a few seconds by somebody who came in through the search: few shapes, hardly a label,
nothing that the line doesn't mention. The others build on it.

**Few, large pieces.** Somebody should get the point from a screenshot without the page around it. If a detail doesn't help them see the
point, leave it out. No charts with axes, no legends, no footnotes. Little details are very subtle, or they are not there.

Everything is drawn by the kit, so that the same kind of thing looks the same on every page:

| thing | drawn as | with |
|---|---|---|
| a word | rounded chip | `chips`, `row`, `lineup` |
| a word with its chance of coming next | chip filled as far as the chance goes | `chance` |
| a vector | strip of cells | `strip`; on its way along a string: `train` |
| an MLP neuron | disc | `f.neuron(x, y, d, colour, a)` |
| an OV neuron (a channel of a head) | square | `f.channel(x, y, d, colour, a)` |
| a K neuron, a Q neuron | ▲ and ▼, never one shape for both; where they share a memory slot they stand over each other with a gap | `f.cell` with `tri: 1` and `tri: -1`, `tri()` in `attention-neurons/parts.ts`; `f.diamond` for a slot |
| attention | an arc between words, its width the share | `arc` with `lineup` |
| something added, a direction | a line with an open head of two strokes, as the site's chevrons | `arrow` |
| a tool or an idea that has no shape of its own | one of the site's icons | `icons.ts` |
| a gate | two leaves that open | `gate` |
| the whole model, small | its 24 layers as bars | `stack` |
| a block of the model | large pane, r = 16 | `f.under(() => f.box(…, C.wash))` |
| a layer | a curtain of lights hanging from a line, never a rectangle | `f.layer(x, y, w, h, c, { right, bow, veil })` |
| streams | strings side by side, each as wide as its share | `gather`, `thread` |
| what is chosen | thin ring in ink | `f.ring(x, y, d, C.ink, 0.9, 2)` |
| running text | lines of words | `para` (`even: true` for lines of the same length, so that no word stands alone on the last) |
| a way of looking at the model's own lights | a glass over them | `glass` |

- **Every colour stands for one thing, the same on every page: colour is the model, slate is us.** The values are Logprob's,
  as on Neuron Lens.

  | colour | stands for | with |
  |---|---|---|
  | violet to cyan | what the model has and does, by how deep in it that sits, first layer to last; the fuller, the more | `C.lit(depth, howMuch)`, `C.ramp(depth)` |
  | slate (nearly white in the dark) | whatever somebody does to the model from outside: a push, a cut, the line of a probe, a mirror; the edge of what is put in by hand; and the ring round what is chosen | `C.ink`; `held` or `look.hand` for a chip or a disc |
  | the ramp, pale | there, but off | `C.lit(depth, 0)` |
  | grey | a word that is not in question, a unit without a depth that is off | `C.wash2`, `C.rest` |

  An input word is violet and the answer is cyan. A thing without a layer has one depth, about 0.5, for the whole picture. On the diffusion page the
  ramp runs from noise to picture. Yellow is Neuron Lens's sign for a synthetic neuron. No page here draws one, so no page has it; a feature of a sparse autoencoder is not one and has the colour of its layer. Never use a colour as decoration or for "a second thing",
  and keep a thing's colour through all steps. No other colours: no red for wrong, no green for right.
- **What goes against is drawn otherwise, not in another colour.** A string that holds something back is faint and dashed (`f.string(…, { against: true })`
  in `C.ink3`), as in Neuron Lens. A shape that stands for less than zero, for false, wrong, missing or the other end is hollow: only its edge, in
  the colour it would have (`{ hollow: 2.5 }` on a cell, the last argument of `f.neuron`), its word in ink. In a strip of numbers only the size
  counts, not the sign.
- **Off is small and pale, on is larger and full.** `C.lit(depth, v)` goes from a breath of the depth's colour to the whole of it by itself.
- Strings are as wide as there is much going along them, all the way. Up to 4 px they are plain lines, wider ones are combed into fine fibres
  that move slowly along them; `silk: false` keeps a wide one plain (the slate lines, thresholds, arrows). They run into the things they join: end them inside
  the chip or disc, never short of it (cells are drawn over strings).
- **Nothing is drawn on top of a picture; it is part of it.** Strings that arrive at one place arrive side by side in the order they come from, so that none crosses
  another (`gather`). Where several become one, each runs on as itself in its own lane of the wide one, or they fade out over `past` px while the wide one
  fades in with `from`. A wide string's end is cut straight where it meets a chip (`cut`), and a label over strings has a soft haze behind it (`glass: true`).
- Nothing touches or overlaps by accident. Leave at least 16 px between things that don't belong together, 10 px on a phone. Radii: about half the text size for a chip,
  16 for a pane; what lies inside another shape has a radius smaller by the distance between them (concentric corners).
- Things of one kind stand on an exact grid or line. No jitter.

Icons (`src/engine/icons.ts`) are one family: one round stroke (`pen(r)`), each piece in the colour the river has at its place (`light(s, v)`),
the same colour faint for what is merely there, slate for what somebody does, open arrowheads. If you need one that isn't there, draw it in your scene in the same way.

**The model's lights** are the one thing that is more than a flat shape: 233,472 small lights, one for each neuron of the
model. `sky: "river"` (or `sky: (step) => name`) says how they stand while your picture is up; the arrangements are in
`src/engine/formations.ts`, and without `sky` they stay a faint aurora at the top. Use them only where the picture is about the
whole model. A figure of lights that a drawn picture goes along with (Daughter's petals, `opened`, round its neurons) moves
evenly in `WALK` seconds from one place to the next, and the scene moves what it draws in the same way. `glass(f, s, id, x, y, r, { on, clear })` bends the lights under it like a real lens and keeps its middle clear for what
stands there; it only makes sense over lights. Its `on` goes from 0 to 1, times `s.here` (how far the picture has come up).

**A picture has the page's own sizes of text and no others**: `s.word` for the words it is about (the sentence, an answer), `s.big` for the
name of a part and for a value, `s.small` for whatever else, and `s.text` where running text is the picture itself. What has no room takes the next size down:
`fitting([s.word, s.big, s.small], (size) => …fits…)`; never a size in between, and never a size worked out from the room. Two or three of them in
one picture are enough. A chip's word and the number on it have the same size. Names are 600, everything else 500; what is lit is 600. Use
`label(f, key, text, x, y, s, { strong, align, a, opens })`; `strong` for names, `opens: true` if pressing the part goes to another page (it gets an arrow).
Over lights or strings add `glass: true` (`f.word`), and `below: true` for the second line of a name. A name that is written another way where the room is narrow
cross-fades with a spring (`s.to`), each way with a key of its own; drawn inside the `f.of` of the thing it names, it goes along with it while a paragraph opens. `f.word(key, text, x, y, look)` places text by its capitals' middle, and by its left edge, middle or right edge with
`align` -1, 0, 1. Use `measure(text, size, weight)` to know how wide it is.

**Room round a word** is the same everywhere: a chip in a row has 0.62 of the text's size on both sides (`chips`, `row`, `lineup` and `rowPlan` see to it), a chip
in a line of text `SLOT`, a marked word in running text `MARK`, and the next word keeps clear of it. A name stands 0.6 to 0.9 of its size from the thing it names.

**Pictures made of lights** (the diffusion page). `film(url)` in `film.ts` loads a run of small grey pictures, and `s.film = { of, panes }` says where
they stand, which one is shown and how much noise lies over it, for the formations `four` and `two`.

**Chinese characters** are set with `song: true` in `f.word`. `src/assets/song.woff2` holds only the ones the site shows, so a new one needs a
new cut of the face.

## Motion

`draw` is called for every frame and draws everything from scratch out of `s`. It keeps no variables between frames. So every
movement can be turned round, interrupted or skipped, and starts from what is on the screen.

- `s.e(k)`: how far step k has come, 0 to 1 on a curve. `s.p(k)`: the same, even in time (for things you stagger or curve yourself).
  `s.e(0)` is always 1. `secs` in the scene says how long each step takes (about 1.1 s; up to 2 for a journey).
- `s.only(k)`: 1 while step k is the current one.
- `s.to("name", target, secs)`: a value that follows its target smoothly. For everything that depends on what is picked or pointed at.
- `s.at("part")`: 1 while a part is pointed at.
- `s.t`: seconds since the picture came up (use for the entrance only).
- `s.still`: less motion was asked for; `s.p`, `s.e` and `s.to` already jump. Anything driven by `s.t` has to be at its end.
- `live: true` only if something moves by itself all the time. At most one slow thing (a cycle no shorter than 5 s), never blinking.

What makes the pictures good:

- **One picture is held and changed.** A step moves, opens, lights or grows what is there. It doesn't replace the picture.
- **Things travel and land.** They come from where they belong (a value leaves the word it is read from). Nothing pops or fades in place, except text.
- Strings grow from the end they start at (`t1: smooth(progress)`).
- Several things go one after another: `smooth(clamp(p * 1.7 - 0.7 * i / n))`.
- The picture must also read well when it is stopped at any step and when it is gone through backwards.

**From page to page** the stage moves cells of the old picture to cells of the new one. Give the sentence's words the kit's own keys (`chips(…)` without
`key`), and give cells that stay the same thing an `id`. Draw what belongs to a part inside `f.of("partId", () => …)`: going into that part, its page is
made out of those cells. What both pictures have moves from one to the other; what only the old one has leaves before the new one's things come. A
number in a word's place, or a word in a number's, is not the same thing: give it another key.

## Answering

Every picture answers when it is pointed at, pressed or tapped, and at least one step has something to try.

- `f.part({ id, x, y, w, h, round, name, note, to | href | press, on })` makes an area answer. `note` is one or two short sentences on a card.
  `to` opens another topic, `href` a page on Neuron Lens and the like, `press` runs your own code (set `s.state.x`; it is redrawn).
  Every piece that stands for another topic is a part with `to`.
- Parts are at least 40 px either way on a phone, if there is room, and don't overlap (the later one lies on top).
- With a mouse, pointing shows the card and changes the picture a little (`s.at`). On a phone the first tap shows the card, which has the button, and the next
  tap beside it puts it away. Where the card would cover the part, the page moves the whole picture up just far enough: the scene needs to do nothing.
- `controls`: `slider`, `choice`, `text` or `button` under the picture, from step `from` on, and up to step `until` if it has nothing to do after that; the value is in `s.state[id]`. At most one or two.
- Every press answers in the same moment, can be repeated fast and undone, and starts from what is on the screen. It should show something
  worth seeing: a different real answer, another neuron, a stronger push. Not a decoration.
- `s.go(step)` turns to another step, `s.dial(id, value)` moves a control, so that a press in the picture and the control under it always agree.
- `drag: true` if the picture itself is dragged (`s.pointer` {x, y, on, down}); swiping then no longer turns the page.

## Behind it

One canvas stands behind every page, and one layer of DOM over it carries the words and the parts that can be pressed (`overlay.ts`), so text stays
text. For each frame `stage.svelte.ts` lets the scene draw into a `Frame`, a plain list of cells, strings and words, and `paint.ts` draws that in a few
calls. When the page changes, `morph.ts` pairs the cells of both frames by their keys, by the part that was pressed and by their place, or, where few shapes follow on many, by
how much they are alike in colour, size and place, and the stage
draws the mixture. Going into a part moves a camera toward it.

Between two topics these rules hold, so that a crossing reads as one movement:

- What stands in both pictures travels from its old place to its new one. Give such a cell the same `id` in both scenes.
- Otherwise only what is alike becomes something else: a curtain a curtain, and up to three of the most striking marks of each kind
  (a neuron's disc, square or triangle, and the lit chip of a word), by the shortest ways (`leads` in `morph.ts`).
- A word stays on its chip, and a chip whose word changes does not travel.
- Everything else gives way in place: the old picture comes a little closer and fades, the new one comes up from a little behind.
- What is made of several cells, one over another, fades as one thing through the color of the paper (`things` in `morph.ts`).
- Pieces of string that follow on one another fade as one line. Let their ends lie within 6 px of each other, or they break into dashes.
- Before a picture made only of lights the old one stays until the lights have come.
- On the home page the lights thin out around anything written while they pass between two pictures (`texts` in `stage.svelte.ts`, `hush` in `sky.ts`).

The lights are drawn by `sky.ts`: 233,472 points whose places for each formation are worked out once for the size of the window
(`formations.ts`) and mixed on the graphics card. `curtain.ts` and `drape.ts` hang the aurora and let it swing, `parting.ts` opens it where a hand goes through; `tint` in `curtain.ts` and `air` in `colour.ts`
let its colours wander, and `pane.ts` mirrors its light in the fields. Behind text the lights
thin out, above the picture's room and below it. The stage stops drawing when nothing moves and less motion was asked for.

### What a frame costs

`node tools/speed.mjs <address> [<another>]` measures a built site: how it loads on a slow phone, and what a frame costs at rest, in a
scroll, under a hand, and from step to step and page to page. With two addresses it compares two builds. Nearly all of a frame is the graphics
card's work, and most of that is the aurora's light. What keeps it small:

- The light is worked out at half as many rows as columns, because it is soft along its rays, and only for the rows that are in sight (`SkyState.sight`,
  `Sky.low`). It is poured over the page only as far down as it reaches.
- Without a glass in the picture the light is drawn by a program that knows of none (`fill` in `sky.ts`).
- A light that rests is worked out in one formation, and in two only on its way. One that would be too faint for a screen to show is left out.
- At rest thirty frames a second are drawn, whatever the screen can show. A scene with `live` gets all of them, so it says so only while something in it moves.
- A formation is a job of many steps (`Job` in `stage.svelte.ts`): one `put` for each light. The stage does it in pieces of a few milliseconds ahead
  of time (`Stage.ahead`), and all at once only where nobody waited. Its key names everything it depends on, so it is done once for each size of the window.
- The programs are compiled beside the page, and the first frame waits until they are ready (`ready` in `gl.ts`).
- Reading a size or a style after a write makes the browser work out the whole page's styles in the middle of a frame. `sideways` and `sizes` know the window's
  shape without asking.

If WebGL is missing or the browser takes it away, the page says so in the picture's room, and its words, sources and links go on working.

## The home page

`Home.svelte` is an ordinary page: names and lines stand in the flow, and each has an empty box beside it or under it
(`.show`). `lay()` measures those boxes in px of the page and gives the stage a list of pictures with their boxes, and of the
lights' formations with the two places of the scroll between which they go over into each other. Only pictures in sight are
drawn.

- `home/plan.ts` works out where everything on the way through the model is: the words, the eight lines, the layers' curtains, the
  open layers, the neurons of the circuit, and the line that goes on to the next picture. `home/way.ts` draws it, and the
  formation `down` puts the lights on it. Both read the same plan, so they can't come apart.
- The pictures after it (`kinds.ts`, `says.ts`, `tools.ts`) use the plans of the topics they belong to.
- The browser scrolls a page before a script knows of it. So the canvas, the words and the pressable parts lie on the page at
  the place they were drawn for (`Stage.ride`) and scroll with it natively. The aurora too lies on the top of the page and goes
  up with it: anything that is meant to stand still while the page scrolls is moved back a frame late, and on a phone that
  reads as a jump. The canvas is one and a half windows high, a fifth of one above the window (`OVER`, `ABOVE` in `sky.ts`,
  `--above` and `.stage` in `site.css`), or its edges would show when the page is thrown.
- A phone's address bar folds away while the page scrolls, and `innerHeight` changes with it. Everything on the home page is
  measured against `stage.tall`, the window with the bar folded away, so that nothing is laid out anew on the way.
- Pictures, their words and their pressable parts are made nine tenths of a window before they come into sight (`AHEAD`).
- A formation's name with a `~` before it lies on the page; its lights are worked out once and moved by a uniform (`slide`).
- When the page is left, the stage keeps what was seen (`Stage.hold`) until the next picture is there.
- Where there is less motion, the lights are in one formation or the next and never between two.

## Checking

The tools expect the dev server at `http://localhost:5200`: `npm run dev -- --port 5200`.

```
npx svelte-check --tsconfig ./tsconfig.json --threshold warning        # no errors, no warnings
node tools/audit.mjs <slug>                                            # text that is cut off, too small, wrapped or covered, at every size
node tools/speed.mjs http://127.0.0.1:8791 http://127.0.0.1:8792        # two builds compared: loading and frames
node tools/audit.mjs <slug> --open                                     # the same with the paragraph open (steps.mjs has --open too)
node tools/steps.mjs <slug> <folder>                                   # every step, on one sheet for each window size
node tools/steps.mjs <slug> <folder> d --film 2                   # the way to step 2, a picture every 110 ms (--film -1: the way back to step 1)
node tools/steps.mjs <slug> <folder> d --film 0 --from layer      # how the page grows out of another
node tools/steps.mjs <slug> <folder> d --press '[data-part="day"]' --at 1 --name x   # what a press does (a choice's options start at button:nth-child(2))
node tools/steps.mjs <slug> <folder> d,p --name x --do '[{"move":[700,420]},{"wait":500}]'   # with something pointed at or pressed
```

The sizes are explained at the top of `tools/steps.mjs`; look at all of them, also the small phones `s` (320 × 568) and `e` (375 × 553) and the phone on its side `h`. `tools/shot.mjs` does anything else. Put photographs and
scratch files outside the repository. **Look at every sheet yourself, at full size**, dark and light, and at the
film of every step, forward and back. Then ask, as someone who sees it for the first time:

1. Do I get the point from this one image? Would it make a good slide? Is the first step understood at a glance?
2. Is the most important thing the most noticeable?
3. Does the picture stand well in its room at every size, with its weight in the middle and air round everything? Is any part crowded?
4. Which words can go? Is any text small beside the shapes, cut off, covered, or wrapped for no reason? On a phone too?
5. Does a string stop short? Do two things nearly touch? Is a row uneven?
6. Does the movement travel and land, so that I can follow what became what?
7. Is every word and number true, and is this the simplest way to say it?
8. Does it look like the finished pages beside it?

Fix what you find and look again. Three rounds are normal; the first draft is never good enough.
