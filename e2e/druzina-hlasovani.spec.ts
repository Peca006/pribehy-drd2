import { expect, test } from '@playwright/test'

// Hlasování o bonusových zkušenostech přes zásilku: hráči pošlou hlasy Průvodci, ten je přijme (neukáže se, komu míří),
// po odkrytí platí strop 2 body na hráče a přebytek rozdá Průvodce.

test('hráči pošlou hlas Průvodci, strop 2 body a rozdání přebytku', async ({ browser, baseURL }) => {
  const open = async () => {
    const ctx = await browser.newContext({ baseURL })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
    return { ctx, page }
  }
  const gm = await open()
  await gm.page.goto('/#/druziny')
  await gm.page.getByLabel('Název nové družiny').fill('Vlčí stezka')
  await gm.page.getByRole('button', { name: 'Nová', exact: true }).click()
  await gm.page.locator('summary', { hasText: 'Přidat člena' }).click()
  for (const n of ['Arwen', 'Boromír', 'Celeborn']) {
    await gm.page.getByLabel('Jméno člena').fill(n)
    await gm.page.getByLabel('Jméno člena').press('Enter')
    await expect(gm.page.getByText(n, { exact: true }).first()).toBeVisible()
  }
  const partyId = gm.page.url().split('/druziny/')[1].split(/[/?]/)[0]

  // hráči dostanou družinu
  await gm.page.goto(`/#/druziny/${partyId}/sdilet`)
  const partyCode = await gm.page.getByLabel('Kód ke sdílení').inputValue()
  const pl = await open()
  await pl.page.goto('/#/postavy/import')
  await pl.page.getByLabel('Kód k importu').fill(partyCode)
  await pl.page.getByRole('button', { name: 'Přijmout' }).click()
  await expect(pl.page).toHaveURL(/#\/druziny\//)

  // hlasy: Arwen i Celeborn dají bod Boromírovi
  const voteCode = async (me: string, why: string) => {
    await pl.page.goto(`/#/druziny/${partyId}/hlas`)
    if (me === 'Arwen') await expect(pl.page.getByText('Nemáš nastavené jméno hráče')).toBeVisible()
    await pl.page.getByLabel('Kdo jsi').selectOption({ label: me })
    await pl.page.getByLabel('Komu dáváš bod').selectOption({ label: 'Boromír' })
    await pl.page.getByLabel(why).check()
    const code = await pl.page.getByLabel('Kód hlasu').inputValue()
    expect(code.startsWith('DRD2:')).toBe(true)
    expect(code.length).toBeLessThan(250)
    return code
  }
  const c1 = await voteCode('Arwen', 'Spolupráce')
  const c2 = await voteCode('Celeborn', 'Jiný důvod')

  // Průvodce hlasy přijme; komu míří, se neukáže
  for (const [code, who] of [[c1, 'Arwen'], [c2, 'Celeborn']] as const) {
    await gm.page.goto('/#/postavy/import')
    await gm.page.getByLabel('Kód k importu').fill(code)
    await expect(gm.page.getByText(`Hlas od ${who}`)).toBeVisible()
    await expect(gm.page.getByText('Boromír')).toHaveCount(0)
    await gm.page.getByRole('button', { name: 'Přijmout hlas' }).click()
    await expect(gm.page.getByText(`Hlas od ${who} je přijatý`)).toBeVisible()
  }

  // nové sezení: tajné odměny se zapnou samy, Průvodce přidá třetí hlas pro Boromíra
  await gm.page.goto(`/#/druziny/${partyId}/sezeni`)
  await expect(gm.page.getByText('přijato ✓')).toHaveCount(2)
  await gm.page.getByLabel('Hlas: Průvodce').selectOption({ label: 'Boromír' })
  await gm.page.getByRole('button', { name: 'Odkrýt součty' }).click()
  await expect(gm.page.getByText(/Boromír: 2/)).toBeVisible()
  await expect(gm.page.getByText(/Přebývá 1 bod/)).toBeVisible()
  await expect(gm.page.getByText('+6', { exact: true })).toBeVisible()
  // Boromír už má strop, Arwen může dostat přebytek
  await expect(gm.page.getByLabel('Přidat z přebytku Boromír')).toBeDisabled()
  await gm.page.getByLabel('Přidat z přebytku Arwen').click()
  await expect(gm.page.getByText('+5', { exact: true })).toBeVisible()
  await expect(gm.page.getByLabel('Přidat z přebytku Celeborn')).toBeDisabled()
  // boost: Celeborn (třeba bez zařízení) dostane ručně 2 body
  await gm.page.getByLabel('Boost Celeborn', { exact: true }).click()
  await gm.page.getByLabel('Přidat boost Celeborn').click()
  await gm.page.getByLabel('Přidat boost Celeborn').click()
  await expect(gm.page.getByText('+6', { exact: true })).toHaveCount(2)
  await gm.page.getByRole('button', { name: 'Zapsat do žurnálu' }).click()

  // po uložení sezení jsou došlé hlasy pryč
  await gm.page.goto(`/#/druziny/${partyId}/sezeni`)
  await expect(gm.page.getByText('přijato ✓')).toHaveCount(0)

  await gm.ctx.close()
  await pl.ctx.close()
})
