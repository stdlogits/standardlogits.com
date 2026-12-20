# Design

The site is drawn in Logprob, the design language of Standard Logits, which lives in
[`stdlogits/logprob`](https://github.com/stdlogits/logprob) as the package `@stdlogits/logprob` (pinned in
`package.json`). Its [`DESIGN.md`](https://github.com/stdlogits/logprob/blob/main/DESIGN.md) is the
design: principles, tokens, type, motion and pieces. The copy at the pinned version is
`node_modules/@stdlogits/logprob/DESIGN.md`. A change to Logprob lands there first and reaches this site
as a pin bump.

What the site draws for itself, in Logprob:

- **The hero** (`src/Hero.svelte`). The title is the name with its slot: the token the list below is
  about, marked as a unit's firing is (the tint at 22%, grown by its own shadow), ·Log with "its"
  after it to begin with. The lead under it finishes its sentence ("studies what happens inside
  language models."), whichever token the slot holds. The list is Qwen3-8B-Base's likeliest next tokens after "Standard", then
  ·Log far down: Logprob's tokens, flat bars in the tint as wide as each probability against the
  likeliest, and the number in `meta`. Pointing at a row puts its token in the slot (letters morph,
  `MorphText`); choosing one keeps it there, with the wash thumb gliding to its row. The slot's tip
  says what the model gave it and names the model. No sentence explains it. The intro shows it instead:
  once the page has settled, the slot runs down the list as the model ranks it, the top five one by
  one (held 420 ms, shortening by 50), then a sample of the tokens between ever faster (120 ms down to
  24), the thumb on the skipped line while it reads each one's rank, and lands on ·Log, about four and
  a half seconds in. A sampled word too wide for one line is passed over, so the run never jumps the
  page. Pointing at or choosing a row stops it; reduced motion skips it.
- **The work** (`src/Work.svelte`). Each product shown by what it shows: Neuron Lens by one unit, L8
  mlp344 in Qwen3-8B, tinted at layer 8's place on the depth ramp, as on neuron-lens.com's card; Drowse
  by what it does. Each carries its own mark, as its favicon draws it: Neuron Lens's lens and
  Drowse's closed eye, each in the paper's colour on the ramp tile.
- **The people** (`src/People.svelte`). A handle linked to its X account, a role, a site. Profile
  pictures go in each entry's `picture`: treetown's and a9lim's own, and for Claude the Claude mark
  in white on its orange (`src/assets/claude.svg`, from Simple Icons). Without one a `wash2` disc
  holds the name's first letter. Claude is listed as a contributor.
- **The mark** (`public/favicon.svg`): the logit curve cut from the depth ramp, logit(p) for p from
  1% to 99% stroked in the paper's colour on the ramp tile, a sibling of Neuron Lens's lens and
  Drowse's eye. Logprob's DESIGN.md describes it, with the tile every mark shares, under "The marks and
  the cards".
- **The card** (`public/card.webp`, by `scripts/site/render.mjs`): a painting with the name set over it, as
  Logprob draws a card, saved as WebP at quality 92 (a painting weighs a tenth of its PNG that way). `scripts/site/paint/river.py` paints the logit curve, the mark's figure, as a river at
  dusk seen from above, with what the model expected after "Standard" floating down it as lanterns in rank
  order (the river's length the whole vocabulary on a log scale, each lantern as bright as its token was
  likely); `scripts/site/card.html` sets the name with ·Log marked and reads out the likeliest token and
  ·Log at their lanterns. No mark tile, no sentences.
- **The header and footer** (`src/App.svelte`): the name, Work, People and the theme button above;
  GitHub, Hugging Face and the two products as text links below. Logprob has no brand icons, so links
  to other services stay words.
