import { expect, test } from '@playwright/test'

// Knihovna (čtení a hledání) a Sluj (nastavení, data, Šatník, O aplikaci): dlaždice, cesty tam a zpět, staré adresy.

test('Knihovna nabízí Příručku, Bestiář a Grimoár', async ({ page }) => {
  await page.goto('/#/postavy')
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' })
  await nav.getByRole('link', { name: /Knihovna/ }).click()
  await expect(page.getByRole('heading', { name: 'Knihovna', level: 1 })).toBeVisible()
  for (const name of ['Příručka', 'Bestiář', 'Grimoár'])
    await expect(page.locator('.tile').filter({ hasText: name })).toBeVisible()

  // dlaždice vede do sekce
  await page.locator('.tile').filter({ hasText: 'Bestiář' }).click()
  await expect(page).toHaveURL(/#\/bestiar/)

  // bez nainstalovaných knih není co hledat, pole se neukáže
  await page.goto('/#/knihovna')
  await expect(page.getByRole('heading', { name: 'Knihovna', level: 1 })).toBeVisible()
  await expect(page.getByRole('search')).toHaveCount(0)
})

test('Sluj vede do Nastavení, Dat a O aplikaci a zpět', async ({ page }) => {
  await page.goto('/#/sluj')
  await expect(page.getByRole('heading', { name: 'Sluj', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: /Nastavení/ }).click()
  await expect(page.getByRole('heading', { name: 'Nastavení', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Spodní lišta' })).toBeVisible()
  await page.locator('main').getByRole('link', { name: /Zpět/ }).click()
  await expect(page.getByRole('heading', { name: 'Sluj', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: /Data/ }).click()
  await expect(page.getByRole('heading', { name: 'Data', level: 1 })).toBeVisible()
  await page.goto('/#/sluj')
  await page.getByRole('link', { name: /O aplikaci/ }).click()
  await expect(page.getByRole('heading', { name: 'O aplikaci', level: 1 })).toBeVisible()
})

test('pokusné funkce jsou skryté, dokud se nezapnou', async ({ page }) => {
  await page.goto('/#/sluj')
  await expect(page.getByRole('link', { name: /Pokusné/ })).toHaveCount(0)
  await page.goto('/#/sluj/nastaveni')
  await page.getByLabel(/pokusné funkce/).check()
  await page.goto('/#/sluj')
  await page.getByRole('link', { name: /Pokusné/ }).click()
  await expect(page.getByRole('heading', { name: 'Pokusné', level: 1 })).toBeVisible()
})

test('staré adresy Dílny se přesměrují do Sluje', async ({ page }) => {
  await page.goto('/#/knihovna/dilna')
  await expect(page).toHaveURL(/#\/sluj\/nastaveni/)
  await page.goto('/#/knihovna/napoveda')
  await expect(page).toHaveURL(/#\/sluj\/napoveda/)
})

test('sekce mimo lištu zvýrazňuje Knihovnu', async ({ page }) => {
  await page.goto('/#/bestiar')
  const nav = page.getByRole('navigation', { name: 'Hlavní navigace' })
  await expect(nav.getByRole('link', { name: /Knihovna/ })).toHaveAttribute('aria-current', 'page')
  await page.goto('/#/postavy')
  await expect(nav.getByRole('link', { name: /Postava/ })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: /Knihovna/ })).not.toHaveAttribute('aria-current', 'page')
})
