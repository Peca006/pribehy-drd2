import { describe, expect, it } from 'vitest'
import {
  defaultTabbar,
  isDefaultTabbar,
  isLegacyDefaultTabbar,
  layoutTabs,
  moveTab,
  orderedIds,
  parseTabbar,
  placementOf,
  setPlacement,
  tabbarForRole,
} from './tabbar'

const mods = ['postavy', 'druziny', 'ctenar', 'bestiar', 'grimoar', 'sluj'].map((id) => ({ id }))
const all = mods.map((m) => m.id)
const names = (l: { id: string }[]) => l.map((m) => m.id)

describe('layoutTabs', () => {
  it('výchozí: Postava vlevo, Sluj vpravo, Příručka, Bestiář a Grimoár jen v Knihovně', () => {
    const l = layoutTabs(mods, defaultTabbar())
    expect(l.left?.id).toBe('postavy')
    expect(l.right?.id).toBe('sluj')
    expect(names(l.middle)).toEqual(['druziny'])
  })

  it('bez skrývání jsou v liště všechny záložky v původním pořadí', () => {
    const l = layoutTabs(mods, { ...defaultTabbar(), hidden: [] })
    expect(names(l.middle)).toEqual(['druziny', 'ctenar', 'bestiar', 'grimoar'])
  })

  it('pořadí z nastavení má přednost, nové moduly se přidají na konec', () => {
    const cfg = { ...defaultTabbar(), hidden: [], order: ['grimoar', 'druziny', 'neznamy'] }
    expect(names(layoutTabs(mods, cfg).middle)).toEqual(['grimoar', 'druziny', 'ctenar', 'bestiar'])
  })

  it('skrytá záložka v liště není a přišpendlená skrytá se uvolní', () => {
    const cfg = { order: [], hidden: ['postavy', 'bestiar'], left: 'postavy', right: 'sluj' }
    const l = layoutTabs(mods, cfg)
    expect(l.left).toBeNull()
    expect(names(l.middle)).toEqual(['druziny', 'ctenar', 'grimoar'])
  })

  it('přišpendlení může chybět a neexistující modul se ignoruje', () => {
    const l = layoutTabs(mods, { order: [], hidden: [], left: '', right: 'neni' })
    expect(l.left).toBeNull()
    expect(l.right).toBeNull()
    expect(l.middle).toHaveLength(6)
  })
})

describe('parseTabbar', () => {
  it('nesmysl dá výchozí hodnoty', () => {
    expect(parseTabbar(null)).toEqual(defaultTabbar())
    expect(parseTabbar('x')).toEqual(defaultTabbar())
    expect(parseTabbar({ order: 5, hidden: { a: 1 }, left: 7 })).toEqual(defaultTabbar())
  })

  it('zahodí neplatná id, duplicity a skrytí Více; prázdné přišpendlení platí', () => {
    const c = parseTabbar({
      order: ['a', 'a', 'B C', 'b'],
      hidden: ['sluj', 'x'],
      left: '',
      right: 'y',
    })
    expect(c.order).toEqual(['a', 'b'])
    expect(c.hidden).toEqual(['x'])
    expect(c.left).toBe('')
    expect(c.right).toBe('y')
  })

  it('stejná záložka na obou stranách zůstane jen vlevo', () => {
    const c = parseTabbar({ left: 'a', right: 'a' })
    expect(c.left).toBe('a')
    expect(c.right).toBe('')
  })
})

describe('setPlacement', () => {
  it('obsazenou stranu uvolní předchozí záložce', () => {
    const c = setPlacement(defaultTabbar(), 'grimoar', 'left')
    expect(c.left).toBe('grimoar')
    expect(placementOf(c, 'postavy')).toBe('scroll')
  })

  it('přesun na druhou stranu uvolní původní', () => {
    const c = setPlacement(defaultTabbar(), 'postavy', 'right')
    expect(c.right).toBe('postavy')
    expect(c.left).toBe('')
    expect(placementOf(c, 'sluj')).toBe('scroll')
  })

  it('skrytí přišpendlené záložky ji uvolní a Více nejde skrýt', () => {
    const c = setPlacement(defaultTabbar(), 'postavy', 'hidden')
    expect(c.left).toBe('')
    expect(placementOf(c, 'postavy')).toBe('hidden')
    expect(setPlacement(c, 'sluj', 'hidden')).toBe(c)
  })

  it('zobrazení skryté záložky ji vrátí do posuvné části', () => {
    expect(placementOf(defaultTabbar(), 'bestiar')).toBe('hidden')
    const c = setPlacement(defaultTabbar(), 'bestiar', 'scroll')
    expect(placementOf(c, 'bestiar')).toBe('scroll')
  })
})

describe('moveTab', () => {
  it('posune o místo a uloží celé pořadí', () => {
    const c = moveTab(defaultTabbar(), all, 'bestiar', -1)
    expect(c.order).toEqual(['postavy', 'druziny', 'bestiar', 'ctenar', 'grimoar', 'sluj'])
  })

  it('na okraji nic nezmění', () => {
    const c = defaultTabbar()
    expect(moveTab(c, all, 'postavy', -1)).toBe(c)
    expect(moveTab(c, all, 'sluj', 1)).toBe(c)
  })

  it('orderedIds drží nastavené pořadí', () => {
    expect(orderedIds(all, { ...defaultTabbar(), order: ['sluj', 'postavy'] }).slice(0, 3)).toEqual([
      'sluj',
      'postavy',
      'druziny',
    ])
  })

  it('dřívější výchozí lišta se pozná a nová výchozí není dřívější', () => {
    expect(isLegacyDefaultTabbar({ order: [], hidden: [], left: 'postavy', right: 'sluj' })).toBe(true)
    expect(isLegacyDefaultTabbar(defaultTabbar())).toBe(false)
    expect(isLegacyDefaultTabbar({ order: ['x'], hidden: [], left: 'postavy', right: 'sluj' })).toBe(false)
  })

  it('výchozí nastavení se pozná', () => {
    expect(isDefaultTabbar(defaultTabbar())).toBe(true)
    expect(isDefaultTabbar(moveTab(defaultTabbar(), all, 'bestiar', -1))).toBe(false)
  })
})

describe('předvolby lišty podle role', () => {
  it('hráč nemá Družiny ani Výpravy, Průvodce má přišpendlené Družiny', () => {
    const p = tabbarForRole('player')
    expect(p.hidden).toEqual(expect.arrayContaining(['druziny', 'vypravy']))
    expect(p.left).toBe('postavy')
    expect(p.right).toBe('sluj')
    const g = tabbarForRole('guide')
    expect(g.left).toBe('druziny')
    expect(g.hidden).toContain('postavy')
  })
  it('„obojí“ je výchozí lišta', () => {
    expect(tabbarForRole('both')).toEqual(defaultTabbar())
  })
})
