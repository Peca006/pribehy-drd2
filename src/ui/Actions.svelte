<script lang="ts">
  // Řádek tlačítek, který se zalamuje; hlavní akce (primary) patří jako první, tedy vlevo.
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<div class="actions">{@render children()}</div>

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--drd-space-2);
    margin-block: var(--drd-space-2);
  }
</style>
