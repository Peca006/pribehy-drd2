/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// Tlačítko akcí postavy (tužka) a tužky u Výbavy a Deníku vedou rovnou na odpovídající část úprav.

test('Menu akcí postavy se na úzkém okně vejde do obrazovky', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/#/postavy/demo-brokan')
  const btn = page.getByLabel('Akce postavy', { exact: true })
  await expect(btn).toBeVisible()
  await btn.click()
  const box = (await page.locator('.menu-list').boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
})

test('Tužka u Výbavy otevře úpravy na sekci Výbava', async ({ page }) => {
  await page.goto('/#/postavy/demo-brokan/vybava')
  await page.getByRole('link', { name: 'Upravit výbavu' }).click()
  await expect(page).toHaveURL(/#\/postavy\/demo-brokan\/uprav\/vybava/)
  await expect(page.getByRole('heading', { name: 'Výbava' })).toBeInViewport()
})

test('Tužka v Deníku otevře úpravy na sekci příběhu', async ({ page }) => {
  await page.goto('/#/postavy/demo-brokan/denik')
  await page.getByRole('link', { name: 'Upravit příběh a poznámky' }).click()
  await expect(page).toHaveURL(/#\/postavy\/demo-brokan\/uprav\/pribeh/)
  await expect(page.getByRole('heading', { name: 'Povahový rys a příběh' })).toBeInViewport()
})
