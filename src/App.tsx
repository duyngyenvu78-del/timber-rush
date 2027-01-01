import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, type App as AppValue } from './app-context.ts'
import { loadLang, storyFor, translate, type Lang } from './i18n/index.ts'
import { RECHECK_MS, deviceHints, resolveLanguage, urlOverride, type LangMode, type Resolved } from './i18n/auto.ts'
import { fetchCountry, geoFailure } from './platform/geo.ts'
import { loadSave, patchSave, writeSave } from './storage.ts'
import { actOf, getLevel } from './game/levels.ts'
import { ActIntro } from './screens/ActIntro.tsx'
import { click, setSound } from './audio.ts'
import { BattleScreen } from './screens/BattleScreen.tsx'
import { DEMO_LEVEL, type ResultDemo } from './game/result.ts'
import { SplashScreen } from './screens/SplashScreen.tsx'
import { EntryGate } from './screens/EntryGate.tsx'
import { IntroCutscene } from './screens/IntroCutscene.tsx'
import { LobbyScreen, type TabId } from './screens/LobbyScreen.tsx'
import { SandboxStore } from './ui/SandboxStore.tsx'
import type { Trial } from './screens/actions.ts'

const query = new URLSearchParams(location.search)
/** ?intro=1 previews the cutscene and must not touch the save's seenIntro flag. */
const previewIntro = query.get('intro') === '1'

/** ?play=1..50 and ?loot=1 jump straight into a battle and never write to the save. */
const testLevel = Number(query.get('play')) || 0
const testLoot = query.get('loot') === '1'
/** ?winDemo=1|boss|full and ?loseDemo=1 show a result panel over a staged battle, never writing to the save. */
const demo: ResultDemo | null = query.get('loseDemo') === '1' ? 'lose'
  : ({ '1': 'win', boss: 'boss', full: 'full' } as const)[query.get('winDemo') as '1' | 'boss' | 'full'] ?? null
/** ?splash=1 holds the splash on screen until tapped and leaves the save untouched at start-up. */
const previewSplash = query.get('splash') === '1'
/** ?entry=1 always shows the title poster (dev/QA); storage.ts keeps such a visit out of the save. */
const previewEntry = query.get('entry') === '1'

/** ?shopTab= (or ?shop=) goes straight to the shop; storage.ts keeps such a visit out of the save. */
const shopLink = query.has('shopTab') || query.has('shop')

type Screen = 'splash' | 'gate' | 'intro' | 'lobby' | 'battle'
/** The title poster greets a first-time player only; afterwards the game opens on the lobby. */
const startScreen = (): Screen => (previewIntro ? 'intro' : previewEntry || !loadSave().seenIntro ? 'gate' : 'lobby')
interface Battle { level: number; loot: boolean; test: boolean; run: number; trial?: Trial; demo?: ResultDemo }
const testBattle: Battle | null = demo
  ? { level: DEMO_LEVEL[demo], loot: false, test: true, run: 0, demo }
  : testLevel || testLoot
    ? { level: getLevel(testLevel || 1).id, loot: testLoot, test: true, run: 0 }
    : null

/** Act 2's cutscene is owed once the save has moved past Act 1. */
const owesAct2 = () => {
  const save = loadSave()
  return actOf(save.level) >= 2 && !save.seenActIntros.includes(2)
}

/** Choosing "automatic" means it: ?lang= stops applying, while ?country= still stands in for the location. */
const autoQuery = new URLSearchParams(location.search)
autoQuery.delete('lang')

const askLocation = () => {
  const save = loadSave()
  return resolveLanguage({
    search: autoQuery.toString(), mode: 'auto', savedLang: save.lang,
    savedCountry: save.lastDetectedCountry, fetchCountry, ...deviceHints(),
  })
}

