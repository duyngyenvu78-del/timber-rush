/** Country code → game language. Pure data, shared by the client, api/geo.ts and the local mock. */
import type { Lang } from './index.ts'

export type SupportedLang = Lang

const BY_COUNTRY: Record<string, SupportedLang> = {
  VN: 'vi', JP: 'ja', KR: 'ko', CN: 'zh-CN', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', TH: 'th', ID: 'id',
  FR: 'fr', BE: 'fr', MC: 'fr', DE: 'de', AT: 'de', CH: 'de',
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', BR: 'pt', PT: 'pt',
}

/** A usable two-letter country code, upper case; null for junk and for hosts' "unknown" codes. */
export function asCountry(value: unknown): string | null {
  if (typeof value !== 'string' || !/^[a-z]{2}$/i.test(value)) return null
  const code = value.toUpperCase()
  return code === 'XX' || code === 'ZZ' ? null : code
}

export const countryToLang = (country: string): SupportedLang => BY_COUNTRY[country.toUpperCase()] ?? 'en'
