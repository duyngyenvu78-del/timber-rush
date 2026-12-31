import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppContext, type App as AppValue } from './app-context.ts'
import { loadLang, storyFor, translate, type Lang } from './i18n.ts'
import { loadSave, patchSave, writeSave } from './storage.ts'
import { getLevel } from './game/levels.ts'
import { click, setSound } from './audio.ts'
import { BattleScreen } from './screens/BattleScreen.tsx'
import { SplashScreen } from './screens/SplashScreen.tsx'
import { EntryGate } from './screens/EntryGate.tsx'
import { IntroCutscene } from './screens/IntroCutscene.tsx'
import { LobbyScreen } from './screens/LobbyScreen.tsx'
import { SandboxStore } from './ui/SandboxStore.tsx'
import type { Trial } from './screens/actions.ts'

const query = new URLSearchParams(location.search)
/** ?intro=1 previews the cutscene and must not touch the save's seenIntro flag. */
const previewIntro = query.get('intro') === '1'

/** ?play=1..25 and ?loot=1 jump straight into a battle and never write to the save. */
const testLevel = Number(query.get('play')) || 0
const testLoot = query.get('loot') === '1'
/** ?splash=1 holds the splash on screen until tapped and leaves the save untouched at start-up. */
const previewSplash = query.get('splash') === '1'

type Screen = 'splash' | 'gate' | 'intro' | 'lobby' | 'battle'
const start: Screen = previewIntro ? 'intro' : 'gate'
interface Battle { level: number; loot: boolean; test: boolean; run: number; trial?: Trial }
const testBattle: Battle | null = testLevel || testLoot
  ? { level: getLevel(testLevel || 1).id, loot: testLoot, test: true, run: 0 }
  : null

export function App({ startLang }: { startLang: Lang }) {
  // Written straight back so a first visit starts the idle timer and the starter chest.
  const [initial] = useState(() => {
    const save = loadSave()
    if (!previewSplash) writeSave(save)
    return save
  })
  const [lang, setLang] = useState<Lang>(startLang)
  const [sound, setSoundState] = useState(initial.sound)
  const [screen, setScreen] = useState<Screen>(
    testBattle ? 'battle' : query.get('skipSplash') === '1' && !previewSplash ? start : 'splash',
  )
  const [battle, setBattle] = useState<Battle>(testBattle ?? { level: 1, loot: false, test: false, run: 0 })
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
    story: storyFor(lang),
    setLang: async (next) => {
      if (!(await loadLang(next))) return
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

  const fight = useCallback((level: number, trial?: Trial) => {
    setBattle((b) => ({ level, loot: false, test: b.test, run: b.run + 1, trial }))
    setScreen('battle')
  }, [])
  const leaveBattle = useCallback(() => setScreen('lobby'), [])

  return (
    <AppContext.Provider value={value}>
      <SandboxStore />
      {screen === 'splash' && <SplashScreen onDone={splashDone} hold={previewSplash} />}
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
      {screen === 'lobby' && <LobbyScreen onReplayIntro={() => playIntro('lobby')} onFight={fight} />}
      {screen === 'battle' && <BattleScreen key={battle.run} {...battle} onPlay={fight} onLeave={leaveBattle} />}
    </AppContext.Provider>
  )
}
