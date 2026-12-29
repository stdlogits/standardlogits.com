<script lang="ts">
  import { onMount } from "svelte";
  import { Icon } from "@stdlogits/logprob";
  import Cards from "../ui/Cards.svelte";
  import Sorts from "../ui/Sorts.svelte";
  import Swap from "../ui/Swap.svelte";
  import Words from "../ui/Words.svelte";
  import { TOPICS } from "./links";
  import { SHUTS, stage, type Lay } from "../engine/stage.svelte";
  import { pictures } from "../lib/ahead";
  import { homeward } from "../lib/flight";
  import { arrive, closes, entering, seen } from "../lib/melt";
  import type { Scene } from "../engine/play";
  import { GROUPS } from "../lib/topic";
  import { router } from "../lib/router.svelte";
  import { view } from "../lib/view.svelte";
  import { topic, topics } from "../topics";

  // Every topic there is, by category: as cards with their pictures, or as a plain list. An ordinary page that scrolls, with
  // the aurora at its top.
  /** Another category: a light goes through the aurora. */
  let was = view.sort; $effect(() => { if (view.sort !== was) { was = view.sort; stage.ripple(); } });
  const sorts = [{ id: "all", title: "All" }, ...GROUPS.map((g) => ({ id: g.id as string, title: g.title }))];
  const groups = $derived(GROUPS.filter((g) => view.sort === "all" || view.sort === g.id).map((g) => ({ ...g, own: topic(g.hub), topics: topics.filter((t) => t.group === g.id) })));
  let root = $state<HTMLElement>();
  onMount(() => {
    const none = { draw() {} } as Scene, lay = (): Lay => ({ boxes: [{ x: 0, y: 0, w: innerWidth, h: stage.tall }], texts: [], skies: [{ id: "aurora", box: { x: 0, y: 0, w: innerWidth, h: stage.tall }, from: 0, to: 0 }] });
    const place = () => { stage.hero = { x: 0, y: 0, w: innerWidth, h: innerHeight }; stage.lay(lay()); };
    view.pressed = null; scrollTo(0, router.scroll); stage.rise = 1; stage.lit = 0.2; stage.scrolls = () => {}; stage.hero = { x: 0, y: 0, w: innerWidth, h: innerHeight };
    const from = stage.slug, card = closes(root, from, SHUTS * 1000);
    void stage.home([none], lay, card); addEventListener("resize", place);
    if (entering()) {
      const own = [...root!.querySelectorAll<HTMLElement>("[data-comes]")].filter(seen), it = card ? own.find((e) => e.dataset.card === from) : undefined;
      arrive(root!.querySelectorAll("h1, header .kind, .tools"), { delay: card ? 200 : from ? 190 : 110 }); arrive(own.filter((e) => e !== it), { delay: card ? 230 : from ? 200 : 90, each: 18, y: card ? 0 : 14 }); if (it) { arrive([it.querySelector(".s")], { delay: 300 }); homeward(() => it.querySelector<HTMLElement>(".t")); }
    }
    return () => { removeEventListener("resize", place); stage.hold(); };
  });
</script>

<svelte:window onscroll={() => stage.wake()} />

