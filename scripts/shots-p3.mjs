/** Prompt 3 screenshots: five biomes, giants, bosses, cannons and the Music Box, plus console/404 checks. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4176/'
const OUT = '/dev/shm/timber-p3'
mkdirSync(OUT, { recursive: true })
const chrome = await launch()
const issues = []
const open = async (query, wait = 600) => {
  await chrome.send('Page.navigate', { url: BASE + query })
  await sleep(wait)
}
const shot = async (name) => {
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
}
const run = (js) => chrome.evaluate(js)
const until = async (expression, timeout = 45000) => {
  for (let t = 0; t < timeout; t += 60) {
    if (await run(expression)) return
    await sleep(60)
  }
  issues.push(`timeout: ${expression}`)
}
const viewport = (width, height) =>
  chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
/** Open a battle on autopilot, wait for a moment, photograph it. */
const battle = async (name, query, when, before) => {
  await open(`?${query}&auto=1&lang=vi`)
  if (before) await run(before)
  await until(when)
  await shot(name)
}

try {
  await viewport(390, 844)
  for (const level of [1, 6, 11, 16, 21]) await battle(`area-${level}`, `play=${level}`, `window.__battle.time > 8.5`)
  await battle('boss-05', 'play=5', `window.__battle.time > 6`)
  await battle('boss-10-kami', 'play=10', `window.__battle.warnings.some((w) => w.type === 'kami' && w.t < 0.8)`)
  await battle('boss-15-dragonfly', 'play=15&champ=dragonfly',
    `(() => { const s = window.__battle, w = s.walls.find((w) => w.type === 'spike'); return w.hp > 0 && s.units.some((u) =>
      u.kind === 'dragonfly' && Math.abs(u.y - w.y) < 14) })()`, `setTimeout(() => { window.__battle.rage = 1 }, 1200)`)
  await battle('boss-20', 'play=20', `window.__battle.time > 9.5`)
  await battle('boss-25-web', 'play=25', `window.__battle.web && window.__battle.web.t < 3.5`,
    `setTimeout(() => { window.__battle.boss.webT = 0 }, 4000)`)
  await battle('champ-turtle', 'play=7&champ=turtle',
    `window.__battle.units.some((u) => u.kind === 'turtle' && u.y < 520)`, `setTimeout(() => { window.__battle.rage = 1 }, 4000)`)
  await battle('cannon-twin', 'play=1&cannon=twin', `window.__battle.time > 4`)
  await battle('cannon-ember', 'play=12&cannon=ember', `window.__battle.time > 7`)

  // ?cannon= through the real menus, then the lobby after winning areas.
  await open('?skipSplash=1', 300)
  await run(`localStorage.setItem('timber-rush:v1', JSON.stringify({ seenIntro: true, lang: 'vi', level: 11, springs: [1, 2], springsSeen: 1 }))`)
  await open('?skipSplash=1&cannon=twin')
  await run(`document.querySelector('.gate .cta').click()`)
  await sleep(700)
  await shot('lobby-spring-flash')
  await sleep(2500)
  await shot('lobby-spring-fitted')
  await run(`document.querySelector('nav button:nth-child(5)').click()`)
  await sleep(300)
  await run(`document.querySelector('.page').scrollTop = 9999`)
  await shot('book')
  await run(`document.querySelector('nav button:nth-child(3)').click()`)
  await sleep(300)
  await run(`document.querySelector('.arena > .cta').click()`)
  await sleep(500)
  if ((await run(`document.querySelector('.battle')?.dataset.area`)) !== '3') issues.push('lobby did not open area 3')

  // A boss win shows its Spring Piece.
  await open('?play=10&auto=1&lang=vi', 300)
  await run(`window.__battle.boss = null; window.__battle.fortHp = 1`)
  await until(`!!document.querySelector('.spring-won')`, 20000)
  await sleep(400)
  await shot('win-spring')

  await viewport(375, 667)
  await battle('small-25', 'play=25', `window.__battle.time > 8`)
} finally {
  await chrome.close()
}
console.log([...chrome.problems, ...issues].join('\n') || 'OK: no console errors, no 404, flow checks passed')
process.exitCode = chrome.problems.length || issues.length ? 1 : 0
