<script lang="ts">
  // What the topics can be sorted by: one row, the chosen one in ink. Where there is no room for it, it goes sideways under a finger.
  let { all, value = $bindable(), label, soon }: { all: { id: string; title: string }[]; value: string; label: string; /** One of them is pointed at, or a finger is on it. */ soon?: (id: string) => void } = $props();
  let row = $state<HTMLElement>();
  function pick(id: string, e: MouseEvent) {
    value = id;
    const b = e.currentTarget as HTMLElement; if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }
</script>

<div class="sorts" role="group" aria-label={label} bind:this={row}>
  {#each all as g (g.id)}<button type="button" class="btn" class:main={g.id === value} aria-pressed={g.id === value} onpointerenter={() => soon?.(g.id)} onfocus={() => soon?.(g.id)} onclick={(e) => pick(g.id, e)}>{g.title}</button>{/each}
</div>

<style>
  .sorts { display: flex; flex-wrap: wrap; gap: 8px; }
  .btn { transition: background-color 260ms var(--ease), color 260ms var(--ease), scale var(--fast) var(--ease); }
  @media (max-width: 720px) {
    .sorts { flex-wrap: nowrap; margin-inline: calc(-1 * var(--gutter)); padding: 2px var(--gutter); overflow: auto hidden; scrollbar-width: none; overscroll-behavior-x: contain; mask-image: linear-gradient(90deg, transparent, #000 var(--gutter), #000 calc(100% - var(--gutter) * 1.6), transparent); }
    .sorts::-webkit-scrollbar { display: none; }
  }
</style>
