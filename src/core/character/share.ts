// Sdílení revizí postavy mezi zařízeními (hráč → vypravěč) bez serveru. Balíček obsahuje jen revize
// (změněné cesty a nové hodnoty), ne celý stav; příjemce si staré hodnoty odvodí ze svého deníku.
// Přenos: stlačený JSON v textovém kódu (`DRD2:…`) nebo soubor. Data z neznámého zdroje se vždy očistí
// (povolené cesty, typy a délky), protože se přijímají od cizího zařízení.
import {
  characterOf,
  emptyCharacter,
  type ChangeEvent,
  type Character,
  type CharacterLog,
} from './model'
import { sanitizePartyBundle, type PartyBundle } from '../party/share'
import { sanitizeVoteBundle, type VoteBundle } from '../party/votes'
import { scarsOf } from './drafts'
import { cashFrom, UNIT_ORDER, type CashUnit } from './cash'
import { potionFrom } from './potions'
import { trapFrom } from './traps'
import { linkFrom, sharedRecipesFrom, type SharedRecipe } from '../recipes/model'
import { cleanCount, kindFrom } from './rawMaterials'
import { groupRevisions } from './revisions'

export const SHARE_VERSION = 1
const PREFIX = 'DRD2:'
const MAX_REVISIONS = 200
const MAX_EVENTS = 200
// ilustrace přiložené k souboru s postavou mají vlastní rozumný strop (kód, QR a zvuk je nenesou)
const MAX_DECODED = 16_000_000
const MAX_IMAGES = 12
const MAX_IMAGE_CHARS = 3_000_000
const IMAGE_MIMES = ['image/webp', 'image/png', 'image/jpeg']

export interface SharedEvent {
  id: string
  path: string
  value?: unknown
}
export interface SharedRevision {
  id: string
  at: string
  by: string
  note: string
  events: SharedEvent[]
}

/** Revize od hráče (nebo celá postava od začátku, když je `base` null). */
export interface RevisionBundle {
  v: typeof SHARE_VERSION
  type: 'revize'
  char: string
  /** jméno postavy (jen pro zobrazení) */
  name: string
  /** ID revize, na kterou první přiložená revize navazuje (null = od vzniku postavy) */
  base: string | null
  /**
   * Zhuštěná historie: první revize je „výchozí stav“ nahrazující všechny starší revize až po `upTo`;
   * `hash` je otisk stavu postavy v té chvíli (příjemce s plnou historií podle něj ověří, že souhlasí).
   */
  compact?: { upTo: string; hash: string }
  /** cesty textových polí, které se kvůli velikosti (QR) nepřenesly, např. `notes` */
  omitted?: string[]
  /** předpisy z Grimoáru, na které odkazují změny v revizích (kouzla…); příjemce je zařadí do svého Grimoáru */
  recipes?: SharedRecipe[]
  /** ilustrace postavy (jen v souboru, ne v kódu, QR ani zvuku): obrázek v base64 */
  images?: SharedImage[]
  revisions: SharedRevision[]
}

export interface SharedImage {
  mime: string
  data: string
}

/** Odpověď vypravěče: které revize přijal a které zamítl. */
export interface ReviewBundle {
  v: typeof SHARE_VERSION
  type: 'odpoved'
  char: string
  name: string
  accepted: string[]
  rejected: string[]
  note: string
}

/** Předpisy z Grimoáru bez postavy (jednotlivě i hromadně). */
export interface RecipesBundle {
  v: typeof SHARE_VERSION
  type: 'predpisy'
  recipes: SharedRecipe[]
}

export type Bundle = RevisionBundle | ReviewBundle | PartyBundle | RecipesBundle | VoteBundle

// --- sestavení ---

