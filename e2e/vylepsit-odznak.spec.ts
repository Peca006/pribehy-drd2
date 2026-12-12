import { expect, test } from '@playwright/test'

// Odznak u Vylepšit: ukáže se, až má postava aspoň 12 bodů zkušeností (jedno zlepšení).

test('odznak u Vylepšit se ukáže od 12 bodů zkušeností', async ({ page }) => {
  await page.goto('/#/sluj/data')
  await page.getByRole('button', { name: 'Skrýt' }).click()
  await page.getByText('Ukázková data', { exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).last().click()
  await expect(page.getByText('Ukázková data jsou obnovená')).toBeVisible()
  await page.goto('/#/postavy')
  await page.getByRole('link', { name: /Brokan Rudovous/ }).click()

  await expect(page.getByLabel('Akce postavy', { exact: true })).toBeVisible()
  await page.getByLabel('Akce postavy', { exact: true }).click()
  await page.getByRole('link', { name: 'Upravit', exact: true }).click()
  await page.getByLabel('Nespotřebované body zkušeností').fill('25')
  await page.getByLabel('Popis změny (povinný)').fill('Zkušenosti za výpravu')
  await page.getByRole('button', { name: 'Zveřejnit' }).click()

  const menu = page.getByLabel('Akce postavy (lze vylepšit)')
  await expect(menu).toBeVisible()
  await menu.click()
  await expect(page.getByRole('link', { name: /Vylepšit\s*2/ })).toBeVisible()
})
