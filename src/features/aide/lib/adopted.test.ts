import { describe, expect, it } from 'vitest'
import { parseAdopted, toggleId } from './adopted'

describe('gestes adoptés', () => {
  it('ignore ce qui n’est pas une liste de textes', () => {
    expect(parseAdopted(null)).toEqual([])
    expect(parseAdopted({ a: 1 })).toEqual([])
    expect(parseAdopted(['a', 3, '', 'a', 'b'])).toEqual(['a', 'b'])
  })
  it('coche puis décoche', () => {
    expect(toggleId([], 'x')).toEqual(['x'])
    expect(toggleId(['x', 'y'], 'x')).toEqual(['y'])
  })
})
