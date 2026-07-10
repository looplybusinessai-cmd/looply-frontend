import { describe, it, expect } from 'vitest'
import { validateInternationalPhoneNumber } from './phone'

describe('validateInternationalPhoneNumber', () => {
  it('should return true for valid international phone numbers', () => {
    expect(validateInternationalPhoneNumber('+923215574715')).toBe(true)
    expect(validateInternationalPhoneNumber('+15556319711')).toBe(true)
    expect(validateInternationalPhoneNumber('+44 20 7946 0958')).toBe(true) // with spaces
    expect(validateInternationalPhoneNumber('+92-321-5574715')).toBe(true) // with dashes
  })

  it('should return false for local formats without country prefix', () => {
    expect(validateInternationalPhoneNumber('03215574715')).toBe(false)
    expect(validateInternationalPhoneNumber('3215574715')).toBe(false)
  })

  it('should return false for numbers starting with +0', () => {
    expect(validateInternationalPhoneNumber('+0123456789')).toBe(false)
  })

  it('should return false for too short or too long numbers', () => {
    expect(validateInternationalPhoneNumber('+12345')).toBe(false) // too short
    expect(validateInternationalPhoneNumber('+1234567890123456789')).toBe(false) // too long
  })

  it('should return false for empty or non-numeric strings', () => {
    expect(validateInternationalPhoneNumber('')).toBe(false)
    expect(validateInternationalPhoneNumber('+abcdefghijk')).toBe(false)
  })
})
