<script lang="ts">
  import { onMount, tick } from "svelte";
  import { Icon } from "@stdlogits/logprob";
  import { openSearch } from "../ui/Search.svelte";
  import Words from "../ui/Words.svelte";
  import End from "./End.svelte";
  import { around, depthAt } from "./end";
  import { glasses, leave, looking, meant, press, shut } from "./glasses";
  import kinds from "./home/kinds";
  import { way as plan, wayPlan, type Room } from "./home/plan";
  import says from "./home/says";
  import sprout from "./home/sprout";
  import one from "./home/one";
  import Shelf from "./home/Shelf.svelte";
  import { forty } from "./home/switch.svelte";
  import tools from "./home/tools";
  import run from "./home/way";
  import { CONTRIBUTE, LINKS, TOPICS } from "./links";
  import { clamp, smooth } from "../engine/maths";
  import type { Scene } from "../engine/play";
  import { SHUTS, stage, ui, type Box, type Lay } from "../engine/stage.svelte";
  import { homeward } from "../lib/flight";
  import { arrive, closes, entering, seen, throughCard } from "../lib/melt";
  import { router } from "../lib/router.svelte";
  import { LOST, view } from "../lib/view.svelte";
  import { nameWidth } from "../lib/widths";
  import { topic } from "../topics";

  // The home page is one run through the model, from its top to its foot. Under the aurora stands a sentence. Every word's
  // line goes down the page through the 24 layers, three of which are open; at the last the next word comes out. From there
  // the model's lights go on down: they gather into the kinds of neurons there are, and past one attention neuron at work into
  // what lies under what a model says,
  // into our own model, which grows leaf by leaf, into our tools, and at the very end into our name. The page scrolls as any other, and its pictures lie on it.
  const PARTS = ([["transformer", "begin"], ["neuron", "beside"], ["attention", "beside flip"], ["circuit", "beside last"], ["atomistic-interpretability", "kinds"], ["attention-neurons", "state"], ["interpretability-for-safety", "sea"], ["sprout", "sprout"], ["open-source", "marks"]] as const).map(([slug, how]) => ({ t: topic(slug)!, how }));
  /** What stands under a name where the picture shows one case. */
  const SAYS: Record<string, string> = { "beside last": "The 40 neurons with the highest attribution to “night”.", state: "They move information between tokens. This one moves the state." };
  const ASKS = ["What is a neuron?", "How does attention work?", "What does Neuron Lens do?", "What do attention neurons do?", "What is gated attention?", "What is a steering vector?"];

  let root = $state<HTMLElement>(), hero = $state<HTMLElement>(), last = $state<HTMLElement>(), shelf = $state<HTMLElement>(), slogan = $state<HTMLElement>(), field = $state<HTMLElement>(), arrow = $state<HTMLElement>(), ask = $state(0), up = $state(false), first = $state(true), there = $state(false);
  const shows: HTMLElement[] = [], texts: HTMLElement[] = [], names: HTMLElement[] = [];

  /** Where something lies on the page. */
  const room = (e: HTMLElement): Room => { const r = e.getBoundingClientRect(), at = (v: number) => Math.round(v * 8) / 8; return { x: at(r.left), y: at(r.top + scrollY), w: at(r.width), h: at(r.height) }; };
  const under = (r: Room) => r.y + r.h, centre = (r: Room) => r.y + r.h / 2 - stage.tall / 2;
  function lay(): Lay {
    const H = stage.tall, r = shows.map(room), t = texts.map(room), end = room(last!), css = getComputedStyle(document.documentElement), px = (n: string) => parseFloat(css.getPropertyValue(n)), open = r.slice(1, 4) as [Room, Room, Room];
    around(last!);
    plan.now = wayPlan({ words: r[0], open, kinds: r[4], over: innerWidth < 760 || innerWidth <= H ? t[4] : { ...t[4], x: t[4].x + (t[4].w - names[4].offsetWidth) / 2, w: names[4].offsetWidth }, /* by its width: it may be on its flight just now */ texts: [1, 2, 3].map((i) => (t[i].x < r[i].x + r[i].w - 1 && t[i].x + t[i].w > r[i].x + 1 ? t[i] : null)), edge: r[0].x + r[0].w, big: px("--read"), small: px("--label") });
    const all: Box = { x: 0, y: 0, w: innerWidth, h: H }, most = document.documentElement.scrollHeight - H - 2, way = { ...all, h: under(r[4]) };
    // The lights leave a picture once it is half gone, and are in the next one when that stands in the middle.
    const go = (from: number, i: number, to: number) => { const b = Math.min(to, t[i].y - 0.36 * H, most); return { from: Math.min(from, b - 0.3 * H), to: b }; };
    // The seedling and the branch it grows into lie one under the other, so far apart that the plant stays where it is in the window while it grows and the page goes on.
    const seed: Room = { ...r[7], h: r[7].h * 0.46 }, grown: Room = { ...r[7], y: r[7].y + r[7].h * 0.5, h: r[7].h * 0.5 };
    return {
      boxes: [{ ...all, h: H }, way, r[4], r[5], r[6], grown, r[8], end],
      texts: texts.filter(Boolean).flatMap((e) => [...e.children].map((c) => room(c as HTMLElement))),
      skies: [
        { id: "aurora", box: all, from: 0, to: 0 }, { id: "~down", box: { ...way, h: under(open[2]) }, from: Math.max(0.02 * H, centre(r[0]) - 1.1 * H), to: Math.max(0.5 * H, centre(r[0]) - 0.04 * H) },
        { id: "~kinds", box: r[4], ...go(under(open[2]) - 0.74 * H, 4, centre(r[4]) - 0.08 * H) }, { id: "~sea", box: r[6], ...go(under(r[5]) - 0.5 * H, 6, centre(r[6]) - 0.06 * H) },
        { id: "~sprout", box: seed, ...go(under(r[6]) - 0.72 * H, 7, centre(seed) - 0.1 * H) }, { id: "~branch", box: grown, from: centre(seed) + 0.04 * H, to: centre(grown) - 0.08 * H },
        { id: "~marks", box: r[8], ...go(under(r[7]) - 0.72 * H, 8, centre(r[8]) - 0.06 * H) }, { id: "~name", box: end, ...go(under(r[8]) - 0.66 * H, 9, 1e9) },
      ],
    };
  }
  /** Before each frame: the further down, the more the sky draws aside. It goes up with the page, and its light has gone by the time it is out of sight. */
  function scrolled(y: number) {
    const H = stage.tall;
    stage.rise = clamp(y / (0.6 * H)); stage.lit = 1 - smooth((y - 0.12 * H) / (0.95 * H)); first = y < 0.7 * H;
    // The first screen gives way to the topics: the arrow at once, the slogan before it comes to our name in the bar, the field last.
    const goes = (e: HTMLElement | undefined, from: number, over: number) => { if (!e) return; const on = y > from * H; e.style.opacity = on ? String(1 - smooth((y - from * H) / (over * H))) : ""; e.style.transition = on ? "none" : ""; };
    goes(arrow, 0, 0.1); goes(slogan, 0.1, 0.22); goes(field, 0.2, 0.26);
  }
  /** The window as it is with a phone's bars there: while the page is scrolled they fold away, and the sky must not grow with that. */
  const sky = (): Box => ({ x: 0, y: 0, w: innerWidth, h: hero!.offsetHeight });
  /** Safari on an iPhone now and then takes 100svh for the window with its bars folded away, and what stands at the foot of the first screen is under them. Then it is told how high the window is. */
  const fits = () => { if (!root || visualViewport?.scale !== 1 || scrollY > 2 || document.activeElement?.matches("input, textarea")) return; root.style.removeProperty("--first"); if (hero!.offsetHeight > innerHeight + 2) root.style.setProperty("--first", `${innerHeight}px`); };
  /** Laid out anew only if something has moved: a phone's window changes its height in the middle of a scroll. */
  let laid = "";
  const place = () => { stage.hero = sky(); const l = lay(), now = JSON.stringify(l); if (now === laid) return; laid = now; stage.lay(l); };
  /** A finger that sets out across the aurora stays with it. Safari would scroll the page as soon as it also goes up or down. */
  const holds = (at: HTMLElement) => {
    let x = 0, y = 0, ours: boolean | null = null;
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; ours = e.touches.length > 1 ? false : null; };
    const go = (e: TouchEvent) => { const dx = Math.abs(e.touches[0].clientX - x), dy = Math.abs(e.touches[0].clientY - y); if (ours === null && dx + dy > 5) ours = dx > dy * 1.2; if (ours && e.cancelable) e.preventDefault(); };
    at.addEventListener("touchstart", start, { passive: true }); at.addEventListener("touchmove", go, { passive: false });
    return () => { at.removeEventListener("touchstart", start); at.removeEventListener("touchmove", go); };
  };
  onMount(() => {
    let here = true; fits(); const loose = holds(hero!); const soon = [300, 1200].map((t) => setTimeout(fits, t)); addEventListener("pageshow", fits); addEventListener("resize", fits);
    const size = new ResizeObserver(() => { place(); }); size.observe(root!); addEventListener("resize", place);
    void document.fonts.ready.then(() => { if (here) place(); });
    const eyes = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { there = true; eyes.disconnect(); } }, { rootMargin: "0px 0px -18% 0px" });
    eyes.observe(texts[PARTS.length]);
    scrollTo(0, router.scroll); up = true; stage.scrolls = scrolled; scrolled(scrollY); stage.hero = sky();
    const look = { get live() { return looking(); }, draw: glasses } as Scene, none = { draw() {} } as Scene;
    // A topic whose card was pressed on the shelf closes into it again.
    const from = stage.slug, card = throughCard(from) ? closes(shelf, from, SHUTS * 1000) : null, it = card ? shelf!.querySelector<HTMLElement>(`[data-card="${from}"] .t`) : null;
    void stage.home([look, run, kinds, one, says, sprout, tools, none], lay, card).then(() => { if (here) place(); });
    void tick().then(() => homeward((slug) => it ?? names[PARTS.findIndex((p) => p.t.slug === slug)]));
    if (entering()) arrive([...root!.querySelectorAll(":scope > .topics, .text, .hero")].filter(seen), { delay: card ? 180 : 110, ms: 420 });
    const turn = setInterval(() => { ask = (ask + 1) % ASKS.length; }, 4200);
    return () => { here = false; loose(); clearInterval(turn); soon.forEach(clearTimeout); removeEventListener("pageshow", fits); removeEventListener("resize", fits); size.disconnect(); eyes.disconnect(); removeEventListener("resize", place); stage.hold(); shut(); };
  });
  /** A press on the lights, where they are the page's first picture or its last, opens a glass there. */
  const lights = (e: MouseEvent) => {
    if (view.search || !meant(e)) return;
    if (scrollY < 40) press(e.clientX, e.clientY, stage.under(e.clientX, e.clientY), [...document.querySelectorAll(".hero h1, .hero .ask, .wordmark, .site-nav")].map((x) => x.getBoundingClientRect()));
    else if (last && scrollY > document.documentElement.scrollHeight - innerHeight * 1.2) { const r = last.getBoundingClientRect(); press(e.clientX, e.clientY, depthAt(e.clientX, e.clientY, { x: r.left, y: r.top, w: r.width, h: r.height }), [], Math.min(96, r.height * 0.17)); }
  };
  /** The name that is pressed goes on as the title of its page. */
  const opens = (i: number) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const h = names[i], r = h.getBoundingClientRect(), size = parseFloat(getComputedStyle(h).fontSize); view.pressed = { x: r.left, y: r.top + size * 0.54, size }; };
