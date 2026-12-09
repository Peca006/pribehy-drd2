<script lang="ts">
  // Prázdný stav: jedna věta a nejvýš jedna akce („Družina zatím nemá členy. [Přidat člena]“).
  import type { Snippet } from 'svelte'

  let { children, action }: { children: Snippet; action?: Snippet } = $props()
</script>

<div class="empty" role="status">
  <p class="muted">{@render children()}</p>
  {#if action}<p>{@render action()}</p>{/if}
</div>

<style>
  .empty p {
    margin-block: var(--drd-space-2);
  }
</style>
