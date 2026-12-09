<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import Arrow from '../../ui/Arrow.svelte'
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import { DENSITIES, DENSITY_LABELS, type Density } from '../../core/density'
  import { setAuthor, setDensity, settings } from '../../core/settings.svelte'
  import AudioTest from '../../ui/audiogram/AudioTest.svelte'
  import LinkModeSelect from '../../ui/LinkModeSelect.svelte'
  import WebRtcTest from '../../ui/webrtc/WebRtcTest.svelte'
  import About from './About.svelte'
  import AppInfo from './AppInfo.svelte'
  import Backup from './Backup.svelte'
  import DemoData from './DemoData.svelte'
  import Packs from './Packs.svelte'
  import TabbarSettings from './TabbarSettings.svelte'

  // Dílna (`#/knihovna/dilna`): nastavení nahoře (používá se nejčastěji), pak balíčky, a vzácněji používané věci sbalené.
</script>

<nav><a class="btn" href="#/knihovna"><Arrow dir="left" /> Sluj</a></nav>
<PageHeader title="Dílna" />
<p>
  <a class="btn" href="#/knihovna/napoveda"><span aria-hidden="true">❓</span> Nápověda</a>
  <a class="btn" href="#/satnik"><span aria-hidden="true">🧥</span> Šatník</a>
  <a class="btn" href="#/satnik/svadlena"><span aria-hidden="true">🪡</span> Švadlena</a>
  <a class="btn" href="#/prijmout"><span aria-hidden="true">📥</span> Přijmout obsah</a>
</p>

<HelpHeading title="Nastavení" topic="nastaveni" />
<div class="panel settings">
  <label>
    <span class="muted">Jméno, kterým se podepisují změny postav a zápisy:</span>
    <input
      value={settings.author}
      maxlength="60"
      onchange={(e) => setAuthor(e.currentTarget.value)}
    />
  </label>
  <LinkModeSelect />
  <label>
    <span class="muted">Velikost ovládacích prvků:</span>
    <select value={settings.density} onchange={(e) => setDensity(e.currentTarget.value as Density)}>
      {#each DENSITIES as d}<option value={d}>{DENSITY_LABELS[d]}</option>{/each}
    </select>
  </label>
</div>

<TabbarSettings />

<Packs />

<Backup />

<h2>Pomůcky</h2>
<DemoData />
<details>
  <summary>Zkouška zvuku (přenos zvukem mezi zařízeními, audiogram)</summary>
  <HelpHeading title="Nápověda ke zvuku" topic="zvuk" />
  <AudioTest />
</details>
<details>
  <summary>Test WebRTC (průzkum přenosů bez serveru)</summary>
  <WebRtcTest />
</details>

<AppInfo />
<About />

<style>
  .settings {
    display: grid;
    gap: 0.75rem;
  }
</style>
