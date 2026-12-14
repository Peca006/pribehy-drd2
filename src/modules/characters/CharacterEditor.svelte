<script lang="ts">
  import EmptyState from '../../ui/EmptyState.svelte'
  import PageHeader from '../../ui/PageHeader.svelte'
  import BackButton from '../../ui/BackButton.svelte'
  import { ask } from '../../core/confirm.svelte'
  import { onMount, tick } from 'svelte'
  import {
    clearCharacterDraft,
    loadCharacterDraft,
    saveCharacterDraft,
  } from '../../core/character/drafts'
  import {
    ATTRIBUTES,
    characterOf,
    eventsFor,
    type Character,
    type CharacterLog,
  } from '../../core/character/model'
  import { changesBetween } from '../../core/character/revisions'
  import { appendEvents, getLog } from '../../core/character/store'
  import { commonRaceAbilities, creationRules, professions, races } from '../../core/library.svelte'
  import { go } from '../../core/router.svelte'
  import { setAuthor, settings } from '../../core/settings.svelte'
  import {
    abilityGroups,
    effectiveAttributes,
    MAX_PROFESSION_LEVEL,
    orphanAbilities,
    professionUsage,
    toggleAbility,
    withItem,
    withNewScar,
    withProfessionLevel,
  } from '../../core/character/editor'
  import { UNIT_LABEL, UNIT_ORDER } from '../../core/character/cash'
  import { levelProblems } from '../../core/character/advance'
  import type { CheckContext } from '../../core/character/check'
  import CheckList from './CheckList.svelte'
  import { describeChange, nameOf, pathLabel } from './describe'

  // Úprava postavy po vytvoření: změny se dělají na návrhu (kopii postavy uložené v zařízení);
  // do deníku se zapíše až „Zveřejnit“, jako jedna revize s popisem.
  /** `section`: část formuláře, na kterou se po otevření skočí (vybava, pribeh, poznamky) */
  let { id, section }: { id: string; section?: string } = $props()

  let log = $state<CharacterLog | undefined>(undefined)
  let draft = $state<Character | undefined>(undefined)
  let base = $state(0)
  let note = $state('')
  let author = $state(settings.author)
  let resumed = $state(false)

  onMount(async () => {
    log = await getLog(id)
    if (!log) return
    const saved = loadCharacterDraft(id)
    if (saved) {
      draft = saved.character
      base = saved.base
      note = saved.note
      resumed = true
    } else {
      draft = structuredClone(characterOf(log))
      base = log.events.length
    }
    await tick()
    if (section) document.getElementById('uprav-' + section)?.scrollIntoView({ block: 'start' })
  })

  // každá změna se hned ukládá jako návrh
  $effect(() => {
    if (draft && log) saveCharacterDraft(id, base, $state.snapshot(draft) as Character, note)
  })

  const current = $derived(log ? characterOf(log) : undefined)
  const changes = $derived(current && draft ? changesBetween(current, draft) : [])
  const stale = $derived(!!log && base !== log.events.length)

  // --- nabídky z balíčků ---
  const race = $derived(races().find((r) => r.id === draft?.raceId))
  const commonAbilities = $derived(commonRaceAbilities())
  const groups = $derived(draft ? abilityGroups(draft, race, commonAbilities, professions()) : [])
  const orphan = $derived(draft ? orphanAbilities(draft, groups) : [])
  const rules = $derived(creationRules())
  const ctx = $derived<CheckContext | undefined>(
    rules ? { rules, professions: professions(), races: races(), commonAbilities } : undefined,
  )
  // nabídka nových povolání: ta, na která postava (ještě) nemá, zůstanou vidět, ale zašedlá a s důvodem
  const addable = $derived(
    professions()
      .filter((p) => draft && !(p.id in draft.professions))
      .map((p) => ({
        p,
        problems: draft && ctx && p.kind !== 'mistrovske' ? levelProblems(draft, ctx, p.id) : [],
      })),
  )
  const addProblems = $derived(addable.find((x) => x.p.id === adding)?.problems ?? [])
  const usage = (pid: string) => {
    const p = professions().find((x) => x.id === pid)
    return draft && rules && p ? professionUsage(draft, p, rules) : undefined
  }
  let adding = $state('')
  let newItem = $state('')

  const toggle = (abilityId: string) => draft && (draft = toggleAbility(draft, abilityId))
  const setLevel = (pid: string, level: number) => draft && (draft = withProfessionLevel(draft, pid, level))
  const addScar = () => draft && (draft = withNewScar(draft))
  const effective = $derived(draft ? effectiveAttributes(draft) : ({} as Record<string, number>))
  function addItem() {
    if (!draft || !newItem.trim()) return
    draft = withItem(draft, newItem)
    newItem = ''
  }

  async function publish() {
    if (!log || !current || !draft || !changes.length || !note.trim()) return
    setAuthor(author)
    const events = eventsFor(
      current,
      $state.snapshot(draft) as Character,
      settings.author,
      note.trim(),
    )
    await appendEvents(id, events)
    clearCharacterDraft(id)
    go('postavy', id)
  }
  async function discard() {
    if (
      !(await ask('Postava zůstane, jak je.', {
        title: 'Zahodit rozpracované úpravy?',
        ok: 'Zahodit',
      }))
    )
      return
    clearCharacterDraft(id)
    go('postavy', id)
  }
