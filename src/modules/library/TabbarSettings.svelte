<script lang="ts">
  import { allModules } from '../../core/modules'
  import { setHeader, setNavPosition, setRole, setTabbar, settings } from '../../core/settings.svelte'
  import {
    LOCKED_TAB,
    ROLE_LABELS,
    type Role,
    defaultTabbar,
    isDefaultTabbar,
    moveTab,
    orderedIds,
    placementOf,
    setPlacement,
    type Placement,
  } from '../../core/tabbar'
  import type { NavPosition } from '../../core/skin/tokens'

  // Spodní lišta: pořadí záložek, skrytí a přišpendlení jedné záložky vlevo a jedné vpravo (zbytek se posouvá do stran).
  // Skryté záložky (Příručka, Bestiář a Grimoár jsou ve výchozím stavu jen v Knihovně) jsou dál dostupné z Knihovny a z odkazů v aplikaci. Nastavení platí jen v tomto zařízení.
  const mods = $derived(allModules().filter((m) => m.nav))
  const ids = $derived(mods.map((m) => m.id))
  const rows = $derived(orderedIds(ids, settings.tabbar).map((id) => mods.find((m) => m.id === id)!))

  const PLACEMENTS: [Placement, string][] = [
    ['scroll', 'V liště (posuvná)'],
    ['left', 'Přišpendlená vlevo'],
    ['right', 'Přišpendlená vpravo'],
    ['hidden', 'Skrytá v liště (najdete ji v Knihovně)'],
  ]
</script>

<h2>Spodní lišta</h2>
<div class="panel">
  <label class="pos">
    <span>Předvolba lišty</span>
    <select
      aria-label="Předvolba lišty"
      value={settings.role}
      onchange={(e) => setRole(e.currentTarget.value as Role)}
    >
      {#each Object.entries(ROLE_LABELS) as [r, label]}<option value={r}>{label}</option>{/each}
    </select>
  </label>
  <p class="muted">
    Předvolba nahradí pořadí, skrytí a přišpendlení záložek: hráč má Postavy a čtení, Průvodce má přišpendlené Družiny
    a Výpravy. Úpravy pod ní můžete dál dělat ručně.
  </p>
  <label class="pos">
    <span>Záhlaví vzhledu</span>
    <select
      aria-label="Záhlaví vzhledu"
      value={settings.header}
      onchange={(e) => setHeader(e.currentTarget.value === 'off' ? 'off' : 'skin')}
    >
      <option value="skin">Podle vzhledu (Háv)</option>
      <option value="off">Skrýt (víc místa pro obsah)</option>
    </select>
  </label>
  <label class="pos">
    <span>Poloha lišty</span>
    <select
      aria-label="Poloha lišty"
      value={settings.navPosition}
      onchange={(e) => setNavPosition(e.currentTarget.value as NavPosition | 'skin')}
    >
      <option value="skin">Podle vzhledu (Háv)</option>
      <option value="bottom">Dole</option>
      <option value="top">Nahoře</option>
      <option value="left">Vlevo (svislý pruh)</option>
      <option value="right">Vpravo (svislý pruh)</option>
    </select>
  </label>
  <p class="muted">
    Když se záložky na telefon nevejdou, střed lišty se posouvá do stran. Jednu záložku můžete
    přišpendlit vlevo a jednu vpravo, aby byly vždy na dosah. Pořadí a skrytí je jen pro toto zařízení. Co v liště není, najdete v Knihovně nebo ve Sluji.
  </p>
  <ul class="rows" aria-label="Záložky spodní lišty">
    {#each rows as m, i (m.id)}
      <li>
        <span class="name"><span aria-hidden="true">{m.icon}</span> {m.title}</span>
        <select
          aria-label={`Umístění: ${m.title}`}
          value={placementOf(settings.tabbar, m.id)}
          onchange={(e) =>
            setTabbar(setPlacement(settings.tabbar, m.id, e.currentTarget.value as Placement))}
        >
          {#each PLACEMENTS as [value, label]}
            <option {value} disabled={value === 'hidden' && m.id === LOCKED_TAB}>{label}</option>
          {/each}
        </select>
        <button
          aria-label={`Posunout výš: ${m.title}`}
          disabled={i === 0}
          onclick={() => setTabbar(moveTab(settings.tabbar, ids, m.id, -1))}>↑</button
        >
        <button
          aria-label={`Posunout níž: ${m.title}`}
          disabled={i === rows.length - 1}
          onclick={() => setTabbar(moveTab(settings.tabbar, ids, m.id, 1))}>↓</button
        >
      </li>
    {/each}
  </ul>
  <button disabled={isDefaultTabbar(settings.tabbar)} onclick={() => setTabbar(defaultTabbar())}>
    Vrátit výchozí
  </button>
</div>

<style>
  .pos {
    display: grid;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
  }
  .rows {
    list-style: none;
    margin: 0 0 0.75rem;
    padding: 0;
    display: grid;
    gap: 0.4rem;
  }
  li {
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: 0.4rem;
    align-items: center;
  }
  .name {
    min-width: 0;
  }
  select {
    grid-column: 1 / -1;
    grid-row: 2;
    width: 100%;
  }
  li {
    padding-bottom: 0.4rem;
    border-bottom: 1px solid var(--drd-border);
  }
  li:last-child {
    border-bottom: 0;
  }
</style>
