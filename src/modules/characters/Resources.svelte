<script lang="ts">
  import HelpButton from '../../ui/HelpButton.svelte'
  import HelpPanel from '../../ui/HelpPanel.svelte'
  import RestDialog from './RestDialog.svelte'
  import {
    setResourcesOpen,
    setResourcesView,
    settings,
  } from '../../core/settings.svelte'
  import { ATTRIBUTES, type Character } from '../../core/character/model'
  import type { Attribute } from '../../core/content/schema'
  import {
    adjust,
    DEFAULT_THREAT,
    MAX_ADVANTAGE,
    MAX_THREAT,
    MIN_THREAT,
    effectiveAttributes,
    emptyBonus,
    type Bonus,
    type Spent,
  } from '../../core/character/play'

  // Zdroje hrdiny během hry: čerpání a obnova po jednom. Jen v tomto zařízení (nejde do historie postavy).
  let {
    character,
    spent,
    onspent,
    bonus,
    onbonus,
    threat,
    onthreat,
    advantage,
    onadvantage,
    onend,
    onscar,
    onheal,
  }: {
    character: Character
    spent: Spent
    onspent: (s: Spent) => void
    bonus: Bonus
    onbonus: (b: Bonus) => void
    /** Ohrožení a Výhoda: stav konfliktu, platí pro vyčerpání Zdrojů při hodu */
    threat: number
    onthreat: (n: number) => void
    advantage: number
    onadvantage: (n: number) => void
    onend: () => void
    onscar: (a: Attribute) => void
    /** hojení Jizev při odpočinku mezi výpravami (zápis do deníku) */
    onheal: (next: Character, note: string) => void | Promise<void>
  } = $props()
  const inConflict = $derived(threat !== DEFAULT_THREAT || advantage > 0)

  const max = $derived(effectiveAttributes(character))
  // počet sloupců políček podle nejvyššího zdroje (po třech nad sebou), aby řádky i tlačítko Obnovit lícovaly
  const cols = $derived(
    Math.max(1, ...ATTRIBUTES.map((a) => Math.ceil(character.attributes[a] / 3))),
  )
  const left = (a: (typeof ATTRIBUTES)[number]) => Math.max(0, max[a] - spent[a])

  function change(a: (typeof ATTRIBUTES)[number], by: number) {
    // dočasné Zdroje z jizvy se čerpají jako první
    if (by > 0 && bonus[a] > 0) return onbonus({ ...bonus, [a]: bonus[a] - 1 })
    onspent(adjust(spent, max, a, by))
  }
  function rest() {
    onspent({ Tělo: 0, Duše: 0, Vliv: 0 })
    onbonus(emptyBonus())
  }
  let restOpen = $state(false)
  let helpOpen = $state(false)
</script>

