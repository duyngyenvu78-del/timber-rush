/** Prompt 4 screenshots: chests, cards, workshop, journal, market and popups on two phones, with real clicks. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4176/'
const OUT = '/dev/shm/timber-p4'
mkdirSync(OUT, { recursive: true })
const chrome = await launch()
const issues = []
const run = (js) => chrome.evaluate(js)
const open = async (query, wait = 600) => {
  await chrome.send('Page.navigate', { url: BASE + query })
  await sleep(wait)
}
const tap = async (selector, wait = 500) => {
  const found = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.disabled) return false; e.click(); return true })()`)
  if (!found) issues.push(`cannot tap ${selector}`)
  await sleep(wait)
}
const expect = async (name, expression) => { if (!(await run(expression))) issues.push(`FAILED: ${name}`) }
const saved = (path) => `JSON.parse(localStorage.getItem('timber-rush:v1')).${path}`
const shot = async (name) => {
  // Anything wider than its box, or outside the frame without a scroller to reach it, is an overflow.
  const bad = await run(`[...document.querySelectorAll('#root button, #root h3, #root .chip, #root nav span, #root .area-sign, #root .slot, #root .slot small, #root .bar em, #root .part strong, #root .afk b, #root .afk small, #root .days li, #root .modal')]
    .filter((e) => {
      const r = e.getBoundingClientRect(), f = document.getElementById('root').getBoundingClientRect()
      const scroller = e.closest('.page, .modal')
      const box = e.closest('.slot, .days li, .part, .card, .item')?.getBoundingClientRect()
      return (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) || r.left < f.left - 1 || r.right > f.right + 1
        || (box && (r.right > box.right + 1 || r.left < box.left - 1 || (e.closest('.slot') && r.bottom > box.bottom + 1)))
        || (!scroller && r.bottom > f.bottom + 1)
    }).map((e) => e.className + ':' + e.textContent.slice(0, 30))`)
  if (bad.length) issues.push(`${name} overflow: ${bad.join(' | ')}`)
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
}
const viewport = (width, height) =>
  chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
const seed = async (save, lang = 'vi') => {
  await open('?skipSplash=1', 300)
  await run(`localStorage.setItem('timber-rush:v1', JSON.stringify(${JSON.stringify({ seenIntro: true, lang, languageMode: 'manual', sound: false, ...save })}))`)
  await open('?skipSplash=1')
  await tap('.gate .cta', 700)
}
const nav = (n) => tap(`nav button:nth-child(${n})`)

try {
  for (const [w, h, lang] of [[390, 844, 'vi'], [375, 667, 'vi'], [375, 667, 'en']]) {
    await viewport(w, h)
    const at = `-${w}-${lang}`
    // A fresh player: one wooden chest is ready.
    await seed({}, lang)
    await shot(`01-arena-new${at}`)
    await tap('.slot.ready .go')
    await shot(`02-chest-loot${at}`)
    await tap('.veil .cta')

    await seed({
      level: 12, gears: 4000, amber: 20, springs: [1, 2], springsSeen: 2,
      afkLastClaimAt: Date.now() - 20 * 3600_000,
      chestSlots: [{ tier: 'wood', readyAt: 0 }, { tier: 'bronze', readyAt: Date.now() + 1800_000 }, { tier: 'royal', readyAt: null }],
    }, lang)
    await shot(`03-arena-chests${at}`)
    await tap('.daily-btn')
    await shot(`04-daily-day1${at}`)
    await tap('.claim-day')
    await tap('.veil:last-of-type .cta')
    await shot(`05-daily-claimed${at}`)
    await tap('.veil .modal header button')
    // Make the next day Day 2, which gives the Twin Cannon.
    await run(`(() => { const s = ${saved('valueOf()')}; s.loginClaimedOn = ''; localStorage.setItem('timber-rush:v1', JSON.stringify(s)) })()`)
    await open('?skipSplash=1')
    await tap('.gate .cta', 700)
    await tap('.daily-btn')
    await tap('.claim-day')
    await shot(`06-day2-twin${at}`)
    await tap('.veil:last-of-type .cta')
    await tap('.veil .modal header button')

    await nav(2)
    await tap('[data-card="twin"] .equip')
    await expect('twin equipped', `${saved('equipped.cannon')} === 'twin'`)
    await shot(`07-cards-twin${at}`)
    await run(`document.querySelector('.page').scrollTop = 9999`)
    await shot(`08-cards-bottom${at}`)

    await nav(4)
    await shot(`09-workshop${at}`)
    await tap('[data-part="saw"]')
    await tap('[data-part="mill"]')
    await tap('[data-part="mill"]')
    await tap('[data-part="box"]')
    await tap('[data-part="box"]')
    await tap('[data-part="box"]')
    await expect('workshop levels saved', `JSON.stringify(${saved('workshopLevels[2]')}) === '[1,2,0,3]'`)
    await shot(`10-workshop-upgraded${at}`)
    await tap('.harvest')
    await shot(`11-afk-popup${at}`)
    await tap('.veil .cta')
    await expect('harvest empties the timer', `document.querySelector('.harvest').disabled`)

    await nav(3)
    await tap('.quest-btn')
    await shot(`12-quests${at}`)
    await tap('.quests .mini:enabled')
    await tap('.veil .modal header button')

    await nav(5)
    await shot(`13-book${at}`)
    await run(`document.querySelector('.page').scrollTop = 380`)
    await sleep(300)
    await shot(`14-book-foes${at}`)

    await nav(1)
    await shot(`15-shop${at}`)
  }

  // The equipped cannon is the one that fights, and a real win drops a chest.
  await viewport(390, 844)
  await seed({ level: 5, cards: { twin: { level: 3 }, pine: { level: 2 } }, equipped: { cannon: 'twin', soldier: 'pine' }, chestSlots: [null, null, null] })
  await tap('.arena > .cta', 2500)
  await shot('16-battle-twin-pine')
  await open('?play=3&soldier=bronze&auto=1&lang=vi', 4000)
  await shot('17-battle-bronze')
} finally {
  await chrome.close()
}
console.log([...chrome.problems, ...issues].join('\n') || 'OK: no console errors, no 404, no overflow, flow checks passed')
process.exitCode = chrome.problems.length || issues.length ? 1 : 0
