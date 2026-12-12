import { registerModule } from '../../core/modules'
import Library from './Library.svelte'
import Sluj from './Sluj.svelte'

// Knihovna: rozcestník ke čtení (Příručka, Bestiář, Grimoár, hledání).
registerModule({
  id: 'knihovna',
  title: 'Knihovna',
  icon: '📚',
  order: 85,
  nav: true,
  component: Library,
})

// Sluj: nastavení, data, Šatník, přijetí obsahu, O aplikaci. Je to „vchod do jeskyně“ a jediná záložka, kterou nejde
// z lišty skrýt (vede k nastavení lišty).
registerModule({
  id: 'sluj',
  title: 'Sluj',
  icon: '🐲',
  order: 90,
  nav: true,
  component: Sluj,
})
