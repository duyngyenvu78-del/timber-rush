/** Shop screenshots: the five sections on three screens, the popups, the skins in a real battle and long languages. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, sleep } from './cdp.mjs'

const BASE = process.env.BASE ?? 'http://localhost:4176/'
const OUT = '/dev/shm/timber-shop-v2'
mkdirSync(OUT, { recursive: true })
const chrome = await launch()
const issues = []
const run = (js) => chrome.evaluate(js)
const open = async (query, wait = 900) => {
  await chrome.send('Page.navigate', { url: BASE + query })
  await sleep(wait)
}
const tap = async (selector, wait = 500) => {
  const found = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.disabled) return false; e.click(); return true })()`)
  if (!found) issues.push(`cannot tap ${selector}`)
  await sleep(wait)
}
const expect = async (name, expression) => { if (!(await run(expression))) issues.push(`FAILED: ${name}`) }
const shot = async (name) => {
  await run('document.fonts.ready.then(() => true)')
  const bad = await run(`(() => {
    const frame = document.getElementById('root').getBoundingClientRect()
    return [...document.querySelectorAll('#root :is(button,h2,h3,h4,p,span,b,strong,small,em,td,th)')].filter((e) => {
      const r = e.getBoundingClientRect()
      if (!r.width || e.closest('.demo') || e.matches('.rays, .chest-stage *')) return false
      const box = e.parentElement.closest('.item, .modal, .flips li, nav button, .subtabs')?.getBoundingClientRect()
      return (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) || r.left < frame.left - 1 || r.right > frame.right + 1
        || (box && (r.right > box.right + 1 || r.left < box.left - 1))
    }).map((e) => (e.className || e.tagName) + ' “' + e.textContent.trim().slice(0, 30) + '”').slice(0, 5)
  })()`)
  if (bad.length) issues.push(`${name} overflow: ${bad.join(' | ')}`)
  const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
}
const viewport = (width, height) =>
  chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: width > 700 ? 1 : 2, mobile: width < 700 })
const seed = async (extra = {}) => {
  await open('privacy.html', 300)
  await run(`localStorage.clear(); localStorage.setItem('timber-rush:v1', JSON.stringify(${JSON.stringify({
    seenIntro: true, lang: 'vi', languageMode: 'manual', sound: false, demo: false, level: 6, gears: 2400, amber: 900,
    springs: [1], springsSeen: 1, passPoints: 75, chestPityRoyal: 7, cards: { ember: { level: 2 }, pine: { level: 1, shards: 5 } }, ...extra,
  })}))`)
}
const SECTIONS = ['deals', 'chests', 'market', 'currency', 'skins']

try {
  for (const [w, h] of [[390, 844], [375, 667], [1280, 720]]) {
    await viewport(w, h)
    await seed()
    for (const s of SECTIONS) {
      await open(`?shopTab=${s}`)
      await expect(`${s} opens`, `document.querySelector('.shop').dataset.section === '${s}' && !!document.querySelector('nav button.alert')`)
      await shot(`${w}-${s}`)
    }
  }

  await viewport(390, 844)
  await seed({ amber: 3000 })
  const before = await run(`localStorage.getItem('timber-rush:v1')`)
  await open('?shopTab=chests')
  await tap('[data-chest="royal"] .open-10')
  await shot('confirm-royal10')
  await tap('.confirm .confirm-ok', 500)
  await shot('chest-shake')
  await sleep(2600)
  await shot('chest-cards')
  await tap('.chest-open > .cta', 420)
  await shot('juice')
  await open('?shopTab=deals')
  await tap('[data-sku="first_purchase"] .buy')
  await shot('confirm-iap')
  await tap('.confirm .confirm-no')
  await tap('.pass-open')
  await shot('pass-20')
  await run(`document.querySelector('.pass-sheet').scrollTop = 9999`)
  await sleep(300)
  await shot('pass-bottom')
  await expect('a test link leaves the save alone', `localStorage.getItem('timber-rush:v1') === ${JSON.stringify(before)}`)

  // The equipped skins are the ones in the real battle canvas.
  for (const [cannon, unit, name] of [['oak_default', 'leaf_default', 'oak'], ['cannon_red', 'hat_autumn', 'red'], ['cannon_gold', 'hat_bronze', 'gold'], ['cannon_snow', 'leaf_default', 'snow']]) {
    await seed({ ownedSkins: [cannon, unit], equippedCannonSkin: cannon, equippedUnitSkin: unit })
    await open('?play=1&auto=1', 3200)
    await shot(`battle-${name}`)
  }

  await viewport(375, 667)
  for (const [query, tag] of [['lang=en', 'en'], ['country=DE', 'de'], ['country=JP', 'jp']]) {
    await seed({ languageMode: 'auto' })
    for (const s of SECTIONS) {
      await open(`?${query}&shopTab=${s}`)
      await shot(`${tag}-${s}`)
    }
    await open(`?${query}&shopTab=chests`)
    await tap('[data-chest="royal"] .open-1')
    await shot(`${tag}-confirm`)
    await tap('.confirm .confirm-no')
    await tap('.odds-open')
    await shot(`${tag}-odds`)
    await open(`?${query}&shopTab=deals`)
    await tap('.pass-open')
    await shot(`${tag}-pass`)
  }
} finally {
  await chrome.close()
}
console.log([...chrome.problems, ...issues].join('\n') || 'OK: no console errors, no 404, no overflow, flow checks passed')
process.exitCode = chrome.problems.length || issues.length ? 1 : 0
