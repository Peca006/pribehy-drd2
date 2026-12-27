/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// U7 (prototyp): seznam dovedností s filtry a přechod do Hodu s předvyplněnou zkouškou.

test('Dovednosti: filtr podle vlastnosti a hod za postavu bez povolání dovednosti', async ({
  page,
}) => {
  await page.goto('/#/dovednosti')
  await expect(page.getByRole('heading', { name: 'Dovednosti' })).toBeVisible()
  await expect(page.getByText('77 dovedností')).toBeVisible()

  await page.getByText('Filtry').click()
  await page.getByRole('button', { name: 'Duše' }).click()
  await expect(page.getByText(/z 77 dovedností/)).toBeVisible()
  await page.getByPlaceholder('Hledat v dovednostech').fill('alchymické')
  await expect(page.getByText('Alchymické znalosti')).toBeVisible()

  await page.getByLabel('Postava, která hází').selectOption({ label: 'Brokan Rudovous' })
  await page.getByRole('button', { name: 'Hodit…' }).first().click()
  await expect(page).toHaveURL(/#\/postavy\/demo-brokan/)
  await expect(page.getByRole('combobox', { name: 'Dovednost' })).toHaveValue('Alchymické znalosti')
  await expect(page.locator('#roll-panel button.primary', { hasText: 'Duše' })).toBeVisible()
})

test('Dovednosti: filtr Moje povolání zvýrazní povolání vybrané postavy', async ({ page }) => {
  await page.goto('/#/dovednosti')
  await page.getByText('Filtry').click()
  await expect(page.getByRole('button', { name: 'Moje povolání' })).toBeDisabled()
  await page.getByLabel('Postava, která hází').selectOption({ label: 'Brokan Rudovous' })
  await page.getByRole('button', { name: 'Moje povolání' }).click()
  await expect(page.getByText(/z 77 dovedností/)).toBeVisible()
  await expect(page.getByText('Běžný boj zblízka')).toBeVisible()
  await expect(page.getByText('Alchymické znalosti')).toHaveCount(0)
  await expect(page.locator('.mine').first()).toBeVisible()
})

test('Hod: roleta dovedností nastaví vlastnost i povolání s úrovní 0 a jde vyčistit', async ({
  page,
}) => {
  await page.goto('/#/postavy/demo-brokan')
  const panel = page.locator('#roll-panel')
  const combo = panel.getByRole('combobox', { name: 'Dovednost' })
  await combo.click()
  await combo.fill('alchymicke')
  await panel.getByRole('option', { name: /Alchymické znalosti/ }).click()
  await expect(combo).toHaveValue('Alchymické znalosti')
  await expect(panel.getByRole('listbox')).toHaveCount(0)
  // pod roletou je popis vybrané dovednosti
  await expect(panel.locator('details', { hasText: 'Alchymické znalosti' })).toBeVisible()
  await expect(panel.getByLabel('Záměr a hrozící neúspěch')).toHaveValue('')
  await expect(panel.locator('button.primary', { hasText: 'Duše' })).toBeVisible()
  await expect(panel.getByRole('button', { name: /Alchymista 0/ })).toBeVisible()
  await expect(panel.getByText('Úroveň 0')).toBeVisible()
  await panel.getByRole('button', { name: 'Zrušit výběr dovednosti' }).click()
  await expect(combo).toHaveValue('')
  await expect(panel.getByRole('button', { name: /Alchymista 0/ })).toHaveCount(0)

  await combo.click()
  await combo.press('ArrowDown')
  await combo.press('Enter')
  await expect(combo).not.toHaveValue('')
})

test('Dovednosti: filtr podle oblasti (více oblastí najednou)', async ({ page }) => {
  await page.goto('/#/dovednosti')
  await page.getByText('Filtry').click()
  await page.getByRole('group', { name: 'Oblast' }).getByRole('button', { name: 'Magie' }).click()
  await expect(page.getByText(/12 z 77 dovedností/)).toBeVisible()
  await page.getByRole('group', { name: 'Oblast' }).getByRole('button', { name: 'Léčení' }).click()
  await expect(page.getByText(/19 z 77 dovedností/)).toBeVisible()
})