/** Revize po revizi `since` (nebo všechny, když `since` chybí nebo v deníku není). */
export function buildRevisionBundle(
  log: CharacterLog,
  name: string,
  since?: string | null,
): RevisionBundle {
  const all = groupRevisions(log.events)
  const i = since ? all.findIndex((r) => r.id === since) : -1
  const revs = i >= 0 ? all.slice(i + 1) : all
  return {
    v: SHARE_VERSION,
    type: 'revize',
    char: log.id,
    name,
    base: i >= 0 ? all[i].id : null,
    revisions: revs.map((r) => ({
      id: r.id,
      at: r.at,
      by: r.by,
      note: r.note,
      events: r.events.map((e) => ({
        id: e.id,
        path: e.path,
        ...(e.value !== undefined ? { value: e.value } : {}),
      })),
    })),
  }
}

// --- kód (stlačený JSON v base64url) ---

const b64 = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64 = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const w = stream.writable.getWriter()
  void w.write(data as BufferSource).catch(() => {})
  void w.close().catch(() => {})
  const reader = stream.readable.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_DECODED) {
      await reader.cancel()
      throw new Error('Data jsou příliš velká.')
    }
    parts.push(value)
  }
  const out = new Uint8Array(size)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

/** Text kódu pro libovolný JSON: `DRD2:` + stlačený JSON (společné pro všechny druhy zásilek). */
export async function encodeJson(value: unknown): Promise<string> {
  const bytes = await pipe(
    new TextEncoder().encode(JSON.stringify(value)),
    new CompressionStream('deflate-raw'),
  )
  return PREFIX + b64(bytes)
}

/** Přečte kód `DRD2:…` nebo holý JSON do neočištěné hodnoty (očištění dělá volající). */
export async function decodeJson(text: string): Promise<unknown> {
  const t = text.trim()
  if (!t.startsWith(PREFIX)) return JSON.parse(t)
  const bytes = await pipe(
    unb64(t.slice(PREFIX.length).replace(/\s+/g, '')),
    new DecompressionStream('deflate-raw'),
  )
  return JSON.parse(new TextDecoder().decode(bytes))
}

/** Text kódu pro balíček: `DRD2:` + stlačený JSON. */
export const encodeBundle = (b: Bundle): Promise<string> => encodeJson(b)

// --- očištění ---

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

const TEXT_PATHS: Record<string, number> = {
  name: 200,
  concept: 1000,
  raceId: 200,
  cultureId: 200,
  weaponKind: 200,
  trait: 1000,
  heroStory: 20000,
  notes: 20000,
}
const LIST_PATHS: Record<string, [number, number]> = {
  abilities: [300, 200],
  equipment: [500, 500],
}
const ATTR = ['Tělo', 'Duše', 'Vliv']

