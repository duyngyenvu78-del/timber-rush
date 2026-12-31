/** Walks the opening flow in headless Chrome and reports console errors, 404s and overflowing UI. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4176/'
const OUT = process.env.OUT ?? '/dev/shm/timber-p1'
mkdirSync(OUT, { recursive: true })
const chrome = await launch()
const issues = []

const viewport = (width, height) =>
  chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: width > 900 ? 1 : 2, mobile: width < 900 })
const open = async (query = '', wait = 900) => {
  await chrome.send('Page.navigate', { url: BASE + query })
  await sleep(wait)
}
const tap = async (selector, wait = 700) => {
  await chrome.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
  await sleep(wait)
}
const shot = async (name) => {
  const bad = await chrome.evaluate(`[...document.querySelectorAll('#root button, #root h1, #root .chip, #root .features li, #root nav span, #root .area-sign')]
    .filter((e) => {
      const r = e.getBoundingClientRect(), f = document.getElementById('root').getBoundingClientRect()
      const inScroll = e.closest('.page')
      return e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 || r.left < f.left - 1 || r.right > f.right + 1 || (!inScroll && r.bottom > f.bottom + 1)
    }).map((e) => e.className + ':' + e.textContent.slice(0, 30))`)
  if (bad.length) issues.push(`${name} overflow: ${bad.join(' | ')}`)
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
}
const expect = async (name, expression) => {
  if (!(await chrome.evaluate(expression))) issues.push(`FAILED: ${name}`)
}
const seen = `JSON.parse(localStorage.getItem('timber-rush:v1') ?? '{}').seenIntro === true`
const reset = async () => { await open('', 300); await chrome.evaluate('localStorage.clear()') }

try {
  await viewport(390, 844)
  await reset()
  await open('?lang=vi', 600)
  await shot('01-splash')
  await sleep(1400)
  await shot('02-gate')
  await tap('.gate .cta')
  await shot('03-intro-1')
  await tap('.intro')
  await shot('04-intro-2')
  await tap('.intro')
  await shot('05-intro-3')
  await tap('.intro')
  await shot('06-lobby')
  await expect('intro sets seenIntro', seen)
  await tap('.arena > .cta')
  await shot('07-battle')
  await tap('.pause-btn')
  await tap('.veil .bevel.brick')
  await tap('.topbar .settings-btn')
  await shot('08-settings')
  await tap('.veil .round-btn')
  for (const [i, name] of [[1, 'shop'], [2, 'cards'], [4, 'workshop'], [5, 'book']]) {
    await tap(`nav button:nth-child(${i})`)
    await shot(`09-tab-${name}`)
  }
  await chrome.evaluate(`document.querySelector('.page').scrollTop = 420`)
  await sleep(300)
  await shot('10-book-scrolled')
  await open('?lang=vi', 2600)
  await expect('second visit goes straight to lobby', `!!document.querySelector('.lobby') && !document.querySelector('.gate')`)
  await tap('.topbar .settings-btn')
  await expect('no way back to the title', `!document.querySelector('.to-title') && !document.querySelector('.back-btn')`)
  await tap('.replay-intro')
  await expect('replay lies over the lobby', `!!document.querySelector('.intro') && !!document.querySelector('.lobby')`)
  await tap('.skip')
  await expect('replay returns to the lobby', `!document.querySelector('.intro') && !!document.querySelector('.lobby') && !document.querySelector('.gate')`)
  await open('?entry=1&skipSplash=1&lang=vi')
  await expect('?entry=1 shows the title', `!!document.querySelector('.gate')`)

  await reset()
  await open('?intro=1&skipSplash=1&lang=vi')
  await expect('?intro=1 plays the intro', `!!document.querySelector('.intro')`)
  await tap('.skip')
  await expect('?intro=1 leaves seenIntro unset', `!(${seen})`)

  await viewport(375, 667)
  await open('?skipSplash=1&lang=vi')
  await shot('11-gate-375')
  await tap('.gate .cta')
  await shot('12-intro-375')
  await tap('.skip')
  await shot('13-lobby-375')
  await tap('.topbar .settings-btn')
  await shot('13b-settings-375')
  await reset()
  await open('?entry=1&skipSplash=1&lang=vi')
  const before = await chrome.evaluate(`localStorage.getItem('timber-rush:v1')`)
  await tap('.gate .cta')
  await tap('.skip')
  await expect('?entry=1 leaves the save alone', `localStorage.getItem('timber-rush:v1') === ${JSON.stringify(before)}`)
  for (const q of ['lang=en', 'country=DE']) {
    await reset()
    await open(`?skipSplash=1&${q}`, 1500)
    await shot(`13c-gate-${q.slice(-2)}`)
    await tap('.gate .cta')
    await tap('.skip')
    await shot(`13d-lobby-${q.slice(-2)}`)
  }

  await viewport(390, 844)
  await reset()
  await open('?skipSplash=1&lang=en')
  await shot('14-gate-en')
  await tap('.gate .cta')
  await shot('15-intro-en')
  await tap('.skip')
  await shot('16-lobby-en')
  await tap('nav button:nth-child(5)')
  await shot('17-book-en')

  await viewport(1280, 720)
  await reset()
  await open('?skipSplash=1&lang=vi')
  await shot('18-gate-desktop')
  await tap('.gate .cta')
  await shot('19-lobby-desktop')
} finally {
  await chrome.close()
}
console.log([...chrome.problems, ...issues].join('\n') || 'OK: no console errors, no 404, no overflow, flow checks passed')
process.exitCode = chrome.problems.length || issues.length ? 1 : 0
