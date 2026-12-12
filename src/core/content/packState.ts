import { outdatedPacks } from './builds'
import { needsUpdate, type CatalogEntry } from './remote'
import type { ContentPack } from './schema'

/**
 * Stav balíčku ze SRD vůči aplikaci a katalogu ke stažení:
 * - `missing`: není nainstalovaný,
 * - `outdated`: starší podoba, než aplikace potřebuje (číslo sestavení), je nutné stáhnout znovu,
 * - `update`: v katalogu je novější verze či sestavení,
 * - `ok`: aktuální.
 */
export type PackState = 'missing' | 'outdated' | 'update' | 'ok'

export function packState(entry: CatalogEntry | undefined, installed: ContentPack | undefined): PackState {
  if (!installed) return 'missing'
  if (outdatedPacks([installed]).length) return 'outdated'
  if (entry && needsUpdate(entry, installed)) return 'update'
  return 'ok'
}

/**
 * Kolik nainstalovaných balíčků čeká na aktualizaci (odznak na záložce Sluj): zastaralé (starší podoba, než aplikace
 * potřebuje) a ty, k nimž je v katalogu novější verze. Chybějící balíčky se nepočítají (nabízí je úvodní pruh a Sluj → Data).
 */
export function countPackUpdates(catalog: CatalogEntry[], installed: ContentPack[]): number {
  const waiting = new Set(outdatedPacks(installed).map((p) => p.manifest.id))
  for (const e of catalog) {
    const p = installed.find((x) => x.manifest.id === e.id)
    if (p && packState(e, p) === 'update') waiting.add(e.id)
  }
  return waiting.size
}
