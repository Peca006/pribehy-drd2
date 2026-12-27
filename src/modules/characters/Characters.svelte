<script lang="ts">
  import EmptyState from '../../ui/EmptyState.svelte'
  import PageHeader from '../../ui/PageHeader.svelte'
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import { ask } from '../../core/confirm.svelte'
  import Arrow from '../../ui/Arrow.svelte'
  import { onMount } from 'svelte'
  import { hasCharacterDraft } from '../../core/character/drafts'
  import { loadReviews, type Reviews } from '../../core/character/reviews'
  import {
    characterOf,
    type ChangeEvent,
    type Character,
    type CharacterLog,
  } from '../../core/character/model'
  import { healScar } from '../../core/character/healing'
  import { recipes } from '../../core/recipes/cache.svelte'
  import { changesFor } from '../../core/recipes/commit'
  import { expand } from '../../core/recipes/working'
  import { settings } from '../../core/settings.svelte'
  import {
    type Bonus,
    type Spent,
    effectiveAttributes,
    emptyBonus,
    loadAdvantage,
    loadThreat,
    saveThreat,
    DEFAULT_THREAT,
    MAX_ADVANTAGE,
    clampThreat,
    loadBonus,
    loadSpent,
    payResources,
    saveAdvantage,
    saveBonus,
    saveSpent,
  } from '../../core/character/play'
  import { deleteImagesOfCharacter } from '../../core/character/images'
  import { appendEvents, deleteLog, getLog, listLogs } from '../../core/character/store'
  import { findAbility, professions, races, traits } from '../../core/library.svelte'
  import { go } from '../../core/router.svelte'
  import type { Attribute } from '../../core/content/schema'
  import Md from '../../ui/Md.svelte'
  import Advance from './Advance.svelte'
  import { XP_PER_ADVANCEMENT } from '../../core/character/advance'
  import CharacterEditor from './CharacterEditor.svelte'
  import CharacterImages from './CharacterImages.svelte'
  import Portrait from './Portrait.svelte'
  import CheckList from './CheckList.svelte'
  import HealDialog from './HealDialog.svelte'
  import History from './History.svelte'
  import Cash from './Cash.svelte'
  import CraftDialog from './CraftDialog.svelte'
  import Potions from './Potions.svelte'
  import Crafts from './Crafts.svelte'
  import Spells from './Spells.svelte'
  import Traps from './Traps.svelte'
  import RawMaterials from './RawMaterials.svelte'
  import Roll from './Roll.svelte'
  import { freshLife, onActionEnd, onActionStart, onScarBonus } from '../../core/character/bonusLife'
  import ScarDialog from './ScarDialog.svelte'
  import Resources from './Resources.svelte'
  import ImportPanel from './ImportPanel.svelte'
  import SharePanel from './SharePanel.svelte'

  // params: [] = seznam, ['import'] = import kódu, [id] = deník postavy, [id, 'uprav'] = úprava (návrh),
  // [id, 'sdilet'] = sdílení revizí
  let { params }: { params: string[] } = $props()

  // části detailu: tři záložky, třetí část adresy (#/postavy/id/vybava); bez ní je to Hra
  const PARTS = [
    { id: 'hra', label: 'Hra' },
    { id: 'vybava', label: 'Výbava' },
    { id: 'denik', label: 'Deník' },
  ] as const
  const part = $derived(PARTS.find((p) => p.id === params[1])?.id ?? 'hra')
  let menuOpen = $state(false)
  // Na počítači (≥ 900 px) místo přepínače částí dva sloupce: Hra vlevo, Výbava a Deník vpravo
  const mq = matchMedia('(min-width: 900px)')
  let wide = $state(mq.matches)
  $effect(() => {
    const on = () => (wide = mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  })

  let logs = $state<CharacterLog[]>([])
  let current = $state<CharacterLog | undefined>(undefined)
  let hasDraft = $state(false)
  let reviews = $state<Reviews>({ status: {} })

  async function load() {
    logs = await listLogs()
    current = params[0] ? await getLog(params[0]) : undefined
    hasDraft = params[0] ? hasCharacterDraft(params[0]) : false
    reviews = params[0] ? loadReviews(params[0]) : { status: {} }
    bonus = params[0] ? loadBonus(params[0]) : emptyBonus()
    bonusLife = freshLife()
    advantage = params[0] ? loadAdvantage(params[0]) : 0
    threat = params[0] ? loadThreat(params[0]) : DEFAULT_THREAT
    spent = params[0] ? loadSpent(params[0]) : { Tělo: 0, Duše: 0, Vliv: 0 }
  }
  onMount(load)
  $effect(() => {
    void params[0]
    load()
  })
  // menu akcí se zavře při každém přechodu (jinou část, postavu i podstránku)
  $effect(() => {
    void params[0]
    void params[1]
    menuOpen = false
  })

  // pracovní postava: lektvary a nástrahy se rozbalí z odkazů na předpisy v Grimoáru (zápis zpět viz changesFor)
  const c = $derived(current ? expand(characterOf(current), recipes()) : undefined)
  const canAdvance = $derived(!!c && c.xp >= XP_PER_ADVANCEMENT)
  const race = $derived(races().find((r) => r.id === c?.raceId))
  const culture = $derived(race?.cultures.find((x) => x.id === c?.cultureId))

  /** Zahojení jizvy jako samostatná revize v deníku (s poznámkou, kterou jizvu). */
  async function healing(c: Character, scarId: string, fn: typeof healScar, what: string) {
    if (!current) return
    const s = c.scars.find((x) => x.id === scarId)
    if (!s) return
    const note = `${what} jizvy (${s.attribute} ${s.severity}${s.note ? `: ${s.note}` : ''})`
    current = await appendEvents(current.id, await changesFor(c, fn(c, scarId), settings.author, note))
  }
  /** Úplné zahojení: nejdřív se ukáže popis Jizvy a hráč potvrdí (kdyby to byl omyl, dá Zrušit). */
  async function cure(c: Character, scarId: string) {
    const s = c.scars.find((x) => x.id === scarId)
    if (!s) return
    const ok = await ask(
      `${s.attribute}, závažnost ${s.severity}${s.note ? `: ${s.note}` : ''}

Jizva se odstraní bez platby a zapíše se do deníku jako revize.`,
      { title: 'Zahojit Jizvu?', ok: 'Zahojit' },
    )
    if (ok) await healing(c, scarId, healScar, 'Zahojení')
  }
  let craftOpen = $state(false)
  async function crafted(next: Character, note: string) {
    await rawChange(next, note)
    craftOpen = false
  }
  let healFor = $state<string | undefined>(undefined)
  /** Léčení v magickém okamžiku: revize deníku (snížení Jizvy) a čerpání Zdrojů v zařízení. */
  async function healed(next: Character, nextSpent: Spent, note: string) {
    if (!current || !c) return
    current = await appendEvents(current.id, await changesFor(c, next, settings.author, note))
    setSpent(nextSpent)
    healFor = undefined
  }
  /** Rychlá změna Surovin nebo Hotovosti (±, druhy) jako samostatná revize v deníku. */
  async function rawChange(next: Character, note: string) {
    if (!current || !c) return
    const events = await changesFor(c, next, settings.author, note)
    if (events.length) current = await appendEvents(current.id, events)
  }
  let spent = $state<Spent>({ Tělo: 0, Duše: 0, Vliv: 0 })
  const setSpent = (s: Spent) => {
    spent = s
    if (current) saveSpent(current.id, s)
  }
  /** Zaplatí Zdroje (dočasné z jizvy první); vrací, zda na to postava měla. */
  function pay(a: Attribute, n: number): boolean {
    if (!c) return false
    const r = payResources(spent, bonus, effectiveAttributes(c), a, n, advantage)
    if (!r) return false
    setSpent(r.spent)
    setBonus(r.bonus)
    setAdvantage(r.advantage)
    return true
  }
  let threat = $state(DEFAULT_THREAT)
  const setThreat = (n: number) => {
    threat = clampThreat(n)
    if (current) saveThreat(current.id, threat)
  }
  /** Konec konfliktu: Ohrožení se vrací na výchozí a nespotřebovaná Výhoda propadá. */
  function endConflict() {
    setThreat(DEFAULT_THREAT)
    setAdvantage(0)
  }
  let advantage = $state(0)
  const setAdvantage = (n: number) => {
    advantage = Math.min(MAX_ADVANTAGE, Math.max(0, n))
    if (current) saveAdvantage(current.id, advantage)
  }
  let bonus = $state<Bonus>(emptyBonus())
  /** kdy propadne dočasný Zdroj z Jizvy: s hodem další akce (viz `bonusLife.ts`) */
  let bonusLife = freshLife()
  function actionEnd() {
    const r = onActionEnd(bonusLife)
    bonusLife = r.life
    setBonus(r.bonus)
  }
  function actionStart() {
    const r = onActionStart(bonusLife, bonus)
    bonusLife = r.life
    if (r.bonus !== bonus) setBonus(r.bonus)
  }
  const setBonus = (b: Bonus) => {
    bonus = b
    if (current) saveBonus(current.id, b)
  }
  let scarFor = $state<Attribute | undefined>(undefined)
  let scarMsg = $state('')
  async function addScar(next: Character, what: string, gain: number, attr: Attribute) {
    if (!current || !c) return
    current = await appendEvents(current.id, await changesFor(c, next, settings.author, `Jizva (${what})`))
    scarFor = undefined
    if (gain) {
      setBonus({ ...bonus, [attr]: bonus[attr] + gain })
      bonusLife = onScarBonus(bonusLife)
    }
    scarMsg = 'Jizva zapsána.'
  }
  async function revert(events: ChangeEvent[]) {
    if (current) current = await appendEvents(current.id, events)
  }

  async function remove() {
    if (!current) return
    if (
      !(await ask('Smaže se i historie změn. Nelze vrátit zpět.', {
        title: 'Smazat postavu?',
        ok: 'Smazat',
      }))
    )
      return
    await deleteLog(current.id)
    await deleteImagesOfCharacter(current.id)
    go('postavy')
  }
  import DangerZone from '../../ui/DangerZone.svelte'
  import ActionIcon from '../../ui/ActionIcon.svelte'
</script>

{#if params[0] === 'import'}
  <ImportPanel part={params[1]} />
{:else if params[1] === 'sdilet' && params[0]}
  <SharePanel id={params[0]} />
{:else if params[1] === 'postup' && params[0]}
  <Advance id={params[0]} />
{:else if params[1] === 'uprav' && params[0]}
  <CharacterEditor id={params[0]} section={params[2]} />
{:else if c && current}
  <div class="detail" class:wide>
  <nav><a class="btn" href="#/postavy"><Arrow dir="left" /> Postavy</a></nav>
  <div class="title">
    {#key current.id}<Portrait characterId={current.id} name={c.name} />{/key}
    <h1>{c.name}</h1>
    <details class="menu" bind:open={menuOpen}>
      <summary
        class="btn menubtn"
        class:primary={canAdvance}
        aria-label={canAdvance ? 'Akce postavy (lze vylepšit)' : 'Akce postavy'}
        title={canAdvance ? 'Postava má dost zkušeností ke zlepšení' : 'Upravit, vylepšit, sdílet'}
        ><ActionIcon kind={canAdvance ? 'rank' : 'edit'} /></summary
      >
      <div class="menu-list panel">
        <a class="btn primary" href={'#/postavy/' + current.id + '/uprav'}
          >{hasDraft ? 'Upravit (rozpracováno)' : 'Upravit'}</a
        >
        <a class="btn" href={'#/postavy/' + current.id + '/postup'}
          >Vylepšit{#if canAdvance}
            <span class="badge" title="Postava má dost zkušeností ke zlepšení">{Math.floor(c.xp / XP_PER_ADVANCEMENT)}</span
            >{/if}</a
        >
        <a class="btn" href={'#/postavy/' + current.id + '/sdilet'}>Sdílet…</a>
      </div>
    </details>
  </div>
  <p class="muted">
    {race?.name ?? ''}{culture ? ` (${culture.name})` : ''}{c.concept ? ' · ' + c.concept : ''}
  </p>

  <!-- Zdroje jsou připnuté nad záložkami: vyčerpání je vidět při každé části -->
  <div class="pin">
    {#key current.id}<Resources
        character={c}
        {spent}
        onspent={setSpent}
        {bonus}
        onbonus={setBonus}
        {threat}
        onthreat={setThreat}
        {advantage}
        onadvantage={setAdvantage}
        onend={endConflict}
        onscar={(a) => (scarFor = a)}
        onheal={rawChange}
      />{/key}
  </div>
  <div class="tabs" role="tablist" hidden={wide} aria-label="Části postavy">
    {#each PARTS as p (p.id)}
      <a
        role="tab"
        class="btn"
        class:primary={part === p.id}
        aria-selected={part === p.id}
        href={'#/postavy/' + current.id + (p.id === 'hra' ? '' : '/' + p.id)}>{p.label}</a
      >
    {/each}
  </div>

  {#if scarMsg}<p class="panel" role="status">{scarMsg}</p>{/if}
  {#if scarFor}
    <ScarDialog
      character={c}
      attribute={scarFor}
      onsave={addScar}
      onclose={() => (scarFor = undefined)}
    />
  {/if}

  {#snippet hra(current: CharacterLog)}
    {#key current.id}<Roll
        character={c}
        {spent}
        {bonus}
        {advantage}
        onadvantage={setAdvantage}
        {threat}
        onthreat={setThreat}
        {pay}
        onscar={(a) => (scarFor = a)}
        onactionstart={actionStart}
        onactionend={actionEnd}
      />{/key}

    {#if c.scars.length}
      <HelpHeading title="Jizvy" topic="jizvy" />
      <ul>
        {#each c.scars as s (s.id)}
          <li>
            {s.attribute}
            {s.severity}{s.note ? `: ${s.note}` : ''}
            {#if s.severity > 1}
              <button onclick={() => (healFor = s.id)}>Zmírnit</button>
            {/if}
            <button onclick={() => cure(c, s.id)}>Zahojit</button>
          </li>
        {/each}
      </ul>
      <p class="muted">
        Jizvy se hojí mezi výpravami (dobu odhadne Průvodce, závažnější ubývají postupně); na výpravě
        je léčí dovednosti. <em>Zmírnit</em> zapíše léčení v magickém okamžiku (nový popis, cena Zdrojů,
        lektvar), <em>Zahojit</em> po potvrzení Jizvu odstraní bez platby. Vše se zapíše do deníku jako
        revize.
      </p>
      {#if healFor}
        <HealDialog
          character={c}
          {spent}
          scarId={healFor}
          onsave={healed}
          onclose={() => (healFor = undefined)}
        />
      {/if}
    {/if}

    <h2>Povolání</h2>
    <ul>
      {#each Object.entries(c.professions) as [id, lvl]}
        <li>{professions().find((p) => p.id === id)?.name ?? id}: úroveň {lvl}</li>
      {/each}
    </ul>

    <h2>Zvláštní schopnosti</h2>
    {#if c.abilities.length}
      <div class="panel abilities">
        {#each c.abilities as id}
          {@const a = findAbility(id)}
          <details>
            <summary>
              <strong>{a?.name ?? id}</strong>
              {#if a?.attribute}<span class="muted"> ({a.attribute})</span>{/if}
              {#if id.endsWith('rodova-zbran') && c.weaponKind}<span class="muted">
                  – {c.weaponKind}</span
                >{/if}
            </summary>
            {#if a?.flavor}<Md text={a.flavor} />{/if}
            {#if a}<Md text={a.text} hint srd={a.srd} />{/if}
          </details>
        {/each}
      </div>
    {/if}

    {#if c.trait}
      {@const t = traits().find((x) => x.id === c.trait)}
      <h2>Povahový rys</h2>
      {#if t}
        <details class="panel">
          <summary><strong>{t.name}</strong></summary>
          {#if t.flavor}<Md text={t.flavor} />{/if}
          <Md text={t.text} hint srd={t.srd} />
        </details>
      {:else}
        <p>{c.trait.startsWith('rys:') ? c.trait.slice(4) : c.trait}</p>
      {/if}
    {/if}
  {/snippet}
  {#snippet vybava(current: CharacterLog)}
    <div class="h2row">
      <h2>Výbava</h2>
      <a
        class="btn iconbtn"
        href={'#/postavy/' + current.id + '/uprav/vybava'}
        title="Upravit výbavu"
        aria-label="Upravit výbavu"><ActionIcon kind="edit" /></a
      >
    </div>
    <ul>
      {#each c.equipment as e}<li>{e}</li>{/each}
    </ul>
    {#key current.id}<Cash character={c} onchange={rawChange} />{/key}
    {#key current.id}<RawMaterials character={c} onchange={rawChange} />{/key}
    {#key current.id}<Potions character={c} onchange={rawChange} />{/key}
    {#key current.id}<Traps character={c} onchange={rawChange} />{/key}
    {#key current.id}<Spells character={c} onchange={rawChange} />{/key}
    {#key current.id}<Crafts character={c} onchange={rawChange} />{/key}
    <p><button onclick={() => (craftOpen = true)}>Výroba a opravy…</button></p>
    {#if craftOpen}
      <CraftDialog character={c} onsave={crafted} onclose={() => (craftOpen = false)} />
    {/if}
  {/snippet}
  {#snippet denik(current: CharacterLog)}
    <div class="h2row">
      <h2>Deník</h2>
      <a
        class="btn iconbtn"
        href={'#/postavy/' + current.id + '/uprav/pribeh'}
        title="Upravit příběh a poznámky"
        aria-label="Upravit příběh a poznámky"><ActionIcon kind="edit" /></a
      >
    </div>
    {#key current.id}<CharacterImages characterId={current.id} name={c.name} />{/key}
    <p class="muted">Body zkušeností: {c.xp} (12 = jedno zlepšení)</p>
    {#if c.heroStory}<h2>Jak se stal hrdinou</h2>
      <p>{c.heroStory}</p>{/if}
    {#if c.notes}<h2>Poznámky</h2>
      <p class="notes">{c.notes}</p>{/if}

    {#if reviews.note}<p class="panel">Průvodce: „{reviews.note}“</p>{/if}

    <CheckList character={c} />

    <details class="panel fold">
      <summary><strong>Historie změn</strong></summary>
      <History log={current} status={reviews.status} onrevert={revert} />
    </details>
  {/snippet}

  {#if wide}
    <div class="cols">
      <div>{@render hra(current)}</div>
      <div>{@render vybava(current)}{@render denik(current)}</div>
    </div>
  {:else if part === 'hra'}{@render hra(current)}
  {:else if part === 'vybava'}{@render vybava(current)}
  {:else}{@render denik(current)}{/if}
  <DangerZone label="Smazat postavu…" onclick={remove} />
  </div>
{:else if params[0]}
  <p class="muted">Postava nenalezena. <a href="#/postavy">Zpět</a></p>
{:else}
  <PageHeader title="Postavy" />
  {#if logs.length}
    <p class="actions">
      <a class="btn primary" href="#/tvorba">Nová</a>
      <a class="btn" href="#/prijmout">Přijmout</a>
    </p>
  {/if}
  {#each logs as l (l.id)}
    {@const ch = characterOf(l)}
    <a class="btn panel row" href={'#/postavy/' + l.id}>
      <strong>{ch.name || '(beze jména)'}</strong>
      <span class="muted">
        {races().find((r) => r.id === ch.raceId)?.name ?? ''} · {Object.entries(ch.professions)
          .map(([id, v]) => `${professions().find((p) => p.id === id)?.name ?? ''} ${v}`)
          .join(', ')}
      </span>
    </a>
  {:else}
    <EmptyState art="postava">
      Zatím žádná postava.
      {#snippet action()}
        <span class="empty-actions">
          <a class="btn primary" href="#/tvorba">Vytvořit postavu</a>
          <a class="btn" href="#/prijmout">Přijmout</a>
        </span>
      {/snippet}
    </EmptyState>
  {/each}
{/if}

<style>
  .detail.wide {
    width: min(72rem, calc(100vw - 2 * var(--drd-gap)));
    margin-inline: calc((100% - min(72rem, calc(100vw - 2 * var(--drd-gap)))) / 2);
  }
  .cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--drd-gap) calc(2 * var(--drd-gap));
    align-items: start;
  }
  .cols > div {
    min-width: 0;
  }
  .tabs[hidden] {
    display: none;
  }
  nav {
    margin-bottom: var(--drd-gap);
  }
  .row {
    display: flex;
    flex-direction: column;
    margin: 0.5rem 0;
  }
  .actions {
    margin: 1rem 0;
  }
  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .fold {
    margin: 1rem 0;
  }
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--drd-space-2);
  }
  .title h1 {
    margin: 0;
    flex: 1;
    min-width: 0;
  }
  .menu {
    position: relative;
  }
  .menu summary {
    list-style: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--drd-tap);
    min-height: var(--drd-tap);
    cursor: pointer;
  }
  .h2row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--drd-space-2);
  }
  .iconbtn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--drd-tap);
    min-height: var(--drd-tap);
  }
  .badge {
    display: inline-block;
    min-width: 1.3em;
    padding: 0 0.35em;
    border-radius: 1em;
    background: var(--drd-accent);
    color: var(--drd-bg);
    font-size: 0.8em;
    text-align: center;
  }
  /* všechny schopnosti v jednom rámečku, oddělené jen linkou */
  .abilities details + details {
    border-top: 1px solid var(--drd-border);
  }
  .menu summary::-webkit-details-marker {
    display: none;
  }
  .menu-list {
    position: absolute;
    right: 0;
    z-index: 4;
    max-width: calc(100vw - 2 * var(--drd-gap));
    display: flex;
    flex-direction: column;
    gap: var(--drd-space-2);
    padding: var(--drd-space-2);
    min-width: 10rem;
  }
  .pin {
    position: sticky;
    top: 0;
    z-index: 3;
    background: var(--drd-bg);
    padding-block: var(--drd-space-2);
  }
  .tabs {
    display: flex;
    gap: var(--drd-space-2);
    margin-block: var(--drd-space-2);
  }
  .tabs .btn {
    flex: 1;
    text-align: center;
  }
  .notes {
    white-space: pre-wrap;
  }
</style>
