import { describe, expect, it } from 'vitest'
import { emptyParty, type Party } from './model'
import {
  buildVoteBundle,
  extraRoom,
  guessMe,
  receiveVote,
  sanitizeVoteBundle,
  summarizeVotes,
  withBoost,
  withExtra,
  withoutVotes,
} from './votes'

const members = [
  { id: 'a', name: 'Arwen' },
  { id: 'b', name: 'Boromír' },
  { id: 'c', name: 'Celeborn' },
  { id: 'd', name: 'Dáin' },
]
const all = new Set(['a', 'b', 'c', 'd'])

const gm = (): Party => ({ ...emptyParty('Vlčí stezka'), id: 'p1', members })
const player = (me = 'a'): Party => ({ ...gm(), role: 'hrac', me })

describe('hlas hráče (zásilka)', () => {
  it('sestaví se jen když hráč ví, kdo je, a hlasuje pro jiného člena', () => {
    expect(buildVoteBundle(player(), 'b', 'role')).toMatchObject({ type: 'hlas', party: 'p1', from: 'a', to: 'b', why: 'role' })
    expect(buildVoteBundle({ ...player(), me: undefined }, 'b', 'role')).toBeUndefined()
    expect(buildVoteBundle(player(), 'a', 'role')).toBeUndefined()
    expect(buildVoteBundle(player(), 'x', 'role')).toBeUndefined()
  })

  it('zásilka je drobná a neobsahuje nic jiného než družinu, hlasujícího, komu, proč a kdy', () => {
    const b = buildVoteBundle(player(), 'b', 'pribeh')!
    expect(Object.keys(b).sort()).toEqual(['at', 'from', 'party', 'to', 'type', 'v', 'why'])
    expect(JSON.stringify(b).length).toBeLessThan(160)
  })

  it('očištění: neznámý důvod se změní na „jiný“, poškozené se odmítne', () => {
    const b = buildVoteBundle(player(), 'b', 'spoluprace')!
    expect(sanitizeVoteBundle(JSON.parse(JSON.stringify(b))).bundle).toEqual(b)
    expect(sanitizeVoteBundle({ ...b, why: 'něco' }).bundle?.why).toBe('jiny')
    expect(sanitizeVoteBundle({ ...b, to: b.from }).bundle).toBeUndefined()
    expect(sanitizeVoteBundle({ ...b, v: 9 }).bundle).toBeUndefined()
    expect(sanitizeVoteBundle({ ...b, at: 'včera' }).bundle).toBeUndefined()
    expect(sanitizeVoteBundle(null).bundle).toBeUndefined()
  })
})

describe('příjem hlasu u Průvodce', () => {
  const vote = (from: string, to: string, at = '2026-12-06T20:00:00.000Z') =>
    buildVoteBundle({ ...player(from) }, to, 'role', at)!

  it('hlas se uloží pod hlasujícího; novější hlas téhož hráče nahradí starší, starší se ignoruje', () => {
    const r1 = receiveVote(gm(), vote('a', 'b'))
    expect(r1.error).toBeUndefined()
    expect(r1.voter).toBe('Arwen')
    expect(r1.party?.votes?.a.to).toBe('b')
    const r2 = receiveVote(r1.party, vote('a', 'c', '2026-12-06T20:05:00.000Z'))
    expect(r2.replaces).toBe(true)
    expect(r2.party?.votes?.a.to).toBe('c')
    const r3 = receiveVote(r2.party, vote('a', 'd', '2026-12-06T19:00:00.000Z'))
    expect(r3.ignored).toBe(true)
    expect(r3.party?.votes?.a.to).toBe('c')
  })

  it('hráč hlasy nepřijímá; neznámá družina a neznámý člen jsou chyba', () => {
    expect(receiveVote(player(), vote('a', 'b')).error).toBeTruthy()
    expect(receiveVote(undefined, vote('a', 'b')).error).toBeTruthy()
    expect(receiveVote(gm(), { ...vote('a', 'b'), from: 'x' }).error).toBeTruthy()
    expect(receiveVote(gm(), { ...vote('a', 'b'), to: 'x' }).error).toBeTruthy()
  })

  it('po uložení sezení se hlasy smažou', () => {
    const p = receiveVote(gm(), vote('a', 'b')).party!
    expect(withoutVotes(p).votes).toBeUndefined()
  })
})

