<script lang="ts">
  import { onDestroy } from 'svelte'
  import { decodeJson, encodeJson } from '../../core/character/share'
  import { fromScan, loadAssembler, saveAssembler, splitForQr } from '../../core/character/qr'
  import { selectedPair, summarizeSdp, waitForIce, type SdpSummary } from '../../core/webrtc/probe'
  import { codeToSdp, sdpToCode } from '../../core/webrtc/sdpPack'
  import { AudioSession, audioSupported, receiveByAudio, sendByAudio, type AudioStatus, type InputLevel } from '../../core/audiogram/audio'
  import { packMessage, unpackMessage } from '../../core/audiogram/payload'
  import LevelMeter from '../audiogram/LevelMeter.svelte'
  import QrScanner from '../QrScanner.svelte'
  import QrView from '../QrView.svelte'

  // Zkušební stránka průzkumu WebRTC (PLAN-WEBRTC.md, etapa 0). Propojí zařízení bez serveru: A (Průvodce, „hub“)
  // vytvoří nabídku, B ji načte (QR nebo zvuk) a vrátí odpověď. A může stejně přidat další zařízení B, každé má
  // vlastní spojení (hvězda kolem A). Zprávy od A jdou všem, zprávy od B dostane A a přepošle ostatním.
  // Po průzkumu se odstraní.

  type Role = '' | 'A' | 'B'
  interface PeerView {
    id: number
    label: string
    connection: string
    ice: string
    channel: string
    pair: string
    rtt: number | undefined
    lost: number
  }
  interface Peer {
    v: PeerView
    pc: RTCPeerConnection
    dc?: RTCDataChannel
    timer?: ReturnType<typeof setInterval>
    pending: Map<number, number>
    seq: number
  }

  let role = $state<Role>('')
  let stun = $state(false)
  let busyN = $state(0)
  const busy = $derived(busyN > 0)
  let via = $state<'' | 'qr' | 'audio'>('')
  let answered = false
  let audioStatus = $state<AudioStatus | undefined>(undefined)
  let level = $state<InputLevel | undefined>(undefined)
  let abort: AbortController | undefined
  /** jedna zvuková relace na celé navazování: nový AudioContext mimo klepnutí by iOS nechal ztlumený */
  let sess: AudioSession | undefined
  let error = $state('')
  let offerCode = $state('')
  let answerCode = $state('')
  let incoming = $state('')
  let summaryOut = $state.raw<SdpSummary | undefined>(undefined)
  let log = $state<string[]>([])
  let msg = $state('')
  let scanning = $state(false)
  let scanInfo = $state('')

  /** zobrazení spojených (a právě navazovaných) zařízení; vnitřky spojení jsou v `peers` */
  let views = $state<PeerView[]>([])
  const peers = new Map<number, Peer>()
  /** zařízení, které se právě navazuje (A: čeká odpověď, B: vytváří odpověď); po spojení se uvolní */
  let building = $state.raw<Peer | undefined>(undefined)
  let nextId = 1
  const assembler = loadAssembler()

  const say = (s: string) => (log = [`${new Date().toLocaleTimeString('cs-CZ')} ${s}`, ...log].slice(0, 40))
  const open = (p: Peer) => p.dc?.readyState === 'open'
  const anyOpen = () => [...peers.values()].some(open)

  function make(): Peer {
    const id = nextId++
    const label = role === 'B' ? 'zařízení A' : `zařízení ${id}`
    views.push({ id, label, connection: 'nespojeno', ice: '', channel: '', pair: '', rtt: undefined, lost: 0 })
    // proxy ze seznamu: změny jeho položek se vykreslí
    const v = views[views.length - 1]
    const pc = new RTCPeerConnection({ iceServers: stun ? [{ urls: 'stun:stun.l.google.com:19302' }] : [] })
    const peer: Peer = { v, pc, pending: new Map(), seq: 0 }
    pc.onconnectionstatechange = () => {
      v.connection = pc.connectionState
      say(`${label}: spojení ${pc.connectionState}`)
      if (pc.connectionState === 'connected') {
        if (building === peer) {
          // spojeno: kamera, QR i zvuk už nejsou potřeba a lze přidat další zařízení
          building = undefined
          scanning = false
          audioStatus = undefined
          offerCode = answerCode = ''
          abort?.abort()
          closeAudio()
        }
        void refreshPair(peer)
      }
    }
    pc.oniceconnectionstatechange = () => (v.ice = pc.iceConnectionState)
    peers.set(id, peer)
    building = peer
    return peer
  }

  function wire(peer: Peer, c: RTCDataChannel) {
    const { v } = peer
    peer.dc = c
    c.onopen = () => {
      v.channel = 'otevřený'
      say(`${v.label}: datový kanál otevřen`)
      peer.timer = setInterval(() => ping(peer), 2000)
      void refreshPair(peer)
    }
    c.onclose = () => {
      v.channel = 'zavřený'
      say(`${v.label}: datový kanál zavřen`)
      clearInterval(peer.timer)
    }
    c.onmessage = (e) => {
      const t = String(e.data)
      if (t.startsWith('ping:')) c.send('pong:' + t.slice(5))
      else if (t.startsWith('pong:')) {
        const n = Number(t.slice(5))
        const at = peer.pending.get(n)
        if (at !== undefined) {
          v.rtt = Math.round(performance.now() - at)
          peer.pending.delete(n)
        }
      } else if (t.startsWith('msg:')) {
        const text = t.slice(4)
        say(`přijato od ${v.label}: ${text}`)
        // hub přepošle zprávu od hráče ostatním
        if (role === 'A') for (const o of peers.values()) if (o !== peer && open(o)) o.dc!.send(`fwd:${v.label}|${text}`)
      } else if (t.startsWith('fwd:')) {
        const [from, ...rest] = t.slice(4).split('|')
        say(`přijato od ${from}: ${rest.join('|')}`)
      } else say(`přijato: ${t}`)
    }
  }
  function ping(peer: Peer) {
    if (!open(peer)) return
    const { v, pending } = peer
    v.lost += [...pending.values()].filter((at) => performance.now() - at > 5000).length
    for (const [k, at] of pending) if (performance.now() - at > 5000) pending.delete(k)
    pending.set(++peer.seq, performance.now())
    peer.dc!.send('ping:' + peer.seq)
  }
  async function refreshPair(peer: Peer) {
    peer.v.pair = await selectedPair(peer.pc)
  }

  // úsporný tvar (jen proměnlivé části SDP); co se do něj nevejde, jde jako celé SDP
  async function pack(type: 'offer' | 'answer', sdp: string): Promise<string> {
    return sdpToCode(type, sdp) ?? (await encodeJson({ t: 'drd2-webrtc', type, sdp }))
  }
  async function unpack(text: string, type: 'offer' | 'answer'): Promise<string> {
    const compact = codeToSdp(text)
    if (compact) {
      if (compact.type !== type)
        throw new Error(type === 'offer' ? 'To není nabídka (kód od zařízení A).' : 'To není odpověď (kód od zařízení B).')
      return compact.sdp
    }
    const v = (await decodeJson(text)) as { t?: unknown; type?: unknown; sdp?: unknown }
    if (v?.t !== 'drd2-webrtc' || v.type !== type || typeof v.sdp !== 'string')
      throw new Error(type === 'offer' ? 'To není nabídka (kód od zařízení A).' : 'To není odpověď (kód od zařízení B).')
    return v.sdp
  }

  async function run(fn: () => Promise<void>) {
    busyN++
    error = ''
    try {
      await fn()
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return
      error = e instanceof Error ? e.message : String(e)
      say('chyba: ' + error)
      closeAudio()
    } finally {
      busyN--
    }
  }

  /** Nabídka (zařízení A): QR zobrazí kód a hned čeká na naskenování odpovědi, AG ji odvysílá zvukem a čeká na odpověď zvukem. */
  const createOffer = (how: 'qr' | 'audio') =>
    run(async () => {
      role = 'A'
      via = how
      assembler.reset()
      // zvuk se otevře hned po klepnutí (než se začne něco dlouho počítat)
      if (how === 'audio') await openAudio()
      const peer = make()
      const p = peer.pc
      wire(peer, p.createDataChannel('drd2'))
      await p.setLocalDescription(await p.createOffer())
      say('sbírám kandidáty…')
      await waitForIce(p)
      const sdp = p.localDescription!.sdp
      summaryOut = summarizeSdp(sdp)
      offerCode = await pack('offer', sdp)
      say(`nabídka hotová (${offerCode.length} znaků, QR dílů: ${splitForQr(offerCode).length})`)
      if (how === 'qr') {
        scanning = true
        return
      }
      const ctl = (abort = new AbortController())
      const ok = await sendByAudio(await packMessage(offerCode), (s) => (audioStatus = s), ctl.signal, undefined, (l) => (level = l), say, sess)
      if (!ok) throw new Error('Druhé zařízení nepotvrdilo přijetí pozvánky. Zkuste zařízení přiblížit a zvýšit hlasitost.')
      audioStatus = { text: 'Pozvánka doručena, čekám na odpověď…' }
      const data = await receiveByAudio((s) => (audioStatus = s), ctl.signal, (l) => (level = l), say, sess)
      closeAudio()
      if (data) await applyAnswer(await unpackMessage(data))
    })

  /**
   * Zařízení B: buď jen kamera (QR), nebo jen poslech zvuku (AG). Obojí naráz nejde: iPhone při zapnuté kameře
   * zhorší mikrofon a zvuk pak nerozpozná.
   */
  const join = (how: 'qr' | 'audio') => {
    role = 'B'
    via = how
    assembler.reset()
    if (how === 'qr') {
      scanning = true
      return Promise.resolve()
    }
    const ctl = (abort = new AbortController())
    return run(async () => {
      await openAudio()
      const data = await receiveByAudio((s) => (audioStatus = s), ctl.signal, (l) => (level = l), say, sess)
      if (data) await buildAnswer(await unpackMessage(data), 'audio')
    })
  }

  async function openAudio() {
    closeAudio()
    const a = new AudioSession()
    sess = a
    await a.open()
  }

  async function buildAnswer(text: string, how: 'qr' | 'audio') {
    if (answered) return
    const sdp = await unpack(text, 'offer')
    answered = true
    via = how
    scanning = false
    if (how === 'qr') {
      abort?.abort()
      closeAudio()
    }
    const peer = make()
    const p = peer.pc
    p.ondatachannel = (e) => wire(peer, e.channel)
    await p.setRemoteDescription({ type: 'offer', sdp })
    await p.setLocalDescription(await p.createAnswer())
    say('sbírám kandidáty…')
    await waitForIce(p)
    const out = p.localDescription!.sdp
    summaryOut = summarizeSdp(out)
    answerCode = await pack('answer', out)
    incoming = ''
    say(`odpověď hotová (${answerCode.length} znaků, QR dílů: ${splitForQr(answerCode).length})`)
    if (how === 'audio') {
      const ctl = (abort = new AbortController())
      audioStatus = { text: 'Odesílám odpověď…' }
      const ok = await sendByAudio(await packMessage(answerCode), (s) => (audioStatus = s), ctl.signal, undefined, (l) => (level = l), say, sess)
      closeAudio()
      if (!ok) throw new Error('Zařízení A nepotvrdilo přijetí odpovědi. Zkuste zařízení přiblížit a začít znovu.')
    }
  }

  async function applyAnswer(text: string) {
    if (!building) throw new Error('Nejdřív vytvořte nabídku.')
    const sdp = await unpack(text, 'answer')
    scanning = false
    audioStatus = undefined
    await building.pc.setRemoteDescription({ type: 'answer', sdp })
    incoming = ''
    say('odpověď přijata, spojuji…')
  }

  const useIncoming = () => run(() => (role === 'B' ? buildAnswer(incoming, 'qr') : applyAnswer(incoming)))

  function closeAudio() {
    sess?.close()
    sess = undefined
    level = undefined
  }
  function closePeer(peer: Peer) {
    clearInterval(peer.timer)
    peer.dc?.close()
    peer.pc.close()
    peers.delete(peer.v.id)
    views = views.filter((x) => x.id !== peer.v.id)
  }
  /** Zruší jen právě navazované zařízení (už spojená zůstanou). */
  function cancelBuilding() {
    abort?.abort()
    abort = undefined
    closeAudio()
    scanning = false
    audioStatus = undefined
    offerCode = answerCode = incoming = ''
    if (building) closePeer(building)
    building = undefined
    error = ''
  }
  function reset(clearLog = true) {
    abort?.abort()
    abort = undefined
    answered = false
    audioStatus = undefined
    scanning = false
    closeAudio()
    for (const p of [...peers.values()]) closePeer(p)
    building = undefined
    if (clearLog) {
      role = ''
      via = ''
      offerCode = answerCode = incoming = ''
      summaryOut = undefined
      error = ''
      log = []
    }
  }
  onDestroy(() => reset(false))

  function send() {
    const text = msg.trim()
    if (!text || !anyOpen()) return
    for (const p of peers.values()) if (open(p)) p.dc!.send('msg:' + text)
    say((role === 'A' ? 'odesláno všem: ' : 'odesláno: ') + text)
    msg = ''
  }

  async function onscan(t: string) {
    const s = assembler.add(fromScan(t))
    saveAssembler(assembler)
    if (s.status === 'partial') scanInfo = `Naskenováno ${s.have} z ${s.total} QR…`
    else if (s.status === 'complete') {
      scanInfo = ''
      scanning = false
      assembler.reset()
      saveAssembler(assembler)
      void run(() => (role === 'B' ? buildAnswer(s.code, 'qr') : applyAnswer(s.code)))
    }
  }

  // --- poznámky ze zkoušek ---
  const KEY = 'drd2-webrtc-test'
  const SCENARIOS = [
    ['hotspot', 'Hotspot z Androidu, druhý telefon se připojí k jeho Wi-Fi'],
    ['wifi', 'Telefon a počítač na domácí Wi-Fi'],
    ['iphone', 'iPhone (Safari či aplikace) s Androidem nebo počítačem'],
    ['bez-internetu', 'Bez internetu (hotspot bez mobilních dat nebo router odpojený od internetu)'],
    ['qr', 'Nabídka a odpověď přes QR (skener v aplikaci)'],
    ['text', 'Nabídka a odpověď vloženým textem (zpráva, e-mail)'],
    ['displej', 'Zhasnutý displej na 30 s a pak ping (spojení přežije?)'],
    ['izolace', 'Host Wi-Fi s izolací klientů (očekává se selhání; zapsat)'],
    ['stun', 'Stejné zařízení s volbou veřejného STUN (jen když nic jiného nejde)'],
  ] as const
  interface Row {
    done: boolean
    result: '' | 'ok' | 'ko'
    note: string
  }
  const load = (): { rows: Record<string, Row>; note: string } => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
      return { rows: v.rows ?? {}, note: typeof v.note === 'string' ? v.note : '' }
    } catch {
      return { rows: {}, note: '' }
    }
  }
  const initial = load()
  let rows = $state<Record<string, Row>>(initial.rows)
  let generalNote = $state(initial.note)
  // řádky se založí hned (zápis do stavu při vykreslování by Svelte odmítl)
  for (const [id] of SCENARIOS) rows[id] ??= { done: false, result: '', note: '' }
  const row = (id: string): Row => rows[id]
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ rows: $state.snapshot(rows), note: generalNote }))
    } catch {
      /* bez uložení to funguje, jen se poznámky nezapamatují */
    }
  }
  let copied = $state(false)
  async function copyResults() {
    const lines = SCENARIOS.map(([id, label]) => {
      const r = row(id)
      return `${r.done ? '[x]' : '[ ]'} ${label}: ${r.result ? r.result.toUpperCase() : '-'}${r.note ? ' | ' + r.note : ''}`
    })
    const text = `Test WebRTC\n${lines.join('\n')}\n${generalNote ? '\nPoznámka: ' + generalNote : ''}`
    try {
      await navigator.clipboard.writeText(text)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      /* schránka není dostupná */
    }
  }
