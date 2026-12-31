import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppContext, type App as AppValue } from './app-context.ts'
import { isLang, LANGS, translate, type Lang } from './i18n.ts'
import { loadSave, patchSave } from './storage.ts'
import { click, setSound } from './audio.ts'
import { SplashScreen } from './screens/SplashScreen.tsx'
import { EntryGate } from './screens/EntryGate.tsx'
import { IntroCutscene } from './screens/IntroCutscene.tsx'
import { LobbyScreen } from './screens/LobbyScreen.tsx'

const query = new URLSearchParams(location.search)
/** ?intro=1 previews the cutscene and must not touch the save's seenIntro flag. */
const previewIntro = query.get('intro') === '1'

type Screen = 'splash' | 'gate' | 'intro' | 'lobby'
const start: Screen = previewIntro ? 'intro' : 'gate'

export function App() {
  const [initial] = useState(loadSave)
  const [lang, setLang] = useState<Lang>(() => {
    const q = query.get('lang')
    return isLang(q) ? q : initial.lang
  })
  const [sound, setSoundState] = useState(initial.sound)
  const [screen, setScreen] = useState<Screen>(query.get('skipSplash') === '1' ? start : 'splash')
  const [afterIntro, setAfterIntro] = useState<'gate' | 'lobby'>('lobby')

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = translate(lang, 'appTitle')
  }, [lang])
  useEffect(() => setSound(sound), [sound])

  const value = useMemo<AppValue>(() => ({
    lang,
    sound,
    t: (key, n) => translate(lang, key, n),
    toggleLang: () => {
      const next = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]
      patchSave({ lang: next })
      setLang(next)
    },
    toggleSound: () => {
      patchSave({ sound: !sound })
      setSoundState(!sound)
    },
  }), [lang, sound])

  const playIntro = useCallback((then: 'gate' | 'lobby') => {
    setAfterIntro(then)
    setScreen('intro')
  }, [])
  const splashDone = useCallback(() => setScreen(start), [])
  const introDone = useCallback(() => {
    if (!previewIntro) patchSave({ seenIntro: true })
    setScreen(afterIntro)
  }, [afterIntro])

  return (
    <AppContext.Provider value={value}>
      {screen === 'splash' && <SplashScreen onDone={splashDone} />}
      {screen === 'gate' && (
        <EntryGate
          onEnter={() => {
            click()
            if (loadSave().seenIntro) setScreen('lobby')
            else playIntro('lobby')
          }}
          onIntro={() => { click(); playIntro('gate') }}
        />
      )}
      {screen === 'intro' && <IntroCutscene onDone={introDone} />}
      {screen === 'lobby' && <LobbyScreen onReplayIntro={() => playIntro('lobby')} />}
    </AppContext.Provider>
  )
}