<article class="all" bind:this={root}>
  <header>
    <h1><Words text={TOPICS.title} on /></h1>
    <div class="kind" role="group" aria-label="Shown as">
      <span class="under" class:list={view.shown === "list"} aria-hidden="true"></span>
      {#each [["cards", "Cards"], ["list", "List"]] as [id, name] (id)}<button type="button" class:on={view.shown === id} aria-pressed={view.shown === id} onclick={() => (view.shown = id as "cards" | "list")}>{name}</button>{/each}
    </div>
  </header>
  <div class="tools"><Sorts all={sorts} bind:value={view.sort} label="Category" soon={(id) => { if (view.shown === "cards") pictures(topics.filter((t) => id === "all" || t.group === id)); }} /></div>
  <Swap of={`${view.sort} ${view.shown}`}>
  {#each groups as g (g.id)}
    <section>
      <h2 data-comes>{#if g.own?.title === g.title}<a href="/{g.hub}">{g.title}<Icon name="right" size={20} /></a>{:else}{g.title}{/if}</h2>
      {#if view.shown === "cards"}<Cards list={g.topics} />
      {:else}
        <ul class="list">{#each g.topics as t (t.slug)}<li data-comes><a href="/{t.slug}"><span class="t"><img class="day" src="/icons/{t.slug}-light.svg" alt="" width="26" height="26" loading="lazy" /><img class="dark" src="/icons/{t.slug}-dark.svg" alt="" width="26" height="26" loading="lazy" />{t.title}</span><span class="s">{t.says}</span></a></li>{/each}</ul>
      {/if}
    </section>
  {/each}
  </Swap>
</article>

<style>
  .all { width: 100%; max-width: calc(var(--page) + 2 * var(--gutter)); margin: 0 auto; padding: clamp(12px, 3vh, 36px) max(var(--gutter), env(safe-area-inset-right)) clamp(72px, 12vh, 140px) max(var(--gutter), env(safe-area-inset-left)); pointer-events: auto; }
  header { display: flex; align-items: center; justify-content: space-between; gap: var(--s4); }
  h1 { font: var(--name); letter-spacing: -0.042em; }
  .tools { margin-top: clamp(18px, 3vh, 30px); }
  .kind { position: relative; display: grid; grid-template-columns: 1fr 1fr; flex: none; height: var(--key); padding: 4px; border-radius: calc(var(--key) / 2); background: var(--pane); }
  .under { position: absolute; inset: 4px 50% 4px 4px; border-radius: calc(var(--key) / 2 - 4px); background: var(--raised); box-shadow: 0 1px 4px rgb(14 17 23 / 0.14); transition: translate 420ms cubic-bezier(0.2, 0, 0, 1); }
  .under.list { translate: 100% 0; }
  .kind button { position: relative; padding: 0 16px; border: 0; border-radius: calc(var(--key) / 2 - 4px); background: none; color: var(--ink2); font: var(--type-control); cursor: pointer; transition: color 260ms var(--ease); }
  .kind .on { color: var(--ink); }
  section { margin-top: clamp(40px, 7vh, 76px); }
  h2 { margin-bottom: clamp(16px, 2.4vh, 26px); font: 600 var(--read)/1.2 var(--display); letter-spacing: -0.026em; }
  h2 a { display: inline-flex; align-items: center; gap: 6px; color: inherit; text-decoration: none; }
  @media (pointer: coarse) { h2 a { position: relative; } h2 a::after { content: ""; position: absolute; inset: -11px -8px; } }
  h2 a > :global(svg) { translate: 0 1px; color: var(--ink3, var(--ink2)); transition: translate 320ms var(--ease); }
  .list { display: grid; margin: 0; padding: 0; list-style: none; }
  .list a { display: grid; grid-template-columns: minmax(180px, 0.42fr) 1fr; gap: 2px var(--s5); align-items: baseline; padding: 10px 12px; margin-inline: -12px; border-radius: 12px; color: var(--ink); text-decoration: none; }
  .t { display: flex; align-items: center; gap: 14px; } .t img { flex: none; }
  .dark { display: none; }
  :global(:root[data-theme="dark"]) .day { display: none; } :global(:root[data-theme="dark"]) .dark { display: block; }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme="light"])) .day { display: none; } :global(:root:not([data-theme="light"])) .dark { display: block; } }
  .t { font: 600 var(--label)/1.35 var(--display); letter-spacing: -0.012em; }
  .s { color: var(--ink2); font: var(--type-body); }
  .list a:active { background: var(--pane-2); }
  @media (hover: hover) { .list a:hover { background: var(--pane); } h2 a:hover > :global(svg) { translate: 4px 1px; } }
  @media (max-width: 720px) { .list a { grid-template-columns: 1fr; } .s { padding-left: 40px; } }
  @media (prefers-reduced-motion: reduce) { .under { transition: none; } }
</style>
