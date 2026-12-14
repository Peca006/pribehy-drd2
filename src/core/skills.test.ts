import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Profession } from './content/schema'
import { domainsOf } from './skillDomains'
import { bySkillName, skillRows } from './skills'

const PACK = 'public/packs/drd2-pravidla-2.json'
const prof = (id: string, name: string, skills: string[]) =>
  ({
    id,
    name,
    skills: skills.map((s) => ({ id: `${id}/${s}`, name: s, attribute: 'Duše', items: ['a'] })),
  }) as unknown as Profession

describe('domainsOf', () => {
  it('vezme oblast podle poslední části id', () => {
    expect(domainsOf('dovednost:bojovnik/bezny-boj-zblizka')).toEqual(['Boj'])
    expect(domainsOf('vlastni/neznama')).toEqual([])
  })
  // balíček pravidel je jen lokální (v CI není), test se tam přeskočí
  it.skipIf(!existsSync(PACK))(
    'dovednosti z balíčku pravidel mají oblast kromě tří základních (Síla, Odolnost a výdrž, Vůle)',
    () => {
      const pack = JSON.parse(readFileSync(PACK, 'utf8')) as { professions: Profession[] }
      const rows = skillRows(pack.professions)
      expect(rows).toHaveLength(77)
      expect(
        rows
          .filter((r) => !r.domains.length)
          .map((r) => r.name)
          .sort(),
      ).toEqual(['Odolnost a výdrž', 'Síla', 'Vůle'])
    },
  )
})

describe('skillRows', () => {
  it('zploští dovednosti povolání a pamatuje si povolání', () => {
    const rows = skillRows([prof('p:a', 'Alfa', ['Z', 'Y']), prof('p:b', 'Beta', ['X'])])
    expect(rows.map((r) => [r.name, r.profession, r.professionId])).toEqual([
      ['Z', 'Alfa', 'p:a'],
      ['Y', 'Alfa', 'p:a'],
      ['X', 'Beta', 'p:b'],
    ])
  })
  it('řadí podle názvu a při shodě podle povolání', () => {
    const rows = skillRows([prof('p:b', 'Beta', ['Boj']), prof('p:a', 'Alfa', ['Boj', 'Ách'])])
    expect(rows.sort(bySkillName).map((r) => `${r.name}/${r.profession}`)).toEqual([
      'Ách/Alfa',
      'Boj/Alfa',
      'Boj/Beta',
    ])
  })
})
