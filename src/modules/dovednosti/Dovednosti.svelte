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
  import { bySkillName, skillRows, type SkillRow } from '../../core/skills'
  import { go } from '../../core/router.svelte'
  import { requestRoll } from '../characters/rollRequest.svelte'

  // Dovednosti: seznam dovedností ze všech povolání v nainstalovaných balíčcích. Dovednost smí použít kdokoli,
  // úroveň jejího povolání se do hodu doplní u vybrané postavy (nemá-li povolání, je 0).
  const ATTRS: Attribute[] = ['Tělo', 'Duše', 'Vliv']

  let query = $state('')
  let attr = $state<Attribute | ''>('')
  let prof = $state('')
  let chars = $state<{ id: string; name: string; professions: Record<string, number> }[]>([])
  let who = $state('')
  let mine = $state(false)
  let domains = $state<string[]>([])

  onMount(async () => {
    chars = (await listLogs()).map((l) => {
      const c = characterOf(l)
      return { id: l.id, name: c.name || 'Bez jména', professions: c.professions }
    })
    if (chars.length === 1) who = chars[0].id
  })

  const rows = $derived(skillRows(professions()))
  /** povolání vybrané postavy (úroveň aspoň 1): jejich dovednosti se zvýrazní */
  const myProfs = $derived(
    new Set(
      Object.entries(chars.find((c) => c.id === who)?.professions ?? {})
        .filter(([, lvl]) => lvl > 0)
        .map(([id]) => id),
    ),
  )
  const isMine = (r: SkillRow) => myProfs.has(r.professionId)
  /** oblasti, které se ve vybraných dovednostech vyskytují (v pořadí podle počtu) */
  const domainOptions = $derived(
    [
      ...rows
        .flatMap((r) => r.domains)
        .reduce((m, d) => m.set(d, (m.get(d) ?? 0) + 1), new Map<string, number>()),
    ]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'cs'))
      .map(([d]) => d),
  )
  const toggleDomain = (d: string) =>
    (domains = domains.includes(d) ? domains.filter((x) => x !== d) : [...domains, d])
  const profOptions = $derived(
    [...new Map(rows.map((r) => [r.professionId, r.profession])).entries()].sort((a, b) =>
      a[1].localeCompare(b[1], 'cs'),
    ),
  )
  const shown = $derived(
    rows
      .filter((r) => !attr || r.attribute === attr)
      .filter((r) => !prof || r.professionId === prof)
      .filter((r) => !mine || isMine(r))
      .filter((r) => !domains.length || r.domains.some((d) => domains.includes(d)))
      .filter((r) => {
        const q = foldName(query.trim())
        return !q || foldName(r.name).includes(q) || foldName(r.items.join(' ')).includes(q)
      })
      .sort(bySkillName),
  )
  const activeCount = $derived([attr, prof, mine, domains.length].filter(Boolean).length)
  const filtered = $derived(!!attr || !!prof || !!query.trim() || mine || domains.length > 0)

  function roll(r: SkillRow) {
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
  </div>
  <details class="fpanel">
    <summary>Filtry{activeCount ? ` (${activeCount})` : ''}</summary>
    <div class="filters">
      <div class="chips" role="group" aria-label="Vlastnost">
        {#each ATTRS as a (a)}
          <button
            type="button"
            class:primary={attr === a}
            aria-pressed={attr === a}
            onclick={() => (attr = attr === a ? '' : a)}>{a}</button
          >
        {/each}
        <button
          type="button"
          class:primary={mine}
          aria-pressed={mine}
          disabled={!myProfs.size}
          title={myProfs.size
            ? 'Jen dovednosti povolání vybrané postavy'
            : 'Vyberte postavu s povoláním'}
          onclick={() => (mine = !mine)}>Moje povolání</button
        >
      </div>
      <div class="chips" role="group" aria-label="Oblast">
        {#each domainOptions as d (d)}
          <button
            type="button"
            class:primary={domains.includes(d)}
            aria-pressed={domains.includes(d)}
            onclick={() => toggleDomain(d)}>{d}</button
          >
        {/each}
      </div>
      <select bind:value={prof} aria-label="Povolání">
        <option value="">Všechna povolání</option>
        {#each profOptions as [id, name] (id)}<option value={id}>{name}</option>{/each}
      </select>
    </div>
  </details>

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
            <strong>{r.name}</strong>{#if isMine(r)}<span
                class="mine"
                title="Povolání vybrané postavy">★</span
              >{/if}
            <span class="muted"
              >{r.profession}{r.attribute ? ` · ${r.attribute}` : ''}{r.domains.length
                ? ` · ${r.domains.join(', ')}`
                : ''}</span
            >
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
  .mine {
    color: var(--drd-accent, currentColor);
    margin-left: 0.25rem;
  }
  .fpanel {
    margin-bottom: 0.5rem;
  }
  .fpanel summary {
    margin-bottom: 0.4rem;
  }
  .list details {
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
