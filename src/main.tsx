import { createRoot } from 'react-dom/client'
import './fonts.css'
import './index.css'
import { App } from './App.tsx'
import { initAudio } from './audio.ts'
import { isLang, loadLang } from './i18n.ts'
import { loadSave } from './storage.ts'
import { initNative } from './platform/native.ts'

initAudio()
initNative()

// The chosen language is fetched before the first paint, so there is no flash of another one.
const asked = new URLSearchParams(location.search).get('lang')
const lang = isLang(asked) ? asked : loadSave().lang
void loadLang(lang).then((ok) => createRoot(document.getElementById('root')!).render(<App startLang={ok ? lang : 'en'} />))