export function App({ startLang, detection }: { startLang: Lang; detection: Promise<Resolved> }) {
  // Written straight back so a first visit starts the idle timer and the starter chest.
  const [initial] = useState(() => {
    const save = loadSave()
    if (!previewSplash) writeSave(save)
    return save
  })
  const [lang, setLang] = useState<Lang>(startLang)
  const [sound, setSoundState] = useState(initial.sound)
  const [screen, setScreen] = useState<Screen>(
    testBattle ? 'battle' : shopLink || query.has('chestDemo') || query.has('mapDemo') || query.has('vipDemo') || query.has('skinDemo') || query.has('wardrobe') ? 'lobby' : query.get('skipSplash') === '1' && !previewSplash ? startScreen() : 'splash',
  )
  const [battle, setBattle] = useState<Battle>(testBattle ?? { level: 1, loot: false, test: false, run: 0 })
  const [tab, setTab] = useState<TabId>(shopLink ? 'shop' : 'arena')
  /** The intro replayed from Settings, laid over the screen that asked for it. */
  const [replay, setReplay] = useState(false)

  const [languageMode, setMode] = useState<LangMode>(initial.languageMode)
  const [country, setCountry] = useState(initial.lastDetectedCountry)
  const [byZone, setByZone] = useState(false)
  /** Bumped by every new choice, so a late answer can never overwrite a newer one. */
  const turn = useRef(0)
  const checkedAt = useRef(Date.now())

  const apply = useCallback(async (found: Resolved, mine: number) => {
    if (!(await loadLang(found.lang)) || mine !== turn.current) return
    setLang(found.lang)
    setCountry(found.country)
    setByZone(found.source === 'zone')
    if (previewSplash) return
    if (found.source === 'geo') patchSave({ lang: found.lang, lastDetectedCountry: found.country })
    else if (found.source === 'offline' || found.source === 'zone') patchSave({ lang: found.lang })
  }, [])
  // The splash waits for this.
  const [detected] = useState(() => detection.then((found) => apply(found, 0)))

  /** Mid-game a missing answer keeps the current language rather than falling back. */
  const refreshLocation = useCallback(async () => {
    const mine = ++turn.current
    checkedAt.current = Date.now()
    const found = await askLocation()
    if (found.source === 'offline' || found.source === 'zone') return { ok: false, detail: geoFailure() ?? 'timeout' }
    await apply(found, mine)
    return { ok: true, detail: found.country ?? '' }
  }, [apply])

  useEffect(() => {
    if (languageMode !== 'auto') return
    const back = () => {
      if (document.visibilityState !== 'visible' || urlOverride(location.search).lang) return
      if (Date.now() - checkedAt.current >= RECHECK_MS) void refreshLocation()
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [languageMode, refreshLocation])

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
    languageMode,
    country,
    byZone,
    setLang: async (next) => {
      const mine = ++turn.current
      if (!(await loadLang(next)) || mine !== turn.current) return
      patchSave({ lang: next, languageMode: 'manual' })
      setMode('manual')
      setLang(next)
    },
    setAutoLang: async () => {
      const mine = ++turn.current
      checkedAt.current = Date.now()
      patchSave({ languageMode: 'auto' })
      setMode('auto')
      await apply(await askLocation(), mine)
    },
    refreshLocation,
    toggleSound: () => {
      patchSave({ sound: !sound })
      setSoundState(!sound)
    },
  }), [lang, sound, languageMode, country, byZone, apply, refreshLocation])

  const playReplay = useCallback(() => setReplay(true), [])
  const endReplay = useCallback(() => setReplay(false), [])
  const splashDone = useCallback(() => setScreen(startScreen()), [])
  const introDone = useCallback(() => {
    if (!previewIntro) patchSave({ seenIntro: true })
    setScreen('lobby')
  }, [])

  /** Redraws once the cutscene has been marked as seen. */
  const [, setSeen] = useState(0)
  /** The level asked for while the act cutscene was still owed; it starts once that is over. */
  const [waiting, setWaiting] = useState<{ level: number; trial?: Trial } | null>(null)
  const startFight = useCallback((level: number, trial?: Trial) => {
    setTab('arena')
    setBattle((b) => ({ level, loot: false, test: b.test, run: b.run + 1, trial }))
    setScreen('battle')
  }, [])
  // The cutscene belongs to the lobby, so no battle runs underneath it.
  const fight = useCallback((level: number, trial?: Trial) => {
    if (!testBattle && actOf(level) >= 2 && owesAct2()) {
      setWaiting({ level, trial })
      setScreen('lobby')
    } else startFight(level, trial)
  }, [startFight])
  const endAct = useCallback(() => {
    patchSave({ seenActIntros: [...loadSave().seenActIntros, 2] })
    setWaiting(null)
    if (waiting) startFight(waiting.level, waiting.trial)
    else setSeen((n) => n + 1)
  }, [waiting, startFight])
  const leaveBattle = useCallback((to?: TabId) => {
    if (to) setTab(to)
    setScreen('lobby')
  }, [])

  return (
    <AppContext.Provider value={value}>
      <SandboxStore />
      {screen === 'splash' && <SplashScreen onDone={splashDone} hold={previewSplash} ready={detected} />}
      {screen === 'gate' && (
        <EntryGate
          onEnter={() => {
            click()
            setScreen(loadSave().seenIntro ? 'lobby' : 'intro')
          }}
          onReplayIntro={playReplay}
        />
      )}
      {screen === 'intro' && <IntroCutscene onDone={introDone} />}
      {screen === 'lobby' && <LobbyScreen tab={tab} onTab={setTab} onReplayIntro={playReplay} onFight={fight} />}
      {screen === 'battle' && <BattleScreen key={battle.run} {...battle} onPlay={fight} onLeave={leaveBattle} />}
      {screen === 'lobby' && owesAct2() && <ActIntro onDone={endAct} />}
      {replay && <IntroCutscene onDone={endReplay} />}
    </AppContext.Provider>
  )
}
