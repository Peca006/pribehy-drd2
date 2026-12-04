import { expect, test } from '@playwright/test'

// Hráč, který družinu dostal od Průvodce, ji může předat dalšímu hráči (bez návrhů zápisů) a druhý hráč ji přijme.

const bundle = JSON.stringify({
  v: 1,
  type: 'druzina',
  from: 'pruvodce',
  author: 'Vedoucí',
  party: { id: 'p-e2e', name: 'Vlčí stezka', notes: 'poznámky', members: [{ id: 'm1', name: 'Arwen' }] },
  journal: [{ id: 'e1', at: '2026-01-01T12:00:00.000Z', by: 'Vedoucí', title: 'První sezení', text: 'Začátek' }],
  rejected: [],
})

test('hráč předá družinu dál a další hráč ji přijme jako kopii', async ({ browser, baseURL }) => {
  const open = async () => {
    const ctx = await browser.newContext({ baseURL })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.setItem('drd2.packPromptDismissed', '1'))
    return { ctx, page }
  }
  const importCode = async (page: Awaited<ReturnType<typeof open>>['page'], code: string) => {
    await page.goto('/#/postavy/import')
    await page.getByLabel('Kód k importu').fill(code)
    await page.getByRole('button', { name: 'Přijmout' }).click()
  }

  const one = await open()
  await importCode(one.page, bundle)
  await expect(one.page).toHaveURL(/#\/druziny\/p-e2e/)

  // hráč bez návrhů má v Sdílet volbu „Předat družinu dál“ a kód k odeslání
  await one.page.goto('/#/druziny/p-e2e/sdilet')
  await expect(one.page.getByLabel('Předat družinu dál')).toBeChecked()
  await expect(one.page.getByText('Nemáte žádné návrhy zápisů')).toHaveCount(0)
  const code = await one.page.getByLabel('Kód ke sdílení').inputValue()
  expect(code.startsWith('DRD2:')).toBe(true)

  // druhý hráč ji přijme jako kopii
  const two = await open()
  await two.page.goto('/#/postavy/import')
  await two.page.getByLabel('Kód k importu').fill(code)
  await expect(two.page.getByText('Kopii družiny předává hráč')).toBeVisible()
  await expect(two.page.getByText('První sezení')).toBeVisible()
  await two.page.getByRole('button', { name: 'Přijmout' }).click()
  await expect(two.page).toHaveURL(/#\/druziny\/p-e2e/)

  await one.ctx.close()
  await two.ctx.close()
})
