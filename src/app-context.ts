import { createContext, useContext } from 'react'
import type { Key, Lang } from './i18n.ts'
import type { Story } from './data/story.ts'

export interface App {
  lang: Lang
  sound: boolean
  t: (key: Key, n?: number | string) => string
  story: Story
  /** Fetches the language first; resolves once it is on screen (or could not be). */
  setLang: (lang: Lang) => Promise<void>
  toggleSound: () => void
}
export const AppContext = createContext<App>(null!)
export const useApp = () => useContext(AppContext)
