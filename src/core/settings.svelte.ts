// Nastavení aplikace (jen v tomto zařízení). Ukládá se do localStorage; když není dostupné
// (soukromé okno, zakázaná data webu), nastavení platí do zavření stránky.
import { defaultTabbar, isLegacyDefaultTabbar, parseTabbar, tabbarForRole, type Role, type TabbarConfig } from './tabbar'
import { NAV_POSITIONS, type NavPosition } from './skin/tokens'
import { isLinkMode, type LinkMode } from './termLinks'
import { isDensity, type Density } from './density'

const KEY = 'drd2-settings'

interface Settings {
  /** kolik odkazů z pojmů se v textu ponechá */
  termLinks: LinkMode
  /** jméno, kterým se podepisují změny postav (hráč nebo Průvodce) */
  author: string
  /** zvolený vzhled: `system`, výchozí skin, nebo `id` nainstalovaného Hávu */
  skin: string
  /** spodní lišta: pořadí, skryté a přišpendlené záložky */
  tabbar: TabbarConfig
  /** poloha lišty: `skin` = podle Hávu, jinak vlastní volba uživatele */
  navPosition: NavPosition | 'skin'
  /** záhlaví z Hávu: `skin` = podle Hávu, `off` = skrýt (víc místa pro obsah) */
  header: 'skin' | 'off'
  /** velikost ovládacích prvků: `skin` = podle Hávu */
  density: Density
  /** Zdroje postavy: rozbalené (s tlačítky − / +), nebo sbalené do jednoho řádku */
  resourcesOpen: boolean
  /** Zdroje postavy: zlatá políčka, nebo jen čísla vedle sebe */
  resourcesView: 'boxes' | 'numbers'
  /** zobrazit pokusné funkce (zkouška zvuku, WebRTC) ve Sluji */
  experimental: boolean
  /** lišty upravené ručně pro jednotlivé role; po přepnutí role a zpět se vrátí */
  roleBars: Partial<Record<Role, TabbarConfig>>
  /** zařízení už bylo na roli dotázáno (první spuštění) */
  roleAsked: boolean
  /** poslední zvolená předvolba lišty (hráč, Průvodce, obojí) */
  role: Role
}

const SKIN_ID = /^[a-z0-9-]{1,40}$/
/** Výchozí vzhled: vestavěný Háv „Podzemí“ (retro RPG). */
export const DEFAULT_SKIN = 'podzemi'
/**
 * Jednorázové zapnutí výchozího vzhledu: kdo ještě nemá tuto značku, dostane Podzemí (aby si změny všiml), a značka se
 * uloží. Od té chvíle má uložená volba vždy přednost. Při dalším takovém úvodu vzhledu stačí číslo zvýšit.
 */
const SKIN_INTRO = 1
/**
 * Úvod nové výchozí lišty (Příručka, Bestiář a Grimoár jen ve Sluji): kdo má lištu ještě dotčenou jen výchozími
 * hodnotami z dřívějška, dostane novou výchozí; kdo si ji upravil, zůstane u své.
 */
const TABBAR_INTRO = 2

/** Do verze s Knihovnou se záložka Sluj jmenovala `knihovna`; uložená lišta se přepíše na nové `id`. */
function renameKnihovna(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const r = raw as Record<string, unknown>
  const fix = (v: unknown) => (v === 'knihovna' ? 'sluj' : v)
  return {
    ...r,
    order: Array.isArray(r.order) ? r.order.map(fix) : r.order,
    hidden: Array.isArray(r.hidden) ? r.hidden.map(fix) : r.hidden,
    left: fix(r.left),
    right: fix(r.right),
  }
}

