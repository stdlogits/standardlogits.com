<script lang="ts">
  import { onMount } from "svelte";
  import { Icon } from "@stdlogits/logprob";
  import a9lim from "../assets/a9lim.webp";
  import lyra from "../assets/lyra.webp";
  import treetown from "../assets/treetown.webp";
  import { stage } from "../engine/stage.svelte";
  import { view } from "../lib/view.svelte";
  import { LINKS, REPO } from "./links";

  // What stands over our name in the last picture: a place to write to us, and who we are. What is written goes out as an
  // issue on GitHub or as an email, whichever the visitor has; nothing is kept here.
  let { on = true }: { on?: boolean } = $props();
  const PEOPLE = [
    { name: "@treetowntree", href: "https://x.com/treetowntree", site: "logits.ml", picture: treetown },
    { name: "@_a9lim", href: "https://x.com/_a9lim", site: "a9l.im", picture: a9lim },
    { name: "@_lyraaaa_", href: "https://x.com/_lyraaaa_", site: "lyraaaa.dev", picture: lyra },
  ];
  let text = $state("");
  onMount(() => { if (view.wanted) { text = `What is ${view.wanted.replace(/\?+$/, "")}?`; view.wanted = ""; } });
  const line = $derived(text.trim().split("\n")[0].slice(0, 90)), q = encodeURIComponent;
  const issue = $derived(`${REPO}/issues/new${text.trim() ? `?title=${q(line)}&body=${q(text.trim())}` : ""}`), mail = $derived(`mailto:hi@standardlogits.com${text.trim() ? `?subject=${q(line)}&body=${q(text.trim())}` : ""}`);
</script>

<div class="end" class:on inert={!on}>
  <form class="box glass" {@attach (el) => stage.field(el as HTMLElement)} onsubmit={(e) => e.preventDefault()}>
    <textarea bind:value={text} placeholder="Which topic should we add?" aria-label="Which topic should we add?" rows="2" maxlength="2000"></textarea>
    <p class="send"><a class="btn" href={mail}>Email</a><a class="btn main" href={issue} target="_blank" rel="external noreferrer">GitHub<Icon name="external" size={14} /></a></p>
  </form>
  <ul class="people">
    {#each PEOPLE as p (p.name)}
      <li><img src={p.picture} alt="" width="64" height="64" loading="lazy" decoding="async" /><span><a class="name" href={p.href} target="_blank" rel="external noreferrer">{p.name}</a>{#if p.site}<a class="link" href="https://{p.site}" target="_blank" rel="external noreferrer">{p.site}</a>{/if}</span></li>
    {/each}
  </ul>
  <p class="links">{#each LINKS as x (x.href)}<a class="link" href={x.href} target="_blank" rel="external noreferrer">{x.name}</a>{/each}</p>
</div>

<style>
  .end { display: grid; grid-template-columns: minmax(0, 660px) auto; justify-content: var(--gather, space-between); align-items: center; gap: var(--s6) var(--s7); padding-top: var(--s2); }
  .end > * { opacity: 0; translate: 0 10px; transition: opacity 140ms var(--ease), translate 0s linear 160ms; }
  .end.on > * { opacity: 1; translate: 0 0; transition: opacity 460ms var(--ease) 120ms, translate 760ms cubic-bezier(0.16, 1, 0.3, 1) 120ms; }
  .end.on > .people { transition-delay: 200ms; }
  /* The buttons' corners lie on the same centres as the box's: 30 - 8 = 22. */
  .box { display: grid; border-radius: 30px; }
  textarea { display: block; width: 100%; height: clamp(56px, 19vh - 48px, 150px); padding: 20px 26px 4px; border: 0; background: transparent; color: var(--ink); font: var(--says); letter-spacing: -0.012em; resize: none; outline: none; caret-color: var(--night); }
  textarea::placeholder { color: var(--ink2); opacity: 1; }
  .send { display: flex; justify-content: flex-end; gap: var(--s2); padding: 0 8px 8px; }
  .people { display: grid; gap: var(--s6); }
  .people li { display: flex; align-items: center; gap: var(--s4); }
  .people img { width: 64px; height: 64px; border-radius: 50%; }
  .people span { display: grid; justify-items: start; gap: 2px; }
  .name { color: var(--ink); font: 600 var(--label)/1.35 var(--text); transition: opacity var(--fast) var(--ease); }
  .links { display: none; }
  @media (pointer: coarse) { .people { --reach: -1px -8px -12px; } .name { position: relative; } .name::after { content: ""; position: absolute; inset: -12px -8px -1px; } }
  @media (hover: hover) { .name:hover { opacity: 0.7; } }
  @media (max-width: 1080px) { .end { grid-template-columns: minmax(0, 1fr); gap: var(--s6); } .people { grid-template-columns: repeat(3, auto); justify-content: start; gap: var(--s4) var(--s7); } }
  @media (max-width: 720px) {
    .end { gap: var(--s5); }
    textarea { padding: 16px 20px 4px; }
    /* Three beside each other: the name under its picture. */
    .people { justify-content: space-between; gap: var(--s3); }
    .people li { flex-direction: column; justify-content: start; gap: var(--s2); } .people span { justify-items: center; } .people img { width: 48px; height: 48px; }
    .links { display: flex; flex-wrap: wrap; gap: var(--s2) var(--s5); }
  }
  @media (max-width: 720px) and (max-height: 620px) { .links { display: none; } }
  @media (max-width: 350px) { .people { grid-template-columns: auto auto; } .people span { justify-items: start; } .people li { align-items: start; } .people img { display: none; } }
  /* Where the window is low, whoever we are stands beside the box, and our name has what is left under both. */
  @media (max-height: 640px) and (min-width: 721px), (max-height: 480px) and (min-width: 481px) {
    .end { grid-template-columns: minmax(0, 1fr) auto; gap: 0 var(--s7); }
    .people { grid-template-columns: auto; justify-content: end; gap: var(--s4); } .people img { width: 52px; height: 52px; }
    .links { display: none; }
  }
  @media (max-height: 480px) and (min-width: 481px) {
    .end { gap: 0 var(--s6); padding-top: 0; }
    .people { gap: var(--s3); } .people li { gap: var(--s3); } .people img { width: 44px; height: 44px; }
  }
</style>
