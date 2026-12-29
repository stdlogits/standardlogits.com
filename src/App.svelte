<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { ThemeButton, tips, Icon } from "@stdlogits/logprob";
  import Card from "./ui/Card.svelte";
  import Search, { openSearch } from "./ui/Search.svelte";
  import { all, views } from "./pages";
  import { stage } from "./engine/stage.svelte";
  import { forget } from "./engine/measure";
  import { formations } from "./engine/formations";
  import { follow } from "./lib/ahead";
  import { leave } from "./lib/flight";
  import { aside, hold, melt, room } from "./lib/melt";
  import { pageAt, router } from "./lib/router.svelte";
  import { tab } from "./lib/tab";
  import { theme } from "./lib/theme";
  import { view } from "./lib/view.svelte";
  import { topic } from "./topics";

  // The whole site: the stage, which is never taken down, and over it the page the address names.
  let { path = "/", missing = false }: { path?: string; missing?: boolean } = $props();
  // On the server, and until the browser has taken over, the page is the one it was rendered for.
  // svelte-ignore state_referenced_locally
  router.path = path;
  const page = $derived(missing ? ({ kind: "missing" } as const) : router.page), t = $derived(page.kind === "topic" ? topic(page.slug) : undefined);
  const name = $derived(page.kind === "missing" ? "Not found · Standard Logits" : t ? `${t.title} · Standard Logits` : page.kind === "contribute" ? "Contribute · Standard Logits" : page.kind === "topics" ? "Topics · Standard Logits" : "Standard Logits does interpretability");
  let canvas = $state<HTMLCanvasElement>(), words = $state<HTMLElement>(), pads = $state<HTMLElement>(), top = $state(true), begun = $state(false);

  onMount(() => {
    const stops = [theme.start(), missing ? () => {} : router.start(), follow(document)];
    stage.formations = formations;
    stage.open = (part) => { if (!part.to) return; const to = topic(part.to); view.pressed = (to && stage.lift(to.title, part)) ?? { x: part.x, y: part.y }; router.go(`/${part.to}`); };
    stage.theme(theme.mode === "dark", true);
    stage.mount(canvas!, words!, pads!);
    // What was laid out before the page's own faces came is laid out again.
    const faced = () => { const other = forget(); view.faces += 1; if (other) stage.again(); }, late = (e: FontFaceSetLoadEvent) => { if (e.fontfaces.some((x) => x.family.includes("Wix"))) faced(); };
    void Promise.all([document.fonts.load('600 20px "Wix Madefor Display"'), document.fonts.load('500 20px "Wix Madefor Text"'), document.fonts.ready]).then(() => { faced(); document.fonts.addEventListener("loadingdone", late); });
    setTimeout(() => void all().catch(() => {}), 1500); // the other pages' code
    return () => { document.fonts.removeEventListener("loadingdone", late); for (const s of stops) s(); stage.unmount(); };
  });
  $effect(() => { stage.theme(theme.mode === "dark", true); });
  // The strip behind a phone's clock goes with the page. Safari looks at the page's upper edge again only when something new stands there, so a line of the paper does for a moment.
  let paper = "";
  $effect(() => {
    const now = theme.mode === "dark" ? "#0b0d12" : "#ffffff"; if (now === paper) return;
    document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]").forEach((m) => { m.content = now; });
    if (paper && matchMedia("(hover: none)").matches) setTimeout(() => { const e = document.createElement("div"); e.style.cssText = `position:fixed;inset:0 0 auto;z-index:99;height:12px;background:${now};pointer-events:none`; document.body.append(e); setTimeout(() => e.remove(), 120); }, 900); // once the change has come down the page
    paper = now;
  });
  $effect(() => { document.title = name; tab(t?.slug ?? (page.kind === "contribute" || page.kind === "topics" ? page.kind : "index"), theme.mode); });
  // A page that goes fades away over the one that comes.
  let main = $state<HTMLElement>(), kind: string = untrack(() => page.kind), held: ReturnType<typeof hold> | null = null;
  $effect.pre(() => { const now = page.kind; untrack(() => { if (now !== kind && main) held = hold(main); }); });
  $effect(() => { const now = page.kind; untrack(() => { if (now === kind) return; kind = now; melt(held); held = null; }); });
  // Before a page goes, its title is noted: it may stand in the picture that comes.
  let was = "", from = untrack(() => page.kind);
  /** The home page is left scrolled down, with a phone's address bar folded away. The page that comes doesn't scroll, so the bar unfolds again: the page is laid out for that from the start. */
  let unfolds = $state(false), later: ReturnType<typeof setTimeout> | undefined;
  $effect.pre(() => { const now = page.kind; untrack(() => { if (now === from) return; if (from === "home") { unfolds = true; clearTimeout(later); later = setTimeout(() => (unfolds = false), 1400); } from = now; }); });
  $effect.pre(() => { const now = t?.slug ?? ""; untrack(() => { if (now === was) return; leave(was, topic(was)?.title ?? "", was && !view.pressed ? document.querySelector<HTMLElement>("h1.plate-title") : null); was = now; }); });
  /** The page this one was opened from: back goes there, to the step or the place in the page that was left. */
  $effect.pre(() => { const now = page.kind; untrack(() => { if (now !== kind) aside(held); }); });
  const back = $derived(page.kind !== "home" && router.from !== null ? pageAt(router.from) : null), whence = $derived(!back ? "" : back.kind === "topic" ? topic(back.slug)!.title : back.kind === "contribute" ? "Contribute" : back.kind === "topics" ? "Topics" : "Home");
  /** Where the search comes out of: the field under the slogan while that is there, otherwise the button in the bar. */
  const out = () => (top ? document.querySelector<HTMLElement>(".ask") : null) ?? document.querySelector<HTMLElement>(".find") ?? undefined;
  function key(e: KeyboardEvent) {
    const field = (e.target as HTMLElement).closest?.("input, textarea");
    if (view.search) return;
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !field)) { e.preventDefault(); openSearch(out()); }
    // On the home page, typing is searching: the field takes the focus before the letter lands.
    else if (page.kind === "home" && !field && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) openSearch(out());
  }
  const scrolled = () => { top = scrollY < stage.tall * 0.42; begun = scrollY > 6; };
