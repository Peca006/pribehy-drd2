import type { Attribute } from '../../core/content/schema'

// Žádost o zkoušku nebo výzvu z jiné části přehledu postavy (výroba, nástrahy): panel Hod ji převezme,
// předvyplní záměr a Ohrožení a stránka se k němu posune.
export const rollRequest = $state<{
  n: number
  done: number
  kind: 'zkouska' | 'vyzva'
  intent: string
  /** povolání dovednosti: do hodu se vezme jeho úroveň u postavy (nemá-li ho, 0) */
  profession?: string
  /** vlastnost dovednosti: z ní se platí vyčerpání */
  attribute?: Attribute
}>({
  n: 0,
  done: 0,
  kind: 'zkouska',
  intent: '',
})

export function requestRoll(
  kind: 'zkouska' | 'vyzva',
  intent: string,
  skill?: { profession?: string; attribute?: Attribute },
) {
  rollRequest.kind = kind
  rollRequest.intent = intent
  rollRequest.profession = skill?.profession
  rollRequest.attribute = skill?.attribute
  rollRequest.n += 1
  // Hod je v části Hra: z Výbavy nebo Deníku se tam přejde (panel si žádost převezme při vykreslení)
  const m = location.hash.match(/^(#\/postavy\/[^/]+)\/(vybava|denik)$/)
  if (m) location.hash = m[1]
}
