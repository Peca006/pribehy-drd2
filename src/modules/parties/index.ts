import { registerModule } from '../../core/modules'
import Parties from './Parties.svelte'

registerModule({
  id: 'druziny',
  title: 'Družiny',
  icon: '🛡️',
  order: 20,
  nav: true,
  component: Parties,
})
