<script lang="ts">
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import Arrow from '../../ui/Arrow.svelte'
  import { onMount } from 'svelte'
  import { appendEvents, getLog } from '../../core/character/store'
  import { characterOf, eventsFor } from '../../core/character/model'
  import {
    baseXpOf,
    GM_VOTE,
    newPartyId,
    roleOf,
    sessionAward,
    tallyVotes,
    XP_REWARD_MAX,
    type JournalEntry,
    type Party,
    type VoteReason,
  } from '../../core/party/model'
  import { getParty, saveParty } from '../../core/party/store'
  import {
    extraRoom,
    reasonLabel,
    summarizeVotes,
    VOTE_REASONS,
    withBoost,
    withExtra,
    withoutVotes,
  } from '../../core/party/votes'
  import { go } from '../../core/router.svelte'
  import { settings } from '../../core/settings.svelte'

  // Zápis ze sezení: kdo byl přítomen, odměny od ostatních a shrnutí. Pravidlo: každý přítomný dostane 4 body
  // zkušeností, každý hráč (i Průvodce) může udělit 1 bod za odměnu, nejvýš 2 body odměny na hráče.
  let { id }: { id: string } = $props()

  let party = $state<Party | undefined>(undefined)
  let title = $state('')
  let date = $state(new Date().toISOString().slice(0, 10))
  let text = $state('')
  let attended = $state<Record<string, boolean>>({})
  let reward = $state<Record<string, number>>({})
  // tajné odměny: každý dá jeden bod, součty se ukážou až po odkrytí
  let secret = $state(false)
  let votes = $state<Record<string, string>>({})
  let whys = $state<Record<string, VoteReason>>({})
  // přebytek hlasů nad 2 body na hráče, který rozděluje Průvodce
  let extra = $state<Record<string, number>>({})
  // boost: ruční odměna člena (např. hráč bez zařízení, veřejné hlasování u stolu), přebíjí hlasy
  let boost = $state<Record<string, number | undefined>>({})
  // hlasy došlé od hráčů zařízením (kdo hlasoval, se zobrazí jen jako „přijato“)
  let received = $state<Record<string, boolean>>({})
  let voting = $state('')
  let revealed = $state(false)
  let apply = $state(true)
  let busy = $state(false)

  onMount(async () => {
    party = await getParty(id)
    if (!party) return
    title = `Sezení ${party.journal.filter((e) => e.session).length + 1}`
    attended = Object.fromEntries(party.members.map((m) => [m.id, true]))
    for (const [giver, v] of Object.entries(party.votes ?? {})) {
      votes[giver] = v.to
      whys[giver] = v.why
      received[giver] = true
      secret = true
    }
  })

  const present = $derived(
    new Set(
      Object.entries(attended)
        .filter(([, v]) => v)
        .map(([k]) => k),
    ),
  )
  const base = $derived(party ? baseXpOf(party) : 4)
  const tally = $derived(
    party ? tallyVotes(party.members, present, votes) : { reward: {}, problems: [] },
  )
  const voteMap = $derived(
    Object.fromEntries(
      Object.entries(votes)
        .filter(([, to]) => to)
        .map(([g, to]) => [g, { to, why: whys[g] ?? ('role' as VoteReason) }]),
    ),
  )
  const summary = $derived(
    party
      ? summarizeVotes(party.members, present, voteMap)
      : { reward: {}, excess: 0, reasons: {} },
  )
  const effectiveReward = $derived(secret ? withBoost(withExtra(summary, extra), boost) : reward)
  const extraGiven = $derived(Object.values(extra).reduce((a, b) => a + b, 0))
  const award = $derived(
    party ? sessionAward(party.members, present, effectiveReward, base) : { xp: {}, problems: [] },
  )
  const givers = $derived([
    { id: GM_VOTE, name: 'Průvodce' },
    ...(party?.members.filter((m) => present.has(m.id)) ?? []),
  ])

  async function save() {
    if (!party || busy) return
    busy = true
    const applied: string[] = []
    if (apply)
      for (const m of party.members) {
        const n = award.xp[m.id]
        if (!m.characterId || !n) continue
        const log = await getLog(m.characterId)
        if (!log) continue
        const before = characterOf(log)
        await appendEvents(
          m.characterId,
          eventsFor(
            before,
            { ...before, xp: before.xp + n },
            settings.author,
            `Zkušenosti za sezení „${title.trim() || 'Sezení'}“ (+${n})`,
          ),
        )
        applied.push(m.id)
      }
    const entry: JournalEntry = {
      id: newPartyId(),
      at: new Date(`${date}T12:00:00`).toISOString(),
      by: settings.author,
      title: title.trim() || 'Sezení',
      text: text.trim(),
      session: { xp: { ...award.xp }, applied },
    }
    party.journal = [entry, ...party.journal].sort((a, b) => b.at.localeCompare(a.at))
    await saveParty(withoutVotes($state.snapshot(party) as Party))
    go('druziny', party.id)
  }
