/** Battle screenshots in headless Chrome, plus console/404 checks and a frame-time stress test. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4176/'
const OUT = '/dev/shm/timber-p2'
mkdirSync(OUT, { recursive: true })
const chrome = await launch()
const issues = []

const viewport = (width, height) =>
  chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
const open = async (query, wait = 900) => {
  await chrome.send('Page.navigate', { url: BASE + query })
  await sleep(wait)
}
const shot = async (name) => {
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
}
const until = async (expression, timeout = 60000) => {
  for (let t = 0; t < timeout; t += 150) {
    if (await chrome.evaluate(expression)) return true
    await sleep(150)
  }
  issues.push(`timeout: ${expression}`)
  return false
}
const touch = (type, x, y) =>
  chrome.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
const saved = () => chrome.evaluate(`localStorage.getItem('timber-rush:v1')`)

try {
  await viewport(390, 844)
  await open('?skipSplash=1&lang=vi', 300)
  await chrome.evaluate('localStorage.clear()')
  await open('?skipSplash=1&lang=vi', 3500)
  await shot('00-gate-demo')

  // Real flow with real touches: lobby → battle, drag the cannon, pause.
  await chrome.evaluate(`localStorage.setItem('timber-rush:v1', JSON.stringify({ seenIntro: true, lang: 'vi', sound: true }))`)
  await open('?skipSplash=1', 600)
  await chrome.evaluate(`document.querySelector('.gate .cta').click()`)
  await sleep(500)
  await chrome.evaluate(`document.querySelector('.arena > .cta').click()`)
  await sleep(600)
  await shot('01-level1-hint')
  await touch('touchStart', 190, 600)
  for (let i = 0; i <= 10; i++) { await touch('touchMove', 190 - i * 3, 600); await sleep(30) }
  await sleep(3000)
  await shot('02-level1-x2')
  await touch('touchEnd')
  await chrome.evaluate(`document.querySelector('.pause-btn').click()`)
  await sleep(300)
  await shot('03-pause')

  for (const [w, h] of [[390, 844], [375, 667]]) {
    await viewport(w, h)
    const at = `-${w}`
    await open('?play=1&auto=1&lang=vi', 300)
    await until(`window.__battle.units.length > 120`)
    await shot(`04-level1${at}`)
    await open('?play=2&auto=1&lang=vi', 300)
    await until(`window.__battle.time > 8`)
    await shot(`05-level2${at}`)
    await open('?play=3&auto=1&lang=vi', 300)
    await until(`window.__battle.time > 9`)
    await shot(`06-level3${at}`)
    await open('?play=4&auto=1&lang=vi', 300)
    await until(`window.__battle.units.some((u) => u.fire && u.y < 340)`)
    await shot(`07-level4-fire${at}`)
    await open('?play=5&auto=1&lang=vi', 300)
    await until(`window.__battle.time > 7.5`)
    await chrome.evaluate(`window.__battle.rage = 1`)
    await until(`window.__battle.units.some((u) => u.kind === 'scarab' && u.y < 540)`, 10000)
    await shot(`08-level5-boss-scarab${at}`)
    await open('?loot=1&lang=vi', 1700)
    await shot(`09-loot${at}`)
    await until(`window.__battle.phase === 'win'`, 15000)
    await sleep(1100)
    await shot(`10-win${at}`)
  }

  await open('?play=3&lang=vi', 300)
  await until(`window.__battle.phase === 'lose'`)
  await sleep(1100)
  await shot('11-lose')

  const before = await saved()
  await open('?loot=1', 300)
  await until(`window.__battle.phase === 'win'`, 15000)
  if (before !== (await saved())) issues.push('test link changed the save')

  // Stress: a full field on a 4× slower CPU.
  await viewport(390, 844)
  await open('?play=5&auto=1&lang=vi', 300)
  for (const rate of [1, 4]) {
  await chrome.send('Emulation.setCPUThrottlingRate', { rate })
  await until(`window.__battle.units.length > 200`)
  const perf = await chrome.evaluate(`new Promise((done) => {
    const gaps = []; let last = performance.now()
    const f = (now) => {
      gaps.push(now - last); last = now
      // Keep the field full while measuring.
      const s = window.__battle; s.fortHp = s.level.fortHp
      if (gaps.length < 180) return requestAnimationFrame(f)
      gaps.sort((a, b) => a - b)
      done({ median: gaps[90], p95: gaps[171], units: s.units.length })
    }
    requestAnimationFrame(f)
  })`)
  console.log(`stress (CPU ×${rate}): ${perf.units} units, frame median ${perf.median.toFixed(1)}ms, p95 ${perf.p95.toFixed(1)}ms`)
  }
  await chrome.send('Emulation.setCPUThrottlingRate', { rate: 1 })
} finally {
  await chrome.close()
}
console.log([...chrome.problems, ...issues].join('\n') || 'OK: no console errors, no 404, flow checks passed')
process.exitCode = chrome.problems.length || issues.length ? 1 : 0
