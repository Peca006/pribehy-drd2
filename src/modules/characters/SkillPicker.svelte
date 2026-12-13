<script lang="ts">
  import type { Character } from '../../core/character/model'
  import { professions } from '../../core/library.svelte'
  import { foldName } from '../../core/recipes/find'
  import { bySkillName, skillRows, type SkillRow } from '../../core/skills'

  // Výběr dovednosti pro Hod: dovednosti povolání postavy jsou nahoře. Vybraná dovednost doplní záměr, vlastnost
  // a povolání (úroveň povolání, které postava nemá, je 0).
  let { character, onpick }: { character: Character; onpick: (s: SkillRow) => void } = $props()

  let query = $state('')
  const level = (r: SkillRow) => character.professions[r.professionId] ?? 0
  const shown = $derived(
    skillRows(professions())
      .filter((r) => {
        const q = foldName(query.trim())
        return !q || foldName(r.name).includes(q) || foldName(r.profession).includes(q)
      })
      .sort((a, b) => Number(level(b) > 0) - Number(level(a) > 0) || bySkillName(a, b)),
  )
</script>

<div class="picker">
  <input
    type="search"
    bind:value={query}
    placeholder="Hledat dovednost nebo povolání"
    aria-label="Hledat dovednost"
  />
  <ul>
    {#each shown as r (r.id)}
      <li>
        <button type="button" onclick={() => onpick(r)}>
          <strong>{r.name}</strong>
          <span class="muted">
            {r.profession}{level(r) > 0 ? ` ${level(r)}` : ''}{r.attribute
              ? ` · ${r.attribute}`
              : ''}
          </span>
        </button>
      </li>
    {:else}
      <li class="muted">Nic nenalezeno.</li>
    {/each}
  </ul>
</div>

<style>
  .picker {
    display: grid;
    gap: 0.4rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 16rem;
    overflow-y: auto;
    display: grid;
    gap: 0.25rem;
  }
  li button {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 0.1rem 0.75rem;
    text-align: left;
  }
</style>
