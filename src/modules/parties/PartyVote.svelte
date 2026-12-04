<script lang="ts">
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import Arrow from '../../ui/Arrow.svelte'
  import { onMount } from 'svelte'
  import { encodeBundle } from '../../core/character/share'
  import { shareFileName } from '../../core/shareFile'
  import { QR_CHUNK, splitForQr } from '../../core/character/qr'
  import { roleOf, type Party, type VoteReason } from '../../core/party/model'
  import { buildVoteBundle, guessMe, VOTE_REASONS, type MeGuess } from '../../core/party/votes'
  import { listLogs } from '../../core/character/store'
  import { settings } from '../../core/settings.svelte'
  import { getParty, saveParty } from '../../core/party/store'
  import QrView from '../../ui/QrView.svelte'
  import AudioSend from '../../ui/audiogram/AudioSend.svelte'

  // Hlas hráče o bonusových zkušenostech: komu a proč. Hráč ho pošle Průvodci (kód, QR, zvuk, soubor); Průvodce
  // hlasy sečte a přebytek nad 2 body na hráče rozdá. Od koho body jsou, se nikde neukazuje.
  let { id }: { id: string } = $props()

  let party = $state.raw<Party | undefined>(undefined)
  let me = $state('')
  let to = $state('')
  let why = $state<VoteReason>('role')
  let code = $state('')
  let showQr = $state(false)
  let showAudio = $state(false)
  let copied = $state(false)
  let copyFailed = $state(false)

  let guess = $state<MeGuess>({ candidates: [] })
  let guessed = $state<'postava' | 'jmeno' | ''>('')
  onMount(async () => {
    party = await getParty(id)
    me = party?.me && party.members.some((m) => m.id === party!.me) ? party.me : ''
    if (party && !me) {
      guess = guessMe(party, new Set((await listLogs()).map((l) => l.id)), settings.author)
      if (guess.id) {
        guessed = guess.how ?? ''
        await pickMe(guess.id)
      }
    }
  })
  const nameMissing = $derived(settings.author.trim() === '' || settings.author === 'hráč')

  const gm = $derived(party ? roleOf(party) === 'pruvodce' : false)
  const others = $derived(party?.members.filter((m) => m.id !== me) ?? [])
  const bundle = $derived(
    party && me && to ? buildVoteBundle({ ...party, me }, to, why) : undefined,
  )
  $effect(() => {
    const b = bundle
    if (b) encodeBundle(b).then((c) => (code = c))
    else code = ''
  })
  const qrCount = $derived(splitForQr(code).length)

  async function pickMe(v: string) {
    me = v
    if (to === v) to = ''
    if (party) {
      party = { ...party, me: v }
      await saveParty(party)
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      copyFailed = true
      return
    }
    copyFailed = false
    copied = true
    setTimeout(() => (copied = false), 2000)
  }
  const fileName = () => shareFileName('hlas', party?.name ?? '')
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }))
    a.download = fileName()
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  async function share() {
    const file = new File([code], fileName(), { type: 'text/plain' })
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ title: 'Hlas o zkušenostech', files: [file] })
      else await navigator.share({ title: 'Hlas o zkušenostech', text: code })
    } catch {
      /* zrušeno */
    }
  }
</script>

<nav><a class="btn" href={'#/druziny/' + id}><Arrow dir="left" /> Zpět</a></nav>

{#if !party}
  <p class="muted">Družina nenalezena. <a href="#/druziny">Zpět na seznam</a></p>
{:else if gm}
  <p class="muted">
    Průvodce svůj hlas zadává rovnou v novém sezení. Hlasy hráčů přijímá v Postavy → Import.
  </p>
{:else}
  <HelpHeading level={1} title={`Hlas o zkušenostech: ${party.name}`} topic="hlasovani" />
  <p class="muted">
    Po sezení můžeš dát jeden bod zkušeností jinému hráči za hraní role, spolupráci nebo rozvíjení
    příběhu. Pošli ho Průvodci; ten hlasy sečte a nikomu neukáže, kdo koho vybral.
  </p>
  <label>
    Kdo jsi
    <select value={me} onchange={(e) => pickMe(e.currentTarget.value)} aria-label="Kdo jsi">
      <option value="">Vyber sebe…</option>
      {#each guess.candidates.length ? party.members.filter((m) => guess.candidates.includes(m.id)) : party.members as m (m.id)}
        <option value={m.id}>{m.name}</option>
      {/each}
    </select>
  </label>
  {#if guessed}
    <p class="muted" role="status">
      Poznal jsem tě {guessed === 'postava' ? 'podle postavy, kterou máš v zařízení' : 'podle jména v nastavení'}. Změnit můžeš výběrem výše.
    </p>
  {:else if !me && nameMissing}
    <p class="muted" role="status">
      Nemáš nastavené jméno hráče, takže tě aplikace nepozná sama. Vyplň ho v
      <a href="#/knihovna/dilna">Nastavení</a> (stejně jako ho používají ostatní v družině) nebo vyber sebe ručně.
    </p>
  {/if}
  {#if me}
    <label>
      Komu dáváš bod
      <select bind:value={to} aria-label="Komu dáváš bod">
        <option value="">Vyber hráče…</option>
        {#each others as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
      </select>
    </label>
    <fieldset>
      <legend>Za co</legend>
      {#each VOTE_REASONS as r (r.id)}
        <label class="check"><input type="radio" bind:group={why} value={r.id} /> {r.label}</label>
      {/each}
    </fieldset>
  {/if}

  {#if code}
    <h2>Odeslat Průvodci</h2>
    <p class="muted">
      Velikost kódu: {code.length} znaků{code.length > QR_CHUNK ? `, QR: ${qrCount}` : ''}. Po
      odeslání ho Průvodce přijme v Postavy → Import.
    </p>
    <textarea rows="3" readonly value={code} aria-label="Kód hlasu"></textarea>
    <p class="actions">
      <button class="primary" onclick={() => (showQr = !showQr)}>{showQr ? 'Skrýt QR' : 'Ukázat QR'}</button>
      <button onclick={() => (showAudio = !showAudio)}>{showAudio ? 'Skrýt zvuk' : 'Vysílat zvukem'}</button>
      <button onclick={copy}>{copied ? 'Zkopírováno ✓' : 'Zkopírovat kód'}</button>
      <button onclick={download}>Stáhnout soubor</button>
      {#if canShare}<button onclick={share}>Sdílet…</button>{/if}
    </p>
    {#if copyFailed}<p class="error" role="alert">
        Kopírování není povoleno, použij soubor nebo QR.
      </p>{/if}
    {#if showQr}<QrView {code} link={false} />{/if}
    {#if showAudio}<AudioSend {code} />{/if}
  {/if}
{/if}

<style>
  nav {
    margin-bottom: var(--drd-gap);
  }
  fieldset {
    border: 0;
    padding: 0;
    margin: 0.5rem 0;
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
  textarea {
    font-family: monospace;
    font-size: 0.75rem;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
</style>
