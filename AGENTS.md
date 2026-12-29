# AGENTS.md

## What this is

The source of [standardlogits.com](https://standardlogits.com), a visual guide to interpretability by Standard Logits.
Each topic is one interactive picture that goes through three to five steps, with one line of text for each. A static site (Vite 8, Svelte 5 runes, TypeScript; no
SvelteKit, no server code), prerendered to HTML at build time and hydrated in the browser. The pictures are drawn with
WebGL 2, without a graphics library.

How things look is in [DESIGN.md](DESIGN.md), and how a topic is made in [docs/ENGINE.md](docs/ENGINE.md).

## Layout

- `src/topics/<slug>/`: a topic. `topic.ts` holds its words, `tell.json` the paragraph behind each line, `scene.ts` its picture,
  `data.json` its numbers if it has any.
  `src/topics/index.ts` finds the folders and holds their order, which is the way Next goes.
- `src/engine/`: the one stage behind all pages. `stage.svelte.ts` (the frame loop, going from picture to picture, pointing and
  pressing), `play.ts` (what a scene gets), `frame.ts` (what it draws into), `kit.ts` (shapes that several topics share),
  `paint.ts` (draws cells and strings), `overlay.ts` (words and pressable parts, as DOM), `morph.ts` (how one picture becomes
  the next), `sky.ts`, `curtain.ts`, `drape.ts`, `parting.ts` and `formations.ts` (the lights), `film.ts` (pictures made of lights), `pane.ts` (the
  glass of the fields), `icons.ts`,
  `colour.ts`, `maths.ts`, `measure.ts`.
- `src/pages/`: `Home.svelte` and `home/` (the home page, one long picture: docs/ENGINE.md), `Topic.svelte` (title, line, picture, steps), `Contribute.svelte` and `End.svelte`.
  `index.ts` fetches a page's code: the opened page's with its HTML, the others' when the browser is idle.
- `src/ui/`: the search, the card of a pressed part, the controls, the equations, and the sources.
- `src/lib/`: the router, the search's ranking, the TeX subset, widths of titles, the theme, and `ahead.ts`, which fetches what a link leads to
  as soon as it is pointed at.
- `src/App.svelte`: the shell. `src/main.ts` hydrates a prerendered page, or mounts on the dev server's empty shell.
  `src/server.ts`: the server build's entry, which the prerender uses. `src/site.css`: type sizes and the page's grid.
- `src/data/`, `public/data/`: numbers that more than one picture uses, and the larger files that are fetched (their names carry
  a version, because they are cached for a year: a changed file needs a new name).
- `docs/`: how a topic is made (`ENGINE.md`), where the numbers come from (`SOURCES.md`, `data-raw/`).
- `tools/`: photographs and checks of the pictures. `scripts/site/`: the prerender, the share pictures, the icons.
  `scripts/data/`: how the data of two topics was made. `scripts/deploy.sh`, `scripts/verify-deployment.mjs`: deploy and the live
  check. `mail/`, `scripts/deploy-mail.sh`: the mail's Worker (below).

## Rules that are easy to break

- The design is Logprob, pinned in `package.json` to a tag of [`stdlogits/logprob`](https://github.com/stdlogits/logprob). A
  change to it lands there first and reaches the site as a pin bump; a piece copied into the site to change it would split
  the site from every other Standard Logits surface.
- Every colour stands for one thing (DESIGN.md): the ramp is the model, slate is what we do to it. No yellow: that is
  for synthetic neurons. No hex value in a scene. The page takes its tones from the package; `src/engine/colour.ts` repeats them for
  the pictures, and has to agree.
- A page that takes another's place gets a line in `public/_redirects`. A new topic needs a sign (`scripts/site/glyphs.mjs`, `npm run icons`) and
  a small picture for its card (`npm run pictures <topic>` after a build, which writes it as AVIF and as WebP for browsers without AVIF).
- Text comes in the page's sizes only (`s.big`, `s.small`, `s.word`, `s.text`), and a page's words are few (docs/ENGINE.md).
- Nothing may ask the browser for a size or a style in a frame after something has been written in it (docs/ENGINE.md, What a frame costs).
- A scene keeps no variables between frames. It draws everything from `s`, so every step can be turned round at any moment.
- Every number, quote and model's reply on the site is a real one, with its source in docs/SOURCES.md or under Sources. A sketch
  is called one on its card.
- No topic page scrolls, and nothing scrolls sideways down to 320 px.
- The prerendered markup and the browser's first render have to agree, so nothing rendered may depend on the time or the
  browser. The theme, the canvas and everything measured start in `onMount`.
- `100svh` and `100dvh` differ on an iPhone (537 and 620 px on an open Duo), and its keyboard moves the page: the search takes
  its height from `visualViewport`, and `router.stood` keeps the page's place from before it opened.
- Phones: the search opens on click or focus, not on pointerdown; frost goes on `::before`; taps are counted by `pointerup`.
- Pinching stays possible, one finger's swipe turns the page (`Topic.svelte`, `fingers`).

The dev server serves Logprob as source rather than pre-bundling it (`optimizeDeps.exclude`), because vite-plugin-svelte's
pre-bundling hands its `.svelte.ts` modules to Svelte with their types still in; the server build compiles it too
(`ssr.noExternal`) rather than leaving `.svelte` files to Node.

## The build

`npm run build` builds the client into `dist`, builds `src/server.ts` for Node into `.ssr`, and `scripts/site/prerender.mjs`
renders every page into a file of its own (`dist/mlp.html` is served at `/mlp`), the missing page into `dist/404.html`, and
writes `sitemap.xml` and `llms.txt` (its introduction is `scripts/site/llms.md`). It puts each page's description, link preview,
structured data and preloads into its head. The organisation is `https://standardlogits.com/#organization`, treetown is
`https://standardlogits.com/#treetown`, and a9lim is `https://a9l.im/#person`, as on neuron-lens.com. The missing page is marked
`noindex`. `robots.txt` welcomes every crawler.

The share picture shows a topic's name, definition and first picture, so a change to one of them needs `npm run build && npm run cards
<slug>`; the new picture in `public/cards/` is committed, and the next build puts it into the page's head.

## Testing

CI (`.github/workflows/ci.yml`) runs `npm ci`, `check` and `build` on every push to `main` and every pull request to it. It
never deploys.

With `npm run dev -- --port 5200` running:

```bash
node tools/audit.mjs all               # text that is cut off, covered, wrapped or too small, at every window size
node tools/audit.mjs all --open        # the same with the explanations open
node tools/steps.mjs <slug> <folder>   # every step of a topic on one sheet for each window size
node tools/jumps.mjs all               # every step forward and back, frame by frame: what appears, vanishes or jumps at once
```

`scripts/verify-deployment.mjs` checks a served site against `public/_headers` and the build: every page, the missing page,
every file the site serves about itself, and in Chromium that a page hydrates under the CSP. It can run against Wrangler's local
Pages server, which applies `_headers` and `404.html` as Pages does (and reads `_headers` only when it starts):

```bash
npm run build
./node_modules/.bin/wrangler pages dev dist --port 8788
node scripts/verify-deployment.mjs http://127.0.0.1:8788 --build dist
```

## Deploy

`scripts/deploy.sh` (`npm run deploy`) deploys to the Cloudflare Pages project `standardlogits` in
a9's own Cloudflare account, production branch `main`, then verifies `https://standardlogits.com`. The
Cloudflare user logged in on this machine also reaches the account that hosts drowse.ai, so the script
pins every Wrangler call to `CLOUDFLARE_ACCOUNT_ID`, which it requires (from the environment or
`~/.config/cloudflare/standardlogits.env`, outside the repo). A Wrangler command for this
site without that account ID can land in drowse.ai's account instead. The Pages project and the custom domain must exist in
that account first. Rocket Loader is off, since it adds inline scripts the CSP blocks. The
zone's HSTS setting (a9's) replaces the header with `max-age=31536000; includeSubDomains; preload`,
which `_headers` repeats (a year is the least the preload list accepts).

`https://staging.standardlogits.com` shows the project's branch `staging` (a proxied CNAME to
`staging.standardlogits.pages.dev`), which never touches the live site. To put a build there, committed or not:

```bash
npm run build
CLOUDFLARE_ACCOUNT_ID=<a9's account> ./node_modules/.bin/wrangler pages deploy dist --project-name standardlogits --branch staging --commit-dirty=true
node scripts/verify-deployment.mjs https://staging.standardlogits.com --build dist
```

`_headers` keeps staging out of search engines. The zone's email obfuscation is on: the `email_off` marks in `index.html` keep it
away from the pages.

## Mail

The domain's mail goes through Cloudflare Email Routing in the same account. A named address forwards
to one of us (`a9lim@` to mx@a9l.im, `luna@` to hi@logits.ml); every other address meets the
catch-all, which hands the message to the Email Worker `standardlogits-mail` (`mail/worker.js`), since
a routing rule forwards to only one address and holds only one action. The Worker forwards it to
both. Both destinations must stay verified in the account, or forwarding to them fails.
`npm run deploy:mail` deploys the Worker, pinned to the account as the site's deploy is; it has no
workers.dev or preview URL. The rules live in the account, not here. `wrangler email routing rules
update` refuses a Worker on the catch-all, but the API takes it (PUT
`/zones/{zone}/email/routing/rules/catch_all`, action `{"type": "worker", "value":
["standardlogits-mail"]}`).
