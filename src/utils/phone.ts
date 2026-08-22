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

/**
 * Automatically reformats and sanitizes raw phone inputs (domestic, missing country codes, spaces)
 * into E.164 international phone number format.
 */
export function sanitizeAndFormatPhoneNumber(phone: string): string {
  if (!phone) return ''

  // 1. Strip all spaces, hyphens, parentheses, and other non-digit, non-plus characters
  let cleaned = phone.replace(/[^\d+]/g, '')

  // 2. If it starts with '+', it is already internationally prefixed, just return it
  if (cleaned.startsWith('+')) {
    return cleaned
  }

  // 3. Handle cases where they enter the country code but forgot the '+'
  if (cleaned.startsWith('234') && cleaned.length >= 13) {
    return '+' + cleaned
  }
  if (cleaned.startsWith('92') && cleaned.length >= 12) {
    return '+' + cleaned
  }
  if (cleaned.startsWith('44') && cleaned.length >= 12) {
    return '+' + cleaned
  }
  if (cleaned.startsWith('1') && cleaned.length === 11) {
    return '+' + cleaned
  }

  // 4. Handle leading '0' domestic format
  if (cleaned.startsWith('0')) {
    const withoutZero = cleaned.slice(1)
    
    // Pakistan mobile numbers start with '03' and have 11 digits total (without zero: 10 digits starting with 3)
    if (cleaned.startsWith('03') && cleaned.length === 11) {
      return '+92' + withoutZero
    }
    
    // Nigerian mobile numbers starting with 07, 08, 09
    return '+234' + withoutZero
  }

  // 5. Handle 10-digit numbers (forgot leading '0' or country code)
  if (cleaned.length === 10) {
    if (cleaned.startsWith('3')) {
      return '+92' + cleaned
    }
    if (/^[789]/.test(cleaned)) {
      return '+234' + cleaned
    }
  }

  return cleaned
}
