// Velikost ovládacích prvků (hustota): jedna volba je činitel, kterým se násobí základ mezer a minimální výšky prvků
// z `app.css` nebo z Hávu (`--drd-scale`). Výsledek ořezává `app.css`, takže ani extrémní Háv prvky nezmenší pod 24 px.

export const DENSITIES = ['compact', 'standard', 'large'] as const
export type Density = (typeof DENSITIES)[number]

export const DENSITY_LABELS: Record<Density, string> = {
  compact: 'Kompaktní (víc obsahu)',
  standard: 'Standardní (dle Hávu)',
  large: 'Velké (snazší klepnutí)',
}

export const isDensity = (v: unknown): v is Density =>
  typeof v === 'string' && (DENSITIES as readonly string[]).includes(v)

export const DENSITY_SCALE: Record<Density, number> = { compact: 0.75, standard: 1, large: 1.5 }

/** Tokeny, které volba přepíše; pro „standardní“ žádné (platí základ z `app.css` nebo z Hávu). */
export function densityVars(d: Density): Record<string, string> {
  return d === 'standard' ? {} : { '--drd-scale': String(DENSITY_SCALE[d]) }
}