</script>

<nav><BackButton fallback={'#/postavy/' + id} /></nav>

{#if !log}
  <p class="muted">Postava nenalezena. <a href="#/postavy">Zpět</a></p>
{:else if draft}
  <PageHeader title="Úprava postavy" />
  <p class="muted">
    Změny se ukládají jako návrh jen v tomto zařízení. Do historie postavy se zapíšou až po
    <strong>Zveřejnit</strong>, jako jedna revize.
  </p>
  {#if resumed}<p class="panel" role="status">Pokračujete v rozpracované úpravě.</p>{/if}
  {#if stale}
    <p class="panel error" role="alert">
      Postava se od vzniku návrhu změnila. Při zveřejnění se hodnoty z návrhu přepíšou.
    </p>
  {/if}

  <CheckList character={draft} baseline={current} title="Kontrola postavy (průběžně)" />

  <h2>Základ</h2>
  <label>Jméno <input bind:value={draft.name} /></label>
  <label>Koncept <input bind:value={draft.concept} /></label>

  <h2>Zdatnost</h2>
  <div class="grid">
    {#each ATTRIBUTES as a}
      <label>{a} <input type="number" min="0" max="20" bind:value={draft.attributes[a]} /></label>
    {/each}
  </div>

  <h2>Povolání</h2>
  {#each Object.keys(draft.professions) as pid (pid)}
    <div class="row">
      <span>{nameOf(pid)}</span>
      <button onclick={() => setLevel(pid, draft!.professions[pid] - 1)} aria-label="Snížit úroveň"
        >−</button
      >
      <strong>{draft.professions[pid]}</strong>
      <button
        onclick={() => setLevel(pid, draft!.professions[pid] + 1)}
        disabled={draft.professions[pid] >= MAX_PROFESSION_LEVEL}
        aria-label="Zvýšit úroveň"
        title={draft.professions[pid] >= MAX_PROFESSION_LEVEL
          ? `Nejvyšší úroveň povolání je ${MAX_PROFESSION_LEVEL}.`
          : undefined}>+</button
      >
    </div>
  {/each}
  {#if addable.length}
    <div class="row">
      <select bind:value={adding} aria-label="Přidat povolání">
        <option value="">Přidat povolání…</option>
        {#each addable as { p, problems }}
          <option value={p.id} disabled={problems.length > 0}
            >{p.name}{problems.length ? ' – zatím nelze (' + p.requires?.map((r) => nameOf(r)).join(' + ') + ')' : ''}</option
          >
        {/each}
      </select>
      <button
        disabled={!adding || addProblems.length > 0}
        onclick={() => {
          setLevel(adding, 1)
          adding = ''
        }}>Přidat</button
      >
    </div>
  {/if}

  <h2>Zvláštní schopnosti</h2>
  {#each groups as g}
    {@const u = g.professionId ? usage(g.professionId) : undefined}
    <h3>
      {g.title}
      {#if u}
        <span class={u.state === 'ok' ? 'muted' : u.state === 'over' ? 'error' : 'warn'}
          >– vybráno {u.have} z {u.allowed}{u.state === 'over' ? ' (víc, než úroveň dovoluje)' : ''}</span
        >
      {/if}
    </h3>
    {#each g.abilities as a (a.id)}
      <label class="check">
        <input
          type="checkbox"
          checked={draft.abilities.includes(a.id)}
          onchange={() => toggle(a.id)}
        />
        {a.name}{#if a.attribute}<span class="muted"> ({a.attribute})</span>{/if}
      </label>
    {/each}
  {/each}
  {#if orphan.length}
    <h3>Ostatní</h3>
    {#each orphan as a}
      <label class="check">
        <input type="checkbox" checked onchange={() => toggle(a)} />
        {nameOf(a)}
      </label>
    {/each}
  {/if}
  <label>Druh zbraně (Rodová zbraň) <input bind:value={draft.weaponKind} /></label>

  <h2 id="uprav-pribeh">Povahový rys a příběh</h2>
  <label>Povahový rys <input bind:value={draft.trait} /></label>
  <label>Jak se stal hrdinou <textarea rows="4" bind:value={draft.heroStory}></textarea></label>

  <h2 id="uprav-vybava">Výbava</h2>
  {#each draft.equipment as _, i}
    <div class="row">
      <input bind:value={draft.equipment[i]} aria-label={`Položka ${i + 1}`} />
      <button
        onclick={() => (draft!.equipment = draft!.equipment.filter((__, j) => j !== i))}
        aria-label="Odebrat položku">✕</button
      >
    </div>
  {/each}
  <div class="row">
    <input
      bind:value={newItem}
      placeholder="Nová položka…"
      aria-label="Nová položka výbavy"
      onkeydown={(e) => e.key === 'Enter' && addItem()}
    />
    <button disabled={!newItem.trim()} onclick={addItem}>Přidat</button>
  </div>
  <div class="cash-edit">
    <span>Hotovost</span>
    {#each UNIT_ORDER as u}
      <label>
        {UNIT_LABEL[u]} <input type="number" min="0" step="1" bind:value={draft.cash[u]} />
      </label>
    {/each}
  </div>

  <h2>Zkušenosti</h2>
  <label>
    Nespotřebované body zkušeností <input type="number" min="0" bind:value={draft.xp} />
    <span class="muted">(12 bodů = jedno zlepšení, viz Postup)</span>
  </label>

  <h2>Jizvy</h2>
  <p class="muted">
    Jizva snižuje zdatnost své vlastnosti o svou závažnost (a blokuje obnovu příslušných Zdrojů).
    Vyléčená jizva se odebere.
  </p>
  {#each draft.scars as scar, i (scar.id)}
    <div class="row">
      <select bind:value={scar.attribute} aria-label="Vlastnost jizvy">
        {#each ATTRIBUTES as a}<option value={a}>{a}</option>{/each}
      </select>
      <input
        type="number"
        min="1"
        max="5"
        bind:value={scar.severity}
        aria-label="Závažnost jizvy"
        class="narrow"
      />
      <input bind:value={scar.note} placeholder="čím, jak se projevuje" aria-label="Popis jizvy" />
      <button
        onclick={() => (draft!.scars = draft!.scars.filter((_, j) => j !== i))}
        aria-label="Odebrat jizvu">✕</button
      >
    </div>
  {/each}
  <p><button onclick={addScar}>+ Přidat jizvu</button></p>
  {#if draft.scars.length}
    <p class="muted">
      Zdatnost po jizvách: {ATTRIBUTES.map((a) => `${a} ${effective[a]}`).join(', ')}
    </p>
  {/if}

  <h2 id="uprav-poznamky">Poznámky</h2>
  <textarea rows="5" bind:value={draft.notes} aria-label="Poznámky"></textarea>

  <h2>Zveřejnit</h2>
  {#if changes.length}
    <ul class="preview">
      {#each changes as c}
        <li>
          <span class="muted">{pathLabel(c.path)}:</span>
          {#each describeChange(c) as line}<div>{line}</div>{/each}
        </li>
      {/each}
    </ul>
  {:else}
    <EmptyState>Zatím žádná změna proti postavě.</EmptyState>
  {/if}
  <CheckList character={draft} baseline={current} title="Kontrola upravené postavy" />
  <label>
    Popis změny (povinný) <input
      bind:value={note}
      placeholder="např. Koupil jsem meč, přestup na 2. úroveň"
    />
  </label>
  <label>Podepsat jako <input bind:value={author} /></label>
  <p class="actions">
    <button class="primary" disabled={!changes.length || !note.trim()} onclick={publish}
      >Zveřejnit</button
    >
    <button onclick={discard}>Zahodit návrh</button>
  </p>
{/if}

<style>
  .cash-edit {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    align-items: center;
  }
  .cash-edit input {
    width: 6rem;
  }
  nav {
    margin-bottom: var(--drd-gap);
  }
  label {
    display: block;
    margin: 0.6rem 0;
  }
  .grid {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
  }
  .grid label {
    flex: 1 1 6rem;
  }
  .row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin: 0.35rem 0;
  }
  .narrow {
    max-width: 4.5rem;
    flex: 0 0 auto !important;
  }
  .row input,
  .row select,
  .row span {
    flex: 1;
  }
  .check {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin: 0.3rem 0;
  }
  .check input {
    width: auto;
    min-height: 0;
  }
  .warn {
    color: var(--drd-accent);
  }
  .preview {
    list-style: none;
    padding-left: 0.5rem;
    font-size: 0.9rem;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
</style>
