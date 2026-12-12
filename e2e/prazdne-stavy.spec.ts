/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// U6 (K9): prázdné stavy nabízejí akci hned na místě, ne jen suchou větu.

test.use({ viewport: { width: 400, height: 900 } })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('drd2.packPromptDismissed', '1'); localStorage.setItem('drd2-demo-seeded', '1') })
})

test('Postavy: prázdný seznam vede na tvorbu postavy', async ({ page }) => {
  await page.goto('/#/postavy')
  await expect(page.getByText('Zatím žádná postava.')).toBeVisible()
  await page.getByRole('link', { name: 'Vytvořit postavu' }).click()
  await expect(page).toHaveURL(/#\/tvorba/)
})

test('Družiny: Založit družinu přesune kurzor do pole s názvem', async ({ page }) => {
  await page.goto('/#/druziny')
  await expect(page.getByText('Zatím žádná družina.')).toBeVisible()
  await page.getByRole('button', { name: 'Založit družinu' }).click()
  await expect(page.getByLabel('Název nové družiny')).toBeFocused()
})

test('Vlastní bytosti: prázdný stav nabízí Novou bytost', async ({ page }) => {
  await page.goto('/#/bestiar/vymena')
  await page.getByRole('link', { name: 'Nová bytost' }).click()
  await expect(page).toHaveURL(/#\/bestiar\/nova/)
})
