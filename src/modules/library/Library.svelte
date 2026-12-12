<script lang="ts">
  import KnihovnaHub from './KnihovnaHub.svelte'

  // Knihovna (`#/knihovna`): rozcestník ke čtení a hledání (Příručka, Bestiář, Grimoár). Staré adresy `#/knihovna/dilna`
  // a `#/knihovna/napoveda` (z doby, kdy Sluj byla Dílnou) se přesměrují do nové Sluje.
  let { params = [] }: { params?: string[] } = $props()
  const MOVED: Record<string, string> = { dilna: '#/sluj/nastaveni', napoveda: '#/sluj/napoveda' }
  const target = $derived(MOVED[params[0] ?? ''])
  $effect(() => {
    if (target) location.replace(target)
  })
</script>

{#if !target}<KnihovnaHub />{/if}
