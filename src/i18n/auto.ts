/** Which language to show, in order: test URL, the player's own pick, where they are, what the device says. */
import { isLang, matchTag, type Lang } from './index.ts'
import { asCountry, countryToLang } from './geo.ts'

export type LangMode = 'auto' | 'manual'
export interface Resolved {
  lang: Lang
  /** Where the answer says the player is; null when it did not come from a location. */
  country: string | null
  /** 'zone': guessed from the device's time zone; 'offline': from its languages (or English). */
  source: 'url' | 'manual' | 'geo' | 'zone' | 'offline'
}

/** Long enough for a serverless cold start. */
export const GEO_TIMEOUT = 4000
/** An app coming back from the background asks again no more often than this. */
export const RECHECK_MS = 60_000

/** ?lang= and ?country= are test links: they change what is shown and are never saved. */
export function urlOverride(search: string): { lang: Lang | null; country: string | null } {
  const query = new URLSearchParams(search)
  const lang = query.get('lang')
  return { lang: isLang(lang) ? lang : null, country: asCountry(query.get('country')) }
}

const ZONE_COUNTRY: Record<string, string> = {
  'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Pontianak': 'ID',
  'Asia/Shanghai': 'CN', 'Asia/Urumqi': 'CN', 'Asia/Taipei': 'TW', 'Asia/Hong_Kong': 'HK', 'Asia/Macau': 'MO',
  'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH', 'Europe/Madrid': 'ES',
  'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Santiago': 'CL',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Sao_Paulo': 'BR', 'Europe/Lisbon': 'PT',
}

/** No answer from the server: the time zone says where the device is; otherwise its languages, then English. */
export function offlineGuess(languages: readonly string[], timeZone?: string): Resolved {
  const country = ZONE_COUNTRY[timeZone ?? '']
  if (country) return { lang: countryToLang(country), country, source: 'zone' }
  return { lang: languages.map(matchTag).find((lang) => lang !== null) ?? 'en', country: null, source: 'offline' }
}

export function deviceHints(): { languages: readonly string[]; timeZone?: string } {
  const nav = typeof navigator === 'undefined' ? undefined : navigator
  return {
    languages: nav?.languages?.length ? nav.languages : nav?.language ? [nav.language] : [],
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
}

export interface Ask {
  search: string
  mode: LangMode
  savedLang: Lang
  savedCountry: string | null
  fetchCountry: () => Promise<string | null>
  languages: readonly string[]
  timeZone?: string
  timeoutMs?: number
}

export async function resolveLanguage(ask: Ask): Promise<Resolved> {
  const url = urlOverride(ask.search)
  if (url.lang || url.country) {
    // Still asked, so the price currency and the network log match the test country.
    if (url.country) void ask.fetchCountry().catch(() => null)
    return { lang: url.lang ?? countryToLang(url.country!), country: url.country, source: 'url' }
  }
  if (ask.mode === 'manual') return { lang: ask.savedLang, country: ask.savedCountry, source: 'manual' }
  let timer: ReturnType<typeof setTimeout> | undefined
  const country = asCountry(await Promise.race([
    ask.fetchCountry().catch(() => null),
    new Promise<null>((done) => { timer = setTimeout(done, ask.timeoutMs ?? GEO_TIMEOUT, null) }),
  ]))
  clearTimeout(timer)
  if (country) return { lang: countryToLang(country), country, source: 'geo' }
  return offlineGuess(ask.languages, ask.timeZone)
}
