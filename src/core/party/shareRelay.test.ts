import { describe, expect, it } from 'vitest'
import { emptyParty, type JournalEntry, type Party } from './model'
import { buildPartyBundle, mergeIncoming, sanitizePartyBundle } from './share'

const entry = (id: string, extra: Partial<JournalEntry> = {}): JournalEntry => ({
  id,
  at: '2026-01-01T12:00:00.000Z',
  by: 'GM',
  title: `Zápis ${id}`,
  text: 'text',
  ...extra,
})

function gmParty(): Party {
  return {
    ...emptyParty('Vlčí stezka'),
    id: 'p1',
    notes: 'tajné poznámky',
    members: [
      { id: 'm1', name: 'Arwen', characterId: 'c1' },
      { id: 'm2', name: 'Boromír' },
    ],
    journal: [entry('e1'), entry('e2', { at: '2026-02-01T12:00:00.000Z' })],
  }
}

const playerCopy = (): Party => {
  const first = mergeIncoming(undefined, buildPartyBundle(gmParty(), 'GM')).party!
  return {
    ...first,
    journal: [entry('n1', { status: 'navrh', by: 'Pavel' }), ...first.journal],
  }
}

describe('předání družiny dál mezi hráči', () => {
  it('kopie hráče nese schválené zápisy a poznámky, ne návrhy', () => {
    const b = buildPartyBundle(playerCopy(), 'Pavel', null, true)
    expect(b.from).toBe('hrac')
    expect(b.relay).toBe(true)
    expect(b.journal.map((e) => e.id).sort()).toEqual(['e1', 'e2'])
    expect(b.party.notes).toBe('tajné poznámky')
    expect(b.party.members).toHaveLength(2)
  })

  it('bez příznaku kopie hráč dál posílá jen návrhy', () => {
    const b = buildPartyBundle(playerCopy(), 'Pavel')
    expect(b.relay).toBeUndefined()
    expect(b.journal.map((e) => e.id)).toEqual(['n1'])
  })

  it('příznak přežije očištění; u balíčku Průvodce se ignoruje', () => {
    const b = buildPartyBundle(playerCopy(), 'Pavel', null, true)
    expect(sanitizePartyBundle(JSON.parse(JSON.stringify(b))).bundle?.relay).toBe(true)
    const gm = JSON.parse(JSON.stringify(buildPartyBundle(gmParty(), 'GM')))
    gm.relay = true
    expect(sanitizePartyBundle(gm).bundle?.relay).toBeUndefined()
  })

  it('druhý hráč bez družiny dostane kopii s rolí hráč', () => {
    const b = buildPartyBundle(playerCopy(), 'Pavel', null, true)
    const r = mergeIncoming(undefined, b)
    expect(r.error).toBeUndefined()
    expect(r.report.created).toBe(true)
    expect(r.party?.role).toBe('hrac')
    expect(r.party?.journal.map((e) => e.id).sort()).toEqual(['e1', 'e2'])
    expect(r.party?.members).toHaveLength(2)
  })

  it('starší kopie nepřepíše novější místní zápis ani název', () => {
    const old = buildPartyBundle(playerCopy(), 'Pavel', null, true)
    const base = playerCopy()
    const local: Party = {
      ...base,
      updated: '2999-01-01T00:00:00.000Z',
      name: 'Novější název',
      journal: base.journal.map((e) =>
        e.id === 'e2' ? { ...e, text: 'novější', edited: '2026-03-01T00:00:00.000Z' } : e,
      ),
    }
    const r = mergeIncoming(local, old)
    expect(r.party?.name).toBe('Novější název')
    expect(r.party?.journal.find((e) => e.id === 'e2')?.text).toBe('novější')
    expect(r.report.updated).toHaveLength(0)
  })

  it('doplní chybějící zápis a schválí vlastní návrh, který Průvodce přijal', () => {
    const gm = gmParty()
    gm.journal.push(entry('n1', { at: '2026-03-01T12:00:00.000Z' }), entry('e9'))
    const other = mergeIncoming(undefined, buildPartyBundle(gm, 'GM')).party!
    const relay = buildPartyBundle(other, 'Eva', null, true)
    const r = mergeIncoming(playerCopy(), relay)
    expect(r.party?.journal.find((e) => e.id === 'n1')?.status).toBeUndefined()
    expect(r.party?.journal.some((e) => e.id === 'e9')).toBe(true)
  })

  it('Průvodce kopii od hráče nepřijímá', () => {
    const b = buildPartyBundle(playerCopy(), 'Pavel', null, true)
    expect(mergeIncoming(gmParty(), b).error).toBeTruthy()
  })
})
