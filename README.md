# standardlogits.com

The source of [standardlogits.com](https://standardlogits.com), a visual guide to interpretability: how a language
model works inside, one picture at a time.

Every page is one interactive picture, with one line of text for each of its steps. Most of them look into the same model, Qwen3.5-2B,
while it reads the same sentence: "The owl sleeps by day and hunts at", which it finishes with "night". The numbers in
the pictures were measured on that model or come from a paper the page links to. Where a picture is only a sketch, its
card says so.

## Run it

Node 24 or newer.

```bash
npm ci
npm run dev          # http://localhost:5190
npm run check        # svelte-check
npm run build        # dist/, every page prerendered into it
npm run preview      # the built site, http://localhost:5191
```

A static site: Vite, Svelte 5 and TypeScript, prerendered to HTML at build time and hydrated in the browser, with no
server code. The pictures are drawn with WebGL 2 and no graphics library. The rest of the page is drawn in Logprob
([`stdlogits/logprob`](https://github.com/stdlogits/logprob)).

## Add or correct something

Tell us in [an issue](https://github.com/stdlogits/standardlogits.com/issues), by mail to hi@standardlogits.com, or on
the site's [Contribute](https://standardlogits.com/contribute) page. To make a page yourself, read
[CONTRIBUTING.md](CONTRIBUTING.md). A topic is one folder with its words and its picture, and nothing else has to change.

## The numbers

[docs/SOURCES.md](docs/SOURCES.md) lists what was measured and how. The measurements are in `docs/data-raw/`. The lights
in the sky of the home page are the model's 233,472 neurons, each as bright as it fired on the sentence
(`public/data/units.v1.bin`).

## Deploy

`scripts/deploy.sh` builds from a clean, pushed `main`, uploads `dist` to Cloudflare Pages with Wrangler, and checks the
live site with `scripts/verify-deployment.mjs`. It needs `CLOUDFLARE_ACCOUNT_ID` (in the environment or
`~/.config/cloudflare/standardlogits.env`); `--dry-run` stops before the upload.

Mail to any address at standardlogits.com without its own routing rule reaches both of us through an Email Worker
(`mail/worker.js`), which `npm run deploy:mail` deploys with the same account.

## Credits

By a9lim and treetown.

- The design is Logprob, whose Wix Madefor faces are under the SIL Open Font License. So is the face of the Chinese
  characters on the Daughter page (`src/assets/song-license.txt`).
- The photograph on the diffusion page is "Great gray owl in Canyon area", National Park Service / Eric Johnston, 2016,
  in the public domain. The other pictures there were made with OpenAI's
  [guided-diffusion](https://github.com/openai/guided-diffusion) model (MIT).
- The models measured are Qwen3.5-2B by the Qwen team and OLMoE-1B-7B by the Allen Institute for AI, both under
  Apache-2.0. The autoencoder is Qwen-Scope's.
- Labels, firings and circuits of neurons come from [Neuron Lens](https://neuron-lens.com).
- Pictures drawn from other people's published numbers name them on the page and link to the paper.

## License

[AGPL-3.0](LICENSE).
