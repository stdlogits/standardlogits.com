<script lang="ts">
  import { Icon } from "@stdlogits/logprob";
  import Cards from "../../ui/Cards.svelte";
  import Sorts from "../../ui/Sorts.svelte";
  import Swap from "../../ui/Swap.svelte";
  import { pictures } from "../../lib/ahead";
  import { GROUPS } from "../../lib/topic";
  import { START } from "../../lib/start";
  import { view } from "../../lib/view.svelte";
  import { topic, topics } from "../../topics";

  // The topics on the home page: a few cards at a time, by category, and the way to all of them.
  const sorts = [{ id: "start", title: "Start here" }, ...GROUPS.map((g) => ({ id: g.id as string, title: g.title }))], MOST = 8;
  const of = (id: string) => (id === "start" ? START.map((s) => topic(s)!).filter(Boolean) : topics.filter((t) => t.group === id));
  const own = $derived(of(view.shelf)), list = $derived(own.slice(0, MOST));
  /** The page under the shelf stays where it is when another category has fewer cards. */
  let high = $state(0), wide = $state(0), least = $state(0);
  $effect(() => { void wide; least = 0; });
  $effect(() => { if (high > least) least = high; });
</script>

<svelte:window bind:innerWidth={wide} />

<div class="shelf">
  <div class="rises"><Sorts all={sorts} bind:value={view.shelf} label="Category" soon={(id) => pictures(of(id))} /></div>
  <div class="room" style:min-height="{least}px"><div bind:clientHeight={high}><Swap of={view.shelf}><Cards {list} rise later /></Swap></div></div>
  <p class="rises"><a class="btn tall" href="/topics" onclick={() => { view.sort = view.shelf === "start" ? "all" : view.shelf; }}>{own.length > MOST ? `All ${own.length} topics here` : "All topics"}<Icon name="right" size={16} /></a></p>
</div>

<style>
  .shelf { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(22px, 3.4vh, 34px); pointer-events: auto; }
  .shelf :global(.sorts) { justify-content: center; }
  p { display: flex; justify-content: center; margin-top: clamp(4px, 1vh, 12px); }
  p a { text-decoration: none; }
  @media (max-width: 720px) { .shelf :global(.sorts) { justify-content: start; } p { justify-content: start; } }
  @media (max-width: 560px) { .shelf :global(.cards li:nth-child(n + 7)) { display: none; } }
</style>
