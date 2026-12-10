import { ATTRIBUTES } from './model'
import type { Bonus } from './play'
import { emptyBonus } from './play'

/**
 * Životnost dočasných Zdrojů ze sebezasazené Jizvy: platí do konce akce, ve které Jizva vznikla (SRD).
 * Akce začíná hodem. Jizva vzniklá před prvním hodem (nebo po něm, ještě v téže akci) patří akci, která
 * právě běží, popř. té, kterou hráč teprve hodí; propadá až s hodem další akce.
 * Stav jen v paměti: po obnovení stránky se uložený bonus bere jako patřící první následující akci.
 */
export type BonusLife = { action: number; owner: number; ended: boolean }

export const freshLife = (): BonusLife => ({ action: 0, owner: 1, ended: false })

/** Jizva právě dala dočasné Zdroje: patří právě probíhající akci (před prvním hodem té, která teprve přijde). */
export const onScarBonus = (life: BonusLife): BonusLife => ({
  ...life,
  owner: life.ended ? life.action + 1 : Math.max(life.action, 1),
})

/** Hráč akci výslovně ukončil (tlačítko Konec akce): dočasné Zdroje propadají hned. Další Jizva patří až příští akci. */
export const onActionEnd = (life: BonusLife): { life: BonusLife; bonus: Bonus } => ({
  life: { ...life, ended: true },
  bonus: emptyBonus(),
})

/** Začíná nová akce (hod): bonus z dřívější akce propadá, bonus aktuální akce zůstává. */
export function onActionStart(life: BonusLife, bonus: Bonus): { life: BonusLife; bonus: Bonus } {
  const action = life.action + 1
  const has = ATTRIBUTES.some((a) => bonus[a] > 0)
  return {
    life: { ...life, action, ended: false },
    bonus: has && life.owner < action ? emptyBonus() : bonus,
  }
}
