import { expect, test } from '@playwright/test'
import { openPart } from './helpers.js'

// Nápověda „?“ u pomůcek: panel pod prvkem, přepínání, odkaz do SRD bez balíčku, nápověda v dialogu.

test('nápověda u přehledu postavy a v dialogu', async ({ page }) => {
  await page.goto('/#/sluj/data')
  await page.getByText('Ukázková data', { exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).last().click() // potvrzení
  await expect(page.getByText('Ukázková data jsou obnovená')).toBeVisible()

  await page.goto('/#/postavy')
  await page.getByRole('link', { name: /Brokan Rudovous/ }).click()

  // Zdroje: panel se otevře a zavře, odkaz míří do SRD (balíček v testu není)
  await page.getByRole('region', { name: 'Zdroje' }).getByRole('button', { name: /Zdroje/ }).first().click() // rozbalit
  const zdroje = page.getByRole('button', { name: 'Nápověda: Zdroje' })
  await expect(zdroje).toHaveAttribute('aria-expanded', 'false')
  await zdroje.click()
  const panel = page.getByRole('region', { name: 'Nápověda: Zdroje' })
  await expect(panel).toContainText('Tělo, Duše a Vliv')
  await expect(panel.getByRole('link', { name: 'V SRD →' })).toHaveAttribute(
    'href',
    /zakladni-prirucka\/31-zakladni-pravidla\.html#zdroje/,
  )
  await zdroje.click()
  await expect(panel).toBeHidden()

  // Hotovost a Suroviny jsou ve Výbavě, Hod ve Hře; každé má svůj panel
  for (const [cast, tlacitko, text] of [
    ['Výbava', 'Nápověda: Hotovost', 'Dukáty, groše a haléře'],
    ['Výbava', 'Nápověda: Suroviny', 'Druhá „měna“'],
    ['Hra', 'Nápověda: Hod', 'Hod 2k6'],
  ] as const) {
    await openPart(page, cast)
    await page.getByRole('button', { name: tlacitko }).click()
    await expect(page.getByRole('region', { name: tlacitko })).toContainText(text)
  }

  // dialog Kouzlo: vlastní „?“ s nápovědou ke kouzlům
  await openPart(page, 'Výbava')
  await page.getByRole('button', { name: 'Seslat / nové…' }).click()
  const dlg = page.getByRole('dialog', { name: 'Kouzlo' })
  await dlg.getByRole('button', { name: 'Nápověda: Kouzlo' }).click()
  await expect(dlg.getByRole('region', { name: 'Nápověda: Kouzla' })).toContainText('rituálu')
})

test('nápověda u importu a žurnálu družiny', async ({ page }) => {
  await page.goto('/#/sluj/data')
  await page.getByText('Ukázková data', { exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).last().click() // potvrzení
  await expect(page.getByText('Ukázková data jsou obnovená')).toBeVisible()

  await page.goto('/#/postavy/import')
  await page.getByRole('button', { name: 'Nápověda: Import' }).click()
  await expect(page.getByRole('region', { name: 'Nápověda: Import' })).toContainText('Ponechat moje')

  await page.goto('/#/druziny')
  await page.locator('a.btn.panel, .panel a').first().click()
  await page.getByRole('button', { name: 'Nápověda: Žurnál dobrodružství' }).click()
  await expect(page.getByRole('region', { name: 'Nápověda: Žurnál družiny' })).toContainText('Průvodce')
})

test('stránka Nápověda ze Sluje: úvod, hledání a téma', async ({ page }) => {
  await page.goto('/#/sluj')
  await page.getByRole('link', { name: /^Nápověda/ }).click()
  await expect(page.getByRole('heading', { name: 'Nápověda', exact: true })).toBeVisible()
  await expect(page.getByText('funguje i bez připojení')).toBeVisible()

  await page.getByLabel('Hledat v nápovědě').fill('halere')
  await expect(page.getByText('Nalezeno: ')).toBeVisible()
  const topic = page.locator('details.topic', { hasText: 'Hotovost' })
  await expect(topic).toBeVisible()
  await expect(topic).toContainText('Dukáty, groše a haléře')

  await page.getByLabel('Hledat v nápovědě').fill('xyzxyz')
  await expect(page.getByText('Nic nenalezeno.')).toBeVisible()
})
