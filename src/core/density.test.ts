import { describe, expect, it } from 'vitest'
import { densityVars, isDensity } from './density'

describe('hustota ovládacích prvků', () => {
  it('„podle Hávu“ nic nepřepisuje', () => {
    expect(densityVars('skin')).toEqual({})
  })
  it('standardní odpovídá výchozím hodnotám z app.css', () => {
    const v = densityVars('standard')
    expect(v['--drd-tap']).toBe('40px')
    expect(v['--drd-space-4']).toBe('1rem')
  })
  it('kompaktní je menší a velké větší než standardní', () => {
    expect(densityVars('compact')['--drd-tap']).toBe('32px')
    expect(densityVars('large')['--drd-tap']).toBe('48px')
    expect(densityVars('compact')['--drd-space-4']).toBe('0.75rem')
    expect(densityVars('large')['--drd-space-4']).toBe('1.25rem')
  })
  it('rozpozná platné hodnoty', () => {
    expect(isDensity('large')).toBe(true)
    expect(isDensity('obrovské')).toBe(false)
  })
})
