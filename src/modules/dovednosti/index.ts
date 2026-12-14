import { registerModule } from '../../core/modules'
import Dovednosti from './Dovednosti.svelte'

// Dovednosti: seznam dovedností povolání s filtry a přechodem do Hodu; dostupné z Knihovny (mimo lištu).
registerModule({
  id: 'dovednosti',
  title: 'Dovednosti',
  icon: '🛠',
  order: 55,
  nav: false,
  component: Dovednosti,
})
