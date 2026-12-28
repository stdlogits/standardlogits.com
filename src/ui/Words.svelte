<script lang="ts">
  // A line whose words come up one after another when `on` turns true, and leave together when it turns false.
  let { text, on = true, each = 45, wait = 0 }: { text: string; on?: boolean; each?: number; wait?: number } = $props();
  const words = $derived(text.split(" "));
</script>

<span class="line" class:on>{#each words as w, i (i)}{#if i}{" "}{/if}<span class="w1" style:--i={i} style:--each="{each}ms" style:--wait="{wait}ms">{w}</span>{/each}</span>

<style>
  .w1 { display: inline-block; opacity: 0; translate: 0 0.42em; transition: opacity 140ms var(--ease), translate 0s linear 160ms; }
  .on .w1 { opacity: 1; translate: 0 0; transition: opacity 460ms cubic-bezier(0.3, 0, 0.3, 1) calc(var(--wait) + var(--i) * var(--each)), translate 760ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--wait) + var(--i) * var(--each)); }
  @media (prefers-reduced-motion: reduce) { .w1 { translate: none; } }
</style>
