// Hlasování o bonusových zkušenostech (SRD, Získávání zkušeností): po sezení dá každý hráč i Průvodce jeden bod
// jinému hráči. Za odměnu může hráč dostat nejvýš 2 body; přebytek rozdá Průvodce hráčům, kteří ještě nemají 2.
// Hráč pošle Průvodci drobnou zásilku `hlas` (komu a proč) jakýmkoli kanálem (kód, QR, zvuk, soubor).
// Průvodce hlasy jen sečte; kdo koho vybral, se nikde neukazuje ani nezapisuje (hlasy se po sezení smažou).
import { XP_REWARD_MAX, type Member, type Party, type StoredVote, type VoteReason, roleOf } from './model'

export const VOTE_VERSION = 1

export const VOTE_REASONS: { id: VoteReason; label: string }[] = [
  { id: 'role', label: 'Hraní role' },
  { id: 'spoluprace', label: 'Spolupráce' },
  { id: 'pribeh', label: 'Rozvíjení příběhu' },
  { id: 'jiny', label: 'Jiný důvod' },
]
const REASON_IDS = new Set<string>(VOTE_REASONS.map((r) => r.id))
export const reasonLabel = (id: VoteReason): string => VOTE_REASONS.find((r) => r.id === id)?.label ?? id

export interface VoteBundle {
  v: typeof VOTE_VERSION
  type: 'hlas'
  /** družina (ID) */
  party: string
  /** člen, který hlasuje (slouží jen k tomu, aby druhý hlas téhož hráče nahradil první) */
  from: string
  to: string
  why: VoteReason
  at: string
}

/** Zásilka s hlasem hráče; chybí-li „já jsem“, nejde sestavit. */
export function buildVoteBundle(
  party: Party,
  to: string,
  why: VoteReason,
  at = new Date().toISOString(),
): VoteBundle | undefined {
  const me = party.me
  if (!me || me === to) return undefined
  if (!party.members.some((m) => m.id === me) || !party.members.some((m) => m.id === to)) return undefined
  return { v: VOTE_VERSION, type: 'hlas', party: party.id, from: me, to, why, at }
}

export interface MeGuess {
  /** člen, kterým hráč s největší pravděpodobností je (jednoznačný nález) */
  id?: string
  how?: 'postava' | 'jmeno'
  /** víc možností (např. hráč má v družině víc postav): vybere si */
  candidates: string[]
}

/**
 * Kdo je hráč v družině: člen s postavou, kterou hráč v zařízení má (ID postav z družiny Průvodce se shodují
 * s postavami, které mu poslal), jinak člen se jménem hráče z nastavení. `author` „hráč“ je výchozí hodnota, tedy nenastaveno.
 */
export function guessMe(party: Party, characterIds: Set<string>, author: string): MeGuess {
  const byChar = party.members.filter((m) => m.characterId && characterIds.has(m.characterId))
  if (byChar.length === 1) return { id: byChar[0].id, how: 'postava', candidates: [] }
  if (byChar.length > 1) return { candidates: byChar.map((m) => m.id) }
  const name = author.trim().toLowerCase()
  if (name && name !== 'hráč') {
    const byName = party.members.filter((m) => m.name.trim().toLowerCase() === name)
    if (byName.length === 1) return { id: byName[0].id, how: 'jmeno', candidates: [] }
  }
  return { candidates: [] }
}

const str = (v: unknown, max: number) => (typeof v === 'string' && v ? v.slice(0, max) : undefined)

export function sanitizeVoteBundle(raw: unknown): { bundle?: VoteBundle; errors: string[] } {
  if (typeof raw !== 'object' || raw === null) return { errors: ['Nejde o hlas.'] }
  const r = raw as Record<string, unknown>
  if (r.v !== VOTE_VERSION) return { errors: [`Nepodporovaná verze hlasu: ${String(r.v)}`] }
  const party = str(r.party, 100)
  const from = str(r.from, 100)
  const to = str(r.to, 100)
  const at = str(r.at, 40)
  if (!party || !from || !to || !at || Number.isNaN(Date.parse(at)) || from === to)
    return { errors: ['Hlas je neúplný nebo poškozený.'] }
  const why = (typeof r.why === 'string' && REASON_IDS.has(r.why) ? r.why : 'jiny') as VoteReason
  return { bundle: { v: VOTE_VERSION, type: 'hlas', party, from, to, why, at }, errors: [] }
}

export interface VoteReceipt {
  party?: Party
  error?: string
  /** jméno hlasujícího (komu hlasoval, se nikde neukazuje) */
  voter?: string
  /** hlas téhož hráče už byl přijat a nahradí se novějším; `false` = starší hlas se ignoruje */
  replaces?: boolean
  ignored?: boolean
}