/** Platná změna (cesta i typ hodnoty), jinak `undefined`. */
export function sanitizeEvent(raw: unknown): SharedEvent | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const r = raw as Record<string, unknown>
  const path = str(r.path, 300)
  const id = str(r.id, 100)
  if (!path || !id) return undefined
  const v = r.value
  if (path in TEXT_PATHS) {
    const s = str(v, TEXT_PATHS[path])
    return s === undefined ? undefined : { id, path, value: s }
  }
  if (path in LIST_PATHS) {
    if (!Array.isArray(v)) return undefined
    const [n, len] = LIST_PATHS[path]
    return {
      id,
      path,
      value: v
        .filter((x): x is string => typeof x === 'string')
        .slice(0, n)
        .map((x) => x.slice(0, len)),
    }
  }
  if (path === 'xp') {
    const n = num(v)
    return n === undefined || n < 0 ? undefined : { id, path, value: n }
  }
  if (path === 'scars') {
    if (!Array.isArray(v)) return undefined
    return { id, path, value: scarsOf(v) }
  }
  if (path === 'cash') {
    // starý formát (jedno číslo v haléřích) i nový (objekt se třemi počty)
    if (typeof v === 'number') return v < 0 || !Number.isFinite(v) ? undefined : { id, path, value: cashFrom(v) }
    return typeof v === 'object' && v !== null ? { id, path, value: cashFrom(v) } : undefined
  }
  if (path.startsWith('cash.') && UNIT_ORDER.includes(path.slice(5) as CashUnit)) {
    const n = num(v)
    const unit = path.slice(5) as CashUnit
    return n === undefined || n < 0 ? undefined : { id, path, value: cashFrom({ [unit]: n })[unit] }
  }
  if (path === 'rawMaterials') {
    const n = num(v)
    return n === undefined || n < 0 ? undefined : { id, path, value: cleanCount(n) }
  }
  if (path.startsWith('rawMaterialKinds.') && path.length > 17 && !path.slice(17).includes('.')) {
    if (v === undefined || v === null) return { id, path }
    const k = kindFrom(v)
    return k ? { id, path, value: k } : undefined
  }
  if (path.startsWith('potions.') && path.length > 8 && !path.slice(8).includes('.')) {
    if (v === undefined || v === null) return { id, path }
    const p = potionFrom(v)
    return p ? { id, path, value: p } : undefined
  }
  if (path.startsWith('traps.') && path.length > 6 && !path.slice(6).includes('.')) {
    if (v === undefined || v === null) return { id, path }
    const t = trapFrom(v)
    return t ? { id, path, value: t } : undefined
  }
  if (path.startsWith('recipeLinks.') && path.length > 12 && !path.slice(12).includes('.')) {
    if (v === undefined || v === null) return { id, path }
    const l = linkFrom(v)
    return l ? { id, path, value: l } : undefined
  }
  if (path.startsWith('attributes.')) {
    const n = num(v)
    return ATTR.includes(path.slice(11)) && n !== undefined ? { id, path, value: n } : undefined
  }
  if (path.startsWith('professions.') && path.length > 12) {
    if (v === undefined || v === null) return { id, path }
    const n = num(v)
    return n === undefined ? undefined : { id, path, value: n }
  }
  return undefined
}

function sanitizeRevision(raw: unknown, errors: string[]): SharedRevision | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const r = raw as Record<string, unknown>
  const id = str(r.id, 100)
  const at = str(r.at, 40)
  if (!id || !at || Number.isNaN(Date.parse(at))) return undefined
  const events: SharedEvent[] = []
  if (Array.isArray(r.events))
    for (const e of r.events.slice(0, MAX_EVENTS)) {
      const ev = sanitizeEvent(e)
      if (ev) events.push(ev)
      else errors.push(`Revize „${str(r.note, 60) ?? id}“: neplatná změna byla vynechána.`)
    }
  if (!events.length) return undefined
  return { id, at, by: str(r.by, 60) ?? '', note: str(r.note, 200) ?? '', events }
}

export function sanitizeBundle(raw: unknown): { bundle?: Bundle; errors: string[] } {
  const errors: string[] = []
  if (typeof raw !== 'object' || raw === null) return { errors: ['Nejde o balíček postavy.'] }
  const r = raw as Record<string, unknown>
  if (r.v !== SHARE_VERSION) return { errors: [`Nepodporovaná verze balíčku: ${String(r.v)}`] }
  if (r.type === 'druzina') return sanitizePartyBundle(raw)
  if (r.type === 'hlas') return sanitizeVoteBundle(raw)
  if (r.type === 'predpisy') {
    const recipes = sharedRecipesFrom(r.recipes)
    return recipes.length
      ? { bundle: { v: SHARE_VERSION, type: 'predpisy', recipes }, errors }
      : { errors: ['Balíček neobsahuje použitelné předpisy.'] }
  }
  const char = str(r.char, 100)
  if (!char) return { errors: ['Balíčku chybí označení postavy.'] }
  const name = str(r.name, 200) ?? ''
  if (r.type === 'odpoved') {
    const ids = (v: unknown) =>
      Array.isArray(v)
        ? v
            .filter((x): x is string => typeof x === 'string')
            .slice(0, MAX_REVISIONS)
            .map((x) => x.slice(0, 100))
        : []
    return {
      bundle: {
        v: SHARE_VERSION,
        type: 'odpoved',
        char,
        name,
        accepted: ids(r.accepted),
        rejected: ids(r.rejected),
        note: str(r.note, 500) ?? '',
      },
      errors,
    }
  }
  if (r.type !== 'revize') return { errors: ['Neznámý druh balíčku.'] }
  if (!Array.isArray(r.revisions)) return { errors: ['Balíček neobsahuje žádné revize.'] }
  if (r.revisions.length > MAX_REVISIONS)
    errors.push(`Příliš mnoho revizí (nejvýš ${MAX_REVISIONS}).`)
  const revisions = r.revisions
    .slice(0, MAX_REVISIONS)
    .map((x) => sanitizeRevision(x, errors))
    .filter((x): x is SharedRevision => !!x)
  if (!revisions.length) return { errors: [...errors, 'Balíček neobsahuje použitelné revize.'] }
  return {
    bundle: {
      v: SHARE_VERSION,
      type: 'revize',
      char,
      name,
      base: str(r.base, 100) ?? null,
      ...compactOf(r.compact),
      ...omittedOf(r.omitted),
      ...recipesOf(r.recipes),
      ...imagesOf(r.images),
      revisions,
    },
    errors,
  }
}

