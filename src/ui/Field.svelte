<script lang="ts">
  // Políčko formuláře: popisek, vstup (předaný jako obsah), volitelná nápověda a chyba. Popisek je `<label>`, takže
  // klepnutí na něj vstup zaostří.
  import type { Snippet } from 'svelte'

  let {
    label,
    hint,
    error,
    children,
  }: { label: string; hint?: string; error?: string; children: Snippet } = $props()
</script>

<label class="field">
  <span>{label}</span>
  {@render children()}
  {#if hint}<small class="muted">{hint}</small>{/if}
  {#if error}<small class="error" role="alert">{error}</small>{/if}
</label>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--drd-space-1);
    margin-block: var(--drd-space-2);
  }
  small {
    font-size: var(--drd-fs-sm);
  }
</style>
