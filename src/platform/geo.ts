/** Country code from our own edge function (api/geo.ts), only to pick a price currency. Never stored. */
import { isNative } from './native.ts'

let cached: Promise<string | null> | null = null

export function country(): Promise<string | null> {
  // The native shell has no server of ours to ask.
  cached ??= isNative() ? Promise.resolve(null) : fetch('/api/geo')
    .then((r) => (r.ok ? r.json() : null))
    .then((v: { country?: unknown } | null) => (typeof v?.country === 'string' ? v.country : null))
    .catch(() => null)
  return cached
}
