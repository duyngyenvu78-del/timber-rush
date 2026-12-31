/**
 * Vercel Edge Function: the visitor's country code from the host's own header, and the language for it.
 * The address is never read, nothing is logged or stored and no cookie is set.
 */
import { asCountry, countryToLang, type SupportedLang } from '../src/i18n/geo.ts'

export const config = { runtime: 'edge' }

export function answer(request: Request): { country: string | null; lang: SupportedLang } {
  // ?country= is for testing a region without a VPN.
  const country = asCountry(new URL(request.url).searchParams.get('country'))
    ?? asCountry(request.headers.get('x-vercel-ip-country'))
    ?? asCountry(request.headers.get('cf-ipcountry'))
  return { country, lang: countryToLang(country ?? '') }
}

export default function handler(request: Request): Response {
  // Open to other origins so the store apps (VITE_GEO_API_URL) can ask; the answer carries nothing private.
  return Response.json(answer(request), { headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } })
}
