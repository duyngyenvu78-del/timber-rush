/** Country code from our own edge function (api/geo.ts): it picks the language and the price currency. */
import { asCountry } from '../i18n/geo.ts'
import { GEO_TIMEOUT, urlOverride } from '../i18n/auto.ts'
import { isNative } from './native.ts'

let cached: Promise<string | null> | null = null
let failure: string | null = null
/** Why the last request gave no country ("HTTP 401", "timeout"…); null when it did. */
export const geoFailure = () => failure

/** A store build has no server of its own: it asks VITE_GEO_API_URL, or goes without. */
const endpoint = () => import.meta.env?.VITE_GEO_API_URL || (isNative() ? null : '/api/geo')

async function ask(): Promise<string | null> {
  failure = null
  const url = endpoint()
  if (!url) return fail('no endpoint')
  const test = urlOverride(location.search).country
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), GEO_TIMEOUT)
  try {
    // Our own origin gets its cookies: a protected Vercel deployment turns away a request without them.
    const reply = await fetch(test ? `${url}?country=${test}` : url, { cache: 'no-store', credentials: 'same-origin', signal: stop.signal })
    if (!reply.ok) return fail(`HTTP ${reply.status}`)
    return asCountry(((await reply.json()) as { country?: unknown }).country) ?? fail('no country')
  } catch (error) {
    return fail(stop.signal.aborted ? 'timeout' : error instanceof SyntaxError ? 'bad reply' : 'network')
  } finally {
    clearTimeout(timer)
  }
}

/** A quiet note for whoever opens the console; a missing answer is not an error. */
function fail(reason: string) {
  failure = reason
  console.debug(`[geo] no country: ${reason}`)
  return null
}

/** Always a new request. A failure is not remembered, so the next caller tries again. */
export function fetchCountry(): Promise<string | null> {
  const request = ask()
  cached = request
  void request.then((code) => { if (!code && cached === request) cached = null })
  return request
}

/** The last answer, or a first request. */
export const country = () => cached ?? fetchCountry()
