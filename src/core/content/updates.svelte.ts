import { library } from '../library.svelte'
import { outdatedPacks } from './builds'
import { downloads } from './downloads.svelte'
import { packState } from './packState'

/**
 * Kolik balíčků čeká na aktualizaci: zastaralé (starší podoba) a ty, k nimž je ve stažitelném katalogu novější verze.
 * Ukazuje se jako odznak na záložce Sluj (aktualizují se v Sluj → Data), ne jako pruh přes obrazovku.
 */
export function packUpdateCount(): number {
  if (!library.loaded) return 0
  const outdated = new Set(outdatedPacks(library.packs).map((p) => p.manifest.id))
  for (const e of downloads.catalog ?? []) {
    const state = packState(
      e,
      library.packs.find((p) => p.manifest.id === e.id),
    )
    if (state === 'update') outdated.add(e.id)
  }
  return outdated.size
}
