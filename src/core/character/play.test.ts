import { beforeEach, describe, expect, it } from 'vitest'
import { emptyCharacter } from './model'
import {
  adjust,
  allocate,
  applyRest,
  emptyAllocation,
  restTarget,
  trimAllocation,
  availableOf,
  effectiveAttributes,
  emptyBonus,
  loadBonus,
  loadSpent,
  clampThreat,
  loadThreat,
  payResources,
  saveBonus,
  saveSpent,
  saveThreat,
} from './play'

const store = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage
beforeEach(() => store.clear())

describe('zdatnost po jizvách a čerpání Zdrojů', () => {
  const c = { ...emptyCharacter('a'), attributes: { Tělo: 6, Duše: 5, Vliv: 4 } }

  it('jizvy snižují zdatnost své vlastnosti, nejméně na 0', () => {
    expect(effectiveAttributes(c)).toEqual({ Tělo: 6, Duše: 5, Vliv: 4 })
    const s = {
      ...c,
      scars: [
        { id: '1', attribute: 'Tělo' as const, severity: 2, note: '' },
        { id: '2', attribute: 'Tělo' as const, severity: 1, note: '' },
        { id: '3', attribute: 'Vliv' as const, severity: 5, note: '' },
      ],
    }
    expect(effectiveAttributes(s)).toEqual({ Tělo: 3, Duše: 5, Vliv: 0 })
  })

  it('čerpání a obnova zůstanou v mezích 0 až maximum a ukládají se', () => {
    const max = { Tělo: 3, Duše: 2, Vliv: 0 }
    let sp = loadSpent('a')
    expect(sp).toEqual({ Tělo: 0, Duše: 0, Vliv: 0 })
    sp = adjust(sp, max, 'Tělo', 5)
    expect(sp.Tělo).toBe(3)
    sp = adjust(sp, max, 'Tělo', -1)
    expect(sp.Tělo).toBe(2)
    expect(adjust(sp, max, 'Vliv', 1).Vliv).toBe(0)
    expect(adjust(sp, max, 'Duše', -3).Duše).toBe(0)
    saveSpent('a', sp)
    expect(loadSpent('a').Tělo).toBe(2)
    store.set('drd2-char-play:b', '{x')
    expect(loadSpent('b')).toEqual({ Tělo: 0, Duše: 0, Vliv: 0 })
  })
})

describe('dočasné Zdroje z jizvy', () => {
  it('ukládají se a prázdné se odstraní', () => {
    expect(loadBonus('b')).toEqual(emptyBonus())
    saveBonus('b', { ...emptyBonus(), Tělo: 3 })
    expect(loadBonus('b').Tělo).toBe(3)
    saveBonus('b', emptyBonus())
    expect(store.has('drd2-char-bonus:b')).toBe(false)
  })
})

describe('Ohrožení', () => {
  it('výchozí je 2, ukládá se v mezích 1 až 99 a výchozí hodnota se neukládá', () => {
    expect(loadThreat('t')).toBe(2)
    saveThreat('t', 3)
    expect(loadThreat('t')).toBe(3)
    saveThreat('t', 150)
    expect(loadThreat('t')).toBe(99)
    saveThreat('t', 0)
    expect(loadThreat('t')).toBe(1)
    saveThreat('t', 2)
    expect(store.has('drd2-char-threat:t')).toBe(false)
    expect(loadThreat('t')).toBe(2)
  })
  it('clampThreat zvládne nesmysly', () => {
    expect(clampThreat(Number.NaN)).toBe(2)
    expect(clampThreat(-5)).toBe(1)
    expect(clampThreat(12.9)).toBe(12)
  })
})

describe('placení Zdrojů', () => {
  const max = { Tělo: 4, Duše: 2, Vliv: 2 }
  const none = { Tělo: 0, Duše: 0, Vliv: 0 }
  it('dočasné Zdroje z jizvy se platí první', () => {
    const r = payResources(none, { ...none, Tělo: 2 }, max, 'Tělo', 3)
    expect(r?.bonus.Tělo).toBe(0)
    expect(r?.spent.Tělo).toBe(1)
  })
  it('Výhoda platí za jakoukoli vlastnost a spotřebuje se jako první', () => {
    const r = payResources(none, { ...none, Tělo: 1 }, max, 'Duše', 3, 2)
    expect(r?.advantage).toBe(0)
    expect(r?.bonus.Tělo).toBe(1)
    expect(r?.spent.Duše).toBe(1)
    expect(payResources(none, none, { ...max, Duše: 0 }, 'Duše', 2, 2)?.advantage).toBe(0)
  })
  it('bez dostatku Zdrojů nezaplatí nic', () => {
    expect(payResources({ ...none, Duše: 1 }, none, max, 'Duše', 2)).toBeUndefined()
    expect(availableOf({ ...none, Duše: 1 }, { ...none, Duše: 1 }, max, 'Duše')).toBe(2)
  })
})

describe('běžný odpočinek', () => {
  const spent = { Tělo: 2, Duše: 0, Vliv: 4 }
  it('cíl je zadaný počet, nejvýš kolik je čerpáno', () => {
    expect(restTarget(spent, 3)).toBe(3)
    expect(restTarget(spent, 5)).toBe(5)
    expect(restTarget({ Tělo: 1, Duše: 0, Vliv: 0 }, 5)).toBe(1)
  })
  it('hlídá strop vlastnosti a celkový počet', () => {
    let al = emptyAllocation()
    al = allocate(al, spent, 3, 'Duše', 1)
    expect(al.Duše).toBe(0)
    for (let i = 0; i < 5; i++) al = allocate(al, spent, 3, 'Tělo', 1)
    expect(al.Tělo).toBe(2)
    al = allocate(al, spent, 3, 'Vliv', 1)
    al = allocate(al, spent, 3, 'Vliv', 1)
    expect(al).toEqual({ Tělo: 2, Duše: 0, Vliv: 1 })
    expect(allocate(al, spent, 3, 'Tělo', -1).Tělo).toBe(1)
  })
  it('použije jen úplné rozdělení', () => {
    expect(applyRest(spent, { Tělo: 1, Duše: 0, Vliv: 1 }, 3)).toBeUndefined()
    expect(applyRest(spent, { Tělo: 2, Duše: 0, Vliv: 1 }, 3)).toEqual({ Tělo: 0, Duše: 0, Vliv: 3 })
  })
  it('při snížení počtu uřízne přebytek od Vlivu', () => {
    const al = { Tělo: 2, Duše: 0, Vliv: 1 }
    expect(trimAllocation(al, spent, 2)).toEqual({ Tělo: 2, Duše: 0, Vliv: 0 })
    expect(trimAllocation(al, spent, 1)).toEqual({ Tělo: 1, Duše: 0, Vliv: 0 })
  })
})
