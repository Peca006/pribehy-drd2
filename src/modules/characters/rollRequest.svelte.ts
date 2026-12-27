import type { SkillRow } from '../../core/skills'

// Žádost o zkoušku nebo výzvu z jiné části přehledu postavy (výroba, nástrahy): panel Hod ji převezme,
// předvyplní záměr a Ohrožení a stránka se k němu posune.
export const rollRequest = $state<{
  n: number
  done: number
  kind: 'zkouska' | 'vyzva'
  intent: string
  /** dovednost ze seznamu Dovedností: Hod ji vybere v roletě i s vlastností a povoláním */
  skill?: SkillRow
}>({
  n: 0,
  done: 0,
  kind: 'zkouska',
  intent: '',
})

export function requestRoll(kind: 'zkouska' | 'vyzva', intent: string, skill?: SkillRow) {
  rollRequest.kind = kind
  rollRequest.intent = intent
  rollRequest.skill = skill
  rollRequest.n += 1
  // Hod je v části Hra: z Výbavy nebo Deníku se tam přejde (panel si žádost převezme při vykreslení)
  const m = location.hash.match(/^(#\/postavy\/[^/]+)\/(vybava|denik)$/)
  if (m) location.hash = m[1]
}
