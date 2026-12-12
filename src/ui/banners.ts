/** Pruhy nad navigací; ukazuje se vždy nejvýš jeden, podle priority shora dolů. Aktualizace balíčků pruh nemají: ukazuje je odznak na záložce Sluj. */
export type BannerKind = 'role' | 'app-update' | 'packs-first' | 'install'

/** Které pruhy se zrovna mají nabídnout (po odečtení těch, které uživatel skryl). */
export type BannerWants = Record<'role' | 'appUpdate' | 'first' | 'install', boolean>

const ORDER: [keyof BannerWants, BannerKind][] = [
  ['role', 'role'],
  ['appUpdate', 'app-update'],
  ['first', 'packs-first'],
  ['install', 'install'],
]

export const nextBanner = (w: BannerWants): BannerKind | undefined =>
  ORDER.find(([key]) => w[key])?.[1]
