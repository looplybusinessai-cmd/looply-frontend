/**
 * Validates whether a phone number is in international E.164 format.
 * Must start with '+' followed by a non-zero country code digit, and then 6 to 14 digits.
 * Strip spaces, hyphens, and parentheses first.
 */
export function validateInternationalPhoneNumber(phone: string): boolean {
  if (!phone) return false
  const cleaned = phone.replace(/[\s\-()]+/g, '')
  return /^\+[1-9]\d{6,14}$/.test(cleaned)
}