<section class="panel" aria-label="Zdroje">
  {#if restOpen}
    <RestDialog
      {character}
      {spent}
      onrest={onspent}
      onfull={rest}
      {onheal}
      onclose={() => (restOpen = false)}
    />
  {/if}
  <div class="head">
    <button
      class="plain toggle"
      class:grow={!settings.resourcesOpen}
      aria-expanded={settings.resourcesOpen}
      aria-controls="zdroje-telo"
      onclick={() => setResourcesOpen(!settings.resourcesOpen)}
    >
      <span class="chev" aria-hidden="true">{settings.resourcesOpen ? '▾' : '▸'}</span>
      <strong>Zdroje</strong>
      {#if !settings.resourcesOpen}
        {#each ATTRIBUTES as a}
          <span class="sum" class:low={left(a) + bonus[a] === 0}
            >{a} <strong>{left(a) + bonus[a]}</strong><span class="muted">/{character.attributes[a]}</span
            >{#if character.attributes[a] > max[a]}<span class="scarn">/{character.attributes[a] - max[a]}</span>{/if}</span
          >
        {/each}
        <span class="sum" class:conflict={threat !== DEFAULT_THREAT}
          >Ohrožení <strong>{threat}</strong></span
        >
        <span class="sum" class:conflict={advantage > 0}
          >Výhoda <strong>{advantage}</strong></span
        >
      {/if}
    </button>
    {#if settings.resourcesOpen}<HelpButton bind:open={helpOpen} label="Nápověda: Zdroje" />{/if}
    <span class="tools">
      {#if settings.resourcesOpen}
        <button
          onclick={() => setResourcesView(settings.resourcesView === 'boxes' ? 'numbers' : 'boxes')}
          aria-label={settings.resourcesView === 'boxes' ? 'Zobrazit čísla' : 'Zobrazit políčka'}
          title={settings.resourcesView === 'boxes' ? 'Zobrazit čísla' : 'Zobrazit políčka'}
          >{settings.resourcesView === 'boxes' ? '#' : '▦'}</button
        >
      {/if}
      <button onclick={() => (restOpen = true)}>Odpočinek</button>
      <button onclick={onend} disabled={!inConflict}>Konec konfliktu</button>
    </span>
  </div>
  {#if settings.resourcesOpen}
    <div id="zdroje-telo">
      <HelpPanel topic="zdroje" open={helpOpen} />
      <div
        class="inner"
        class:numbers={settings.resourcesView === 'numbers'}
        style:--cols={cols}
      >
        {#each ATTRIBUTES as a}
          {@const blocked = character.attributes[a] - max[a]}
          <div class="row">
            <span class="name">{a}</span>
            <button
              onclick={() => change(a, 1)}
              disabled={left(a) + bonus[a] === 0}
              aria-label={`Čerpat ${a}`}>−</button
            >
            <button
              class="plain count"
              onclick={() => onscar(a)}
              aria-label={`${a}: ${left(a)} z ${character.attributes[a]}${blocked > 0 ? `, zjizveno ${blocked}` : ""}. Zasadit jizvu`}
              >{left(a)}<span class="muted">/{character.attributes[a]}</span
              >{#if blocked > 0}<span class="scarn">/{blocked}</span>{/if}{#if bonus[a]}<span class="bonus">
                  +{bonus[a]}</span
                >{/if}</button
            >
            <button
              onclick={() => change(a, -1)}
              disabled={spent[a] === 0}
              aria-label={`Obnovit ${a}`}>+</button
            >
            {#if settings.resourcesView === 'boxes'}
              <button
                class="plain boxes"
                onclick={() => onscar(a)}
                aria-label={`Zasadit jizvu (${a})`}
              >
                {#each { length: max[a] } as _, i}<span class:used={i >= left(a)}></span>{/each}
                {#each { length: blocked } as _}<span class="blocked"></span>{/each}
              </button>
            {/if}
          </div>
        {/each}
        <div class="pair">
          <div class="row first">
            <span class="name">Ohrožení</span>
            <button
              onclick={() => onthreat(threat - 1)}
              disabled={threat <= MIN_THREAT}
              aria-label="Snížit Ohrožení">−</button
            >
            <strong class="count cell">{threat}</strong>
            <button
              onclick={() => onthreat(threat + 1)}
              disabled={threat >= MAX_THREAT}
              aria-label="Zvýšit Ohrožení">+</button
            >
          </div>
          <div class="row">
            <span class="name">Výhoda</span>
            <button
              onclick={() => onadvantage(advantage - 1)}
              disabled={advantage === 0}
              aria-label="Ubrat Výhodu">−</button
            >
            <strong class="count cell">{advantage}</strong>
            <button
              onclick={() => onadvantage(advantage + 1)}
              disabled={advantage >= MAX_ADVANTAGE}
              aria-label="Přidat Výhodu">+</button
            >
          </div>
        </div>
      </div>
    </div>
  {/if}
  {#if ATTRIBUTES.some((a) => bonus[a] > 0)}
    <p class="bonusnote" role="status">
      Zdroje z jizvy propadnou, pokud je neutratíte v téže akci.
      <button onclick={() => onbonus(emptyBonus())}>Zahodit</button>
    </p>
  {/if}
  {#if !settings.resourcesOpen}
    <!-- sbaleno: bez vysvětlivek -->
  {:else if character.scars.length}
    <p class="muted">
      Zkřížená políčka jsou zablokovaná jizvami. Klepnutím na hodnotu nebo políčka zasadíte jizvu.
    </p>
  {:else}
    <p class="muted">Klepnutím na hodnotu nebo políčka zasadíte jizvu.</p>
  {/if}
</section>

<style>
  /* tři políčka nad sebou dají přesně výšku tlačítka −/+ (--btn) */
  section {
    --gap: 2px;
    --btn: calc(var(--drd-tap) + 8px);
    --box: calc((var(--btn) - 2 * var(--gap)) / 3);
  }
  .inner {
    width: fit-content;
    max-width: 100%;
  }
  .inner.numbers {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.6rem;
  }
  .head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.25rem 0.5rem;
  }
  .toggle.grow {
    flex: 1;
  }
  /* úzké okno: sbalené zůstatky mají celý řádek, tlačítka se řadí pod ně */
  @media (max-width: 30rem) {
    .toggle.grow {
      flex-basis: 100%;
    }
  }
  .tools {
    margin-left: auto;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.5rem;
  }
  .pair {
    display: flex;
    flex-wrap: wrap;
    column-gap: 1rem;
  }
  .pair .row {
    grid-template-columns: auto 2.4rem 3.2rem 2.4rem;
  }
  .pair .row:not(.first) .name {
    padding-right: 0.4rem;
  }
  .pair .row.first {
    grid-template-columns: 5.2rem 2.4rem 3.2rem 2.4rem;
  }
  .toggle {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    gap: 0 0.6rem;
    text-align: left;
    min-height: var(--drd-tap);
  }
  .sum.conflict {
    color: var(--drd-accent);
  }
  .sum.low {
    color: var(--drd-accent);
  }
  .row {
    display: grid;
    grid-template-columns: 5.2rem 2.4rem 5.6rem 2.4rem calc(
        var(--cols) * var(--box) + (var(--cols) - 1) * var(--gap)
      );
    gap: 0.25rem;
    align-items: center;
    margin: 0.7rem 0;
  }
  .numbers .row {
    grid-template-columns: auto 2.4rem 5.6rem 2.4rem;
  }
  .row button:not(.plain) {
    padding: 0.2rem;
    min-height: var(--btn);
    box-sizing: border-box;
  }
  .plain {
    background: none;
    border: none;
    padding: 0;
    min-height: 44px;
    color: inherit;
  }
  .count {
    font-weight: bold;
    text-align: center;
  }
  .cell {
    display: block;
  }
  .boxes {
    display: grid;
    grid-template-rows: repeat(3, var(--box));
    grid-auto-flow: column;
    grid-auto-columns: var(--box);
    gap: var(--gap);
    align-content: center;
    justify-content: start;
  }
  .boxes span {
    width: var(--box);
    height: var(--box);
    border: 1px solid var(--drd-accent);
    background: var(--drd-accent);
  }
  .bonus {
    color: var(--drd-accent);
  }
  /* celkové zjizvení: stejná barva jako křížky v mřížce */
  .scarn {
    color: var(--drd-border);
  }
  .count {
    white-space: nowrap;
  }
  .bonusnote {
    color: var(--drd-accent);
  }
  .boxes span.used {
    background: transparent;
  }
  .boxes span.blocked {
    background:
      linear-gradient(
        to top right,
        transparent calc(50% - 1px),
        var(--drd-border) 50%,
        transparent calc(50% + 1px)
      ),
      linear-gradient(
        to bottom right,
        transparent calc(50% - 1px),
        var(--drd-border) 50%,
        transparent calc(50% + 1px)
      );
    border-color: var(--drd-border);
  }
</style>
