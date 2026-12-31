import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import { App } from './App.tsx'
import { initAudio } from './audio.ts'
import { loadLang } from './i18n/index.ts'
import { deviceHints, resolveLanguage, urlOverride } from './i18n/auto.ts'
import { countryToLang } from './i18n/geo.ts'
import { fetchCountry } from './platform/geo.ts'
import { loadSave } from './storage.ts'
import { initNative } from './platform/native.ts'

initAudio()
initNative()

// Where the player is gets asked at once, alongside the splash.
const saved = loadSave()
const url = urlOverride(location.search)
const detection = resolveLanguage({
  search: location.search, mode: saved.languageMode, savedLang: saved.lang,
  savedCountry: saved.lastDetectedCountry, fetchCountry, ...deviceHints(),
})

// The likely language is on the first paint. A chunk that is slow to arrive must not hold a blank screen.
const lang = url.lang ?? (url.country ? countryToLang(url.country) : saved.lang)
void Promise.race([loadLang(lang), new Promise<boolean>((done) => { setTimeout(done, 400, false) })])
  .then((ok) => createRoot(document.getElementById('root')!).render(<App startLang={ok ? lang : 'en'} detection={detection} />))
