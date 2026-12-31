import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect, type Plugin } from 'vite'

const hasKeyart = existsSync(fileURLToPath(new URL('./public/art/keyart-cover.png', import.meta.url)))

/** Crawlers need an absolute og:image; set SITE_URL=https://… when building for a real host. */
const absoluteOg = (): Plugin => ({
  name: 'absolute-og',
  transformIndexHtml(html) {
    const site = process.env.SITE_URL?.replace(/\/$/, '')
    return site ? html.replaceAll('content="./icons/og-', `content="${site}/icons/og-`) : html
  },
})

/** Local stand-in for api/geo.ts: always HTTP 200. GEO_COUNTRY=US tries another price currency. */
const geoMock = (): Plugin => {
  const answer: Connect.NextHandleFunction = (_req, res) => {
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ country: process.env.GEO_COUNTRY ?? null }))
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
