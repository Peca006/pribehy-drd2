<script lang="ts">
  import EmptyState from '../../ui/EmptyState.svelte'
  import Chips from '../../ui/Chips.svelte'
  import PageHeader from '../../ui/PageHeader.svelte'
  import { onMount } from 'svelte'
  import {
    emptyAdventure,
    emptyExpedition,
    expeditionsOf,
    standalone,
    type Adventure,
    type Expedition,
  } from '../../core/expedition/model'
  import { listAdventures, listExpeditions, saveAdventure, saveExpedition } from '../../core/expedition/store'
  import { runRows, type RunRow } from '../../core/expedition/runs'
  import { go } from '../../core/router.svelte'
  import RunList from './RunList.svelte'

  // Přehled příprav: dobrodružství s výpravami a výpravy bez dobrodružství.
  let adventures = $state.raw<Adventure[]>([])
  let expeditions = $state.raw<Expedition[]>([])
  let kind = $state<'dobrodruzstvi' | 'vyprava'>('dobrodruzstvi')
  let name = $state('')
  let loaded = $state(false)
  let running = $state.raw<RunRow[]>([])

  const load = async () => {
    adventures = (await listAdventures()).sort((a, b) => b.updated.localeCompare(a.updated))
    expeditions = await listExpeditions()
    running = await runRows((r) => r.status === 'probiha')
    loaded = true
  }
  onMount(load)

  const loose = $derived(standalone(expeditions, adventures).sort((a, b) => b.updated.localeCompare(a.updated)))

  const create = () => (kind === 'vyprava' ? newExpedition() : newAdventure())
  async function newAdventure() {
    const a = emptyAdventure(name.trim() || 'Nové dobrodružství')
    await saveAdventure(a)
    go('vypravy', 'dobrodruzstvi', a.id)
  }
  async function newExpedition() {
    const e = emptyExpedition(name.trim() || 'Nová výprava')
    await saveExpedition(e)
    go('vypravy', 'vyprava', e.id)
  }
</script>

<PageHeader title="Výpravy" help="vypravy" />
<p class="muted">
  Příprava pro Průvodce, jen vaše: dobrodružství sdružují výpravy, výprava má zápletku, uzlové body a příhody.
</p>

<!-- jedno místo pro vytvoření: druh, název, tlačítko (popisek a tlačítko se řídí druhem) -->
<div class="new">
  <Chips
    label="Co vytvořit"
    options={[
      { value: 'dobrodruzstvi', label: 'Dobrodružství' },
      { value: 'vyprava', label: 'Výprava' },
    ]}
    bind:value={kind}
  />
  <div class="newrow">
    <input
      bind:value={name}
      placeholder={kind === 'vyprava' ? 'Název nové výpravy' : 'Název nového dobrodružství'}
      aria-label={kind === 'vyprava' ? 'Název nové výpravy' : 'Název nového dobrodružství'}
      onkeydown={(e) => e.key === 'Enter' && create()}
    />
    <button class="primary" onclick={create}>
      {kind === 'vyprava' ? 'Nová výprava' : 'Nové dobrodružství'}
    </button>
  </div>
</div>

{#if running.length}
  <h2>Co teď vedu</h2>
  <RunList rows={running} empty="" />
{/if}

{#if loaded && !adventures.length && !loose.length}
  <EmptyState art="vyprava">Začněte dobrodružstvím, nebo samostatnou výpravou.</EmptyState>
{/if}

{#if adventures.length}
  <h2>Dobrodružství</h2>
  {#each adventures as a (a.id)}
    <a class="btn panel row" href={'#/vypravy/dobrodruzstvi/' + a.id}>
      <strong>{a.name}</strong>
      <span class="muted">{a.theme ? a.theme + ' · ' : ''}výprav: {expeditionsOf(a, expeditions).length}</span>
    </a>
  {/each}
{/if}

{#if loose.length}
  <h2>Výpravy bez dobrodružství</h2>
  <p class="muted">Výpravy v dobrodružstvích najdete u nich.</p>
  {#each loose as e (e.id)}
    <a class="btn panel row" href={'#/vypravy/vyprava/' + e.id}>
      <strong>{e.name}</strong>
      <span class="muted">{e.theme ? e.theme + ' · ' : ''}příhod: {e.incidents.length}</span>
    </a>
  {/each}
{/if}

<style>
  .row {
    display: flex;
    flex-direction: column;
    margin: 0.5rem 0;
  }
  .new {
    margin-block: 0.75rem;
  }
  .newrow {
    display: flex;
    gap: 0.5rem;
  }
  .newrow input {
    flex: 1;
  }
</style>
