// Nastavení aplikace (jen v tomto zařízení). Ukládá se do localStorage; když není dostupné
// (soukromé okno, zakázaná data webu), nastavení platí do zavření stránky.
import { defaultTabbar, isLegacyDefaultTabbar, parseTabbar, type TabbarConfig } from './tabbar'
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
const TABBAR_INTRO = 1

function load(): Settings {
  const s: Settings = { termLinks: 'first', author: 'hráč', skin: DEFAULT_SKIN, tabbar: defaultTabbar(), navPosition: 'skin', header: 'skin', density: 'skin' }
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
    const bar = parseTabbar(raw.tabbar)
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
  settings.density = isDensity(d) ? d : 'skin'
  save()
}
