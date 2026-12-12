import { expect, test } from '@playwright/test'

// Dílna → Test WebRTC (průzkum, PLAN-WEBRTC.md etapa 0): dvě okna jednoho prohlížeče se propojí vloženým textem
// přes smyčku (ověřuje postup a protokol, ne síť), zbytek je zápis poznámek ze zkoušek.

test('Test WebRTC: spojení dvou oken vloženým kódem, ping a zpráva; poznámky přežijí obnovení', async ({ browser, baseURL }) => {
  const open = async () => {
    const ctx = await browser.newContext({ baseURL })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
    await page.goto('/#/sluj/nastaveni')
    await page.getByLabel(/pokusné funkce/).check()
    await page.goto('/#/sluj/pokusne')
    await page.locator('summary', { hasText: 'Test WebRTC' }).click()
    return { ctx, page }
  }
  const a = await open()
  const b = await open()

  // tlačítko Ukončit je vidět až po zahájení
  await expect(a.page.getByRole('button', { name: 'Ukončit' })).toHaveCount(0)
  await a.page.getByRole('button', { name: 'A: Vytvořit QR' }).click()
  await expect(a.page.getByRole('button', { name: 'Ukončit' })).toBeVisible()
  const offer = await a.page.getByLabel('Kód nabídky').inputValue()
  expect(offer.startsWith('DRD2:')).toBe(true)
  // úsporná pozvánka: jediný malý QR místo celého SDP
  expect(offer.length).toBeLessThan(300)

  await b.page.getByRole('button', { name: 'B: Připojit QR' }).click()
  await b.page.getByLabel('Kód od druhého zařízení').fill(offer)
  await b.page.getByRole('button', { name: 'Vytvořit odpověď' }).click()
  const answer = await b.page.getByLabel('Kód odpovědi').inputValue()
  expect(answer.length).toBeLessThan(300)

  await a.page.getByLabel('Kód od druhého zařízení').fill(answer)
  await a.page.getByRole('button', { name: 'Spojit' }).click()
  await expect(a.page.locator('.status')).toContainText('otevřený', { timeout: 20000 })
  await expect(b.page.locator('.status')).toContainText('otevřený', { timeout: 20000 })
  await expect(a.page.locator('.status')).toContainText(/\d+ ms/, { timeout: 10000 })
  // po spojení zmizí kódy i čtečka na obou zařízeních
  await expect(a.page.getByLabel('Kód nabídky')).toHaveCount(0)
  await expect(b.page.getByLabel('Kód odpovědi')).toHaveCount(0)
  await expect(a.page.getByLabel('Kód od druhého zařízení')).toHaveCount(0)

  await a.page.getByLabel('Zpráva všem').fill('ahoj')
  await a.page.getByRole('button', { name: 'Poslat', exact: true }).click()
  await expect(b.page.locator('.log')).toContainText('přijato od zařízení A: ahoj')

  // poznámky ze zkoušek: zapsat a po obnovení najít
  const row = a.page.locator('.scenario', { hasText: 'Hotspot z Androidu' })
  await row.getByRole('checkbox').check()
  await row.getByLabel('OK').check()
  await row.getByLabel(/^Poznámka:/).fill('Pixel + Galaxy')
  await row.getByLabel(/^Poznámka:/).blur()
  await a.page.reload()
  await a.page.locator('summary', { hasText: 'Test WebRTC' }).click()
  const again = a.page.locator('.scenario', { hasText: 'Hotspot z Androidu' })
  await expect(again.getByRole('checkbox')).toBeChecked()
  await expect(again.getByLabel('OK')).toBeChecked()
  await expect(again.getByLabel(/^Poznámka:/)).toHaveValue('Pixel + Galaxy')

  await a.ctx.close()
  await b.ctx.close()
})

test('Test WebRTC: A (Průvodce) přidá druhé zařízení, zprávy jdou všem a hub je přepošle', async ({ browser, baseURL }) => {
  const open = async () => {
    const ctx = await browser.newContext({ baseURL })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
    await page.goto('/#/sluj/nastaveni')
    await page.getByLabel(/pokusné funkce/).check()
    await page.goto('/#/sluj/pokusne')
    await page.locator('summary', { hasText: 'Test WebRTC' }).click()
    return { ctx, page }
  }
  const a = await open()
  const b1 = await open()
  const b2 = await open()

  const link = async (b: typeof a, first: boolean) => {
    await a.page.getByRole('button', { name: first ? 'A: Vytvořit QR' : 'A: Přidat další QR' }).click()
    const offer = await a.page.getByLabel('Kód nabídky').inputValue()
    await b.page.getByRole('button', { name: 'B: Připojit QR' }).click()
    await b.page.getByLabel('Kód od druhého zařízení').fill(offer)
    await b.page.getByRole('button', { name: 'Vytvořit odpověď' }).click()
    const answer = await b.page.getByLabel('Kód odpovědi').inputValue()
    await a.page.getByLabel('Kód od druhého zařízení').fill(answer)
    await a.page.getByRole('button', { name: 'Spojit' }).click()
    await expect(b.page.locator('.status')).toContainText('otevřený', { timeout: 20000 })
    // po spojení zmizí kód a čtečka a lze přidat dalšího
    await expect(a.page.getByLabel('Kód nabídky')).toHaveCount(0)
    await expect(a.page.getByRole('button', { name: 'A: Přidat další QR' })).toBeEnabled()
  }
  await link(b1, true)
  await link(b2, false)
  await expect(a.page.locator('.status')).toHaveCount(2)
  await expect(a.page.locator('.status', { hasText: 'zařízení 2' })).toContainText('otevřený', { timeout: 20000 })

  await a.page.getByLabel('Zpráva všem').fill('sraz u hradu')
  await a.page.getByRole('button', { name: 'Poslat', exact: true }).click()
  await expect(b1.page.locator('.log')).toContainText('přijato od zařízení A: sraz u hradu')
  await expect(b2.page.locator('.log')).toContainText('přijato od zařízení A: sraz u hradu')

  await b1.page.getByLabel('Zpráva', { exact: true }).fill('jdu')
  await b1.page.getByRole('button', { name: 'Poslat', exact: true }).click()
  await expect(a.page.locator('.log')).toContainText('přijato od zařízení 1: jdu')
  await expect(b2.page.locator('.log')).toContainText('přijato od zařízení 1: jdu')

  await a.ctx.close()
  await b1.ctx.close()
  await b2.ctx.close()
})
