<script lang="ts">
  import { encodeJson } from '../../core/character/share'
  import { shareFileName } from '../../core/shareFile'
  import { QR_CHUNK, splitForQr } from '../../core/character/qr'
  import { packMessage } from '../../core/audiogram/payload'
  import QrView from '../../ui/QrView.svelte'
  import AudioSend from '../../ui/audiogram/AudioSend.svelte'

  // Odeslání zásilky obsahu (výprava, dobrodružství, cizí postavy): soubor, zkopírovaný kód, Sdílet.
  // Příjemce ji otevře v Přijmout obsah (Sluj). Obsah je tajný jen vůči hráčům, posílá se jinému Průvodci.
  let {
    build,
    kind,
    name,
    label = 'Sdílet',
  }: {
    /** hodnota zásilky (obálka obsahu, balíček bestiáře…); kód z ní vznikne stlačením JSONu */
    build: () => unknown
    kind: 'vyprava' | 'dobrodruzstvi' | 'cizi-postavy' | 'zprava' | 'bytosti'
    name: string
    label?: string
  } = $props()

  let copied = $state(false)
  // QR a zvuk se sestaví až na vyžádání (obsah se tak vždy vezme aktuální)
  let preview = $state('')
  let showQr = $state(false)
  let showAudio = $state(false)
  let audioBytes = $state(0)
  const qrCount = $derived(preview ? splitForQr(preview).length : 0)
  // hrubý odhad: zvukem asi 1500 b/s po zahrnutí režie a potvrzování
  const audioSeconds = $derived(Math.ceil((audioBytes * 8) / 1500))
  $effect(() => {
    const c = preview
    if (c) packMessage(c).then((b) => (audioBytes = b.length))
  })
  async function toggle(which: 'qr' | 'audio') {
    const open = which === 'qr' ? !showQr : !showAudio
    if (which === 'qr') showQr = open
    else showAudio = open
    if (open) preview = await code()
  }
  let error = $state('')
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator
  const fileName = $derived(shareFileName(kind, name))

  async function code() {
    return encodeJson(build())
  }
  async function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([await code()], { type: 'text/plain' }))
    a.download = fileName
    a.click()
    URL.revokeObjectURL(a.href)
  }
  async function copy() {
    error = ''
    try {
      await navigator.clipboard.writeText(await code())
    } catch {
      error = 'Kód se nepodařilo zkopírovat, použijte Stáhnout soubor.'
      return
    }
    copied = true
    setTimeout(() => (copied = false), 2000)
  }
  async function share() {
    const text = await code()
    const file = new File([text], fileName, { type: 'text/plain' })
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ title: name, files: [file] })
      else await navigator.share({ title: name, text })
    } catch {
      /* uživatel sdílení zrušil */
    }
  }
</script>

<details class="send">
  <summary>{label}</summary>
  <p class="muted">
    Soubor či kód otevře příjemce ve Sluji → Přijmout obsah. U výprav se posílají i tajná pozadí a příhody;
    rozehraná vedení ne.
  </p>
  <p class="actions">
    <button onclick={() => toggle('qr')}>{showQr ? 'Skrýt QR' : 'Ukázat QR'}</button>
    <button onclick={() => toggle('audio')}>{showAudio ? 'Skrýt zvuk' : 'Vysílat zvukem'}</button>
    <button onclick={download}>Stáhnout soubor</button>
    <button onclick={copy}>{copied ? 'Zkopírováno ✓' : 'Zkopírovat kód'}</button>
    {#if canShare}<button onclick={share}>Sdílet…</button>{/if}
  </p>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if (showQr || showAudio) && preview}
    <p class="muted">
      Velikost kódu: {preview.length} znaků{preview.length > QR_CHUNK ? `, QR: ${qrCount} dílů` : ', QR: 1'}{audioBytes
        ? `, zvukem asi ${audioSeconds} s`
        : ''}.
      {#if qrCount > 8 || audioSeconds > 90}
        Obsah je velký, spolehlivější je soubor nebo text.
      {/if}
      Příjemce kód přijme ve Sluji → Přijmout obsah (kamera nebo zvuk).
    </p>
  {/if}
  {#if showQr && preview}<QrView code={preview} link={false} />{/if}
  {#if showAudio && preview}<AudioSend code={preview} />{/if}
</details>

<style>
  .send {
    margin: 0.5rem 0;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
</style>
