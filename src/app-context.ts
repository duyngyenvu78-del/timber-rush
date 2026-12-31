import { createContext, useContext } from 'react'
import type { Key, Lang } from './i18n.ts'

export interface App {
  lang: Lang
  sound: boolean
  t: (key: Key, n?: number | string) => string
  toggleLang: () => void
  toggleSound: () => void
}
export const AppContext = createContext<App>(null!)
export const useApp = () => useContext(AppContext)
