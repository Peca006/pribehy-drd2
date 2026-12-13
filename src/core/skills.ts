import type { Attribute, Profession } from './content/schema'
import { domainsOf } from './skillDomains'

// Dovednosti povolání z balíčků pravidel jako plochý seznam (pro seznam Dovedností a výběr v Hodu).
export interface SkillRow {
  id: string
  name: string
  attribute?: Attribute
  items: string[]
  /** oblasti použití (Boj, Magie, …); vlastní dovednosti je nemají */
  domains: string[]
  profession: string
  professionId: string
}

export function skillRows(professions: Profession[]): SkillRow[] {
  return professions.flatMap((p) =>
    p.skills.map((s) => ({
      id: s.id,
      name: s.name,
      attribute: s.attribute,
      items: s.items ?? [],
      domains: domainsOf(s.id),
      profession: p.name,
      professionId: p.id,
    })),
  )
}

/** Dovednosti se jmenují stejně i v různých povoláních; seřadí se podle názvu a při shodě podle povolání. */
export const bySkillName = (a: SkillRow, b: SkillRow) =>
  a.name.localeCompare(b.name, 'cs') || a.profession.localeCompare(b.profession, 'cs')
