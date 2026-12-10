<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import { DENSITIES, DENSITY_LABELS, type Density } from '../../core/density'
  import { setAuthor, setDensity, setExperimental, setResourcesView, settings } from '../../core/settings.svelte'
  import LinkModeSelect from '../../ui/LinkModeSelect.svelte'
  import TabbarSettings from './TabbarSettings.svelte'

  // Nastavení (`#/sluj/nastaveni`): věci, které se mění nejčastěji (podpis, odkazy, velikost prvků, lišta).
</script>

<PageHeader title="Nastavení" back="#/sluj" />

<HelpHeading title="Obecné" topic="nastaveni" />
<div class="panel settings">
  <label>
    <span class="muted">Jméno, kterým se podepisují změny postav a zápisy:</span>
    <input
      value={settings.author}
      maxlength="60"
      onchange={(e) => setAuthor(e.currentTarget.value)}
    />
  </label>
  <LinkModeSelect />
  <label>
    <span class="muted">Velikost ovládacích prvků:</span>
    <select value={settings.density} onchange={(e) => setDensity(e.currentTarget.value as Density)}>
      {#each DENSITIES as d}<option value={d}>{DENSITY_LABELS[d]}</option>{/each}
    </select>
  </label>
  <label>
    <span class="muted">Zdroje postavy:</span>
    <select
      value={settings.resourcesView}
      onchange={(e) => setResourcesView(e.currentTarget.value as 'boxes' | 'numbers')}
    >
      <option value="boxes">Zlatá políčka</option>
      <option value="numbers">Jen čísla</option>
    </select>
  </label>
  <label class="check">
    <input
      type="checkbox"
      checked={settings.experimental}
      onchange={(e) => setExperimental(e.currentTarget.checked)}
    />
    <span>Zobrazit pokusné funkce (zkouška zvuku, WebRTC)</span>
  </label>
</div>

<TabbarSettings />

<style>
  .settings {
    display: grid;
    gap: 0.75rem;
  }
  .check {
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
  }
  .check input {
    width: auto;
    min-height: 0;
  }
</style>
