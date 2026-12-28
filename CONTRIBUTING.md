# Contributing

The easiest way to help is to tell us what is missing, wrong or hard to understand: in
[an issue](https://github.com/stdlogits/standardlogits.com/issues), by mail to hi@standardlogits.com, or on the site's
[Contribute](https://standardlogits.com/contribute) page. A question you couldn't find an answer to is enough.

## Correct a page

The words of a topic are in `src/topics/<slug>/topic.ts`, and what its parts say when they are pressed is in
`src/topics/<slug>/scene.ts`. If you change a number, say in the pull request where it comes from.

## Add a topic

1. Open an issue first and say in one line what the page explains and what its picture shows.
2. Read [DESIGN.md](DESIGN.md) for how the site looks and [docs/ENGINE.md](docs/ENGINE.md) for how a page is made.
3. Make a folder `src/topics/<slug>/` with `topic.ts` (the words) and `scene.ts` (the picture), and put the slug in its
   place in `src/topics/index.ts`. The page, the search, the sitemap and the way to it from the topics around it follow
   from that.
4. Draw the page's icon in `scripts/site/glyphs.mjs` and run `npm run icons`. A build stops at a page without one.
5. Run the checks:

```bash
npm run check
npm run dev -- --port 5200
node tools/audit.mjs <slug>            # text that is cut off, covered, too much or of a wrong size, at every window size
node tools/steps.mjs <slug> <folder>   # photographs of every step, for you to look at
npm run build
```

What we look for in a page: somebody new understands the first step at a glance, somebody in the field finds nothing
wrong, and there is as little text as possible.

By contributing you agree that your work is published under this repository's license, AGPL-3.0.
