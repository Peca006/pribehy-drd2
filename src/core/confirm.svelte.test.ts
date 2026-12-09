import { describe, expect, it } from 'vitest'
import { answer, ask, confirmState } from './confirm.svelte'

describe('potvrzovací dialog', () => {
  it('Zrušit vrací false a dialog zmizí (tak ho zavírá i změna adresy)', async () => {
    const p = ask('Opravdu?')
    expect(confirmState.pending?.message).toBe('Opravdu?')
    answer(false)
    expect(await p).toBe(false)
    expect(confirmState.pending).toBeUndefined()
  })
  it('Potvrdit vrací true', async () => {
    const p = ask('Opravdu?')
    answer(true)
    expect(await p).toBe(true)
  })
})
