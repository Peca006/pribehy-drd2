import { describe, expect, it } from 'vitest'
import { densityVars, isDensity } from './density'

describe('hustota ovládacích prvků', () => {
  it('standardní nic nepřepisuje, platí základ z app.css nebo z Hávu', () => {
    expect(densityVars('standard')).toEqual({})
  })
  it('kompaktní a velké jen nastaví činitel, základ zůstává Hávu', () => {
    expect(densityVars('compact')).toEqual({ '--drd-scale': '0.75' })
    expect(densityVars('large')).toEqual({ '--drd-scale': '1.5' })
  })
  it('rozpozná platné hodnoty', () => {
    expect(isDensity('large')).toBe(true)
    expect(isDensity('obrovské')).toBe(false)
    expect(isDensity('skin')).toBe(false)
  })
})
