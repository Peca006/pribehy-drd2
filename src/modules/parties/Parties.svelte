<script lang="ts">
  import EmptyState from '../../ui/EmptyState.svelte'
  import PageHeader from '../../ui/PageHeader.svelte'
  import { emptyParty, type Party } from '../../core/party/model'
  import { listParties, saveParty } from '../../core/party/store'
  import { go } from '../../core/router.svelte'
  import Conflict from './Conflict.svelte'
  import Game from './Game.svelte'
  import PartyShare from './PartyShare.svelte'
  import PartyVote from './PartyVote.svelte'
  import PartyView from './PartyView.svelte'
  import SessionForm from './SessionForm.svelte'

  // params: [] = seznam družin, [id] = družina, [id, 'sezeni'] = nové sezení, [id, 'sdilet'] = sdílení, [id, 'hra'] = časomíra sezení, [id, 'hlas'] = hlas hráče o zkušenostech
  let { params }: { params: string[] } = $props()

  let parties = $state.raw<Party[]>([])
  let name = $state('')
  let nameInput = $state<HTMLInputElement>()
  const load = async () =>
    (parties = (await listParties()).sort((a, b) => b.updated.localeCompare(a.updated)))
  // seznam se načte při každém zobrazení (komponenta zůstává i při přechodu na družinu a zpět, takže jen `onMount` nestačí:
  // smazaná nebo nově založená družina by v seznamu chyběla či přebývala)
  $effect(() => {
    if (!params[0]) void load()
  })

  async function create() {
    const p = emptyParty(name.trim() || 'Nová družina')
    await saveParty(p)
    name = ''
    go('druziny', p.id)
  }
</script>

{#if params[0] && params[1] === 'sezeni'}
  <SessionForm id={params[0]} />
{:else if params[0] && params[1] === 'hra'}
  <Game id={params[0]} />
{:else if params[0] && params[1] === 'konflikt'}
  <Conflict id={params[0]} />
{:else if params[0] && params[1] === 'hlas'}
  <PartyVote id={params[0]} />
{:else if params[0] && params[1] === 'sdilet'}
  <PartyShare id={params[0]} />
{:else if params[0]}
  <PartyView id={params[0]} />
{:else}
  <PageHeader title="Družiny" />
  <p class="muted">
    Družina sdružuje postavy hráčů, vede žurnál dobrodružství a rozděluje zkušenosti za sezení.
  </p>
  {#each parties as p (p.id)}
    <a class="btn panel row" href={'#/druziny/' + p.id}>
      <strong>{p.name}</strong>
      <span class="muted"
        >{p.role === 'hrac' ? 'kopie od Průvodce · ' : ''}členů: {p.members.length} · zápisů v žurnálu:
        {p.journal.length}</span
      >
    </a>
  {:else}
    <EmptyState art="druzina">
      Zatím žádná družina.
      {#snippet action()}<button class="primary" onclick={() => nameInput?.focus()}>Založit družinu</button>{/snippet}
    </EmptyState>
  {/each}
  <div class="new">
    <input
      bind:this={nameInput}
      bind:value={name}
      placeholder="Název nové družiny"
      aria-label="Název nové družiny"
      onkeydown={(e) => e.key === 'Enter' && create()}
    />
    <button class="primary" onclick={create}>Nová</button>
  </div>
  <p><a class="btn" href="#/prijmout">Přijmout družinu nebo postavu</a></p>
{/if}

<style>
  .row {
    display: flex;
    flex-direction: column;
    margin: 0.5rem 0;
  }
  .new {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
  }
  .new input {
    flex: 1;
  }
</style>
