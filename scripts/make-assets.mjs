import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { launch, sleep } from './cdp.mjs'

const root = new URL('..', import.meta.url).pathname
const out = `${root}public/icons`
mkdirSync(out, { recursive: true })
const server = await createServer({ root, logLevel: 'warn', server: { port: 5199 } })
await server.listen()
const chrome = await launch()
try {
  await chrome.send('Page.navigate', { url: `${server.resolvedUrls.local[0]}scripts/assets.html` })
  for (let i = 0; i < 100 && !(await chrome.evaluate('typeof window.render === "function"')); i++) await sleep(100)
  const files = await chrome.evaluate(`window.render(${existsSync(`${root}public/art/keyart-cover.png`)})`)
  for (const [name, url] of Object.entries(files)) {
    writeFileSync(`${out}/${name}`, Buffer.from(url.split(',')[1], 'base64'))
    console.log('public/icons/' + name)
  }
  if (chrome.problems.length) console.log(chrome.problems.join('\n'))
} finally {
  await chrome.close()
  await server.close()
}
// Vite can keep handles open after close(); the work is done, so leave.
process.exit(0)