</script>

<div class="webrtc">
  <p class="muted">
    Průzkum pro přenosy mezi zařízeními bez serveru (plán: <code>PLAN-WEBRTC.md</code>, etapa 0). Cílem je zjistit, zda se
    dvě zařízení propojí na hotspotu či Wi-Fi a bez internetu.
  </p>
  <ol class="how">
    <li>Na obou zařízeních otevřete tuto sekci. Zařízení spojte se stejnou Wi-Fi nebo hotspotem (internet není potřeba).</li>
    <li>
      <strong>A (Průvodce):</strong> klepněte na <em>Vytvořit QR</em> (zobrazí se kód) nebo <em>Vytvořit AG</em> (pozvánka zvukem).
      Po spojení lze stejným postupem <em>přidat další</em> zařízení, každé má vlastní spojení s A.
      <strong>B:</strong> klepněte na <em>Připojit QR</em> a namiřte kameru na QR zařízení A, nebo na <em>Připojit AG</em>
      a zařízení přibližte (zvuk). Kamera a mikrofon naráz neběží.
    </li>
    <li>
      Odpověď se vytvoří sama a jde stejnou cestou. U QR ji zařízení A snímá kamerou (běží pod kódem), u zvuku se vše
      stane samo. Po spojení běží ping každé 2 s.
    </li>
    <li>Výsledek zapište níže (otestováno, OK či KO, poznámka). Sledujte hlavně <em>Vybraná dvojice</em> a to, zda kandidáti mají adresy <code>.local</code>.</li>
  </ol>

  <label class="check"><input type="checkbox" bind:checked={stun} disabled={views.length > 0} /> Veřejný STUN (jen k porovnání; uvidí ho server Google, vypnuto = jen lokální síť)</label>

  <p class="actions">
    <button class="primary" disabled={role === 'B' || !!building} onclick={() => createOffer('qr')}>{role === 'A' ? 'A: Přidat další QR 🔳' : 'A: Vytvořit QR 🔳'}</button>
    <button class="primary" disabled={role === 'B' || !!building || !audioSupported()} onclick={() => createOffer('audio')}>{role === 'A' ? 'A: Přidat další AG 🔊' : 'A: Vytvořit AG 🔊'}</button>
    <button disabled={role !== ''} onclick={() => join('qr')}>B: Připojit QR 📷</button>
    <button disabled={role !== '' || !audioSupported()} onclick={() => join('audio')}>B: Připojit AG 👂</button>
    {#if role === 'A' && building && views.length > 1}<button onclick={cancelBuilding}>Zrušit přidávání</button>{/if}
    {#if role !== ''}<button onclick={() => reset()}>Ukončit</button>{/if}
  </p>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if busy && !audioStatus}<p class="muted" role="status">Pracuji…</p>{/if}

  {#if role === 'A' && offerCode && via === 'qr' && building}
    <h3>A: nabídka pro zařízení B</h3>
    <textarea rows="3" readonly value={offerCode} aria-label="Kód nabídky"></textarea>
    <QrView code={offerCode} link={false} />
  {/if}
  {#if role === 'B' && answerCode && via === 'qr' && building}
    <h3>B: odpověď pro zařízení A</h3>
    <textarea rows="3" readonly value={answerCode} aria-label="Kód odpovědi"></textarea>
    <QrView code={answerCode} link={false} />
  {/if}

  {#if scanning && (role === 'B' || (role === 'A' && via === 'qr' && building))}
    <h3>{role === 'B' ? 'B: načíst nabídku od A' : 'A: načíst odpověď od B'}</h3>
    <QrScanner autostart {onscan} />
    {#if scanInfo}<p role="status">{scanInfo}</p>{/if}
    <textarea rows="3" bind:value={incoming} placeholder="Nebo sem vložte kód…" aria-label="Kód od druhého zařízení"></textarea>
    <p>
      <button disabled={!incoming.trim()} onclick={useIncoming}>{role === 'B' ? 'Vytvořit odpověď' : 'Spojit'}</button>
    </p>
  {/if}

  {#if audioStatus}
    <h3>Zvuk</h3>
    <LevelMeter {level} />
    <p role="status">
      {audioStatus.text}
      {#if audioStatus.total}<progress max={audioStatus.total} value={audioStatus.done ?? 0}></progress>
        {audioStatus.done}/{audioStatus.total}{/if}
    </p>
  {/if}

  {#if summaryOut}
    <h3>Moje kandidáty ({summaryOut.candidates.length})</h3>
    <p class="muted">SDP má {summaryOut.size} znaků. Adresa <code>.local</code> znamená, že prohlížeč skryl IP a druhá strana ji musí přeložit.</p>
    <ul class="list">
      {#each summaryOut.candidates as c}
        <li>{c.type} {c.protocol} {c.address}{c.mdns ? ' (mDNS)' : ''}</li>
      {:else}
        <li class="error">Žádný kandidát: spojení nepůjde.</li>
      {/each}
    </ul>
  {/if}

  {#if views.length}
    <h3>{role === 'A' ? `Spojená zařízení (${views.filter((x) => x.connection === 'connected').length})` : 'Stav'}</h3>
    {#each views as v (v.id)}
      <table class="status">
        <tbody>
          <tr><th>Zařízení</th><td>{v.label}</td></tr>
          <tr><th>Spojení</th><td>{v.connection}</td></tr>
          <tr><th>ICE</th><td>{v.ice || '–'}</td></tr>
          <tr><th>Kanál</th><td>{v.channel || '–'}</td></tr>
          <tr><th>Vybraná dvojice</th><td>{v.pair || '–'}</td></tr>
          <tr><th>Odezva (ping)</th><td>{v.rtt === undefined ? '–' : v.rtt + ' ms'}{v.lost ? `, ztraceno: ${v.lost}` : ''}</td></tr>
        </tbody>
      </table>
    {/each}
    <label class="send">
      {role === 'A' ? 'Zpráva všem' : 'Zpráva'}
      <input bind:value={msg} onkeydown={(e) => e.key === 'Enter' && send()} />
    </label>
    <p><button disabled={!views.some((x) => x.channel === 'otevřený')} onclick={send}>Poslat</button></p>
  {/if}
  {#if log.length}
    <h3>Záznam</h3>
    <pre class="log">{log.join('\n')}</pre>
  {/if}

  <h3>Moje zkoušky</h3>
  <p class="muted">Ukládá se jen v tomto zařízení. Poznamenejte si, co jste zkusili a jak to dopadlo.</p>
  {#each SCENARIOS as [id, label] (id)}
    {@const r = row(id)}
    <div class="panel scenario">
      <label class="check">
        <input type="checkbox" bind:checked={r.done} onchange={persist} />
        <span>{label}</span>
      </label>
      <div class="result" role="radiogroup" aria-label={'Výsledek: ' + label}>
        <label><input type="radio" name={'r-' + id} value="ok" bind:group={r.result} onchange={persist} /> OK</label>
        <label><input type="radio" name={'r-' + id} value="ko" bind:group={r.result} onchange={persist} /> KO</label>
      </div>
      <input bind:value={r.note} onchange={persist} placeholder="Poznámka (zařízení, co se stalo)" aria-label={'Poznámka: ' + label} />
    </div>
  {/each}
  <label>
    Obecná poznámka
    <textarea rows="3" bind:value={generalNote} onchange={persist}></textarea>
  </label>
  <p><button onclick={copyResults}>{copied ? 'Zkopírováno ✓' : 'Zkopírovat výsledky'}</button></p>
</div>

<style>
  .how {
    padding-left: 1.2rem;
    font-size: 0.9rem;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  textarea {
    font-family: monospace;
    font-size: 0.75rem;
  }
  .check {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
  }
  .check input,
  .result input {
    width: auto;
    min-height: 0;
  }
  .result {
    display: flex;
    gap: 1rem;
    margin: 0.25rem 0;
  }
  .result label {
    display: flex;
    gap: 0.3rem;
    align-items: center;
  }
  .list {
    list-style: none;
    padding-left: 0.5rem;
    font-family: monospace;
    font-size: 0.8rem;
  }
  .status th {
    text-align: left;
    padding-right: 0.75rem;
    font-weight: normal;
    color: var(--drd-muted, inherit);
  }
  .log {
    white-space: pre-wrap;
    font-size: 0.75rem;
    max-height: 14rem;
    overflow: auto;
  }
  .scenario {
    margin: 0.4rem 0;
  }
</style>
