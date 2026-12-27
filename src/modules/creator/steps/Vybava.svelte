<script lang="ts">
  import { srdUrl } from '../../../core/srd'
  import GetPacks from '../../../ui/GetPacks.svelte'
  import type { CreationData } from '../data'
  import type { Draft } from '../draft.svelte'
  import {
    applyKitGear,
    formatMoney,
    KIT_PARTS,
    kitPartLines,
    pickKitPart,
    plain,
    type KitPart,
  } from '../rules'

  let { draft, data }: { draft: Draft; data: CreationData } = $props()
  const items = $derived(data.equipment.flatMap((g) => g.items))
  const priced = $derived(
    data.equipment.filter((g) => g.items.every((i) => i.price.min !== undefined)),
  )
  const spent = $derived(
    Object.entries(draft.cart).reduce(
      (s, [id, n]) => s + n * (items.find((i) => i.id === id)?.price.min ?? 0),
      0,
    ),
  )
  const left = $derived(data.rules.purchaseBudget - spent)
  // bez balíčku pravidel (jen vestavěná kostra) nejsou hotové sady ani ceník: výbava se píše ručně
  const manual = $derived(!data.kits.some((k) => k.lines.length) && priced.length === 0)
  const lines = $derived(draft.equipment.join('\n'))
  const priceSrd = $derived(data.kits.find((k) => k.priceSrd)?.priceSrd)
  /** po výběru sady zůstal ručně upravený text beze změny */
  let kept = $state(false)

  const kitOf = (part: KitPart) => data.kits.find((k) => k.id === draft.kitPicks[part])
  const usedIn = (part: KitPart, id: string) =>
    KIT_PARTS.find((k) => k !== part && draft.kitPicks[k] === id)

  function choose(part: KitPart, id: string) {
    draft.equipMode = 'kit'
    draft.kitPicks = pickKitPart(draft.kitPicks, part, id)
    draft.cart = {}
    apply()
  }

  /** Z vybraných nabídek složí výbavu a hotovost. */
  function apply() {
    kept = false
    const lines = (['Výzbroj', 'Výstroj'] as const).flatMap((p) => {
      const k = kitOf(p)
      return k ? kitPartLines(k, p) : []
    })
    if (!manual) draft.equipment = lines
    else {
      // sada bez popisu (vestavěná kostra): holý výčet položek, jen když nepřepíše vlastní text
      const r = applyKitGear(draft.equipment, draft.kitLines, lines)
      draft.equipment = r.equipment
      draft.kitLines = r.inserted
      kept = lines.length > 0 && !r.replaced
    }
    draft.cash = kitOf('Hotovost')?.cash ?? 0
  }

  function startBuying() {
    draft.equipMode = 'buy'
    draft.kitPicks = {}
    sync()
  }

  function buy(id: string, d: number) {
    const price = items.find((i) => i.id === id)?.price.min
    if (price === undefined) return
    const n = (draft.cart[id] ?? 0) + d
    if (n < 0 || (d > 0 && price > left)) return
    if (n === 0) delete draft.cart[id]
    else draft.cart[id] = n
    sync()
  }

  function sync() {
    draft.equipment = Object.entries(draft.cart).map(([id, n]) => {
      const it = items.find((i) => i.id === id)!
      return `${n > 1 ? n + '× ' : ''}${plain(it.name)}`
    })
    draft.cash = left
  }
</script>

{#snippet quick()}
  <p class="muted">
    Vyberte výzbroj, výstroj a hotovost, každé z jiné nabídky: jednu drahou, jednu ceněnou a jednu
    obyčejnou. Volbou už použité nabídky se obě části prohodí.
  </p>
  {#each KIT_PARTS as part}
    <div class="panel" role="group" aria-label={part}>
      <strong>{part}</strong>
      {#each data.kits as k}
        {@const other = usedIn(part, k.id)}
        {@const on = draft.kitPicks[part] === k.id}
        <button
          type="button"
          class="offer"
          class:primary={on}
          class:taken={!!other}
          aria-pressed={on}
          aria-label={`${part}: ${k.name}`}
          onclick={() => choose(part, k.id)}
        >
          <span>
            <strong>{on ? '✓ ' : ''}{k.name}</strong>
            {#if other}<span class="note">(použito: {other})</span>{/if}
          </span>
          <span class="what">
            {#if part === 'Hotovost'}
              {formatMoney(k.cash ?? 0)}
            {:else}
              {kitPartLines(k, part).join(', ').replace(`${part}: `, '')}
            {/if}
          </span>
        </button>
      {/each}
    </div>
  {/each}
{/snippet}

<h2>Výbava</h2>
{#if manual}
  <p class="muted">
    Popisy nabídek ani ceník nejsou nainstalované (<GetPacks label="Stáhnout pravidla" />). Výbavu
    zatím napište ručně, jednu položku na řádek, nebo použijte rychlou volbu: nastaví hotovost a
    vloží výčet položek, který můžete upravit.
  </p>
  {@render quick()}
  <label>
    Výzbroj a výstroj
    <textarea
      rows="6"
      value={lines}
      oninput={(e) => {
        draft.equipment = e.currentTarget.value.split('\n').filter((l) => l.trim())
        kept = false
      }}
    ></textarea>
  </label>
  {#if kept}
    <p class="muted" role="status">
      Výčet položek sady se nevložil, vaše výbava zůstala beze změny.
    </p>
  {/if}
  {#if priceSrd}
    <p class="muted">
      Ceny a popisy najdete v <a href={srdUrl(priceSrd)} target="_blank" rel="noopener noreferrer"
        >ceníku vybavení v SRD</a
      >.
    </p>
  {/if}
  <label>
    Hotovost v haléřích <input type="number" min="0" bind:value={draft.cash} />
    <span class="muted">= {formatMoney(draft.cash || 0)}</span>
  </label>
{:else}
  <p class="muted">
    Použijte rychlou volbu, nebo si nakupte vlastní výbavu v hodnotě {formatMoney(
      data.rules.purchaseBudget,
    )}.
  </p>

  <div class="tabs">
    <button class:primary={draft.equipMode === 'kit'} onclick={() => (draft.equipMode = 'kit')}>
      Rychlá volba
    </button>
    <button class:primary={draft.equipMode === 'buy'} onclick={startBuying}>Vlastní nákup</button>
  </div>

  {#if draft.equipMode === 'kit'}
    {@render quick()}
  {:else}
    <p><strong>Zbývá: {formatMoney(left)}</strong></p>
    {#each priced as g}
      <details>
        <summary>{g.name}</summary>
        {#each g.items as i}
          <div class="item">
            <span>{plain(i.name)} <span class="muted">– {i.price.text}</span></span>
            <span class="stepper">
              <button
                aria-label="Ubrat {plain(i.name)}"
                onclick={() => buy(i.id, -1)}
                disabled={!draft.cart[i.id]}>−</button
              >
              <output>{draft.cart[i.id] ?? 0}</output>
              <button
                aria-label="Přidat {plain(i.name)}"
                onclick={() => buy(i.id, 1)}
                disabled={(i.price.min ?? 0) > left}>+</button
              >
            </span>
          </div>
        {/each}
      </details>
    {/each}
  {/if}
{/if}

<style>
  .tabs {
    display: flex;
    gap: 0.5rem;
    margin: 0.5rem 0;
  }
  .offer {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.15rem;
    width: 100%;
    margin-top: 0.4rem;
    text-align: left;
  }
  .offer.taken {
    opacity: 0.65;
  }
  .note,
  .what {
    font-size: 0.9em;
  }
  .item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0;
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
</style>
