/**
 * Release gate (`npm run qa:release`): typecheck, tests, a clean build, locale parity, store hygiene and a
 * headless-Chrome walk through the game. Screenshots are deleted afterwards unless KEEP_SHOTS=1.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, sleep } from './cdp.mjs'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const PORT = 4186
const BASE = `http://localhost:${PORT}/`
const OUT = '/dev/shm/timber-qa'
const results = []
const check = (name, problems) => {
  results.push({ name, problems })
  console.log(`${problems.length ? 'FAIL' : 'PASS'}  ${name}${problems.length ? '\n      ' + problems.join('\n      ') : ''}`)
}
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))
const command = (name, cmd, args) => {
  const { status } = spawnSync(cmd, args, { stdio: 'inherit' })
  check(name, status === 0 ? [] : [`exit code ${status}`])
  return status === 0
}

/* ---------- 1. types, tests, clean build ---------- */

command('tsc --noEmit', 'npx', ['tsc', '--noEmit'])
command('npm test', 'npm', ['test'])
rmSync('dist', { recursive: true, force: true })
const built = command('npm run build', 'npm', ['run', 'build'])

/* ---------- 2. twelve languages ---------- */

const { LANGS, LANG_NAMES, loadLang, storyFor, translate } = await import('../src/i18n/index.ts')
const WANT = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt']
const locales = {}
{
  const bad = []
  if (LANGS.join() !== WANT.join()) bad.push(`LANGS = ${LANGS}`)
  if (LANGS.includes('ru') || existsSync('src/i18n/locales/ru.ts')) bad.push('ru must not exist')
  const lazy = readdirSync('src/i18n/locales').map((f) => f.replace('.ts', '')).sort()
  if (lazy.join() !== WANT.slice(2).sort().join()) bad.push(`src/i18n/locales = ${lazy}`)
  for (const lang of LANGS) {
    if (!(await loadLang(lang))) { bad.push(`${lang} does not load`); continue }
    locales[lang] = lang === 'vi' || lang === 'en' ? null : (await import(`../src/i18n/locales/${lang}.ts`)).default
  }
  const keys = [...readFileSync('src/i18n/index.ts', 'utf8').split('const vi = {')[1].split('export type Dict')[0].matchAll(/(?:^\s*|,\s*)([A-Za-z_][\w-]*):\s*'/gm)].map((m) => m[1])
  const slots = (s) => (s.match(/\{n\}/g) ?? []).length
  const shape = (v) => (typeof v === 'string' ? (v.trim() ? 's' : 'EMPTY') : Array.isArray(v) ? v.map(shape) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'id' ? x : shape(x)])))
  const storyShape = JSON.stringify(shape(storyFor('vi')))
  for (const lang of LANGS) {
    const own = locales[lang]?.dict
    if (own && Object.keys(own).sort().join() !== [...keys].sort().join()) bad.push(`${lang}: keys differ from vi`)
    for (const k of keys) {
      const s = translate(lang, k)
      if (!s?.trim()) bad.push(`${lang}.${k} is empty`)
      else if (slots(s) !== slots(translate('vi', k))) bad.push(`${lang}.${k}: {n} differs`)
      if (/\p{Script=Cyrillic}/u.test(s)) bad.push(`${lang}.${k}: Cyrillic`)
    }
    if (JSON.stringify(shape(storyFor(lang))) !== storyShape) bad.push(`${lang}: story shape differs`)
  }
  check(`locale parity: ${LANGS.length} languages × ${keys.length} keys, no ru`, bad)
}

/* ---------- 3. store hygiene ---------- */

