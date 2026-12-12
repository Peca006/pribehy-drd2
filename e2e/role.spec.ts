/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// Role u stolu: při prvním spuštění se aplikace jednou zeptá (Hraju / Vedu / Obojí), štítek „Hraju ⇄ Vedu“ v záhlaví
// přepíná lištu a úpravy lišty se pro každou roli pamatují.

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
  // Průvodce: Družiny vlevo, Postavy ve liště nejsou
  await expect(nav.getByRole('link').first()).toContainText('Družiny')
  await expect(nav.getByRole('link', { name: /Postavy/ })).toHaveCount(0)
  // po obnovení se už neptá
  await page.reload()
  await expect(page.getByText('Co u stolu děláte nejčastěji?')).toHaveCount(0)
})

test('štítek role přepíná lištu a pamatuje si úpravy', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('drd2.packPromptDismissed', '1')
    localStorage.setItem('drd2-settings', JSON.stringify({ roleAsked: true }))
  })
  await page.goto('/#/druziny')
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' })
  // výchozí role „Obojí“: štítek přepne na Hraju
  await page.getByRole('button', { name: /Role u stolu/ }).click()
  await expect(page.getByRole('button', { name: /Role u stolu: Hraju/ })).toBeVisible()
  await expect(nav.getByRole('link', { name: /Družiny/ })).toHaveCount(0)
  await page.goto('/#/postavy')
  await page.getByRole('button', { name: /Role u stolu: Hraju/ }).click()
  await expect(page.getByRole('button', { name: /Role u stolu: Vedu/ })).toBeVisible()
  await expect(nav.getByRole('link').first()).toContainText('Družiny')
})
