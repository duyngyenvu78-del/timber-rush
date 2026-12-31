import { createContext, useContext } from 'react'
import type { Key, Lang } from './i18n/index.ts'
import type { LangMode } from './i18n/auto.ts'
import type { Story } from './data/story.ts'

export interface App {
  lang: Lang
  sound: boolean
  t: (key: Key, n?: number | string) => string
  story: Story
  languageMode: LangMode
  /** Where the current language came from; null when it was not worked out from a location. */
  country: string | null
  /** `country` is only a guess from the device's time zone. */
  byZone: boolean
  /** The player's own pick. Fetches the language first; resolves once it is on screen (or could not be). */
  setLang: (lang: Lang) => Promise<void>
  /** Back to following the location. */
  setAutoLang: () => Promise<void>
  /** Asks again now. `detail` is the country code, or why there was none (then nothing changed). */
  refreshLocation: () => Promise<{ ok: boolean; detail: string }>
  toggleSound: () => void
}
export const AppContext = createContext<App>(null!)
export const useApp = () => useContext(AppContext)