{
  const bad = []
  // What players can read: every translated string, the story and the static pages.
  const readable = [
    ...Object.entries(locales).flatMap(([lang, l]) => (l ? [[lang, [...Object.values(l.dict), JSON.stringify(Object.values(l.story))].join('\n')]] : [])),
    ...['src/i18n/index.ts', 'src/data/story.ts'].map((f) => [f, [...readFileSync(f, 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]).filter((s) => /\s/.test(s)).join('\n')]),
    ...['index.html', 'public/privacy.html', 'public/manifest.webmanifest'].map((f) => [f, readFileSync(f, 'utf8')]),
  ]
  for (const [name, text] of readable) {
    const hit = text.match(/sắp ra mắt|coming soon|\bbeta\b|\bdemo\b/i)
    if (hit) bad.push(`${name}: "${hit[0]}"`)
  }
  // Phrases that must not appear anywhere in what ships.
  for (const f of [...files('src'), ...files('public'), ...files('api'), ...(built ? files('dist') : [])]) {
    if (/\.(png|woff2)$/.test(f)) continue
    const hit = readFileSync(f, 'utf8').match(/sắp ra mắt|coming soon|geolocation/i)
    if (hit) bad.push(`${f}: "${hit[0]}"`)
  }
  check('banned words (Sắp ra mắt, Coming soon, Beta, Demo, geolocation)', bad)
}
{
  const bad = []
  for (const [file, size] of [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon-180', 180], ['icon-maskable-512', 512]]) {
    const png = existsSync(`dist/icons/${file}.png`) && readFileSync(`dist/icons/${file}.png`)
    if (!png || png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size) bad.push(`dist/icons/${file}.png must be ${size}×${size}`)
  }
  for (const f of ['dist/privacy.html', 'dist/manifest.webmanifest', 'api/geo.ts', 'BUILD_STORE.md']) if (!existsSync(f)) bad.push(`missing ${f}`)
  if (existsSync('dist/manifest.webmanifest')) {
    for (const icon of JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8')).icons) if (!existsSync(`dist/${icon.src}`)) bad.push(`manifest icon ${icon.src}`)
  }
  const cap = (await import('../capacitor.config.ts')).default
  if (cap.appId !== 'com.zenith.timberrush' || cap.appName !== 'Timber Rush: Cannon Wars' || cap.webDir !== 'dist') bad.push('capacitor.config.ts')
  const ignored = readFileSync('.gitignore', 'utf8').split('\n')
  for (const rule of ['*.jks', '*.keystore', 'key.properties', 'ios/App/Pods/', '.env*', '.vercel/', 'dist/', 'node_modules/']) if (!ignored.includes(rule)) bad.push(`.gitignore lacks ${rule}`)
  check('icons, privacy, manifest, Capacitor config, .gitignore', bad)
}
let distBytes = 0
{
  const bad = []
  const dist = built ? files('dist') : []
  distBytes = dist.reduce((n, f) => n + statSync(f).size, 0)
  for (const lang of WANT.slice(2)) if (!dist.some((f) => new RegExp(`assets/${lang}-[\\w-]+\\.js$`).test(f))) bad.push(`no lazy chunk for ${lang}`)
  for (const f of dist) if (/\.(map|ts|log)$|cyrillic/i.test(f)) bad.push(`unexpected ${f}`)
  check('dist/ is clean, 10 lazy locale chunks', bad)
}

/* ---------- 4. smoke test in Chrome ---------- */

const server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: ['ignore', 'ignore', 'inherit'] })
let chrome
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
try {
  for (let i = 0; i < 50 && !(await fetch(BASE).then((r) => r.ok, () => false)); i++) await sleep(100)
  const geo = await fetch(BASE + 'api/geo')
  check('/api/geo mock answers 200', geo.status === 200 && 'country' in (await geo.json()) ? [] : [`status ${geo.status}`])
  chrome = await launch()
  await smoke(chrome)
} finally {
  await chrome?.close()
  server.kill()
  if (process.env.KEEP_SHOTS !== '1') rmSync(OUT, { recursive: true, force: true })
}

