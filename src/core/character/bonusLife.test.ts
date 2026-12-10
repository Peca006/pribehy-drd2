import { describe, expect, it } from 'vitest'
import { freshLife, onActionEnd, onActionStart, onScarBonus, type BonusLife } from './bonusLife'
import { emptyBonus, payResources, type Bonus, type Spent } from './play'

const max = { Tělo: 3, Duše: 3, Vliv: 3 }
const spentAll: Spent = { Tělo: 3, Duše: 0, Vliv: 0 } // Tělo vyčerpané
const zjizv = (b: Bonus, n: number): Bonus => ({ ...b, Tělo: b.Tělo + n })

describe('životnost dočasných Zdrojů z Jizvy', () => {
  it('Jizva před hodem: bonus přežije hod své akce a zaplatí manévr i vyčerpání', () => {
    let life: BonusLife = freshLife()
    let bonus = zjizv(emptyBonus(), 4)
    life = onScarBonus(life)
    // Hod (akce 1): bonus zůstává
    ;(bonus = onActionStart(life, bonus).bonus)
    expect(bonus.Tělo).toBe(4)
    // po hodu: lstivě (1), mocně (1), vyčerpání při Ohrožení 2
    let r = payResources(spentAll, bonus, max, 'Tělo', 1)!
    r = payResources(r.spent, r.bonus, max, 'Tělo', 1)!
    r = payResources(r.spent, r.bonus, max, 'Tělo', 2)!
    expect(r.bonus.Tělo).toBe(0)
    expect(r.spent.Tělo).toBe(3)
  })

  it('Jizva po hodu (v téže akci): bonus přežije až do dalšího hodu a ten ho zahodí', () => {
    let life: BonusLife = freshLife()
    let bonus = emptyBonus()
    ;({ life, bonus } = onActionStart(life, bonus)) // hod 1
    bonus = zjizv(bonus, 3)
    life = onScarBonus(life)
    expect(payResources(spentAll, bonus, max, 'Tělo', 3)).toBeDefined() // vyčerpání po neúspěchu
    ;(bonus = onActionStart(life, bonus).bonus) // hod 2 = nová akce
    expect(bonus).toEqual(emptyBonus())
  })

  it('nespotřebovaný bonus z akce 1 nezaplatí nic v akci 2', () => {
    let life: BonusLife = freshLife()
    let bonus = zjizv(emptyBonus(), 2)
    life = onScarBonus(life)
    ;({ life, bonus } = onActionStart(life, bonus)) // akce 1
    ;(bonus = onActionStart(life, bonus).bonus) // akce 2
    expect(payResources(spentAll, bonus, max, 'Tělo', 1)).toBeUndefined()
  })

  it('druhá Jizva v další akci dostane vlastní platnost', () => {
    let life: BonusLife = freshLife()
    let bonus = emptyBonus()
    ;({ life, bonus } = onActionStart(life, bonus)) // akce 1
    ;({ life, bonus } = onActionStart(life, bonus)) // akce 2
    bonus = zjizv(bonus, 2)
    life = onScarBonus(life)
    ;(bonus = onActionStart(life, bonus).bonus) // akce 3
    expect(bonus).toEqual(emptyBonus())
  })

  it('po obnovení stránky se uložený bonus bere jako patřící první akci', () => {
    const life: BonusLife = freshLife()
    let bonus = zjizv(emptyBonus(), 2)
    ;(bonus = onActionStart(life, bonus).bonus)
    expect(bonus.Tělo).toBe(2)
  })

  it('bonus jedné vlastnosti platí jen jí a Výhoda se spotřebuje dřív', () => {
    const r = payResources({ Tělo: 3, Duše: 3, Vliv: 3 }, { Tělo: 0, Duše: 2, Vliv: 0 }, max, 'Tělo', 1)
    expect(r).toBeUndefined()
    const r2 = payResources(spentAll, zjizv(emptyBonus(), 2), max, 'Tělo', 2, 1)!
    expect(r2.advantage).toBe(0)
    expect(r2.bonus.Tělo).toBe(1)
  })

  it('Konec akce zahodí bonus hned a Jizva po něm patří příští akci', () => {
    let life: BonusLife = freshLife()
    let bonus = zjizv(emptyBonus(), 3)
    life = onScarBonus(life)
    life = onActionStart(life, bonus).life // akce 1
    ;({ life, bonus } = onActionEnd(life))
    expect(bonus).toEqual(emptyBonus())
    // Jizva mezi akcemi: přežije hod akce 2 (manévr před hodem se z ní dá zaplatit)
    bonus = zjizv(bonus, 2)
    life = onScarBonus(life)
    ;({ life, bonus } = onActionStart(life, bonus)) // akce 2
    expect(bonus.Tělo).toBe(2)
    // a propadne hodem akce 3
    ;({ bonus } = onActionStart(life, bonus))
    expect(bonus).toEqual(emptyBonus())
  })
})
