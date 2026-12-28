<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from "svelte";
  import { arrive, hold, melt, seen } from "../lib/melt";

  // What it holds is changed as a whole: the old fades away where it is, and the new comes up over it in order.
  let { of, children }: { of: unknown; children: Snippet } = $props();
  let at = $state<HTMLElement>(), was: ReturnType<typeof hold> | null = null, now = untrack(() => of), here = false;
  onMount(() => { here = true; });
  $effect.pre(() => { const to = of; untrack(() => { if (here && at && to !== now) was = hold(at); }); });
  $effect(() => { const to = of; untrack(() => { if (to === now) return; now = to; melt(was, 170); was = null; void tick().then(() => { if (at) arrive([...at.querySelectorAll("[data-comes]")].filter(seen), { delay: 70, each: 22, y: 14 }); }); }); });
</script>

<div bind:this={at}>{#key of}{@render children()}{/key}</div>