async function smoke(chrome) {
  let issues = []
  let at = ''
  const run = (js) => chrome.evaluate(js)
  const open = async (query, wait = 500) => {
    await chrome.send('Page.navigate', { url: BASE + query })
    await sleep(wait)
  }
  const tap = async (selector, wait = 350) => {
    const found = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.disabled) return false; e.click(); return true })()`)
    if (!found) issues.push(`${at}: cannot tap ${selector}`)
    await sleep(wait)
  }
  const expect = async (name, expression) => { if (!(await run(expression))) issues.push(`${at}: ${name}`) }
  const saved = (path) => `JSON.parse(localStorage.getItem('timber-rush:v1')).${path}`
  const closeModal = () => tap('#root > .veil:last-of-type .modal header button')

  /** Cut or escaping text, characters the fonts cannot draw, then a screenshot. */
  const shot = async (name) => {
    await run('document.fonts.ready.then(() => true)')
    const bad = await run(`(() => {
      const frame = document.getElementById('root').getBoundingClientRect()
      const cut = [...document.querySelectorAll('#root :is(button,h1,h2,h3,h4,p,span,b,em,strong,small,li,a,.chip,.area-sign,.slot,.modal,.cell)')]
        .filter((e) => {
          const r = e.getBoundingClientRect()
          // The result panel's sunburst is meant to spill past the frame.
          if (!r.width || e.closest('.demo') || e.matches('.res-burst')) return false
          const box = e.parentElement.closest('.slot, .days li, .part, .card, .item, .row, .cell, .afk, nav button, .modal')?.getBoundingClientRect()
          // Ribbon tails, oak sprigs and the ×3 badge hang outside their boxes on purpose.
          const hangs = e.matches('.res-ribbon, .res-stars, .bevel.honey')
          return (!hangs && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) || r.left < frame.left - 1 || r.right > frame.right + 1
            || (box && (r.right > box.right + 1 || r.left < box.left - 1))
            || (!e.closest('.page, .modal') && r.bottom > frame.bottom + 1)
        }).map((e) => 'cut: ' + (e.className || e.tagName) + ' “' + e.textContent.trim().slice(0, 40) + '”')
      // A glyph that draws exactly like an unassigned character is a tofu box.
      const c = document.createElement('canvas'); c.width = c.height = 32
      const x = c.getContext('2d', { willReadFrequently: true })
      const family = getComputedStyle(document.getElementById('root')).fontFamily
      const draw = (ch) => { x.clearRect(0, 0, 32, 32); x.font = '22px ' + family; x.fillText(ch, 2, 24); return c.toDataURL() }
      x.canvas.lang = document.documentElement.lang
      const box = draw('\\u{10FFFD}')
      const chars = new Set(document.getElementById('root').innerText.replace(/\\s/g, ''))
      const tofu = [...chars].filter((ch) => draw(ch) === box)
      return [...new Set(cut)].slice(0, 6).concat(tofu.length ? ['tofu: ' + tofu.join(' ')] : [])
    })()`)
    for (const b of bad) issues.push(`${at} ${name}: ${b}`)
    const { data } = await chrome.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`${OUT}/${at}-${name}.png`, Buffer.from(data, 'base64'))
  }

  const viewport = (width, height) =>
    chrome.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: width > 700 ? 1 : 2, mobile: width < 700 })
  const seed = async (lang, extra = {}) => {
    await open('?skipSplash=1', 300)
    await run(`localStorage.clear(); localStorage.setItem('timber-rush:v1', JSON.stringify(${JSON.stringify({
      seenIntro: true, lang, languageMode: 'manual', sound: false, level: 12, gears: 4000, amber: 20, springs: [1, 2], springsSeen: 2, passPoints: 200, ...extra,
    })}))`)
    // Chest timers are relative to the page's clock.
    await run(`(() => { const s = ${saved('valueOf()')}, now = Date.now()
      s.afkLastClaimAt = now - 20 * 3600000
      s.chestSlots = [{ tier: 'wood', readyAt: 0 }, { tier: 'bronze', readyAt: now + 1800000 }, { tier: 'royal', readyAt: now + 10800000 }]
      localStorage.setItem('timber-rush:v1', JSON.stringify(s)) })()`)
    await open('?skipSplash=1', 700)
  }
  const nav = (n) => tap(`nav button:nth-child(${n})`)
  const framed = () => expect('9:16 frame centred on the table', `(() => { const r = document.getElementById('root').getBoundingClientRect()
    return Math.abs(r.width / r.height - 9 / 16) < 0.01 && Math.abs(r.left - (innerWidth - r.right)) < 2 && r.left > 20 })()`)

  async function walk(lang) {
    await seed(lang)
    await expect('language applied', `document.documentElement.lang === '${lang}'`)
    await expect('returning player lands in the lobby', `!!document.querySelector('.lobby') && !document.querySelector('.back-btn')`)
    await open('?entry=1&skipSplash=1', 700)
    await shot('01-gate')
    await tap('.gate-top .lang-badge')
    await tap('.lang-more')
    await expect('automatic + 12 languages offered', `document.querySelectorAll('.langs button').length === 13`)
    await shot('02-languages')
    await closeModal()
    await tap('.gate .cta', 700)
    await open('?skipSplash=1', 700)
    if (await run('innerWidth >= 700')) await framed()
    await shot('03-arena')
    await tap('.trial-btn')
    await shot('04-trial')
    await closeModal()

    // A rewarded ad for real: overlay, 1.5 s, then the reward.
    await tap('.slot.bronze')
    await tap('.chest-info .speedup', 200)
    await shot('05-ad')
    await sleep(1600)
    await expect('−2h makes the bronze chest ready', `!!document.querySelector('.slot.bronze.ready')`)
    await closeModal()

    await nav(1)
    await shot('06-shop')
    await run(`document.querySelector('.page').scrollTop = 9999`)
    await shot('07-shop-bottom')
    await run(`document.querySelector('.page').scrollTop = 0`)
    await tap('[data-sku="first_purchase"] .buy')
    await shot('08-pay-sheet')
    await expect('test-build note on the sheet', `!!document.querySelector('.confirm .sandbox-note')`)
    await tap('.confirm .confirm-no')
    await expect('cancel buys nothing', `!${saved('starterBought')}`)
    await tap('[data-sku="first_purchase"] .buy')
    await tap('.confirm .confirm-ok')
    await shot('09-starter-loot')
    await tap('.veil .cta')
    await expect('starter pack granted and hidden', `${saved('starterBought')} && !document.querySelector('[data-sku="first_purchase"]')`)
    await tap('[data-sku="timber_pass"] .buy')
    await tap('.confirm .confirm-ok')
    await tap('.veil .cta')
    await tap('[data-sku="timber_pass"] .pass-open')
    await shot('10-pass')
    await tap('[data-tier="royal-20"]')
    await shot('11-skin')
    await tap('#root > .veil:last-of-type .cta')
    await expect('golden cannon claimed', `${saved('equippedCannonSkin')} === 'cannon_gold'`)
    await tap('.claim-all')
    await tap('#root > .veil:last-of-type .cta')
    await expect('Claim All empties the pass', `document.querySelectorAll('.cell.ready').length === 0`)
    await closeModal()
    await tap('[data-sku="no_ads_vip"] .buy')
    await tap('.confirm .confirm-ok')
    await tap('.veil .cta')
    await expect('No Ads owned', `${saved('noAds')}`)
    await tap('.vip-claim')
    await tap('.veil .cta')
    await expect('VIP amber claimed', `!!${saved('vipDailyAmberClaimDate')}`)

    await tap('[data-sub="currency"]')
    await shot('12a-currency')
    await tap('[data-sku="amber_200"] .buy')
    await tap('.confirm .confirm-ok')
    await tap('.veil .cta')
    await expect('first ×2 used on that tier only', `${saved('purchasedGemTiers')}.join() === 'amber_200'`)

    await tap('[data-sub="chests"]')
    await shot('12b-chests')
    await tap('[data-chest="wood"] .free-chest')
    await shot('12c-free-chest')
    await tap('.confirm .confirm-ok', 2400)
    await shot('12d-chest-open')
    await tap('.chest-open > .cta')
    await expect('free chest used', `${saved('dailyFreeChestUsed')} === 1`)
    await tap('[data-chest="royal"] .open-1')
    await shot('12e-royal-sheet')
    await tap('.confirm .confirm-ok', 200)
    await tap('.skip-open')
    await tap('.chest-open > .cta')
    await expect('royal chest counted', `${saved('shopChestsOpened')} === 2`)

    await tap('[data-sub="market"]')
    await shot('12f-market')
    await tap('[data-offer="0"] .mini')
    await tap('.veil .cta')
    await tap('.reroll-free')
    await expect('one reroll used', `${saved('dailyShopRerollsUsed')} === 1`)

    await tap('[data-sub="skins"]')
    await tap('[data-filter="cannon"]')
    await tap('[data-skin="cannon_red"] .buy-skin')
    await expect('red lacquer bought and worn', `${saved('equippedCannonSkin')} === 'cannon_red'`)
    await shot('12g-skins')
    await tap('.odds-open')
    await shot('12h-odds')
    await closeModal()

    // Losing the flag and restoring it must work.
    await run(`(() => { const s = ${saved('valueOf()')}; s.noAds = false; localStorage.setItem('timber-rush:v1', JSON.stringify(s)) })()`)
    await tap('.shop .restore')
    await expect('Restore Purchases returns No Ads', `${saved('noAds')}`)
    await shot('12-restored')

    await nav(2)
    await shot('13-cards')
    await nav(4)
    await tap('.afk .quick')
    await expect('No Ads: instant reward, no overlay', `!document.querySelector('.sandbox') && ${saved('afkQuick.used')} === 1`)
    await tap('.veil .cta')
    await shot('14-workshop')
    await nav(5)
    await shot('15-journal')
    await nav(3)
    await tap('.topbar .settings-btn')
    await shot('16-settings')
    await closeModal()

    await tap('.trial-btn')
    await tap('[data-trial="dragonfly"]', 1200)
    await expect('trial giant ready from the start', `!!document.querySelector('.scarab-btn.ready')`)
    await tap('.speed-btn')
    await shot('17-trial-battle')

    await open('?loot=1', 8000)
    await shot('18-win')
    await tap('.bonus.x3')
    await expect('×3 offered once', `!document.querySelector('.bonus.x3')`)
    await shot('19-tripled')

    await open('?play=3', 1200)
    await run(`(() => { __battle.fortHp = __battle.level.fortHp * 0.2; __battle.phase = 'lose' })()`)
    await sleep(1300)
    await shot('20-near-miss')
    await tap('.bonus.revive')
    await expect('revived', `__battle.phase === 'play' && !document.querySelector('.veil')`)
    await shot('21-revived')
  }

  const flow = async (name, fn) => {
    issues = []
    chrome.problems.length = 0
    try {
      await fn()
    } catch (e) {
      issues.push(`${at}: ${e.message}`)
    }
    check(name, [...issues, ...chrome.problems].slice(0, 12))
  }

  for (const [w, h] of [[375, 667], [390, 844], [430, 932], [768, 1024], [1280, 720]]) {
    await flow(`smoke ${w}×${h} vi`, async () => {
      at = `${w}x${h}-vi`
      await viewport(w, h)
      await walk('vi')
    })
  }
  for (const lang of ['de', 'ja', 'th']) {
    await flow(`stress 375×667 ${lang} (${LANG_NAMES[lang]})`, async () => {
      at = `375x667-${lang}`
      await viewport(375, 667)
      await walk(lang)
    })
  }
  await flow('every other language at 375×667: gate, arena, shop, settings', async () => {
    await viewport(375, 667)
    for (const lang of ['en', 'ko', 'zh-CN', 'zh-TW', 'id', 'fr', 'es', 'pt']) {
      at = `375x667-${lang}`
      await seed(lang)
      await open('?entry=1&skipSplash=1', 700)
      await shot('01-gate')
      await open('?skipSplash=1', 700)
      await shot('03-arena')
      await nav(1)
      await shot('06-shop')
      await nav(3)
      await tap('.topbar .settings-btn')
      await shot('16-settings')
    }
  })
  await flow('privacy.html follows ?lang=', async () => {
    at = 'privacy'
    await viewport(375, 667)
    for (const lang of ['vi', 'en']) {
      await open(`privacy.html?lang=${lang}`)
      await expect(`shows ${lang}`, `[...document.querySelectorAll('article')].filter((a) => !a.hidden).map((a) => a.dataset.lang).join() === '${lang}'`)
    }
  })
}

/* ---------- report ---------- */

// Chrome processes left behind by this or an earlier screenshot run use a timber-chrome- profile.
const orphans = readdirSync('/proc').filter((pid) => {
  if (!/^\d+$/.test(pid)) return false
  try { return readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('--user-data-dir=/dev/shm/timber-chrome-') } catch { return false }
})
check('no headless Chrome left running', orphans.length ? [`pids ${orphans.join(' ')}`] : [])

const failed = results.filter((r) => r.problems.length)
console.log('\n' + '—'.repeat(64))
for (const r of results) console.log(`${r.problems.length ? 'FAIL' : 'PASS'}  ${r.name}`)
console.log('—'.repeat(64))
console.log(`dist/: ${(distBytes / 1024 / 1024).toFixed(2)} MB${process.env.KEEP_SHOTS === '1' ? ` · screenshots in ${OUT}` : ''}`)
console.log(failed.length ? `${failed.length} check(s) FAILED` : 'ALL PASS')
process.exitCode = failed.length ? 1 : 0
