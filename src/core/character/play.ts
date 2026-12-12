// Stav hry: čerpání Zdrojů (Tělo, Duše, Vliv) v průběhu sezení. Mění se často a týká se jen hráče, proto se
// neukládá do deníku revizí, ale jen v tomto zařízení. Nejvíc Zdrojů vlastnosti = zdatnost snížená o jizvy.
import { ATTRIBUTES, type Character } from './model'
import type { Attribute } from '../content/schema'

const KEY = (id: string) => `drd2-char-play:${id}`

export type Spent = Record<Attribute, number>
const empty = (): Spent => ({ Tělo: 0, Duše: 0, Vliv: 0 })

/** Zdatnost po jizvách: jizva snižuje zdatnost své vlastnosti o svou závažnost (nejméně na 0). */
export function effectiveAttributes(c: Character): Record<Attribute, number> {
  const out = { Tělo: 0, Duše: 0, Vliv: 0 } as Record<Attribute, number>
  for (const a of ATTRIBUTES) {
    const loss = c.scars.filter((s) => s.attribute === a).reduce((n, s) => n + s.severity, 0)
    out[a] = Math.max(0, c.attributes[a] - loss)
  }
  return out
}

export function loadSpent(id: string): Spent {
  const out = empty()
  try {
    const raw = JSON.parse(localStorage.getItem(KEY(id)) ?? '{}')
    for (const a of ATTRIBUTES) {
      const n = raw?.spent?.[a]
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 99) out[a] = n
    }
  } catch {
    /* výchozí hodnoty */
  }
  return out
}

export function saveSpent(id: string, spent: Spent) {
  try {
    localStorage.setItem(KEY(id), JSON.stringify({ spent }))
  } catch {
    /* čerpání platí aspoň do zavření stránky */
  }
}

/** Čerpání (kladné `by`) nebo obnova (záporné) jednoho Zdroje v mezích 0 až maximum. */
export function adjust(
  spent: Spent,
  max: Record<Attribute, number>,
  a: Attribute,
  by: number,
): Spent {
  return { ...spent, [a]: Math.min(max[a], Math.max(0, spent[a] + by)) }
}

/** Dočasné Zdroje ze sebezasazené jizvy (závažnost + 2): platí jen pro jednu akci, nespotřebované propadnou. */
export type Bonus = Record<Attribute, number>
export const emptyBonus = (): Bonus => ({ Tělo: 0, Duše: 0, Vliv: 0 })
const BONUS_KEY = (id: string) => `drd2-char-bonus:${id}`

export function loadBonus(id: string): Bonus {
  const out = emptyBonus()
  try {
    const raw = JSON.parse(localStorage.getItem(BONUS_KEY(id)) ?? '{}')
    for (const a of ATTRIBUTES) {
      const n = raw?.[a]
      if (typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 99) out[a] = n
    }
  } catch {
    /* žádné dočasné Zdroje */
  }
  return out
}

export function saveBonus(id: string, bonus: Bonus) {
  try {
    if (ATTRIBUTES.some((a) => bonus[a] > 0))
      localStorage.setItem(BONUS_KEY(id), JSON.stringify(bonus))
    else localStorage.removeItem(BONUS_KEY(id))
  } catch {
    /* dočasné Zdroje platí aspoň do zavření stránky */
  }
}

/** Ohrožení postavy: okolnosti, v nichž se nachází (neodvíjí se od jejích vlastností). Jen ve hře, v tomto zařízení. */
const THREAT_KEY = (id: string) => `drd2-char-threat:${id}`
/** Rozsah trackerů Ohrožení a Výhody: v deníku postavy 1 až 10, v aplikaci se vejdou dvě číslice. */
export const MIN_THREAT = 1
export const MAX_THREAT = 99
export const MAX_ADVANTAGE = 99
/** Výchozí Ohrožení, pokud Průvodce neurčí jinak; v konfliktu platí hodnota z trackeru Ohrožení. */
export const DEFAULT_THREAT = 2

export const clampThreat = (n: number) =>
  Math.min(MAX_THREAT, Math.max(MIN_THREAT, Math.floor(Number.isFinite(n) ? n : DEFAULT_THREAT)))

export function loadThreat(id: string): number {
  try {
    const n = JSON.parse(localStorage.getItem(THREAT_KEY(id)) ?? 'null')
    return typeof n === 'number' && Number.isInteger(n) && n >= MIN_THREAT && n <= MAX_THREAT
      ? n
      : DEFAULT_THREAT
  } catch {
    return DEFAULT_THREAT
  }
}

