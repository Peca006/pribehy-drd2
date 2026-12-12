<script lang="ts">
  import { onDestroy } from 'svelte'
  import { listCharacterImages } from '../../core/character/images'

  // Malý portrét v hlavičce detailu: první ilustrace postavy (jen z tohoto zařízení), bez ní se nezobrazí nic.
  let { characterId, name }: { characterId: string; name: string } = $props()
  let url = $state('')
  const revoke = () => url && URL.revokeObjectURL(url)

  $effect(() => {
    let live = true
    void listCharacterImages(characterId).then((list) => {
      if (!live) return
      revoke()
      url = list[0] ? URL.createObjectURL(list[0].blob) : ''
    })
    return () => {
      live = false
    }
  })
  onDestroy(revoke)
</script>

{#if url}
  <img src={url} alt={`Portrét postavy ${name}`} />
{/if}

<style>
  img {
    width: 3rem;
    height: 3rem;
    flex: 0 0 auto;
    object-fit: cover;
    border-radius: 50%;
  }
</style>
