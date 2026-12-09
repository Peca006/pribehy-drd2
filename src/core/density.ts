// Velikost ovládacích prvků (hustota): jedna volba škáluje minimální výšku tlačítek, polí a řádků a mezery.
// „skin“ = beze změny (platí hodnoty z `app.css` nebo z Hávu); ostatní volby je přepíšou na celém zařízení.

export const DENSITIES = ['skin', 'compact', 'standard', 'large'] as const
export type Density = (typeof DENSITIES)[number]

export const DENSITY_LABELS: Record<Density, string> = {
  skin: 'Podle vzhledu (Háv)',
  compact: 'Kompaktní (víc obsahu)',
  standard: 'Standardní',
  large: 'Velké (snazší klepnutí)',
}

export const isDensity = (v: unknown): v is Density =>
  typeof v === 'string' && (DENSITIES as readonly string[]).includes(v)

const TAP: Record<Exclude<Density, 'skin'>, number> = { compact: 32, standard: 40, large: 48 }
const SCALE: Record<Exclude<Density, 'skin'>, number> = { compact: 0.75, standard: 1, large: 1.25 }
const SPACE = [0.25, 0.5, 0.75, 1, 1.5, 2]

/** Tokeny, které volba přepíše; pro „skin“ žádné. */
export function densityVars(d: Density): Record<string, string> {
  if (d === 'skin') return {}
  const vars: Record<string, string> = { '--drd-tap': `${TAP[d]}px` }
  SPACE.forEach((rem, i) => (vars[`--drd-space-${i + 1}`] = `${+(rem * SCALE[d]).toFixed(3)}rem`))
  return vars
}
