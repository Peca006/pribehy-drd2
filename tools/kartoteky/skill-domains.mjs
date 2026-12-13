// Vygeneruje src/core/skillDomains.ts: oblast (domain) každé dovednosti z kartotéky, klíč je poslední část id dovednosti
// (`dovednost:bojovnik/bezny-boj-zblizka` -> `bezny-boj-zblizka`). Spuštění: node tools/kartoteky/skill-domains.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const LABELS = {
  combat: 'Boj',
  social: 'Jednání',
  stealth: 'Skrývání',
  knowledge: 'Znalosti',
  magic: 'Magie',
  healing: 'Léčení',
  craft: 'Výroba',
  movement: 'Pohyb',
  companions: 'Pomocníci',
  assessment: 'Odhad',
}
const all = Object.values(JSON.parse(readFileSync('docs/kartoteky/kartoteky.json', 'utf8')))
const rows = all
  .filter((x) => x.type === 'skill')
  .map((x) => [x.id, x.domain.map((d) => LABELS[d] ?? d)])
  .sort((a, b) => a[0].localeCompare(b[0]))
const body = rows.map(([id, d]) => `  '${id}': ${JSON.stringify(d)},`).join('\n')
writeFileSync(
  'src/core/skillDomains.ts',
  `// Oblast použití dovedností povolání (Boj, Jednání, Magie, …) z Kartoték DrD2.
// Vygenerováno: node tools/kartoteky/skill-domains.mjs. Klíč je poslední část id dovednosti.
export const SKILL_DOMAINS: Record<string, string[]> = {
${body}
}

/** Oblasti dovednosti podle jejího id v balíčku; vlastní dovednosti bez záznamu je nemají. */
export const domainsOf = (skillId: string): string[] =>
  SKILL_DOMAINS[skillId.slice(skillId.lastIndexOf('/') + 1)] ?? []
`,
)
