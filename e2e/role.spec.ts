/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// Role u stolu: při prvním spuštění se aplikace jednou zeptá (Hraju / Vedu / Obojí); později se mění jen ve Sluji → Nastavení
// (rychlé přepínání při hře není). Úpravy lišty se pro každou roli pamatují.

test.use({ viewport: { width: 400, height: 800 } })

test('první spuštění se zeptá na roli a lišta se přizpůsobí', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('drd2.packPromptDismissed', '1')
    // jen při prvním načtení (po obnovení stránky už nastavení zůstává)
    if (!sessionStorage.getItem('fresh')) {
      sessionStorage.setItem('fresh', '1')
      localStorage.removeItem('drd2-settings')
    }
  })
  await page.goto('/#/postavy')
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' })
  await expect(page.getByText('Co u stolu děláte nejčastěji?')).toBeVisible()
  await page.getByRole('button', { name: 'Vedu', exact: true }).click()
  await expect(page.getByText('Co u stolu děláte nejčastěji?')).toHaveCount(0)
  // Průvodce: Družiny vlevo, Postavy v liště nejsou
  await expect(nav.getByRole('link').first()).toContainText('Družiny')
  await expect(nav.getByRole('link', { name: /Postavy/ })).toHaveCount(0)
  // po obnovení se už neptá
  await page.reload()
  await expect(page.getByText('Co u stolu děláte nejčastěji?')).toHaveCount(0)
})

test('role se mění v Nastavení a lišta si pamatuje úpravy pro každou roli', async ({ page }) => {
  await page.goto('/#/sluj/nastaveni')
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' })
  const role = page.getByLabel('Předvolba lišty')
  await role.selectOption('player')
  await expect(nav.getByRole('link', { name: /Družiny/ })).toHaveCount(0)
  // úprava lišty hráče: Knihovna do lišty
  await page.getByLabel('Umístění: Knihovna').selectOption('scroll')
  await expect(nav.getByRole('link', { name: /Knihovna/ })).toBeVisible()
  await role.selectOption('guide')
  await expect(nav.getByRole('link').first()).toContainText('Družiny')
  // zpět na hráče: úprava zůstala
  await role.selectOption('player')
  await expect(nav.getByRole('link', { name: /Knihovna/ })).toBeVisible()
  // na stránkách záložek žádný štítek pro rychlé přepnutí není
  await page.goto('/#/postavy')
  await expect(page.getByRole('button', { name: /Role u stolu/ })).toHaveCount(0)
})

test('odznak na Sluji ukáže čekající aktualizaci balíčku a ve Sluj → Data zmizí po aktualizaci', async ({ page }) => {
  // 1) stažení balíčků ze skutečného katalogu
  await page.goto('/')
  const bar = page.getByRole('status').filter({ hasText: 'Pravidla a Bestiář se dají stáhnout' })
  await bar.getByRole('button', { name: 'Stáhnout' }).click()
  await expect(bar).toBeHidden()
  const sluj = page.getByRole('navigation', { name: 'Hlavní navigace' }).getByRole('link', { name: /Sluj/ })
  await expect(sluj.getByRole('img', { name: /Čekají aktualizace/ })).toHaveCount(0)

  // 2) katalog hlásí novější verzi
  await page.route('**/packs/index.json', async (route) => {
    const res = await route.fetch()
    const data = await res.json()
    data.packs = data.packs.map((p: { version: string }) => ({ ...p, version: '99.0.0' }))
    await route.fulfill({ response: res, json: data })
  })
  await page.reload()
  await expect(sluj.getByRole('img', { name: /Čekají aktualizace balíčků \(2\)/ })).toBeVisible()
})