export function saveThreat(id: string, threat: number) {
  try {
    const n = clampThreat(threat)
    if (n !== DEFAULT_THREAT) localStorage.setItem(THREAT_KEY(id), String(n))
    else localStorage.removeItem(THREAT_KEY(id))
  } catch {
    /* Ohrožení platí aspoň do zavření stránky */
  }
}

/** Zdroje, které má vlastnost k dispozici: nevyčerpané plus dočasné z jizvy. */
export const availableOf = (
  spent: Spent,
  bonus: Bonus,
  max: Record<Attribute, number>,
  a: Attribute,
  advantage = 0,
): number => Math.max(0, max[a] - spent[a]) + bonus[a] + advantage

/**
 * Zaplatí `n` Zdrojů vlastnosti. Nejdřív se spotřebuje Výhoda (zaniká s koncem konfliktu a platí za jakoukoli vlastnost),
 * pak dočasné Zdroje z jizvy, nakonec vlastní Zdroje. Nemá-li postava dost, vrátí `undefined`.
 */
export function payResources(
  spent: Spent,
  bonus: Bonus,
  max: Record<Attribute, number>,
  a: Attribute,
  n: number,
  advantage = 0,
): { spent: Spent; bonus: Bonus; advantage: number } | undefined {
  if (n > availableOf(spent, bonus, max, a, advantage)) return undefined
  const fromAdv = Math.min(advantage, n)
  const fromBonus = Math.min(bonus[a], n - fromAdv)
  return {
    advantage: advantage - fromAdv,
    bonus: { ...bonus, [a]: bonus[a] - fromBonus },
    spent: { ...spent, [a]: spent[a] + (n - fromAdv - fromBonus) },
  }
}

/** Výhoda: „žolíkový“ Zdroj pro konflikt, bez maxima; po konfliktu zaniká. Jen ve hře, v tomto zařízení. */
const ADV_KEY = (id: string) => `drd2-char-adv:${id}`

export function loadAdvantage(id: string): number {
  try {
    const n = JSON.parse(localStorage.getItem(ADV_KEY(id)) ?? '0')
    return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 99 ? n : 0
  } catch {
    return 0
  }
}

export function saveAdvantage(id: string, n: number) {
  try {
    if (n > 0) localStorage.setItem(ADV_KEY(id), String(Math.min(99, Math.floor(n))))
    else localStorage.removeItem(ADV_KEY(id))
  } catch {
    /* Výhoda platí aspoň do zavření stránky */
  }
}

/** Běžný odpočinek: kolik Zdrojů se obnoví celkem (výchozí 3, volitelně 1 až 5; jinak dle uvážení). */
export const REST_DEFAULT = 3
export const REST_MIN = 1
export const REST_MAX = 5

/** Kolik Zdrojů jde při odpočinku obnovit celkem: zadaný počet, nejvýš tolik, kolik je čerpáno. */
export const restTarget = (spent: Spent, total: number): number =>
  Math.min(total, ATTRIBUTES.reduce((n, a) => n + spent[a], 0))

/** Rozdělení odpočinku: u žádné vlastnosti nejde obnovit víc, než je čerpáno. */
export type Allocation = Record<Attribute, number>
export const emptyAllocation = (): Allocation => ({ Tělo: 0, Duše: 0, Vliv: 0 })
export const allocated = (al: Allocation): number => ATTRIBUTES.reduce((n, a) => n + al[a], 0)

/** Přidá (+1) nebo ubere (−1) jeden obnovený Zdroj vlastnosti, pokud to hranice dovolí; jinak vrátí totéž rozdělení. */
export function allocate(
  al: Allocation,
  spent: Spent,
  total: number,
  a: Attribute,
  by: 1 | -1,
): Allocation {
  const next = al[a] + by
  if (next < 0 || next > spent[a]) return al
  if (by > 0 && allocated(al) >= restTarget(spent, total)) return al
  return { ...al, [a]: next }
}

/** Po změně celkového počtu uřízne přebytek z konce (Vliv, Duše, Tělo), aby rozdělení nepřesáhlo cíl. */
export function trimAllocation(al: Allocation, spent: Spent, total: number): Allocation {
  const out = { ...al }
  let extra = allocated(out) - restTarget(spent, total)
  for (const a of [...ATTRIBUTES].reverse()) {
    const cut = Math.min(Math.max(0, extra), out[a])
    out[a] -= cut
    extra -= cut
  }
  return out
}

/** Provede běžný odpočinek: rozdělení musí být úplné (nebo není kam obnovovat). */
export function applyRest(spent: Spent, al: Allocation, total: number): Spent | undefined {
  if (allocated(al) !== restTarget(spent, total)) return undefined
  const out = { ...spent }
  for (const a of ATTRIBUTES) out[a] = Math.max(0, spent[a] - al[a])
  return out
}
