<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import About from './About.svelte'
  import AppInfo from './AppInfo.svelte'

  // O aplikaci (`#/sluj/o-aplikaci`): verze a instalace, autor, licence a zdroje.
</script>

<PageHeader title="O aplikaci" back="#/sluj" />
<AppInfo />
<About />
