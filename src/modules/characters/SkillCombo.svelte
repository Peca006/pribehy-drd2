<script lang="ts">
  import type { Character } from '../../core/character/model'
  import { professions } from '../../core/library.svelte'
  import { foldName } from '../../core/recipes/find'
  import { bySkillName, skillRows, type SkillRow } from '../../core/skills'

  // Roleta dovedností pro Hod: psaním se hledá, dovednosti povolání postavy jsou nahoře, vybraná v poli zůstane.
  let {
    character,
    value,
    onpick,
    onclear,
  }: {
    character: Character
    value: SkillRow | undefined
    onpick: (s: SkillRow) => void
    onclear: () => void
  } = $props()

  let open = $state(false)
  let query = $state('')
  let active = $state(0)
  let input = $state<HTMLInputElement>()
  let list = $state<HTMLUListElement>()

  const level = (r: SkillRow) => character.professions[r.professionId] ?? 0
  const shown = $derived(
    skillRows(professions())
      .filter((r) => {
        const q = foldName(query.trim())
        return !q || foldName(r.name).includes(q) || foldName(r.profession).includes(q)
      })
      .sort((a, b) => Number(level(b) > 0) - Number(level(a) > 0) || bySkillName(a, b)),
  )

  function show() {
    if (open) return
    query = ''
    active = 0
    open = true
  }
  function close() {
    open = false
    query = ''
  }
  function pick(r: SkillRow) {
    onpick(r)
    close()
    input?.blur()
  }
  function move(by: number) {
    active = Math.max(0, Math.min(shown.length - 1, active + by))
    list?.children[active]?.scrollIntoView({ block: 'nearest' })
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) show()
      else move(e.key === 'ArrowDown' ? 1 : -1)
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      if (shown[active]) pick(shown[active])
    } else if (e.key === 'Escape') close()
  }
</script>

<div class="combo">
  <input
    bind:this={input}
    type="text"
    role="combobox"
    aria-label="Dovednost"
    aria-expanded={open}
    aria-controls="skill-list"
    aria-autocomplete="list"
    aria-activedescendant={open && shown[active] ? 'skill-' + active : undefined}
    autocomplete="off"
    placeholder={open && value ? value.name : 'Dovednost (vyberte nebo pište)'}
    value={open ? query : (value?.name ?? '')}
    onfocus={show}
    onclick={show}
    onblur={close}
    onkeydown={key}
    oninput={(e) => {
      query = e.currentTarget.value
      active = 0
      open = true
    }}
  />
  {#if value}
    <button
      type="button"
      aria-label="Zrušit výběr dovednosti"
      title="Zrušit výběr"
      onclick={onclear}>✕</button
    >
  {/if}
  {#if open}
    <ul bind:this={list} id="skill-list" role="listbox" aria-label="Dovednosti">
      {#each shown as r, i (r.id)}
        <!-- klávesnici obsluhuje pole (aria-activedescendant) -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id={'skill-' + i}
          role="option"
          aria-selected={i === active}
          class:mine={level(r) > 0}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => pick(r)}
        >
          <span class="nm">{r.name}</span>
          <span class="muted">
            {r.profession}{level(r) > 0 ? ` ${level(r)}` : ''}{r.attribute
              ? ` · ${r.attribute}`
              : ''}
          </span>
        </li>
      {:else}
        <li class="muted">Nic nenalezeno.</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .combo {
    position: relative;
    display: flex;
    gap: 0.25rem;
    margin: 0.5rem 0;
  }
  input {
    flex: 1;
    min-width: 0;
  }
  ul {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 5;
    list-style: none;
    margin: 2px 0 0;
    padding: 0;
    max-height: 16rem;
    overflow-y: auto;
    background: var(--drd-surface);
    border: 1px solid var(--drd-border);
  }
  li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 0.75rem;
    padding: 0.45rem 0.6rem;
    cursor: pointer;
  }
  li[aria-selected='true'],
  li[role='option']:hover {
    background: color-mix(in srgb, var(--drd-accent) 22%, transparent);
  }
  li.mine .nm {
    font-weight: bold;
  }
</style>
