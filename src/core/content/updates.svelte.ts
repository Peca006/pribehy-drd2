import { library } from '../library.svelte'
import { downloads } from './downloads.svelte'
import { countPackUpdates } from './packState'

/** Počet balíčků, které čekají na stažení nebo aktualizaci: odznak na záložce Sluj (balíčky se aktualizují ve Sluj → Data). */
export const packUpdateCount = (): number =>
  library.loaded ? countPackUpdates(downloads.catalog ?? [], library.packs) : 0
