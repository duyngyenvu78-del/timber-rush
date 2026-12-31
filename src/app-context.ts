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
  /** The player's own pick. Fetches the language first; resolves once it is on screen (or could not be). */
  setLang: (lang: Lang) => Promise<void>
  /** Back to following the location. */
  setAutoLang: () => Promise<void>
  /** Asks again now. False: no answer, nothing changed. */
  refreshLocation: () => Promise<boolean>
  toggleSound: () => void
}
export const AppContext = createContext<App>(null!)
export const useApp = () => useContext(AppContext)