</script>

<svelte:window onclick={lights} onscroll={() => { if (looking()) leave(); stage.wake(); if (ui.lost) scrolled(scrollY); }} />

<div class="home" class:plain={ui.lost} bind:this={root}>
  <section class="hero" inert={!first} bind:this={hero}>
    <h1 class="slogan" bind:this={slogan}><Words text="Standard Logits does interpretability" on={up && !view.search} each={70} /></h1>
    <button type="button" class="ask glass" class:up bind:this={field} onclick={(e) => openSearch(e.currentTarget)} aria-label="Search a topic or ask a question" {@attach (el) => stage.field(el as HTMLElement)}><Icon name="search" size={24} /><span class="asks">{#each ASKS as q, i (q)}<span class:on={i === ask}>{q}</span>{/each}</span></button>
    <button type="button" class="down" class:up bind:this={arrow} onclick={() => scrollTo({ top: Math.max(0, room(shelf!).y - 0.13 * stage.tall), behavior: stage.still ? "auto" : "smooth" })} aria-label="Go to the topics"><Icon name="down" size={20} /></button>
  </section>

  <section class="topics" bind:this={shelf}>
    <h2 class="rises" style:--em={nameWidth(TOPICS.title).em.toFixed(2)}><a href="/topics" onclick={() => { view.sort = "all"; }}>{TOPICS.title}<span class="go"><Icon name="right" size={24} /></span></a></h2>
    <Shelf />
  </section>

  {#if ui.lost}<p class="without">{LOST}</p>{/if}
  {#each PARTS as { t, how }, i (t.slug)}
    <section class="part {how}">
      <header class="text" bind:this={texts[i]}>
        <h2 class="rises" bind:this={names[i]} style:--em={nameWidth(t.title).em.toFixed(2)}><a href="/{t.slug}" onclick={opens(i)}>{t.title}<span class="go"><Icon name="right" size={24} /></span></a></h2>
        <p class="rises">{SAYS[how] ?? t.says}</p>
        {#if how === "beside last"}<p class="try rises"><button type="button" class="btn tall" aria-pressed={forty.off} onclick={() => { forty.off = !forty.off; stage.wake(); }}>{forty.off ? "Restore the 40 neurons" : "Ablate the 40 neurons"}</button></p>{/if}
      </header>
      <div class="show" bind:this={shows[i]}></div>
    </section>
  {/each}

  <section class="part ours">
    <header class="text" bind:this={texts[PARTS.length]}>
      <h2 class="rises" style:--em={nameWidth(CONTRIBUTE.title).em.toFixed(2)}>{CONTRIBUTE.title}</h2>
      <p class="rises">{CONTRIBUTE.says}</p>
      <p class="links rises">{#each LINKS as x (x.href)}<a class="link" href={x.href} target="_blank" rel="external noreferrer">{x.name}<Icon name="external" size={14} /></a>{/each}</p>
    </header>
    <div class="room" bind:this={last}><End on={there} /></div>
  </section>
</div>

<style>
  .home { position: relative; margin-top: calc(-1 * var(--bar)); padding-top: 100vh; padding-top: var(--first, 100svh); overflow-x: clip; }
  /* The slogan stands in the middle of the window, and the field under it as far off as such large letters ask for: with less, their tails would seem to touch it. */
  .hero { pointer-events: auto; touch-action: pan-y pinch-zoom; /* a finger that goes across it parts the aurora */ --slogan: max(30px, min((100vw - 2 * var(--gutter)) / 8.85, 44px + 3.6vw, 11.4vh, 120px)); --field: clamp(72px, calc(var(--slogan) * 0.7), 84px); --gap: max(calc(var(--slogan) * 0.72), min(5vh, 38px)); --drop: 0px; position: absolute; inset: 0 0 auto; z-index: 1; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; justify-items: center; height: 100vh; height: var(--first, 100svh); padding: calc(var(--field) + var(--gap) + var(--drop)) var(--gutter) 0; text-align: center; }
  h1 { max-width: 14ch; font: 600 var(--slogan)/1.03 var(--display); letter-spacing: -0.045em; text-wrap: balance; }
  .ask { display: flex; align-items: center; gap: 14px; width: min(calc(var(--slogan) * 8.76), 100%); height: var(--field); margin-top: var(--gap); padding: 0 32px 0 30px; border: 0; border-radius: calc(var(--field) / 2); color: var(--ink); cursor: pointer; opacity: 0; scale: 0.92; transition: opacity 500ms var(--ease), scale 700ms cubic-bezier(0.16, 1, 0.3, 1); }
  .ask.up { opacity: 1; scale: 1; transition-delay: 380ms; }
  .ask:active { scale: 0.985 !important; transition: scale var(--fast) var(--ease) !important; }
  .asks { flex: 1; display: grid; min-width: 0; overflow-x: clip; text-align: left; font: 500 var(--read)/1.5 var(--text); letter-spacing: -0.01em; }
  .asks span { grid-area: 1 / 1; opacity: 0; translate: 0 -16px; transition: opacity 260ms var(--ease), translate 420ms var(--ease); white-space: nowrap; }
  .asks .on { opacity: 1; translate: 0 0; transition: opacity 420ms var(--ease) 180ms, translate 620ms cubic-bezier(0.16, 1, 0.3, 1) 180ms; }
  .down { position: absolute; bottom: max(2.4vh, env(safe-area-inset-bottom), 12px); left: 50%; display: grid; place-items: center; width: 44px; height: 44px; margin-left: -22px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--ink2); cursor: pointer; opacity: 0; transition: opacity 600ms var(--ease); }
  .down.up { opacity: 1; transition-delay: 800ms; }
  .down :global(svg) { animation: bob 6s var(--ease) infinite; }
  @keyframes bob { 0%, 70%, 100% { translate: 0 0; } 84% { translate: 0 6px; } }

  /* The topics stand between the sky and the way into the model. */
  .topics { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(18px, 2.6vh, 28px); width: 100%; max-width: calc(var(--page) + 2 * var(--gutter)); margin: 0 auto; padding: clamp(28px, 6vh, 64px) max(var(--gutter), env(safe-area-inset-right, 0px)) clamp(60px, 12vh, 130px) max(var(--gutter), env(safe-area-inset-left, 0px)); }
  .topics h2 { text-align: center; }
  @media (max-width: 720px) { .topics h2 { text-align: left; } }

  /* What is written lies on the page and scrolls with it. Its picture has the room beside it, or under it (.show). */
  .part { --apart: clamp(132px, 21vh, 230px); display: grid; gap: clamp(24px, 4vh, 44px) var(--s7); width: 100%; max-width: calc(var(--page) + 2 * var(--gutter)); margin: 0 auto; padding: var(--apart) max(var(--gutter), env(safe-area-inset-right, 0px)) 0 max(var(--gutter), env(safe-area-inset-left, 0px)); }
  .text { display: grid; align-content: center; gap: 8px; justify-items: center; text-align: center; }
  h2 { font: 600 min(calc(var(--read) * 2.3), calc((100vw - 2 * var(--gutter)) / (var(--em) + 0.8)))/1.08 var(--display); letter-spacing: -0.034em; text-wrap: balance; transform-origin: 0 0; }
  h2 a { color: inherit; }
  .go { display: inline-grid; place-items: center; width: 0.74em; height: 0.74em; margin-left: 0.24em; border-radius: 50%; background: var(--pane); vertical-align: -0.02em; transition: background-color var(--fast) var(--ease), translate var(--in) var(--ease); }
  .go :global(svg) { width: 0.42em; height: 0.42em; stroke-width: 2.6; }
  .text p { color: var(--ink2); font: var(--lead); letter-spacing: -0.012em; text-wrap: balance; }
  .begin { padding-top: clamp(24px, 9vh, 96px); } .begin .show { height: 64px; }
  .kinds { padding-top: clamp(190px, 28vh, 300px); } .kinds .show { height: clamp(340px, 60vh, 640px); }
  .state .show { height: clamp(360px, 60vh, 620px); }
  .sea .show { height: clamp(380px, 58vh, 620px); }
  /* Room for the seedling and, under it, for the branch. */
  .sprout .show { height: clamp(760px, 124vh, 1320px); }
  .marks { padding-top: clamp(80px, 12vh, 130px); } .marks .show { height: clamp(330px, 54vh, 600px); }
  .text .try { margin-top: var(--s4); }
  .links { display: flex; gap: var(--s5); margin-top: var(--s2); }
  .links .link { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
  .ours { --gather: center; padding-bottom: calc(var(--s6) + env(safe-area-inset-bottom, 0px)); }
  /* Under who we are, our name in lights: its letters are as wide as the page, on one line. */
  .room { padding-bottom: calc(min(100vw - 2 * var(--gutter), var(--page)) / 7.1 + 56px); }

  /* Where the window is wider than high, an open layer has what is written about it at its side, and the lines go over from one side of the page to the other. */
  @media (min-width: 760px) and (min-aspect-ratio: 1/1) {
    .beside { grid-template-columns: minmax(0, 0.6fr) minmax(0, 1fr); padding-top: clamp(200px, 30vh, 320px); }
    .beside .text { justify-items: start; text-align: left; container-type: inline-size; }
    .beside h2 { font-size: min(calc(var(--read) * 2.3), 13cqw); }
    .beside .show { height: clamp(300px, 56vh, 560px); }
    .flip { grid-template-columns: minmax(0, 1fr) minmax(0, 0.6fr); padding-top: clamp(360px, 58vh, 620px); }
    .flip .text { grid-column: 2; padding-left: var(--s6); } .flip .show { grid-area: 1 / 1; }
    .last .show { height: clamp(420px, 74vh, 720px); }
  }
  /* Narrow: what is written stands over its picture, and the lines run past it down the right edge. */
  @media (max-width: 759px), (max-aspect-ratio: 1/1) {
    .text { justify-items: start; text-align: left; padding-right: 34px; }
    .part { row-gap: clamp(52px, 8vh, 84px); }
    .beside { padding-top: 104px; } .flip { padding-top: 190px; } .last { padding-top: 130px; }
    .begin { row-gap: 26px; } .begin .show { height: 76px; }
    .beside .show { height: clamp(330px, 52vh, 620px); } .last .show { height: clamp(430px, 66vh, 760px); }
    /* The button stands under the answer it changes, left of the line that goes on from there (home/plan.ts). */
    .last { position: relative; } .last .try { position: absolute; z-index: 1; top: calc(100% + 24px); right: calc(50% - var(--read) * 4.1 + clamp(9px, 25vw - 71px, 26px)); margin: 0; }
    .kinds, .state, .sea, .sprout, .marks, .ours { row-gap: 28px; }
    .kinds .show { height: clamp(500px, 76vh, 940px); }
    .state .show { height: clamp(430px, 62vh, 720px); }
    .sea .show { height: clamp(400px, 60vh, 720px); } .marks .show { height: clamp(400px, 58vh, 700px); }
    .sprout .show { height: clamp(820px, 128vh, 1400px); }
    .room { padding-bottom: calc((100vw - 2 * var(--gutter)) / 4.3 * 1.95 + 40px); }
  }

  /* Where there are no pictures, the names stand closer together. */
  .without { padding: 0 var(--gutter); color: var(--ink2); font: var(--lead); text-align: center; text-wrap: balance; }
  .plain .part { grid-template-columns: minmax(0, 1fr); padding-top: clamp(64px, 11vh, 110px); } .plain .show { display: none; }
  .plain .part .text { grid-column: 1; justify-items: center; padding: 0; text-align: center; } .plain .room { padding-bottom: 0; }

  @media (hover: hover) { .down:hover { color: var(--ink); } h2 a:hover .go { background: var(--pane-2); translate: 4px 0; } }
  @media (max-width: 720px) { .hero { --field: 60px; } .ask { padding: 0 24px; } .links { display: none; } h2 { font-size: min(38px, calc((100vw - 2 * var(--gutter) - 34px) / (var(--em) + 1.12))); } }
  @media (max-width: 350px) { .ask { gap: 10px; padding: 0 18px 0 20px; } }
  @media (max-height: 620px) { .hero { --field: 60px; } }
  /* Held sideways, a phone has no room under the field. */
  @media (max-height: 480px) { .down { display: none; } .hero { --field: 56px; --drop: 16px; } }
  /* On a phone on its side the name is on one line, as on a wide window. */
  @media (max-height: 480px) and (min-width: 481px) { .room { padding-bottom: calc((100vw - 2 * var(--gutter)) / 7.1 + 56px); } }
  @media (prefers-reduced-motion: reduce) { .down :global(svg) { animation: none; } .asks span, .asks .on { translate: none; } }
</style>
