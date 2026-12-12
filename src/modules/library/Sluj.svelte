<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import { settings } from '../../core/settings.svelte'
  import Data from './Data.svelte'
  import HelpPage from './HelpPage.svelte'
  import Nastaveni from './Nastaveni.svelte'
  import OAplikaci from './OAplikaci.svelte'
  import Pokusne from './Pokusne.svelte'

  // Sluj (`#/sluj`): rozcestník nástrojů. Podstránky: `nastaveni`, `data`, `o-aplikaci`, `napoveda`, `pokusne` (jen když je
  // zapnuté „Zobrazit pokusné funkce“). Šatník a Přijmout obsah jsou samostatné moduly, odsud jen odkazy.
  let { params = [] }: { params?: string[] } = $props()

  const TILES = $derived([
    { href: '#/sluj/nastaveni', icon: '⚙️', name: 'Nastavení', note: 'Jméno, odkazy, velikost prvků, lišta' },
    { href: '#/sluj/data', icon: '📦', name: 'Data', note: 'Balíčky pravidel, záloha, ukázková data' },
    { href: '#/satnik', icon: '👗', name: 'Šatník', note: 'Vzhled aplikace (Hávy)' },
    { href: '#/satnik/svadlena', icon: '🧵', name: 'Švadlena', note: 'Vlastní Háv: úprava barev a obrázků' },
    { href: '#/prijmout', icon: '📥', name: 'Přijmout obsah', note: 'Kód, QR, soubor nebo zvuk od jiného zařízení' },
    { href: '#/sluj/napoveda', icon: '❓', name: 'Nápověda', note: 'Úvod a všechna témata' },
    { href: '#/sluj/o-aplikaci', icon: 'ℹ️', name: 'O aplikaci', note: 'Verze, instalace, autor a zdroje' },
    ...(settings.experimental
      ? [{ href: '#/sluj/pokusne', icon: '🧪', name: 'Pokusné', note: 'Zkouška zvuku a WebRTC' }]
      : []),
  ])
</script>

{#if params[0] === 'nastaveni'}
  <Nastaveni />
{:else if params[0] === 'data'}
  <Data />
{:else if params[0] === 'o-aplikaci'}
  <OAplikaci />
{:else if params[0] === 'napoveda'}
  <HelpPage />
{:else if params[0] === 'pokusne' && settings.experimental}
  <Pokusne />
{:else}
  <PageHeader title="Sluj" />
  <ul class="tiles">
    {#each TILES as t (t.href)}
      <li>
        <a class="panel tile" href={t.href}>
          <span class="icon" aria-hidden="true">{t.icon}</span>
          <span class="name">{t.name}</span>
          <span class="muted">{t.note}</span>
        </a>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .tiles {
    list-style: none;
    margin: 0 0 1rem;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }
  .tile {
    display: grid;
    grid-template-columns: 2.25rem 1fr;
    grid-template-rows: auto auto;
    column-gap: 0.75rem;
    align-items: center;
    text-decoration: none;
    color: inherit;
  }
  .tile .icon {
    grid-row: 1 / span 2;
    font-size: 1.6rem;
    text-align: center;
  }
  .name {
    font-weight: 600;
  }
</style>
