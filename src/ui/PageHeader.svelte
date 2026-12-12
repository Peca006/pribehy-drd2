<script lang="ts">
  // Záhlaví stránky: volitelné „Zpět“, nadpis h1, volitelné „?“ s nápovědou a vpravo jedna hlavní akce (např. „Nová“).
  // Nahrazuje ruční kombinace `<nav>` + `<h1>` + tlačítka; hlavní akce je vždy na stejném místě.
  import type { Snippet } from 'svelte'
  import BackButton from './BackButton.svelte'
  import HelpHeading from './HelpHeading.svelte'
  import RoleChip from './RoleChip.svelte'

  let {
    title,
    help,
    back,
    action,
    role = false,
  }: {
    title: string
    /** téma nápovědy; bez něj se „?“ nezobrazí */
    help?: string
    /** cíl „Zpět“, když se nelze vrátit historií; bez něj se tlačítko nezobrazí */
    back?: string
    /** hlavní akce stránky (nejvýš jedna) */
    action?: Snippet
    /** štítek role (Hraju ⇄ Vedu) vpravo od nadpisu; jen na hlavních stránkách záložek */
    role?: boolean
  } = $props()
</script>

{#if back}<nav><BackButton fallback={back} /></nav>{/if}
{#snippet heading()}
  {#if help}
    <HelpHeading {title} topic={help} level={1} />
  {:else}
    <h1>{title}</h1>
  {/if}
{/snippet}
{#if role}
  <div class="titlerow">{@render heading()}<RoleChip /></div>
{:else}
  {@render heading()}
{/if}
{#if action}<div class="main-action">{@render action()}</div>{/if}

<style>
  .titlerow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--drd-space-2);
  }
  .main-action {
    margin-block: var(--drd-space-2);
  }
</style>
