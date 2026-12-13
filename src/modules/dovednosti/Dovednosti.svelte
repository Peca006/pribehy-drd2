<script lang="ts">
  import { onMount } from 'svelte'
  import EmptyState from '../../ui/EmptyState.svelte'
  import Md from '../../ui/Md.svelte'
  import PageHeader from '../../ui/PageHeader.svelte'
  import { characterOf } from '../../core/character/model'
  import { listLogs } from '../../core/character/store'
  import type { Attribute } from '../../core/content/schema'
  import { professions } from '../../core/library.svelte'
  import { foldName } from '../../core/recipes/find'
  import { go } from '../../core/router.svelte'
  import { requestRoll } from '../characters/rollRequest.svelte'

  // Dovednosti: seznam dovedností ze všech povolání v nainstalovaných balíčcích. Dovednost smí použít kdokoli,
  // úroveň jejího povolání se do hodu doplní u vybrané postavy (nemá-li povolání, je 0).
  const ATTRS: Attribute[] = ['Tělo', 'Duše', 'Vliv']

  let query = $state('')
  let attr = $state<Attribute | ''>('')
  let prof = $state('')
  let chars = $state<{ id: string; name: string }[]>([])
  let who = $state('')

  onMount(async () => {
    chars = (await listLogs()).map((l) => ({ id: l.id, name: characterOf(l).name || 'Bez jména' }))
    if (chars.length === 1) who = chars[0].id
  })

  const rows = $derived(
    professions().flatMap((p) =>
      p.skills.map((s) => ({
        id: s.id,
        name: s.name,
        attribute: s.attribute,
        items: s.items ?? [],
        profession: p.name,
        professionId: p.id,
      })),
    ),
  )
  const profOptions = $derived(
    [...new Map(rows.map((r) => [r.professionId, r.profession])).entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'cs'),
    ),
  )
  const shown = $derived(
    rows
      .filter((r) => !attr || r.attribute === attr)
      .filter((r) => !prof || r.professionId === prof)
      .filter((r) => {
        const q = foldName(query.trim())
        return !q || foldName(r.name).includes(q) || foldName(r.items.join(' ')).includes(q)
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'cs')),
  )
  const filtered = $derived(!!attr || !!prof || !!query.trim())

  function roll(r: (typeof rows)[number]) {
    requestRoll('zkouska', r.name, { profession: r.professionId, attribute: r.attribute })
    go('postavy', who)
  }
</script>

<PageHeader title="Dovednosti" />

{#if !rows.length}
  <EmptyState art="kniha"
    >Žádné dovednosti. Nainstalujte balíček pravidel ve Sluj → Data.</EmptyState
  >
{:else}
  <div class="filters">
    <input
      type="search"
      bind:value={query}
      placeholder="Hledat v dovednostech"
      aria-label="Hledat v dovednostech"
    />
    <div class="chips" role="group" aria-label="Vlastnost">
      {#each ATTRS as a (a)}
        <button
          type="button"
          class:primary={attr === a}
          aria-pressed={attr === a}
          onclick={() => (attr = attr === a ? '' : a)}>{a}</button
        >
      {/each}
    </div>
    <select bind:value={prof} aria-label="Povolání">
      <option value="">Všechna povolání</option>
      {#each profOptions as [id, name] (id)}<option value={id}>{name}</option>{/each}
    </select>
  </div>

  <p class="muted">
    {shown.length}{filtered ? ` z ${rows.length}` : ''} dovedností.
    {#if chars.length > 1}
      Hodit za:
      <select bind:value={who} aria-label="Postava, která hází">
        <option value="">vyberte postavu</option>
        {#each chars as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
      </select>
    {:else if !chars.length}
      Pro hod je potřeba postava.
    {/if}
  </p>

  <ul class="list">
    {#each shown as r (r.id)}
      <li class="panel">
        <details>
          <summary>
            <strong>{r.name}</strong>
            <span class="muted">{r.profession}{r.attribute ? ` · ${r.attribute}` : ''}</span>
          </summary>
          {#if r.items.length}<Md text={r.items.map((i) => `- ${i}`).join('\n')} />{/if}
        </details>
        <button
          disabled={!who}
          title={who ? 'Přejít na postavu s předvyplněnou zkouškou' : 'Nejdřív vyberte postavu'}
          onclick={() => roll(r)}>Hodit…</button
        >
      </li>
    {:else}
      <li class="muted">Nic nevyhovuje filtrům.</li>
    {/each}
  </ul>
{/if}

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.5rem;
  }
  .filters input {
    flex: 1 1 14rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .list {
    list-style: none;
    padding: 0;
    display: grid;
    gap: 0.5rem;
  }
  .list li {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
    justify-content: space-between;
  }
  details {
    flex: 1;
    min-width: 0;
  }
  summary {
    cursor: pointer;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
  }
</style>
