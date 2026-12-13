<script lang="ts">
    import {
    canDownload,
    download,
    downloads,
    loadCatalog,
    pending,
    sizeMb,
  } from '../core/content/downloads.svelte'
  import { packState } from '../core/content/packState'
  import { library } from '../core/library.svelte'
  import { applyUpdate, install, pwa } from '../core/pwa.svelte'
  import { setRole, settings } from '../core/settings.svelte'
  import { nextBanner } from './banners'

  // Pruhy nad navigací (jeden najednou, pořadí podle priority v `banners.ts`): nová verze aplikace,
  // zastaralé / novější / první stažení balíčků ze SRD a nabídka instalace aplikace na plochu.
  const PROMPT_KEY = 'drd2.packPromptDismissed'
  const read = (): boolean => {
    try {
      return localStorage.getItem(PROMPT_KEY) === '1'
    } catch {
      return false
    }
  }
  let hideInstall = $state(false)
  let hideFirst = $state(read())
  let busy = $state(false)
  function later() {
    hideFirst = true
    try {
      localStorage.setItem(PROMPT_KEY, '1')
    } catch {
      /* bez úložiště se nabídka ukáže znovu při dalším spuštění */
    }
  }
  loadCatalog()

  const states = $derived(
    (downloads.catalog ?? []).map((e) => ({
      entry: e,
      state: packState(
        e,
        library.packs.find((p) => p.manifest.id === e.id),
      ),
    })),
  )
  const first = $derived(
    library.loaded &&
      canDownload() &&
      states.length > 0 &&
      states.every((s) => s.state === 'missing'),
  )
  const todo = $derived(pending())

  const kind = $derived(
    nextBanner({
      role: !settings.roleAsked,
      appUpdate: pwa.needRefresh && !pwa.updateDismissed,
      first: first && !hideFirst,
      install: pwa.installable && !pwa.installed && !hideInstall,
    }),
  )

  async function update() {
    busy = true
    await applyUpdate()
  }
</script>

{#if kind === 'role'}
  <div class="bar" role="status">
    <span>Co u stolu děláte nejčastěji? Podle toho se nastaví lišta (změníte to ve Sluj → Nastavení).</span>
    <button onclick={() => setRole('player')}>Hraju</button>
    <button onclick={() => setRole('guide')}>Vedu</button>
    <button class="x" onclick={() => setRole('both')} title="Obojí: všechny záložky">Obojí</button>
  </div>
{:else if kind === 'app-update'}
  <div class="bar" role="status">
    <span>Je dostupná nová verze aplikace. Rozepsané úpravy zůstanou uložené.</span>
    <button class="primary" disabled={busy} onclick={update}>Obnovit</button>
    <button
      class="x"
      onclick={() => (pwa.updateDismissed = true)}
      title="Skrýt upozornění">Skrýt</button
    >
  </div>
{:else if kind === 'packs-first'}
  <div class="bar" role="status">
    <span>
      Pravidla a Bestiář se dají stáhnout do aplikace ({sizeMb(todo)} MB, pak fungují i offline).
    </span>
    <button class="primary" disabled={downloads.busy} onclick={() => download()}>
      {downloads.busy ? `Stahuji… ${downloads.percent} %` : 'Stáhnout'}
    </button>
    <button class="x" onclick={later} title="Skrýt upozornění">Skrýt</button>
  </div>
{:else if kind === 'install'}
  <div class="bar" role="status">
    <span>Aplikaci lze nainstalovat na plochu a používat jako běžnou aplikaci, i offline.</span>
    <button class="primary" onclick={install}>Nainstalovat</button>
    <button class="x" onclick={() => (hideInstall = true)} title="Skrýt upozornění">Skrýt</button
    >
  </div>
{/if}

<style>
  .bar {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
    padding: 0.6rem var(--drd-gap);
    background: var(--drd-surface);
    border-top: 2px solid var(--drd-accent);
  }
  /* jeden řádek: krátký text, hlavní akce a Skrýt (celý text a názvy balíčků jsou v nápovědě při najetí a v Dílně) */
  .bar {
    flex-wrap: nowrap;
    padding-block: 0.4rem;
  }
  .bar span {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 0.85rem;
    line-height: 1.3;
  }
  /* nízké okno (telefon na šířku): pruh by zabíral příliš místa, vrátí se po otočení */
  @media (max-height: 499px) {
    .bar {
      display: none;
    }
  }
  .bar .x {
    flex: none;
    padding-inline: 0.6rem;
  }
</style>
