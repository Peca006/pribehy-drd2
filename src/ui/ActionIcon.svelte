<script lang="ts">
  // Drobné čárové ikony akcí (barva podle okolního textu, tedy podle Hávu): tužka = úpravy,
  // dvě stříšky nad sebou = povýšení (postava má dost zkušeností ke zlepšení).
  let { kind }: { kind: 'edit' | 'rank' } = $props()
</script>

<svg
  class="ai"
  viewBox="0 0 24 24"
  width="1.25em"
  height="1.25em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if kind === 'edit'}
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z" />
    <path d="M14.5 6.5l3 3" />
  {:else}
    <path d="M5 12l7-7 7 7" />
    <path d="M5 19l7-7 7 7" />
  {/if}
</svg>

<style>
  .ai {
    vertical-align: -0.2em;
  }
</style>
