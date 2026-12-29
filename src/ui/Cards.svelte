<script lang="ts">
  import { onMount } from "svelte";
  import type { Topic } from "../lib/topic";
  import { stage } from "../engine/stage.svelte";
  import { press } from "../lib/melt";
  import { router } from "../lib/router.svelte";
  import { view } from "../lib/view.svelte";

  // Topics as cards: each with its own picture, its name and the line that says what it is. A card that is pressed opens: its
  // picture grows into the page's, and its name becomes the title. With `rise` they come up as the page is scrolled to them.
  // Where they are far down (`later`), their pictures are asked for once the page's own code and its lights are there.
  let { list, rise = false, later = false }: { list: Topic[]; rise?: boolean; later?: boolean } = $props();
  /** Only the theme that is shown has its pictures fetched: what isn't displayed is never near the window. */
  const PICS = [["day", ""], ["dark", "-dark"]];
  // svelte-ignore state_referenced_locally
  let here = $state(!later || router.moved);
  onMount(() => { if (!here) void stage.lights.then(() => (here = true)); });
  /** A picture that comes after its card fades in. */
  function late(i: HTMLImageElement) { if (i.complete && i.naturalWidth) return; i.classList.add("late"); const come = () => i.classList.remove("late"); i.addEventListener("load", come, { once: true }); return () => i.removeEventListener("load", come); }
  /** The name on the card goes on as the title of the page it opens. */
  const opens = (slug: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const h = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(".t")!, r = h.getBoundingClientRect(), size = parseFloat(getComputedStyle(h).fontSize);
    view.pressed = { x: r.left, y: r.top + size * 0.66, size }; press(slug, e.currentTarget as HTMLElement);
  };
</script>

<ul class="cards">
  {#each list as t (t.slug)}
    <li data-card={t.slug} data-comes class:rises={rise}>
      <a href="/{t.slug}" onclick={opens(t.slug)}>
        <span class="pic" aria-hidden="true">
          {#if here}{#each PICS as [day, name] (day)}
            {@const at = `/pictures/${t.slug}${name}`}
            <picture><source type="image/avif" srcset="{at}.avif?{__PICTURES__}" /><img class={day} src="{at}.webp?{__PICTURES__}" alt="" width="800" height="500" loading="lazy" decoding="async" {@attach late} /></picture>
          {/each}{/if}
        </span>
        <span class="t">{t.title}</span>
        <span class="s">{t.says}</span>
      </a>
    </li>
  {/each}
</ul>

<style>
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, clamp(150px, 21vw, 300px)), 1fr)); gap: clamp(20px, 2.4vw, 36px) clamp(12px, 1.7vw, 26px); width: 100%; margin: 0; padding: 0; list-style: none; text-align: left; }
  li { display: grid; min-width: 0; }
  a { display: grid; align-content: start; gap: 3px; color: var(--ink); text-decoration: none; border-radius: 20px; }
  .pic { position: relative; display: block; aspect-ratio: 8 / 5; margin-bottom: 10px; border-radius: 18px; background: var(--tile); overflow: hidden; transition: background-color 320ms var(--ease), translate 420ms cubic-bezier(0.2, 0, 0, 1); }
  picture { display: contents; }
  img { display: block; width: 100%; height: 100%; object-fit: cover; transition: scale 700ms cubic-bezier(0.2, 0, 0, 1), opacity 320ms var(--ease); }
  img:global(.late) { opacity: 0; }
  .dark { display: none; }
  :global(:root[data-theme="dark"]) .day { display: none; }
  :global(:root[data-theme="dark"]) .dark { display: block; }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme="light"])) .day { display: none; } :global(:root:not([data-theme="light"])) .dark { display: block; } }
  /* The aurora's light comes up along the foot of the one that is meant. */
  .pic::after { content: ""; position: absolute; inset: 40% -10% -34%; background: linear-gradient(90deg, #6d4fe0, #3f7be0 48%, #2fb4cf); filter: blur(26px); opacity: 0; translate: 0 34%; transition: opacity 420ms var(--ease), translate 700ms cubic-bezier(0.2, 0, 0, 1); }
  .t { font: 600 var(--label)/1.3 var(--display); letter-spacing: -0.012em; }
  .s { color: var(--ink2); font: var(--type-body); text-wrap: pretty; }
  a:active .pic { scale: 0.985; }
  @media (hover: hover) {
    a:hover .pic { translate: 0 -4px; background: var(--tile-up); }
    a:hover img { scale: 1.045; }
    a:hover .pic::after { opacity: 0.34; translate: 0 0; }
  }
  a:focus-visible { outline-offset: 6px; }
  @media (max-width: 560px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 14px; } .pic { border-radius: 14px; } }
  @media (prefers-reduced-motion: reduce) { .pic, img, .pic::after { transition: none; } }
</style>
