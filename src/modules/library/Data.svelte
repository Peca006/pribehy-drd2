<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import Backup from './Backup.svelte'
  import DemoData from './DemoData.svelte'
  import Packs from './Packs.svelte'

  // Data (`#/sluj/data`): obsahové balíčky, záloha a obnova, ukázková data.
</script>

<PageHeader title="Data" back="#/sluj" />

<Packs />

<Backup />

<h2>Pomůcky</h2>
<DemoData />
