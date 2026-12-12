<script lang="ts">
  import PageHeader from '../../ui/PageHeader.svelte'
  import HelpHeading from '../../ui/HelpHeading.svelte'
  import AudioTest from '../../ui/audiogram/AudioTest.svelte'
  import WebRtcTest from '../../ui/webrtc/WebRtcTest.svelte'

  // Pokusné funkce (`#/sluj/pokusne`, jen se zapnutým „Zobrazit pokusné funkce“): průzkumy přenosu bez serveru.
</script>

<PageHeader title="Pokusné" back="#/sluj" />
<details>
  <summary>Zkouška zvuku (přenos zvukem mezi zařízeními, audiogram)</summary>
  <HelpHeading title="Nápověda ke zvuku" topic="zvuk" />
  <AudioTest />
</details>
<details>
  <summary>Test WebRTC (průzkum přenosů bez serveru)</summary>
  <WebRtcTest />
</details>
