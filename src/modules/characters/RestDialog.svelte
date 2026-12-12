<script lang="ts">
  import { ATTRIBUTES, type Character } from '../../core/character/model'
  import { healAtRest, type ScarChoice } from '../../core/character/healing'
  import {
    REST_DEFAULT,
    REST_MAX,
    REST_MIN,
    allocate,
    allocated,
    applyRest,
    effectiveAttributes,
    emptyAllocation,
    restTarget,
    trimAllocation,
    type Spent,
  } from '../../core/character/play'

  // Odpočinek: běžný (na výpravě, zadaný počet Zdrojů rozdělený mezi vlastnosti) nebo kvalitní (mezi výpravami, vše).
  let {
    character,
    spent,
    onrest,
    onfull,
    onheal,
    onclose,
  }: {
    character: Character
    spent: Spent
    onrest: (s: Spent) => void
    onfull: () => void
    /** zapíše hojení Jizev (revize v deníku) dřív, než se obnoví Zdroje */
    onheal: (next: Character, note: string) => void | Promise<void>
    onclose: () => void
  } = $props()

  let mode = $state<'beh' | 'kval'>('beh')
  let total = $state(REST_DEFAULT)
  let al = $state(emptyAllocation())
  let dialog: HTMLDialogElement
  /** volba u každé Jizvy: bez volby zůstává */
  let choices = $state<Record<string, ScarChoice | undefined>>({})
  const pick = (id: string, c: ScarChoice | undefined) => (choices = { ...choices, [id]: c })

  const max = $derived(effectiveAttributes(character))
  const target = $derived(restTarget(spent, total))
  const remaining = $derived(target - allocated(al))
  const nothing = $derived(ATTRIBUTES.every((a) => spent[a] === 0))

  $effect(() => {
    dialog.showModal()
  })

  function setTotal(n: number) {
    total = Math.min(REST_MAX, Math.max(REST_MIN, n))
    al = trimAllocation(al, spent, total)
  }
  function applyNormal() {
    const next = applyRest(spent, al, total)
    if (!next) return
    onrest(next)
    dialog.close()
  }
  async function applyFull() {
    const healed = healAtRest(character, choices)
    if (healed.note) await onheal(healed.character, healed.note)
    onfull()
    dialog.close()
  }
</script>

<dialog bind:this={dialog} {onclose} aria-label="Odpočinek">
  <h2>Odpočinek</h2>
  <div class="modes" role="group" aria-label="Druh odpočinku">
    <button class:primary={mode === 'beh'} aria-pressed={mode === 'beh'} onclick={() => (mode = 'beh')}
      >Běžný</button
    >
    <button
      class:primary={mode === 'kval'}
      aria-pressed={mode === 'kval'}
      onclick={() => (mode = 'kval')}>Mezi výpravami</button
    >
  </div>

  {#if mode === 'beh'}
    {#if nothing}
      <p class="muted">Nic není čerpáno, není co obnovit.</p>
    {:else}
      <p class="muted">Kolik Zdrojů se obnoví celkem (obvykle 3) a které vlastnosti je dostanou.</p>
      <div class="row">
        <span>Obnovit celkem</span>
        <button onclick={() => setTotal(total - 1)} disabled={total <= REST_MIN} aria-label="Méně"
          >−</button
        >
        <strong>{total}</strong>
        <button onclick={() => setTotal(total + 1)} disabled={total >= REST_MAX} aria-label="Více"
          >+</button
        >
      </div>
      {#each ATTRIBUTES as a}
        <div class="row">
          <span>{a} <span class="muted">(čerpáno {spent[a]} z {max[a]})</span></span>
          <button
            onclick={() => (al = allocate(al, spent, total, a, -1))}
            disabled={al[a] === 0}
            aria-label={`Méně ${a}`}>−</button
          >
          <strong>{al[a]}</strong>
          <button
            onclick={() => (al = allocate(al, spent, total, a, 1))}
            disabled={al[a] >= spent[a] || remaining === 0}
            aria-label={`Více ${a}`}>+</button
          >
        </div>
      {/each}
      <p role="status">Zbývá rozdělit: {remaining}</p>
    {/if}
    <p class="actions">
      <button class="primary" onclick={applyNormal} disabled={nothing || remaining !== 0}
        >Použít</button
      >
      <button onclick={() => dialog.close()}>Zrušit</button>
    </p>
  {:else}
    <p class="muted">
      Kvalitní odpočinek obnoví všechny Zdroje do zdatnosti sníženě o Jizvy.
    </p>
    {#if character.scars.length}
      <p>Zahojilo se něco mezi výpravami?</p>
      {#each character.scars as s (s.id)}
        <div class="scar" role="group" aria-label={`Jizva ${s.attribute} ${s.severity}`}>
          <span>{s.attribute} {s.severity}{s.note ? `: ${s.note}` : ''}</span>
          <span class="choices">
            <button class:primary={!choices[s.id]} aria-pressed={!choices[s.id]} onclick={() => pick(s.id, undefined)}
              >Ponechat</button
            >
            {#if s.severity > 1}
              <button
                class:primary={choices[s.id] === 'ease'}
                aria-pressed={choices[s.id] === 'ease'}
                onclick={() => pick(s.id, 'ease')}>Zmírnit</button
              >
            {/if}
            <button
              class:primary={choices[s.id] === 'heal'}
              aria-pressed={choices[s.id] === 'heal'}
              onclick={() => pick(s.id, 'heal')}>Zahojit</button
            >
          </span>
        </div>
      {/each}
      <p class="muted">
        Volby se zapíšou do deníku jako revize. Léčení dovednostmi na výpravě zůstává v části
        <a href={'#/postavy/' + character.id} onclick={() => dialog.close()}>Hra</a>.
      </p>
    {/if}
    <p class="actions">
      <button class="primary" onclick={applyFull}>Obnovit vše</button>
      <button onclick={() => dialog.close()}>Zrušit</button>
    </p>
  {/if}
</dialog>

<style>
  /* ostatní vzhled dialogu je v app.css */
  dialog {
    width: min(26rem, 92vw);
  }
  h2 {
    margin-top: 0;
  }
  .modes,
  .actions {
    display: flex;
    gap: 0.5rem;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.5rem;
  }
  .scar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 0.5rem;
    margin-bottom: 0.5rem;
  }
  .choices {
    display: flex;
    gap: 0.25rem;
  }
  .row > span:first-child {
    flex: 1;
  }
  .row strong {
    min-width: 1.5rem;
    text-align: center;
  }
</style>