function load(): Settings {
  const s: Settings = { termLinks: 'first', author: 'hráč', skin: DEFAULT_SKIN, tabbar: defaultTabbar(), navPosition: 'skin', header: 'skin', density: 'standard', resourcesOpen: false, resourcesView: 'boxes', experimental: false, role: 'both', roleBars: {}, roleAsked: false }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (isLinkMode(raw.termLinks)) s.termLinks = raw.termLinks
    if (typeof raw.author === 'string' && raw.author.trim())
      s.author = raw.author.trim().slice(0, 60)
    if (typeof raw.skin === 'string' && SKIN_ID.test(raw.skin) && raw.skinIntro === SKIN_INTRO)
      s.skin = raw.skin
    if ((NAV_POSITIONS as readonly string[]).includes(raw.navPosition)) s.navPosition = raw.navPosition
    if (raw.header === 'off') s.header = 'off'
    if (isDensity(raw.density)) s.density = raw.density
    if (raw.resourcesOpen === true) s.resourcesOpen = true
    if (raw.resourcesView === 'numbers') s.resourcesView = 'numbers'
    if (raw.experimental === true) s.experimental = true
    if (raw.role === 'player' || raw.role === 'guide') s.role = raw.role
    // zařízení s dřívějším nastavením se na roli neptá (lištu už si případně upravilo)
    if (raw.roleAsked === true || (Object.keys(raw).length && raw.roleAsked === undefined)) s.roleAsked = true
    for (const r of ['both', 'player', 'guide'] as const)
      if (raw.roleBars?.[r]) s.roleBars[r] = parseTabbar(raw.roleBars[r])
    const bar = parseTabbar(raw.tabbarIntro === TABBAR_INTRO ? raw.tabbar : renameKnihovna(raw.tabbar))
    s.tabbar =
      raw.tabbarIntro === TABBAR_INTRO || !raw.tabbar || !isLegacyDefaultTabbar(bar)
        ? bar
        : defaultTabbar()
  } catch {
    /* výchozí hodnoty */
  }
  return s
}

export const settings = $state(load())

function save() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        termLinks: settings.termLinks,
        author: settings.author,
        skin: settings.skin,
        skinIntro: SKIN_INTRO,
        tabbar: settings.tabbar,
        tabbarIntro: TABBAR_INTRO,
        navPosition: settings.navPosition,
        header: settings.header,
        density: settings.density,
        resourcesOpen: settings.resourcesOpen,
        resourcesView: settings.resourcesView,
        experimental: settings.experimental,
        role: settings.role,
        roleBars: settings.roleBars,
        roleAsked: settings.roleAsked,
      }),
    )
  } catch {
    /* nastavení platí aspoň do zavření stránky */
  }
}

// značka úvodu se uloží hned, ne až při další změně nastavení
save()

export function setTermLinks(mode: LinkMode) {
  settings.termLinks = mode
  save()
}

export function setSkin(id: string) {
  settings.skin = SKIN_ID.test(id) ? id : 'system'
  save()
}

export function setAuthor(name: string) {
  settings.author = name.trim().slice(0, 60) || 'hráč'
  save()
}

export function setTabbar(cfg: TabbarConfig) {
  settings.tabbar = parseTabbar(cfg)
  save()
}

export function setNavPosition(p: NavPosition | 'skin') {
  settings.navPosition = p === 'skin' || (NAV_POSITIONS as readonly string[]).includes(p) ? p : 'skin'
  save()
}

export function setHeader(h: 'skin' | 'off') {
  settings.header = h === 'off' ? 'off' : 'skin'
  save()
}

export function setDensity(d: Density) {
  settings.density = isDensity(d) ? d : 'standard'
  save()
}

export function setResourcesOpen(open: boolean) {
  settings.resourcesOpen = open === true
  save()
}

export function setResourcesView(v: 'boxes' | 'numbers') {
  settings.resourcesView = v === 'numbers' ? 'numbers' : 'boxes'
  save()
}

export function setExperimental(on: boolean) {
  settings.experimental = on === true
  save()
}

/**
 * Zvolí roli. Lišta dosavadní role se zapamatuje (včetně ručních úprav) a pro novou roli se vrátí její dřívější
 * úprava, jinak předvolba.
 */
export function setRole(role: Role) {
  const next: Role = role === 'player' || role === 'guide' ? role : 'both'
  if (next !== settings.role) settings.roleBars[settings.role] = settings.tabbar
  settings.role = next
  settings.tabbar = settings.roleBars[next] ?? tabbarForRole(next)
  settings.roleAsked = true
  save()
}

/** Zařízení se už na roli ptát nebude (ponechá se dosavadní lišta). */
export function markRoleAsked() {
  settings.roleAsked = true
  save()
}
