<script lang="ts">
  // Trvalé smazání položky: na konci stránky, volně (bez sbalovací nabídky), oddělené linkou a mezerou od ostatního obsahu.
  // Smazání se vždy potvrzuje dialogem, takže nemusí být schované. Stejný vzhled a místo u postavy, družiny, výpravy,
  // dobrodružství, vedení i bytosti.
  let { label, onclick }: { label: string; onclick: () => void } = $props()
</script>

<div class="zone">
  <button class="danger" {onclick}>{label}</button>
</div>

<style>
  .zone {
    margin-top: 2.5rem;
    padding-top: 1rem;
    border-top: 2px solid var(--drd-border, var(--drd-accent));
  }
</style>