describe('součet hlasů a přebytek (SRD: nejvýš 2 body odměny na hráče)', () => {
  const v = (to: string, why: 'role' | 'spoluprace' | 'pribeh' | 'jiny' = 'role') => ({ to, why })

  it('tři hlasy pro jednoho dají 2 body a jeden bod přebývá', () => {
    const s = summarizeVotes(members, all, { a: v('d'), b: v('d', 'spoluprace'), c: v('d'), pruvodce: v('a') })
    expect(s.reward).toEqual({ d: 2, a: 1 })
    expect(s.excess).toBe(1)
    expect(s.reasons.d).toEqual({ role: 2, spoluprace: 1 })
  })

  it('vlastní hlas, hlas pro nepřítomného a hlas nepřítomného se nepočítají', () => {
    const present = new Set(['a', 'b', 'c'])
    const s = summarizeVotes(members, present, { a: v('a'), b: v('d'), d: v('a'), c: v('b') })
    expect(s.reward).toEqual({ b: 1 })
    expect(s.excess).toBe(0)
  })

  it('Průvodce přebytek rozdá jen tomu, kdo nemá 2 body, a nejvýš tolik, kolik přebývá', () => {
    const s = summarizeVotes(members, all, { a: v('d'), b: v('d'), c: v('d'), pruvodce: v('d') })
    expect(s.reward).toEqual({ d: 2 })
    expect(s.excess).toBe(2)
    expect(extraRoom(s, {}, 'd')).toBe(0)
    expect(extraRoom(s, {}, 'a')).toBe(2)
    expect(extraRoom(s, { a: 2 }, 'b')).toBe(0)
    expect(withExtra(s, { a: 1, b: 1 })).toEqual({ d: 2, a: 1, b: 1 })
    // víc než přebývá nebo nad strop se ořízne
    expect(withExtra(s, { a: 5 })).toEqual({ d: 2, a: 2 })
    expect(withExtra(s, { d: 1, a: 1, b: 1, c: 1 })).toEqual({ d: 2, a: 1, b: 1 })
  })

  it('bez přebytku nejde nic přidat', () => {
    const s = summarizeVotes(members, all, { a: v('b') })
    expect(s.excess).toBe(0)
    expect(withExtra(s, { c: 1 })).toEqual({ b: 1 })
  })
})

describe('kdo je hráč v družině', () => {
  const party = (): Party => ({
    ...gm(),
    members: [
      { id: 'a', name: 'Arwen', characterId: 'c-a' },
      { id: 'b', name: 'Boromír', characterId: 'c-b' },
      { id: 'c', name: 'Celeborn' },
    ],
  })

  it('pozná člena podle postavy, kterou má hráč v zařízení', () => {
    expect(guessMe(party(), new Set(['c-b', 'x']), 'hráč')).toEqual({ id: 'b', how: 'postava', candidates: [] })
  })

  it('víc vlastních postav v družině: nabídne výběr', () => {
    expect(guessMe(party(), new Set(['c-a', 'c-b']), 'hráč')).toEqual({ candidates: ['a', 'b'] })
  })

  it('bez postavy pozná člena podle jména v nastavení (bez ohledu na velká písmena)', () => {
    expect(guessMe(party(), new Set(), ' celeborn ')).toEqual({ id: 'c', how: 'jmeno', candidates: [] })
  })

  it('výchozí „hráč“ ani neznámé jméno nic neuhodnou', () => {
    expect(guessMe(party(), new Set(), 'hráč')).toEqual({ candidates: [] })
    expect(guessMe(party(), new Set(), 'Pavel')).toEqual({ candidates: [] })
  })
})

describe('boost Průvodce', () => {
  it('nastaví odměnu ručně v rozsahu 0 až 2 a přebije hlasy', () => {
    const s = summarizeVotes(members, all, { a: { to: 'b', why: 'role' } })
    expect(withBoost(s.reward, { b: 0, c: 2, d: 5, a: -3 })).toEqual({ b: 0, c: 2, d: 2, a: 0 })
    expect(withBoost(s.reward, { c: undefined })).toEqual({ b: 1 })
  })
})
