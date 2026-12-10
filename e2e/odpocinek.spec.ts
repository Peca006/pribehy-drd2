import { expect, test } from '@playwright/test'

// Odpočinek: běžný (zadaný počet rozdělený mezi vlastnosti) a kvalitní (vše).

test('běžný odpočinek rozdělí zadaný počet a kvalitní obnoví vše', async ({ page }) => {
  await page.goto('/#/sluj/data')
  await page.getByRole('button', { name: 'Skrýt' }).click()
  await page.getByText('Ukázková data', { exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).last().click()
  await expect(page.getByText('Ukázková data jsou obnovená')).toBeVisible()
  await page.goto('/#/postavy')
  await page.getByRole('link', { name: /Brokan Rudovous/ }).click()

  const res = page.getByRole('region', { name: 'Zdroje' })
  await res.getByRole('button', { name: /Zdroje/ }).first().click() // rozbalit
  for (let i = 0; i < 4; i++) await res.getByRole('button', { name: 'Čerpat Tělo' }).click()
  const odpocinek = res.getByRole('button', { name: 'Odpočinek' })
  await odpocinek.click()
  const dlg = page.getByRole('dialog', { name: 'Odpočinek' })
  await expect(dlg.getByText('Zbývá rozdělit: 3')).toBeVisible()
  await expect(dlg.getByRole('button', { name: 'Použít' })).toBeDisabled()
  for (let i = 0; i < 3; i++) await dlg.getByRole('button', { name: 'Více Tělo' }).click()
  await expect(dlg.getByText('Zbývá rozdělit: 0')).toBeVisible()
  await dlg.getByRole('button', { name: 'Použít' }).click()
  await expect(dlg).toBeHidden()
  // zůstal čerpán jeden Zdroj Těla
  await expect(res.getByRole('button', { name: /^Tělo: \d+ z \d+/ })).toBeVisible()
  await odpocinek.click()
  await dlg.getByRole('button', { name: 'Mezi výpravami' }).click()
  await dlg.getByRole('button', { name: 'Obnovit vše' }).click()
  await expect(res.getByRole('button', { name: 'Obnovit Tělo' })).toBeDisabled()
})

test('odpočinek mezi výpravami zmírní a zahojí Jizvu', async ({ page }) => {
  await page.goto('/#/sluj/data')
  await page.getByRole('button', { name: 'Skrýt' }).click()
  await page.getByText('Ukázková data', { exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).click()
  await page.getByRole('button', { name: 'Obnovit', exact: true }).last().click()
  await expect(page.getByText('Ukázková data jsou obnovená')).toBeVisible()
  await page.goto('/#/postavy')
  await page.getByRole('link', { name: /Brokan Rudovous/ }).click()

  const res = page.getByRole('region', { name: 'Zdroje' })
  await res.getByRole('button', { name: /Zdroje/ }).first().click() // rozbalit
  await res.getByRole('button', { name: 'Zasadit jizvu (Tělo)' }).click()
  const scar = page.getByRole('dialog', { name: 'Jizva' })
  await scar.getByRole('button', { name: 'Větší' }).click()
  await scar.getByRole('button', { name: 'Zasadit' }).click()
  await expect(page.getByText('Jizva zapsána.')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^\s*Tělo\s+2/ })).toBeVisible()

  const dlg = page.getByRole('dialog', { name: 'Odpočinek' })
  await res.getByRole('button', { name: 'Odpočinek' }).click()
  await dlg.getByRole('button', { name: 'Mezi výpravami' }).click()
  await dlg.getByRole('group', { name: /Jizva Tělo 2/ }).getByRole('button', { name: 'Zmírnit' }).click()
  await dlg.getByRole('button', { name: 'Obnovit vše' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: /^\s*Tělo\s+1/ })).toBeVisible()

  await res.getByRole('button', { name: 'Odpočinek' }).click()
  await dlg.getByRole('button', { name: 'Mezi výpravami' }).click()
  await dlg.getByRole('group', { name: /Jizva Tělo 1/ }).getByRole('button', { name: 'Zahojit' }).click()
  await dlg.getByRole('button', { name: 'Obnovit vše' }).click()
  await expect(page.getByRole('heading', { name: 'Jizvy' })).toBeHidden()
})
