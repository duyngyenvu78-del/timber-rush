/** Which language to show, in order: test URL, the player's own pick, where they are, what the device says. */
import { isLang, matchTag, type Lang } from './index.ts'
import { asCountry, countryToLang } from './geo.ts'

export type LangMode = 'auto' | 'manual'
export interface Resolved {
  lang: Lang
  /** Where the answer says the player is; null when it did not come from a location. */
  country: string | null
  source: 'url' | 'manual' | 'geo' | 'offline'
}

export const GEO_TIMEOUT = 2000
/** An app coming back from the background asks again no more often than this. */
export const RECHECK_MS = 60_000

/** ?lang= and ?country= are test links: they change what is shown and are never saved. */
export function urlOverride(search: string): { lang: Lang | null; country: string | null } {
  const query = new URLSearchParams(search)
  const lang = query.get('lang')
  return { lang: isLang(lang) ? lang : null, country: asCountry(query.get('country')) }
}

const BY_ZONE: Record<string, Lang> = {
  'Asia/Ho_Chi_Minh': 'vi', 'Asia/Saigon': 'vi', 'Asia/Tokyo': 'ja', 'Asia/Seoul': 'ko', 'Asia/Bangkok': 'th',
  'Asia/Jakarta': 'id', 'Asia/Makassar': 'id', 'Asia/Jayapura': 'id', 'Asia/Pontianak': 'id',
  'Asia/Shanghai': 'zh-CN', 'Asia/Urumqi': 'zh-CN', 'Asia/Taipei': 'zh-TW', 'Asia/Hong_Kong': 'zh-TW', 'Asia/Macau': 'zh-TW',
  'Europe/Paris': 'fr', 'Europe/Berlin': 'de', 'Europe/Vienna': 'de', 'Europe/Zurich': 'de', 'Europe/Madrid': 'es',
  'America/Mexico_City': 'es', 'America/Bogota': 'es', 'America/Lima': 'es', 'America/Santiago': 'es',
  'America/Argentina/Buenos_Aires': 'es', 'America/Sao_Paulo': 'pt', 'Europe/Lisbon': 'pt',
}

/** No network: the device's languages first, then a light guess from its time zone, then English. */
export function offlineLang(languages: readonly string[], timeZone?: string): Lang {
  for (const tag of languages) {
    const lang = matchTag(tag)
    if (lang) return lang
  }
  return BY_ZONE[timeZone ?? ''] ?? 'en'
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
  return { lang: offlineLang(ask.languages, ask.timeZone), country: null, source: 'offline' }
}
