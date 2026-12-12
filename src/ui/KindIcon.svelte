<script lang="ts">
  // Ikonka druhu bytosti (lidé, zvířata, nemrtví, běsi, netvoři, vlastní). Stejný styl jako `EnvIcon`: jednobarevná
  // (barva textu), kreslená tahem. Neznámý druh nemá ikonu.
  let { kind, size = '1em' }: { kind: string; size?: string } = $props()
  const KNOWN = ['lide', 'zvirata', 'nemrtvi', 'besi', 'netvori', 'vlastni']
</script>

{#if KNOWN.includes(kind)}
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {#if kind === 'lide'}
      <!-- hlava a ramena -->
      <circle cx="12" cy="8" r="3.6" fill="currentColor" fill-opacity="0.25" />
      <path d="M4.5 21c.5-4.5 3.5-7 7.5-7s7 2.5 7.5 7z" fill="currentColor" fill-opacity="0.25" />
    {:else if kind === 'zvirata'}
      <!-- stopa tlapy -->
      <path
        d="M12 12.5c-3 0-5.5 2.5-5.5 5 0 2 1.8 3 3.5 2.4.8-.3 1.3-.4 2-.4s1.2.1 2 .4c1.7.6 3.5-.4 3.5-2.4 0-2.5-2.5-5-5.5-5z"
        fill="currentColor"
        fill-opacity="0.25"
      />
      <circle cx="5.8" cy="10.5" r="1.7" />
      <circle cx="9.6" cy="6.2" r="1.7" />
      <circle cx="14.4" cy="6.2" r="1.7" />
      <circle cx="18.2" cy="10.5" r="1.7" />
    {:else if kind === 'nemrtvi'}
      <!-- náhrobek s křížem -->
      <path d="M6.5 21V10.5a5.5 5.5 0 0 1 11 0V21z" fill="currentColor" fill-opacity="0.25" />
      <path d="M12 9v6M9.5 11.2h5M3 21h18" />
    {:else if kind === 'besi'}
      <!-- rohatá hlava -->
      <path d="M7 10c0-3 2-5 5-5s5 2 5 5c0 4-2 7-5 9-3-2-5-5-5-9z" fill="currentColor" fill-opacity="0.25" />
      <path d="M7.6 7.3C5.2 6.4 4.2 4.4 4.7 2.5c2 .5 3.4 2 3.9 3.8M16.4 7.3c2.4-.9 3.4-2.9 2.9-4.8-2 .5-3.4 2-3.9 3.8" />
      <path d="M9.4 11l2 1M14.6 11l-2 1" />
    {:else if kind === 'netvori'}
      <!-- škrábance tří drápů: nakloněné asi o 20° od svislice (shora vpravo dolů vlevo), prohnuté doleva -->
      <path d="M9.9 3C5.3 8.1 3.1 14.1 3.1 21M15.4 3C10.8 8.1 8.6 14.1 8.6 21M20.9 3C16.3 8.1 14.1 14.1 14.1 21" />
    {:else if kind === 'vlastni'}
      <!-- hvězda -->
      <path
        d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6L3.4 9.3l6-.7z"
        fill="currentColor"
        fill-opacity="0.25"
      />
    {/if}
  </svg>
{/if}
