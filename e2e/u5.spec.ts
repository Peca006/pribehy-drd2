/// <reference lib="dom" />
import { expect, test } from '@playwright/test'

// U5: široké okno (družina ve dvou sloupcích) a nízké okno (pruh s otázkou na roli se skryje).

test('Družina: na širokém okně jsou Členové a Žurnál vedle sebe, na úzkém pod sebou', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#/druziny/demo-druzina')
  const members = page.getByRole('heading', { name: 'Členové' })
  const journal = page.getByRole('heading', { name: 'Žurnál dobrodružství' })
  await expect(members).toBeVisible()
  const m = (await members.boundingBox())!
  const j = (await journal.boundingBox())!
  expect(j.x).toBeGreaterThan(m.x + 300)
  expect(Math.abs(j.y - m.y)).toBeLessThan(40)

  await page.setViewportSize({ width: 400, height: 800 })
  await expect.poll(async () => ((await journal.boundingBox())!.x)).toBeLessThan(60)
})

test('Nízké okno skryje pruh s dotazem na roli', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('drd2-settings', JSON.stringify({ roleAsked: false })))
  await page.setViewportSize({ width: 800, height: 700 })
  await page.goto('/#/postavy')
  await expect(page.getByRole('button', { name: 'Hraju' })).toBeVisible()
  await page.setViewportSize({ width: 800, height: 420 })
  await expect(page.getByRole('button', { name: 'Hraju' })).toBeHidden()
})
