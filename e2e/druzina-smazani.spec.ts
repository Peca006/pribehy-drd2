/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// Smazaná družina nesmí zůstat v seznamu a nově založená se v něm musí ukázat po návratu.

test('smazaná družina zmizí ze seznamu, nová se v něm ukáže', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
  await page.goto('/#/druziny')
  await page.getByLabel('Název nové družiny').fill('Dočasná')
  await page.getByRole('button', { name: 'Nová', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Členové' })).toBeVisible()

  // zpět do seznamu: nová družina tam je
  await page.getByRole('link', { name: /Družiny/ }).first().click()
  await expect(page.getByRole('link', { name: /Dočasná/ })).toBeVisible()

  // smazání z detailu vrátí na seznam bez smazané družiny
  await page.getByRole('link', { name: /Dočasná/ }).click()
  await page.getByText('Další', { exact: true }).click()
  await page.getByRole('button', { name: 'Smazat družinu…' }).click()
  await page.getByRole('button', { name: 'Smazat', exact: true }).click()
  await expect(page.getByLabel('Název nové družiny')).toBeVisible()
  await expect(page.getByRole('link', { name: /Dočasná/ })).toHaveCount(0)
})
