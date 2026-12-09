<script lang="ts" generics="T extends string">
  // Jediný vzhled pro filtry a přepínače: řada tlačítek, z nichž je vybrané jedno (`value`).
  // Vybrané je označeno `aria-pressed` a zvýrazněním (třída primary).
  type Option = { value: T; label: string; title?: string }

  let {
    options,
    value = $bindable(),
    label,
  }: { options: Option[]; value: T | undefined; label: string } = $props()
</script>

<div class="chips" role="group" aria-label={label}>
  {#each options as o (o.value)}
    <button
      type="button"
      class:primary={value === o.value}
      aria-pressed={value === o.value}
      title={o.title}
      onclick={() => (value = o.value)}>{o.label}</button
    >
  {/each}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--drd-space-2);
    margin-block: var(--drd-space-2);
  }
</style>
