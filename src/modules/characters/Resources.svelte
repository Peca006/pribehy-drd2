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
  /** Mřížka má vždy vyhrazených 6×3 políčka (plní se zleva doprava, shora dolů) */
  const PIP_SLOTS = 18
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

<!-- Výhoda a Ohrožení: jedno číslo, v režimu políček stejná mřížka 6×3 jako u Zdrojů (plná políčka = hodnota) -->
{#snippet single(label: string, value: number)}
  <span class="mid single" role="img" aria-label={`${label}: ${value}`}>
    {#if settings.resourcesView === 'boxes'}
      <span class="pips" aria-hidden="true">
        {#each { length: PIP_SLOTS } as _, i}<span class={i < value ? 'full' : 'ghost'}></span>{/each}
      </span>
    {:else}
      <strong class="count" aria-hidden="true">{value}</strong>
    {/if}
  </span>
{/snippet}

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
            ><span class="scarn">/{character.attributes[a] - max[a]}</span
            >{#if bonus[a]}<span class="bonus"> +{bonus[a]}</span>{/if}</span
          >
        {/each}
        <span class="sum" class:conflict={advantage > 0}
          >Výhoda <strong>{advantage}</strong></span
        >
        <span class="sum" class:conflict={threat !== DEFAULT_THREAT}
          >Ohrožení <strong>{threat}</strong></span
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
    <div id="zdroje-telo" class="body">
      <HelpPanel topic="zdroje" open={helpOpen} />
      <div class="inner" class:numbers={settings.resourcesView === 'numbers'}>
        <div class="attrs">
          {#each ATTRIBUTES as a}
            {@const full = character.attributes[a]}
            {@const blocked = full - max[a]}
            <div class="row">
              <span class="name">{a}</span>
              <button
                onclick={() => change(a, 1)}
                disabled={left(a) + bonus[a] === 0}
                aria-label={`Čerpat ${a}`}>−</button
              >
              <button
                class="plain mid"
                onclick={() => onscar(a)}
                aria-label={`${a}: ${left(a)} z ${full}${blocked > 0 ? `, zjizveno ${blocked}` : ''}. Zasadit jizvu`}
              >
                {#if settings.resourcesView === 'boxes'}
                  <span class="pips" aria-hidden="true">
                    {#each { length: Math.max(PIP_SLOTS, full) } as _, i}
                      <span
                        class={i < left(a) ? 'full' : i < max[a] ? 'used' : i < full ? 'scar' : 'ghost'}
                      ></span>
                    {/each}
                  </span>
                {:else}
                  <span class="num"
                    >{left(a)}<span class="muted">/{full}</span><span class="scarn">/{blocked}</span></span
                  >
                {/if}
              </button>
              <button
                onclick={() => change(a, -1)}
                disabled={spent[a] === 0}
                aria-label={`Obnovit ${a}`}>+</button
              >
              <span class="bonus">{#if bonus[a]}+{bonus[a]}{/if}</span>
            </div>
          {/each}
        </div>
        <div class="pair">
          <div class="row first">
            <span class="name">Výhoda</span>
            <button
              onclick={() => onadvantage(advantage - 1)}
              disabled={advantage === 0}
              aria-label="Ubrat Výhodu">−</button
            >
            {@render single('Výhoda', advantage)}
            <button
              onclick={() => onadvantage(advantage + 1)}
              disabled={advantage >= MAX_ADVANTAGE}
              aria-label="Přidat Výhodu">+</button
            >
          </div>
          <div class="row">
            <span class="name">Ohrožení</span>
            <button
              onclick={() => onthreat(threat - 1)}
              disabled={threat <= MIN_THREAT}
              aria-label="Snížit Ohrožení">−</button
            >
            {@render single('Ohrožení', threat)}
            <button
              onclick={() => onthreat(threat + 1)}
              disabled={threat >= MAX_THREAT}
              aria-label="Zvýšit Ohrožení">+</button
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
  /* tři řady políček dají přesně výšku tlačítka −/+ (--btn) */
  section {
    --gap: 2px;
    --btn: calc(var(--drd-tap) + 8px);
    --box: calc((var(--btn) - 2 * var(--gap)) / 3);
    --name: 4.6rem; /* šířka slova Ohrožení, aby byla všechna tlačítka − nad sebou */
    /* střední část: mřížka 6 × 3 políčka, nebo číslo s vyhrazeným místem pro „00/00/00“ */
    --mid: calc(6 * var(--box) + 5 * var(--gap));
  }
  .inner.numbers {
    --mid: 8.6ch;
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.6rem;
  }
  .inner {
    width: fit-content;
    max-width: 100%;
  }
  .body {
    container-type: inline-size;
  }
  /* Tělo, Duše a Vliv vedle sebe, kolik se jich vejde (1 až 3 řádky) */
  .attrs {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.5rem;
  }
  .attrs .row {
    grid-template-columns: var(--name) 2.4rem var(--mid) 2.4rem auto;
    gap: 0.2rem;
  }
  /* vejdou-li se dvě vedle sebe, název vlastnosti zabere jen svou šířku; v jednom sloupci drží − pod sebou s Výhodou */
  @container (min-width: 27rem) {
    .attrs .row {
      --name: auto;
      /* o chlup užší − a +, aby se na běžné šířce vešly všechny tři vedle sebe */
      grid-template-columns: var(--name) 2.2rem var(--mid) 2.2rem auto;
    }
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
  .toggle {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    gap: 0 0.6rem;
    text-align: left;
    min-height: var(--drd-tap);
  }
  .sum.conflict,
  .sum.low {
    color: var(--drd-accent);
  }
  .row {
    display: grid;
    grid-template-columns: var(--name) 2.4rem var(--mid) 2.4rem 2rem;
    gap: 0.25rem;
    align-items: center;
    margin: 0.7rem 0;
  }
  .pair {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.75rem;
  }
  /* Výhoda a Ohrožení: číslo s místem na dvě číslice, bez sloupce pro Zdroje z Jizvy */
  /* Výhoda i Ohrožení mají stejný sloupec názvu jako Zdroje (− nad sebou); Ohrožení se zalamuje celé na další řádek */
  .pair .row {
    grid-template-columns: var(--name) 2.4rem var(--mid) 2.4rem;
  }
  .numbers .pair .row {
    --mid: 2.6ch;
  }
  .single {
    cursor: default;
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
  .mid {
    display: flex;
    align-items: center;
    justify-content: center;
    clip-path: none;
    border-radius: 0;
  }
  .num,
  .count {
    font-weight: bold;
    text-align: center;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .bonus,
  .bonusnote {
    color: var(--drd-accent);
  }
  .bonus {
    font-weight: bold;
    white-space: nowrap;
  }
  /* celkové zjizvení: stejná barva jako křížky v mřížce */
  .scarn {
    color: var(--drd-border);
  }
  .pips {
    display: grid;
    grid-template-columns: repeat(6, var(--box));
    gap: var(--gap);
  }
  .pips span {
    box-sizing: border-box;
    width: var(--box);
    height: var(--box);
    border: 1px solid transparent;
    border-radius: 0;
    clip-path: none;
  }
  .pips .full {
    background: var(--drd-accent);
    border-color: var(--drd-accent);
  }
  .pips .used {
    border-color: var(--drd-accent);
  }
  /* nevyužité místo vyhrazené mřížky: jen slabě naznačená rozteč */
  .pips .ghost {
    border-color: color-mix(in srgb, var(--drd-border) 22%, transparent);
  }
  .pips .scar {
    border-color: var(--drd-border);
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
  }
</style>