/** Co by se stalo po přijetí hlasu; nic se neukládá. */
export function receiveVote(local: Party | undefined, b: VoteBundle): VoteReceipt {
  if (!local) return { error: 'Tuto družinu v zařízení nemáte, hlas nelze přijmout.' }
  if (roleOf(local) !== 'pruvodce') return { error: 'Hlasy hráčů přijímá jen Průvodce družiny.' }
  const voter = local.members.find((m) => m.id === b.from)
  if (!voter) return { error: 'Hlasující není členem družiny.' }
  if (!local.members.some((m) => m.id === b.to)) return { error: 'Hlas míří na někoho, kdo není členem družiny.' }
  const old = local.votes?.[b.from]
  if (old && old.at >= b.at) return { voter: voter.name, ignored: true, party: local }
  const stored: StoredVote = { to: b.to, why: b.why, at: b.at }
  return {
    voter: voter.name,
    replaces: !!old,
    party: { ...local, votes: { ...(local.votes ?? {}), [b.from]: stored } },
  }
}

/** Po uložení sezení se došlé hlasy smažou. */
export const withoutVotes = (p: Party): Party => {
  const { votes: _votes, ...rest } = p
  return rest
}

export interface VoteSummary {
  /** body odměny podle člena po stropu */
  reward: Record<string, number>
  /** hlasů nad strop: tolik bodů rozdá Průvodce */
  excess: number
  /** členové a počty hlasů podle důvodu (jen pro čtení nahlas, bez toho, kdo hlasoval) */
  reasons: Record<string, Partial<Record<VoteReason, number>>>
}

/** Součet hlasů (`votes`: hlasující → komu a proč) po stropu na hráče; hlasy pro nepřítomné a vlastní se nepočítají. */
export function summarizeVotes(
  members: Member[],
  attended: Set<string>,
  votes: Record<string, { to: string; why: VoteReason }>,
): VoteSummary {
  const raw: Record<string, number> = {}
  const reasons: VoteSummary['reasons'] = {}
  const ids = new Set(members.map((m) => m.id))
  for (const [giver, v] of Object.entries(votes)) {
    if (!v?.to || giver === v.to || !ids.has(v.to) || !attended.has(v.to)) continue
    if (giver !== 'pruvodce' && !attended.has(giver)) continue
    raw[v.to] = (raw[v.to] ?? 0) + 1
    const r = (reasons[v.to] ??= {})
    r[v.why] = (r[v.why] ?? 0) + 1
  }
  const reward: Record<string, number> = {}
  let excess = 0
  for (const [id, n] of Object.entries(raw)) {
    reward[id] = Math.min(n, XP_REWARD_MAX)
    excess += Math.max(0, n - XP_REWARD_MAX)
  }
  return { reward, excess, reasons }
}

/** Kolik bodů z přebytku ještě lze dát členovi (strop na hráče a zbývající přebytek). */
export function extraRoom(
  summary: VoteSummary,
  extra: Record<string, number>,
  memberId: string,
): number {
  const given = Object.values(extra).reduce((a, b) => a + b, 0)
  const own = (summary.reward[memberId] ?? 0) + (extra[memberId] ?? 0)
  return Math.max(0, Math.min(XP_REWARD_MAX - own, summary.excess - given))
}

/** Odměna po přidělení přebytku Průvodcem; přidělené body nad strop a nad přebytek se ořežou. */
export function withExtra(summary: VoteSummary, extra: Record<string, number>): Record<string, number> {
  const out = { ...summary.reward }
  let left = summary.excess
  for (const [id, n] of Object.entries(extra)) {
    const add = Math.max(0, Math.min(Math.floor(n), XP_REWARD_MAX - (out[id] ?? 0), left))
    if (!add) continue
    out[id] = (out[id] ?? 0) + add
    left -= add
  }
  return out
}

/**
 * Boost: Průvodce nastaví členovi odměnu ručně (0 až 2 body), nezávisle na hlasech a přebytku. Hodí se pro hráče bez
 * zařízení (papírový deník), jejichž body se určí veřejným hlasováním u stolu.
 */
export function withBoost(
  reward: Record<string, number>,
  boost: Record<string, number | undefined>,
): Record<string, number> {
  const out = { ...reward }
  for (const [id, n] of Object.entries(boost))
    if (n !== undefined) out[id] = Math.max(0, Math.min(XP_REWARD_MAX, Math.floor(n)))
  return out
}