/** Ilustrace z balíčku: jen povolené druhy obrázků, platný base64 a omezená velikost i počet. */
function imagesOf(raw: unknown): { images?: SharedImage[] } {
  if (!Array.isArray(raw)) return {}
  const images: SharedImage[] = []
  for (const x of raw.slice(0, MAX_IMAGES)) {
    if (typeof x !== 'object' || x === null) continue
    const { mime, data } = x as Record<string, unknown>
    if (typeof mime !== 'string' || !IMAGE_MIMES.includes(mime)) continue
    if (typeof data !== 'string' || data.length === 0 || data.length > MAX_IMAGE_CHARS || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) continue
    images.push({ mime, data })
  }
  return images.length ? { images } : {}
}

/** Přečte kód `DRD2:…` nebo holý JSON a očistí ho. */
export async function decodeBundle(text: string): Promise<{ bundle?: Bundle; errors: string[] }> {
  try {
    return sanitizeBundle(await decodeJson(text))
  } catch (e) {
    return {
      errors: [
        e instanceof Error && e.message.startsWith('Data jsou')
          ? e.message
          : 'Kód nelze přečíst (poškozený nebo neúplný).',
      ],
    }
  }
}

// --- analýza a přijetí ---

/** Otisk stavu postavy (nekryptografický, jen k odhalení rozdílného základu). */
export function stateHash(c: Character): string {
  const canon = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(canon)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([k, x]) => [k, canon(x)]),
          )
        : v
  const s = JSON.stringify(canon(c))
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}

/** Texty, které lze kvůli velikosti vynechat (jen dlouhé volné texty). */
export const OMITTABLE = ['notes', 'heroStory']

function omittedOf(raw: unknown): { omitted?: string[] } {
  if (!Array.isArray(raw)) return {}
  const list = raw.filter((x): x is string => typeof x === 'string' && OMITTABLE.includes(x))
  return list.length ? { omitted: [...new Set(list)] } : {}
}

function recipesOf(raw: unknown): { recipes?: SharedRecipe[] } {
  const list = sharedRecipesFrom(raw)
  return list.length ? { recipes: list } : {}
}

function compactOf(raw: unknown): { compact?: { upTo: string; hash: string } } {
  if (typeof raw !== 'object' || raw === null) return {}
  const r = raw as Record<string, unknown>
  const upTo = str(r.upTo, 100)
  const hash = str(r.hash, 40)
  return upTo && hash ? { compact: { upTo, hash } } : {}
}

export type ImportKind = 'nova-postava' | 'navazuje' | 'jiny-stav' | 'neznamy-zaklad' | 'nic-noveho'

export interface ImportAnalysis {
  kind: ImportKind
  /** revize, které v deníku ještě nejsou */
  fresh: SharedRevision[]
  /** cesty, které se změnily jak v příchozích revizích, tak v místních revizích po základu */
  conflicts: string[]
  /** upozornění k zhuštěné historii */
  note?: string
}

