/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// U4: Družina (Členové první), Výpravy (jedno místo pro vytvoření, prázdné „Co teď vedu“ skryté), Bestiář (sbalené filtry).

test.use({ viewport: { width: 400, height: 900 } })

test('Družina: Členové jsou před Žurnálem; Výpravy: jeden formulář pro oba druhy', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
  await page.goto('/#/druziny')
  await page.getByLabel('Název nové družiny').fill('Stráž hranice')
  await page.getByRole('button', { name: 'Nová', exact: true }).click()
  const members = page.getByRole('heading', { name: 'Členové' })
  const journal = page.getByText('Žurnál dobrodružství')
  await expect(members).toBeVisible()
  const yMembers = (await members.boundingBox())!.y
  const yJournal = (await journal.first().boundingBox())!.y
  expect(yMembers).toBeLessThan(yJournal)
  await expect(page.getByText('Přidejte první postavu.')).toBeVisible()

  await page.goto('/#/vypravy')
  // bez běžící výpravy se „Co teď vedu“ neukazuje
  await expect(page.getByRole('heading', { name: 'Co teď vedu' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Výprava', exact: true }).click()
  await page.getByLabel('Název nové výpravy').fill('Cesta lesem')
  await page.getByRole('button', { name: 'Nová výprava', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Příprava výpravy' })).toBeVisible()
})

test('Bestiář: filtry jsou sbalené a otevřou se tlačítkem Filtry', async ({ page }) => {
  await page.goto('/#/bestiar')
  await expect(page.getByPlaceholder('Hledat bytost…')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Prostředí' })).toHaveCount(0)
  const btn = page.getByRole('button', { name: /^Filtry/ })
  await btn.click()
  await expect(page.getByRole('group', { name: 'Prostředí' })).toBeVisible()
  await page.getByRole('button', { name: /Lesy/ }).click()
  await expect(page.getByRole('button', { name: 'Filtry (1)' })).toBeVisible()
  await page.getByRole('button', { name: 'Zrušit filtry' }).click()
  await expect(page.getByRole('button', { name: 'Filtry', exact: true })).toBeVisible()
})

test('smazání je u všech položek volně na konci stránky pod linkou, ne ve sbalené nabídce', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
  await page.goto('/#/druziny')
  await page.getByLabel('Název nové družiny').fill('Zkouška')
  await page.getByRole('button', { name: 'Nová', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Smazat družinu…' })).toBeVisible()
  await expect(page.getByText('Další', { exact: true })).toHaveCount(0)
  await page.goto('/#/postavy/demo-eliska')
  await expect(page.getByRole('button', { name: 'Smazat postavu…' })).toBeVisible()
})
