<script lang="ts">
  // Prázdný stav: jedna věta, nejvýš jedna akce („Družina zatím nemá členy. [Přidat člena]“) a volitelná drobná
  // kresba (`art`) nad větou. Kresba je jednobarevná (tlumená barva textu), tahem, jen ozdoba (skrytá čtečkám).
  import type { Snippet } from 'svelte'

  export type Art = 'postava' | 'druzina' | 'vyprava' | 'bytost' | 'kniha' | 'hav'

  let { children, action, art }: { children: Snippet; action?: Snippet; art?: Art } = $props()
</script>

<div class="empty">
  {#if art}
    <svg
      class="art"
      viewBox="0 0 48 48"
      width="56"
      height="56"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {#if art === 'postava'}
        <circle cx="24" cy="15" r="7" />
        <path d="M9 41c1-9 7-14 15-14s14 5 15 14z" />
      {:else if art === 'druzina'}
        <path d="M10 8h28v18c0 8-7 12-14 15-7-3-14-7-14-15z" />
        <path d="M24 14v22M15 22h18" />
      {:else if art === 'vyprava'}
        <circle cx="24" cy="24" r="16" />
        <path d="m31 17-4 10-10 4 4-10z" />
      {:else if art === 'bytost'}
        <path d="M13 24c0-7 4-12 11-12s11 5 11 12c0 8-4 13-11 17-7-4-11-9-11-17z" />
        <path d="M14 17 9 8M34 17l5-9M19 25l3 1M29 25l-3 1" />
      {:else if art === 'kniha'}
        <path d="M24 12c-4-3-10-4-16-3v28c6-1 12 0 16 3 4-3 10-4 16-3V9c-6-1-12 0-16 3z" />
        <path d="M24 12v28" />
      {:else if art === 'hav'}
        <path d="M17 8c0 4 3 6 7 6s7-2 7-6l10 5-5 9-4-2v21H16V20l-4 2-5-9z" />
      {/if}
    </svg>
  {/if}
  <p class="muted">{@render children()}</p>
  {#if action}<p>{@render action()}</p>{/if}
</div>

<style>
  .empty p {
    margin-block: var(--drd-space-2);
  }
  .art {
    display: block;
    margin-top: var(--drd-space-2);
    color: var(--drd-text-muted, currentColor);
    opacity: 0.7;
  }
</style>
