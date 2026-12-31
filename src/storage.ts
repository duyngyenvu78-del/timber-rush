import { isLang, type Lang } from './i18n.ts'

export interface Save { seenIntro: boolean; lang: Lang; sound: boolean }

const KEY = 'timber-rush:v1'

export function loadSave(): Save {
  const def: Save = { seenIntro: false, lang: navigator.language.startsWith('vi') ? 'vi' : 'en', sound: true }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      seenIntro: raw.seenIntro === true,
      lang: isLang(raw.lang) ? raw.lang : def.lang,
      sound: typeof raw.sound === 'boolean' ? raw.sound : def.sound,
    }
  } catch {
    return def
  }
}

export function patchSave(patch: Partial<Save>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadSave(), ...patch }))
  } catch {
    /* private mode: the game still works, it just forgets */
  }
}
