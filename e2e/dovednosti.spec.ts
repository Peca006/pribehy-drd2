/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// U7 (prototyp): seznam dovedností s filtry a přechod do Hodu s předvyplněnou zkouškou.

test('Dovednosti: filtr podle vlastnosti a hod za postavu bez povolání dovednosti', async ({ page }) => {
  await page.goto('/#/dovednosti')
  await expect(page.getByRole('heading', { name: 'Dovednosti' })).toBeVisible()
  await expect(page.getByText('77 dovedností')).toBeVisible()

  await page.getByRole('button', { name: 'Duše' }).click()
  await expect(page.getByText(/z 77 dovedností/)).toBeVisible()
  await page.getByPlaceholder('Hledat v dovednostech').fill('alchymické')
  await expect(page.getByText('Alchymické znalosti')).toBeVisible()

  await page.getByLabel('Postava, která hází').selectOption({ label: 'Brokan Rudovous' })
  await page.getByRole('button', { name: 'Hodit…' }).first().click()
  await expect(page).toHaveURL(/#\/postavy\/demo-brokan/)
  await expect(page.locator('#roll-panel input[type=text], #roll-panel textarea').first()).toHaveValue(
    'Alchymické znalosti',
  )
  await expect(page.locator('#roll-panel button.primary', { hasText: 'Duše' })).toBeVisible()
})