const pathsOf = (events: { path: string }[]) => new Set(events.map((e) => e.path))

export function analyzeImport(log: CharacterLog | undefined, b: RevisionBundle): ImportAnalysis {
  if (!log) {
    const note = b.compact ? 'Starší historie je zhuštěná do výchozího stavu.' : undefined
    return { kind: 'nova-postava', fresh: b.revisions, conflicts: [], ...(note ? { note } : {}) }
  }
  const mine = groupRevisions(log.events)
  if (b.compact) {
    // zhuštěné revize se vynechají, když je deník zná a jeho stav souhlasí s otiskem
    const at = mine.findIndex((r) => r.id === b.compact!.upTo)
    const known =
      at >= 0 &&
      stateHash(
        characterOf({ id: log.id, events: mine.slice(0, at + 1).flatMap((r) => r.events) }),
      ) === b.compact.hash
    if (known) {
      const rest = analyzeImport(log, {
        ...b,
        compact: undefined,
        base: b.compact.upTo,
        revisions: b.revisions.slice(1),
      })
      return { ...rest, note: 'Zhuštěné starší revize už v deníku jsou a souhlasí.' }
    }
    const why =
      at >= 0 ? 'Zhuštěný stav se liší od stavu v deníku.' : 'Zhuštěný základ v deníku není.'
    const fresh = b.revisions.filter((r) => !mine.some((m) => m.id === r.id))
    return {
      kind: 'neznamy-zaklad',
      fresh,
      conflicts: [],
      note: `${why} První revize obsahuje celý stav postavy; přijmutím přepíše současné hodnoty.`,
    }
  }
  const have = new Set(mine.map((r) => r.id))
  const fresh = b.revisions.filter((r) => !have.has(r.id))
  if (!fresh.length) return { kind: 'nic-noveho', fresh, conflicts: [] }
  const last = mine[mine.length - 1]?.id ?? null
  if (b.base === last) return { kind: 'navazuje', fresh, conflicts: [] }
  const at = b.base === null ? -1 : mine.findIndex((r) => r.id === b.base)
  if (b.base !== null && at < 0) return { kind: 'neznamy-zaklad', fresh, conflicts: [] }
  // místní revize po základu (které hráč neposílá) se mohou překrývat s příchozími změnami
  const local = mine.slice(at + 1).filter((r) => !b.revisions.some((x) => x.id === r.id))
  const localPaths = pathsOf(local.flatMap((r) => r.events))
  const conflicts = [...pathsOf(fresh.flatMap((r) => r.events))].filter((p) => localPaths.has(p))
  return { kind: local.length ? 'jiny-stav' : 'navazuje', fresh, conflicts }
}

/** Přidá vybrané revize do deníku (nová postava = nový deník); ostatní se přeskočí. */
export function applyRevisions(
  log: CharacterLog | undefined,
  bundle: RevisionBundle,
  accepted: Set<string>,
): CharacterLog {
  const out: CharacterLog = log
    ? { ...log, events: [...log.events] }
    : { id: bundle.char, events: [] }
  const have = new Set(out.events.map((e) => e.id))
  for (const r of bundle.revisions) {
    if (!accepted.has(r.id)) continue
    for (const e of r.events) {
      if (have.has(e.id)) continue
      const ev: ChangeEvent = {
        id: e.id,
        at: r.at,
        by: r.by,
        note: r.note,
        rev: r.id,
        path: e.path,
        value: e.value,
      }
      out.events.push(ev)
    }
  }
  return out
}

/** Postava, jak by vypadala po přijetí vybraných revizí (pro náhled). */
export function previewAfter(
  log: CharacterLog | undefined,
  bundle: RevisionBundle,
  accepted: Set<string>,
): Character {
  const next = applyRevisions(log, bundle, accepted)
  return characterOf({ id: next.id, events: next.events }) ?? emptyCharacter(bundle.char)
}
