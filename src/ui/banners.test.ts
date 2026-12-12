import { describe, expect, it } from 'vitest'
import { nextBanner, type BannerWants } from './banners'

const none: BannerWants = { role: false, appUpdate: false, first: false, install: false }

describe('fronta pruhů', () => {
  it('bez požadavku není žádný pruh', () => {
    expect(nextBanner(none)).toBeUndefined()
  })
  it('vyhrává pruh s nejvyšší prioritou: role (první spuštění), aplikace, první stažení, instalace', () => {
    const all = { role: true, appUpdate: true, first: true, install: true }
    expect(nextBanner(all)).toBe('role')
    expect(nextBanner({ ...all, role: false })).toBe('app-update')
    expect(nextBanner({ ...all, role: false, appUpdate: false })).toBe('packs-first')
    expect(nextBanner({ ...none, install: true })).toBe('install')
  })
})