</script>

<!-- An iPhone shows what is pressed as pressed only where somebody listens for touches. -->
<svelte:window onkeydown={key} onscroll={scrolled} ontouchstart={() => {}} />
<svelte:head>
  <title>{name}</title>
  {#if page.kind === "missing"}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<div class="ride sky"><canvas class="stage" bind:this={canvas} aria-hidden="true"></canvas></div>
<div class="ride said"><div class="words" bind:this={words} aria-hidden="true"></div></div>
<div class="site" class:backs={!!back} class:home={page.kind === "home"} class:lists={page.kind === "topics"} class:under={(page.kind === "home" && !top) || (page.kind === "topics" && begun)} class:fixed={page.kind === "topic" || page.kind === "contribute"} class:unfolds use:tips>
  <header class="bar">
    <div class="home-side" class:backs={!!back}>
      <button type="button" class="btn round back" aria-label="Back to {whence}" data-tip="Back to {whence}" inert={!back} onclick={() => history.back()}><Icon name="left" size={20} /></button>
      <a class="wordmark" href="/">Standard Logits</a>
    </div>
    <nav class="site-nav" aria-label="Site">
      <button type="button" class="btn find" class:quiet={page.kind === "home" && top} inert={page.kind === "home" && top} onclick={(e) => openSearch(e.currentTarget)} aria-label="Search topics"><Icon name="search" /><span>Search</span></button>
      <a class="to topics" class:quiet={page.kind === "home" && top} inert={page.kind === "home" && top} href="/topics" aria-current={page.kind === "topics" ? "page" : undefined}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.4" height="6.4" rx="1.8" /><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.8" /><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.8" /><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.8" /></svg><span>Topics</span></a>
      {#if page.kind === "home"}<span class="more" transition:room><a class="to" href="/open-source">Open source</a><a class="to" href="/contribute">Contribute</a></span>{/if}
      <ThemeButton {theme} />
    </nav>
  </header>
  <main id="main" tabindex="-1" bind:this={main}>
    {#if page.kind === "home"}<views.home />
    {:else if page.kind === "topic"}<views.topic slug={page.slug} />
    {:else if page.kind === "contribute"}<views.contribute />
    {:else if page.kind === "topics"}<views.topics />
    {:else}
      <section class="missing"><h1>Nothing here yet</h1><p>No topic lives at this address. Search for it, or tell us it is missing.</p><p class="ways"><button type="button" class="link" onclick={() => openSearch()}>Search topics</button><a class="link" href="/contribute">Suggest a topic</a><a class="link" href="/">Home</a></p></section>
    {/if}
  </main>
</div>
<div class="ride pressed" class:under={page.kind === "topic" || page.kind === "contribute"}><div class="pads" bind:this={pads}></div></div>
<Card />
<Search />

<style>
  .site { position: relative; z-index: 2; display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; pointer-events: none; }
  .site.fixed { height: 100vh; height: 100dvh; overflow: hidden; }
  /* What can be pressed in the home page's pictures scrolls up under the bar with them, and there the bar has to be over it: so the bar and the page are not one layer. */
  .site.home { z-index: auto; } .home > main { position: relative; z-index: 2; }
  .site.fixed.unfolds { height: 100svh; }
  .site > :global(*) { pointer-events: none; }
  .site :global(:is(a, button, input, textarea, label, h1, h2, p, li, summary, form)) { pointer-events: auto; }
  /* What a page scrolls up is gone before it gets to the bar. */
  .home .bar::before, .lists .bar::before { content: ""; position: absolute; inset: 0 calc(50% - 50vw) -22px; z-index: -1; background: linear-gradient(var(--paper) calc(100% - 34px), transparent); opacity: 0; transition: opacity var(--glide) var(--ease); }
  .under .bar::before { opacity: 1; } .under .bar { pointer-events: auto; }
  /* An iPhone shows nothing of a page behind the clock, only its color. So there the aurora starts softly under it, wherever the page is scrolled to. */
  @supports (-webkit-touch-callout: none) {
    .bar::after { content: ""; position: absolute; inset: 0 calc(50% - 50vw) auto; height: 68px; z-index: -1; pointer-events: none; background: linear-gradient(var(--paper), color-mix(in srgb, var(--paper) 88%, transparent) 20%, color-mix(in srgb, var(--paper) 50%, transparent) 50%, color-mix(in srgb, var(--paper) 12%, transparent) 80%, transparent); }
  }
  .bar { position: sticky; top: 0; z-index: 4; display: flex; align-items: center; justify-content: space-between; gap: var(--s4); flex: none; width: 100%; max-width: calc(var(--page) + 2 * var(--gutter)); height: var(--bar); margin: 0 auto; padding-left: max(var(--gutter), env(safe-area-inset-left, 0px)); padding-right: max(var(--gutter), env(safe-area-inset-right, 0px)); }
  /* The way back stands before our name, which makes room for it. */
  .home-side { --room: calc(var(--key) + 12px); display: flex; flex: none; align-items: center; }
  .back { margin-right: 12px; margin-left: calc(-1 * var(--room)); opacity: 0; scale: 0.8; transition: margin-left 460ms cubic-bezier(0.2, 0, 0, 1), opacity 200ms var(--ease), scale 460ms cubic-bezier(0.2, 0, 0, 1), background-color var(--fast) var(--ease); }
  .backs .back { margin-left: 0; opacity: 1; scale: 1; }
  .site-nav { display: flex; flex: none; align-items: center; gap: var(--s5); }
  .wordmark { flex: none; color: var(--ink); font: 600 var(--read)/1.3 var(--display); letter-spacing: -0.03em; white-space: nowrap; transition: opacity var(--fast) var(--ease); }
  .to { color: var(--ink); font: var(--type-control); white-space: nowrap; transition: opacity var(--fast) var(--ease); }
  .topics svg { display: none; }
  /* On the first screen the slogan and the field lead: these two come with the topics. */
  .find, .topics { transition: opacity 320ms var(--ease), background-color var(--fast) var(--ease); } .quiet { opacity: 0; }
  .more { display: flex; gap: var(--s5); }
  .site-nav > :global(.theme) { width: var(--key); height: var(--key); margin-inline: -12px; color: var(--ink2); }
  @media (hover: hover) { .site-nav > :global(.theme:hover) { background: var(--pane); color: var(--ink); } }
  .site-nav > :global(.theme svg) { width: 20px; height: 20px; stroke-width: 2.1; }
  main { flex: 1; min-height: 0; }
  main:focus { outline: none; }
  .missing { display: grid; justify-items: start; gap: var(--s4); max-width: calc(var(--page) + 2 * var(--gutter)); margin: 0 auto; padding: 18vh var(--gutter); }
  .missing h1 { font: var(--type-title); letter-spacing: -0.04em; }
  .missing p { color: var(--ink2); font: var(--type-lead); }
  .ways { display: flex; flex-wrap: wrap; gap: var(--s4) var(--s5); }
  .skip { position: fixed; left: var(--s2); top: var(--s2); z-index: 60; padding: var(--s2) var(--s4); border-radius: var(--r-pill); background: var(--night); color: var(--paper); font: var(--type-control); transform: translateY(-200%); }
  .skip:focus { transform: none; }
  :is(.to, .wordmark):active { opacity: 0.5; }
  @media (hover: hover) { :is(.to, .wordmark):hover { opacity: 0.7; } }
  /* Where the bar is short, the way to the topics is a round button as the others. */
  @media (max-width: 720px), (max-height: 480px) { .site-nav .to.topics { display: grid; place-items: center; width: var(--key); height: var(--key); margin-right: -8px; border-radius: 50%; } .topics svg { display: block; } .topics span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
  @media (max-width: 385px) { .backs .site-nav > :global(.theme) { display: none; } }
  @media (max-width: 720px) { .more { display: none; } .site-nav .to { display: none; } .site-nav { gap: var(--s3); } .find { width: var(--key); padding: 0; } .find span { display: none; } .find > :global(svg) { width: 20px; height: 20px; margin: 0 !important; stroke-width: 2.1; } }
  /* A phone on its side: the bar is as a phone's, and a topic's name stands in it where the way there would be. */
  @media (max-height: 480px) and (min-width: 481px) { .site-nav .to { display: none; } .site-nav { gap: var(--s3); } .find { width: var(--key); padding: 0; } .find span { display: none; } .find > :global(svg) { width: 20px; height: 20px; margin: 0 !important; stroke-width: 2.1; } }
</style>
