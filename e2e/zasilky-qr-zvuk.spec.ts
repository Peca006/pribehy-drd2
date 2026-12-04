import { expect, test } from '@playwright/test'

// Obsah (dobrodružství) jde poslat i přes QR a zvuk: ve Sdílet přibyly „Ukázat QR“ a „Vysílat zvukem“ s velikostí kódu,
// v Přijmout obsah přibylo „Přijmout zvukem“.

test('dobrodružství: QR a zvuk ve Sdílet, příjem zvukem v Přijmout obsah', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 3000 })
  await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))

  await page.goto('/#/vypravy')
  await page.getByLabel('Název nového dobrodružství').fill('Bílý hrad')
  await page.getByRole('button', { name: 'Nové dobrodružství' }).click()
  await page.getByLabel('Jméno nové cizí postavy').fill('Hubert')
  await page.getByRole('button', { name: 'Přidat cizí postavu' }).click()

  await page.locator('summary', { hasText: 'Sdílet dobrodružství s výpravami' }).click()
  await page.getByRole('button', { name: 'Ukázat QR' }).first().click()
  await expect(page.getByText(/Velikost kódu: \d+ znaků/)).toBeVisible()
  await expect(page.getByRole('img', { name: /QR kód/ })).toBeVisible()
  await page.getByRole('button', { name: 'Vysílat zvukem' }).first().click()
  await expect(page.getByRole('button', { name: /Vysílat|Odeslat|Start/i }).first()).toBeVisible()

  await page.goto('/#/prijmout')
  await page.getByRole('button', { name: 'Přijmout zvukem' }).click()
  await expect(page.getByRole('button', { name: 'Skrýt zvuk' })).toBeVisible()
})
