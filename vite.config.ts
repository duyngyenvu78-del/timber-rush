import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect, type Plugin } from 'vite'
import { asCountry, countryToLang } from './src/i18n/geo.ts'

const hasKeyart = existsSync(fileURLToPath(new URL('./public/art/keyart-cover.png', import.meta.url)))

/** Crawlers need an absolute og:image; set SITE_URL=https://… when building for a real host. */
const absoluteOg = (): Plugin => ({
  name: 'absolute-og',
  transformIndexHtml(html) {
    const site = process.env.SITE_URL?.replace(/\/$/, '')
    return site ? html.replaceAll('content="./icons/og-', `content="${site}/icons/og-`) : html
  },
})

/**
 * Local stand-in for api/geo.ts: always HTTP 200, Vietnam unless told otherwise. The test country comes from
 * ?country= on the request or on the page that made it; GEO_COUNTRY=US changes the default.
 */
const geoMock = (): Plugin => {
  const answer: Connect.NextHandleFunction = (req, res) => {
    const asked = (url?: string) => asCountry(new URL(url || '/', 'http://local').searchParams.get('country'))
    const country = asked(req.originalUrl) ?? asked(req.headers.referer) ?? asCountry(process.env.GEO_COUNTRY) ?? 'VN'
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify({ country, lang: countryToLang(country) }))
  }
  return {
    name: 'geo-mock',
    configureServer: (server) => { server.middlewares.use('/api/geo', answer) },
    configurePreviewServer: (server) => { server.middlewares.use('/api/geo', answer) },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), absoluteOg(), geoMock()],
  define: {
    __HAS_KEYART__: JSON.stringify(hasKeyart),
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.1.0'),
  },
})