</script>

<nav><a class="btn" href={'#/druziny/' + id}><Arrow dir="left" /> Zpět</a></nav>

{#if !party}
  <p class="muted">Družina nenalezena. <a href="#/druziny">Zpět na seznam</a></p>
{:else if roleOf(party) !== 'pruvodce'}
  <p class="muted">Sezení zapisuje a zkušenosti rozděluje Průvodce družiny.</p>
  <p><a class="btn" href={'#/druziny/' + id}><Arrow dir="left" /> Zpět</a></p>
{:else}
  <HelpHeading level={1} title="Nové sezení" topic="sezeni" />
  <label>Název <input bind:value={title} /></label>
  <label>Datum <input type="date" bind:value={date} /></label>

  <h2>Přítomní a odměny</h2>
  <p class="muted">
    Za účast {base} body{#if base !== 4}
      (rychlost postupu družiny){/if}. Odměnu (nejvýš {XP_REWARD_MAX} body na hráče) uděluje každý hráč
    i Průvodce vždy jedním bodem za hraní role, spolupráci nebo rozvíjení příběhu.
  </p>
  <label class="check">
    <input type="checkbox" bind:checked={secret} />
    <span>Tajné odměny (každý vybere sám, kdo se mu líbil; zapíšou se jen součty)</span>
  </label>
  {#each party.members as m (m.id)}
    <div class="row" class:off={!attended[m.id]}>
      <label class="check">
        <input type="checkbox" bind:checked={attended[m.id]} />
        <span>{m.name}</span>
      </label>
      {#if attended[m.id]}
        {#if !secret}
          <span class="stepper">
            <button
              onclick={() => (reward[m.id] = Math.max(0, (reward[m.id] ?? 0) - 1))}
              aria-label={`Ubrat odměnu ${m.name}`}>−</button
            >
            <output>{reward[m.id] ?? 0}</output>
            <button
              onclick={() => (reward[m.id] = Math.min(XP_REWARD_MAX, (reward[m.id] ?? 0) + 1))}
              aria-label={`Přidat odměnu ${m.name}`}>+</button
            >
          </span>
        {/if}
        {#if !secret || revealed}<strong class="total">+{award.xp[m.id]}</strong>{/if}
      {/if}
    </div>
  {:else}
    <p class="muted">Družina nemá členy. <a href={'#/druziny/' + id}>Přidejte je</a>.</p>
  {/each}

  {#if secret}
    <h3>Hlasování</h3>
    <p class="muted">
      Hlasy hráčů přijmi v Postavy → Import (zobrazí se „přijato“) nebo zařízení předávejte po
      jednom. Zadaný hlas se hned zakryje; kdo koho vybral, se nikam nezapíše. Hráč může dostat za
      odměnu nejvýš {XP_REWARD_MAX} body, přebytek rozdáš po odkrytí součtů.
    </p>
    {#each givers as g (g.id)}
      <div class="row">
        <span>{g.name}</span>
        {#if votes[g.id] && voting !== g.id}
          <span>
            {received[g.id] ? 'přijato ✓' : 'zadáno ✓'}
            <button onclick={() => (voting = g.id)}>Změnit</button>
          </span>
        {:else}
          <span class="stepper">
            <select
              value={votes[g.id] ?? ''}
              onchange={(e) => {
                votes[g.id] = e.currentTarget.value
                received[g.id] = false
                voting = ''
              }}
              aria-label={`Hlas: ${g.name}`}
            >
              <option value="">Koho odměnit…</option>
              {#each party.members.filter((m) => present.has(m.id) && m.id !== g.id) as m (m.id)}
                <option value={m.id}>{m.name}</option>
              {/each}
            </select>
            <select
              value={whys[g.id] ?? 'role'}
              onchange={(e) => (whys[g.id] = e.currentTarget.value as VoteReason)}
              aria-label={`Důvod hlasu: ${g.name}`}
            >
              {#each VOTE_REASONS as r (r.id)}<option value={r.id}>{r.label}</option>{/each}
            </select>
          </span>
        {/if}
      </div>
    {/each}
    <button onclick={() => (revealed = !revealed)}>
      {revealed ? 'Skrýt součty' : 'Odkrýt součty'}
    </button>
    {#if revealed}
      {#each tally.problems as p}<p class="error" role="alert">{p}</p>{/each}
      <h3>Součty hlasů</h3>
      {#each party.members.filter((m) => present.has(m.id)) as m (m.id)}
        <div class="row">
          <span>
            {m.name}: {summary.reward[m.id] ?? 0}
            {#if summary.reasons[m.id]}
              <span class="muted">
                ({Object.entries(summary.reasons[m.id])
                  .map(([why, n]) => `${reasonLabel(why as VoteReason)}${n > 1 ? ' ×' + n : ''}`)
                  .join(', ')})
              </span>
            {/if}
          </span>
          <span class="stepper">
            {#if boost[m.id] === undefined}
              <button
                onclick={() => (boost[m.id] = withExtra(summary, extra)[m.id] ?? 0)}
                aria-label={`Boost ${m.name}`}>Boost</button
              >
            {:else}
              <button
                onclick={() => (boost[m.id] = Math.max(0, (boost[m.id] ?? 0) - 1))}
                aria-label={`Ubrat boost ${m.name}`}>−</button
              >
              <output>{boost[m.id]}</output>
              <button
                onclick={() => (boost[m.id] = Math.min(XP_REWARD_MAX, (boost[m.id] ?? 0) + 1))}
                aria-label={`Přidat boost ${m.name}`}>+</button
              >
              <button onclick={() => (boost[m.id] = undefined)} aria-label={`Zrušit boost ${m.name}`}>✕</button>
            {/if}
          </span>
          {#if summary.excess > 0 && boost[m.id] === undefined}
            <span class="stepper">
              <button
                onclick={() => (extra[m.id] = Math.max(0, (extra[m.id] ?? 0) - 1))}
                disabled={!extra[m.id]}
                aria-label={`Ubrat z přebytku ${m.name}`}>−</button
              >
              <output>{extra[m.id] ?? 0}</output>
              <button
                onclick={() => (extra[m.id] = (extra[m.id] ?? 0) + 1)}
                disabled={extraRoom(summary, extra, m.id) < 1}
                aria-label={`Přidat z přebytku ${m.name}`}>+</button
              >
            </span>
          {/if}
        </div>
      {/each}
      <p class="muted">
        Boost nastaví odměnu člena ručně (0 až {XP_REWARD_MAX}), třeba hráči bez zařízení po
        veřejném hlasování.
      </p>
      {#if summary.excess > 0}
        <p class="muted">
          Přebývá {summary.excess} {summary.excess === 1 ? 'bod' : 'body'} nad strop {XP_REWARD_MAX}.
          Rozdáno {extraGiven}; dostat je mohou jen hráči, kteří ještě nemají {XP_REWARD_MAX} body.
        </p>
      {/if}
    {/if}
  {/if}
  {#each award.problems as p}<p class="error" role="alert">{p}</p>{/each}

  <label class="check">
    <input type="checkbox" bind:checked={apply} />
    <span>Rovnou připsat body postavám, které jsou v tomto zařízení</span>
  </label>

  <h2>Shrnutí sezení</h2>
  <textarea
    rows="6"
    bind:value={text}
    placeholder="Co se na sezení stalo…"
    aria-label="Shrnutí sezení"
  ></textarea>

  <p class="actions">
    <button class="primary" disabled={busy || !present.size} onclick={save}
      >Zapsat do žurnálu</button
    >
  </p>
{/if}

<style>
  nav {
    margin-bottom: var(--drd-gap);
  }
  label {
    display: block;
    margin: 0.5rem 0;
  }
  .row {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    justify-content: space-between;
    margin: 0.35rem 0;
  }
  .row.off {
    opacity: 0.55;
  }
  .check {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .check input {
    width: auto;
    min-height: 0;
  }
  .stepper {
    display: inline-flex;
    gap: 0.25rem;
    align-items: center;
  }
  output {
    min-width: 1.5rem;
    text-align: center;
  }
  .total {
    min-width: 2.5rem;
    text-align: right;
    color: var(--drd-accent);
  }
</style>
