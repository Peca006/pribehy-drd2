<script lang="ts">
  // Oddíl stránky: nadpis h2 se stejnou mezerou, volitelně „?“ s nápovědou a akce vpravo. Zastupuje volné `<div>` s tučným
  // textem i rozdílné h2/h3.
  import type { Snippet } from 'svelte'
  import HelpHeading from './HelpHeading.svelte'

  let {
    title,
    help,
    actions,
    children,
  }: { title: string; help?: string; actions?: Snippet; children?: Snippet } = $props()
</script>

<section>
  <div class="head">
    {#if help}
      <HelpHeading {title} topic={help} />
    {:else}
      <h2>{title}</h2>
    {/if}
    {#if actions}<div class="acts">{@render actions()}</div>{/if}
  </div>
  {@render children?.()}
</section>

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--drd-space-2);
  }
  .head :global(h2) {
    margin-block: var(--drd-space-4) var(--drd-space-2);
  }
  .acts {
    display: flex;
    gap: var(--drd-space-2);
  }
</style>
