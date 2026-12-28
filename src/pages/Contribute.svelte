<script lang="ts">
  import { onMount } from "svelte";
  import { Icon } from "@stdlogits/logprob";
  import Words from "../ui/Words.svelte";
  import End from "./End.svelte";
  import end, { around, depthAt } from "./end";
  import { meant, press, shut } from "./glasses";
  import { CONTRIBUTE, LINKS } from "./links";
  import { stage } from "../engine/stage.svelte";
  import { arrive, entering } from "../lib/melt";
  import { view } from "../lib/view.svelte";
  import { nameWidth } from "../lib/widths";

  let room = $state<HTMLElement>(), title = $state<HTMLElement>(), under = $state<HTMLElement>(), up = $state(false);
  /** Its name was picked in the search, and flies up as the title, as on every page. */
  const from = stage.still ? null : view.pressed;
  let here = false, links = $state<HTMLElement>();
  const space = () => { const r = room?.getBoundingClientRect(); return r && { x: r.left, y: r.top, w: r.width, h: r.height }; };
  function place() { const r = space(), other = !!room && around(room); if (r && here) { stage.place(r); if (other) stage.again(); } stage.hero = { x: 0, y: 0, w: innerWidth, h: innerHeight }; }
  onMount(() => {
    const o = new ResizeObserver(place); o.observe(room!); const ends = room!.querySelector(".end"); if (ends) o.observe(ends); addEventListener("resize", place); place();
    stage.rise = 1; stage.lit = 0.13; view.pressed = null; void stage.show(end, "contribute", 0, space()).then(() => { here = true; place(); }); up = true;
    if (entering()) arrive(from ? [links] : [under, links], { delay: 150 });
    if (from && title) {
      const r = title.getBoundingClientRect(), k = from.size ? from.size / parseFloat(getComputedStyle(title).fontSize) : 0.5;
      title.animate([{ transform: `translate(${from.x - r.left}px, ${from.y - (r.height * k) / 2 - r.top}px) scale(${k})` }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.45,0,.2,1)" });
      under?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: 640, fill: "backwards", easing: "ease" });
    }
    return () => { o.disconnect(); removeEventListener("resize", place); shut(); };
  });
  const lights = (e: MouseEvent) => { if (!view.search && meant(e)) press(e.clientX, e.clientY, depthAt(e.clientX, e.clientY), [], Math.min(96, stage.box.h * 0.17)); };
</script>

<svelte:window onclick={lights} />

<article class="plate">
  <header class="top plate-head plate-after">
    <h1 class="plate-title" bind:this={title} style:--em={nameWidth(CONTRIBUTE.title).em.toFixed(2)} style:--one={nameWidth(CONTRIBUTE.title).one.toFixed(2)}>{#if from}{CONTRIBUTE.title}{:else}<Words text={CONTRIBUTE.title} on={up} />{/if}</h1>
    <p class="plate-says" bind:this={under}>{CONTRIBUTE.says}</p>
    <p class="links plate-links" bind:this={links}>{#each LINKS as x (x.href)}<a class="link" href={x.href} target="_blank" rel="external noreferrer">{x.name}<Icon name="external" size={14} /></a>{/each}</p>
  </header>
  <div class="plate-room" bind:this={room}><End on={up} /></div>
</article>

<style>
  .plate { grid-template-rows: auto minmax(0, 1fr); }
  .top { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 6px var(--s6); }
  h1 { grid-column: 1 / -1; }
  .links { display: flex; gap: var(--s5); padding-bottom: 2px; white-space: nowrap; }
  .links .link { display: inline-flex; align-items: center; gap: 4px; }
  @media (max-width: 720px) { .top { grid-template-columns: minmax(0, 1fr); gap: 4px; } .links { display: none; } }
</style>
