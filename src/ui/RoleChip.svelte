<script lang="ts">
  // Štítek role v záhlaví hlavních stránek: jedno klepnutí přepne „Hraju ⇄ Vedu“ a lišta se přepne na předvolbu role
  // (ruční úpravy lišty se pro každou roli pamatují). Role „Obojí“ se volí v Nastavení; štítek z ní přejde na „Hraju“.
  import { setRole, settings } from '../core/settings.svelte'

  const label = $derived(
    settings.role === 'player' ? 'Hraju' : settings.role === 'guide' ? 'Vedu' : 'Obojí',
  )
  const toggle = () => setRole(settings.role === 'player' ? 'guide' : 'player')
</script>

<button
  class="role"
  onclick={toggle}
  title="Přepnout roli u stolu (Hraju ⇄ Vedu); přepíná se i lišta"
  aria-label="Role u stolu: {label}. Přepnout"
>
  {label} ⇄
</button>

<style>
  .role {
    font-size: var(--drd-fs-xs, 0.75rem);
    padding-inline: 0.6rem;
    min-height: 0;
    white-space: nowrap;
  }
</style>
