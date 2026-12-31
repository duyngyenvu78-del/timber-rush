import { isLang, type Lang } from './i18n.ts'
import { LEVELS } from './game/levels.ts'

export interface Save {
  seenIntro: boolean
  lang: Lang
  sound: boolean
  /** Next level to play, 1..5. */
  level: number
  gears: number
  /** Live battle behind the entry gate. */
  demo: boolean
}

const KEY = 'timber-rush:v1'

export function loadSave(): Save {
  const def: Save = { seenIntro: false, lang: navigator.language.startsWith('vi') ? 'vi' : 'en', sound: true, level: 1, gears: 0, demo: true }
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      seenIntro: raw.seenIntro === true,
      lang: isLang(raw.lang) ? raw.lang : def.lang,
      sound: typeof raw.sound === 'boolean' ? raw.sound : def.sound,
      level: Number.isInteger(raw.level) ? Math.min(Math.max(raw.level, 1), LEVELS.length) : def.level,
      gears: Number.isInteger(raw.gears) && raw.gears >= 0 ? raw.gears : def.gears,
      demo: typeof raw.demo === 'boolean' ? raw.demo : def.demo,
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

/** Bank a victory: gears are added and the next level opens. */
export function recordWin(level: number, gears: number) {
  const save = loadSave()
  patchSave({ gears: save.gears + gears, level: Math.max(save.level, Math.min(level + 1, LEVELS.length)) })
}
