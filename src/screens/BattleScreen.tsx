import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.ts'
import { click, setMusic } from '../audio.ts'
import { coinSound, playEvents } from '../audio/sound.ts'
import { botInput } from '../game/bot.ts'
import { LEVELS, sealFor, springFor } from '../game/levels.ts'
import { isCannon, isChampId, isSoldier } from '../game/arsenal.ts'
import { bumpQuest, chestFor, loadoutOf, tripleGears, type ChestTier } from '../game/meta.ts'
import { createLootState, createState, nearMiss, reward, revive, spawn, step, type Loadout } from '../game/sim.ts'
import { CANNON_MAX, CANNON_MIN, W, type Phase, type State } from '../game/types.ts'
import { createRenderer, type RendererOptions } from '../render/canvas.ts'
import { lootMult, lootPayout, maxSpeed } from '../game/perks.ts'
import { lookOf } from '../game/shop.ts'
import { kindOf, lookWith } from '../game/skins.ts'
import { easeFor, recordLoss, loadSave, patchSave, recordWin, writeSave } from '../storage.ts'
import { runLoop } from '../ui/runLoop.ts'
import { ChampIcon, CloseIcon, GateIcon, MuteIcon, PlayIcon, RetryIcon, ShakeIcon, SoundIcon } from '../ui/Icons.tsx'
import { useReward } from '../ui/useReward.ts'
import { adsAvailable } from '../monetization/hooks.ts'
import { ResultModal } from './ResultModal.tsx'
import { DEMO, winStars, type ResultDemo } from '../game/result.ts'
import type { TabId } from './LobbyScreen.tsx'
import type { Trial } from './actions.ts'

interface Hud { phase: Phase; rage: number; fortPct: number; gears: number; hint: boolean; springs: number; seals: number
  /** Shown on the result panel: gears from the loot time, and how the battle went. */
  bonus: number; survivors: number; time: number; stars: number
  /** Chest dropped by a win; null when all slots were taken. */
  chest: ChestTier | null
  /** A defeat close enough to be revived. */
  close: boolean }

/** A short freeze when a boss falls, in seconds. */
const HIT_STOP = 0.14
const CHAMP_NAME = { scarab: 'scarab', turtle: 'turtle', dragonfly: 'dragonfly' } as const
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Battles use the equipped cards. Test links (?play, ?loot) pick with ?cannon=, ?soldier= and ?champ=. */
function loadout(test: boolean): Loadout {
  if (!test) return loadoutOf(loadSave())
  const q = new URLSearchParams(location.search)
  const cannon = q.get('cannon'), soldier = q.get('soldier'), champ = q.get('champ')
  return {
    cannon: isCannon(cannon) ? cannon : 'chestnut', soldier: isSoldier(soldier) ? soldier : 'wood',
    champ: isChampId(champ) ? champ : 'scarab',
  }
}

const KEYS: Record<string, 'left' | 'right' | 'fire'> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'fire', ArrowUp: 'fire',
}
const clampX = (x: number) => Math.min(CANNON_MAX, Math.max(CANNON_MIN, x))

export function BattleScreen({ level, loot, test, demo, trial, onPlay, onLeave }: {
  level: number; loot: boolean; test: boolean; demo?: ResultDemo; trial?: Trial
  onPlay: (level: number) => void; onLeave: (to?: TabId) => void
}) {
  const { t, sound, toggleSound } = useApp()
  const [shake, setShake] = useState(() => loadSave().shake)
  const options = useRef<RendererOptions | null>(null)
  const [cards] = useState(() => ({ ...loadout(test), ...(trial?.champ && { champ: trial.champ, champLv: trial.lv }) }))
  const [perks] = useState(() => loadSave())
  /** A tried skin goes over the equipped set for this battle only; nothing of it is saved. */
  const [look] = useState(() => (trial?.skin ? lookWith(lookOf(perks), trial.skin) : lookOf(perks)))
  const noAds = perks.noAds
  const [top] = useState(() => maxSpeed(perks, Date.now()))
  const watch = useReward(noAds)
  const [rate, setRate] = useState(() => Math.min(top, perks.battleSpeed))
  const speed = useRef(rate)
  /** Which faster speed the tooltip is pointing at, if any. */
  const [tip, setTip] = useState<2 | 3 | null>(null)
  useEffect(() => {
    if (!tip) return
    const id = setTimeout(() => setTip(null), 2200)
    return () => clearTimeout(id)
  }, [tip])
  const battle = useRef<State | null>(null)
  const revived = useRef(false)
  const [tripled, setTripled] = useState(false)
  const champ = cards.champ ?? 'scarab'
  const area = LEVELS[level - 1].area
  const boss = LEVELS[level - 1].boss?.kind
  const canvas = useRef<HTMLCanvasElement>(null)
  const input = useRef({ x: W / 2, pointer: -1, lastX: 0, keys: new Set<string>(), summon: false, moved: false, tapAt: 0, tapX: 0 })
  const paused = useRef(false)
  const [isPaused, setPaused] = useState(false)
  const [hud, setHud] = useState<Hud>({ phase: loot ? 'loot' : 'play', rage: 0, fortPct: 100, gears: 0, hint: level === 1 && !loot, springs: 0, seals: 0, bonus: 0, survivors: 0, time: 0, stars: 1, chest: null, close: false })
  const over = hud.phase === 'win' || hud.phase === 'lose'

  const pause = useCallback((on: boolean) => {
    paused.current = on
    input.current.pointer = -1
    input.current.keys.clear()
    setPaused(on)
  }, [])

  useEffect(() => {
    const el = canvas.current!
    const s = loot ? createLootState() : createState(level, { ...cards, ease: test ? 0 : easeFor(loadSave(), level) })
    /** A revived battle that falls again is still one defeat. */
    let defeated = false
    // A borrowed giant, or a tried giant skin, is ready to be called from the first second.
    if (trial?.champ || (trial?.skin && kindOf(trial.skin) === 'champ')) s.rage = 1
    battle.current = s
    const auto = test && new URLSearchParams(location.search).get('auto') === '1'
    const opts: RendererOptions = {
      labels: {
        level: t('levelShort', level), fire: t('fireGate'), ice: t('iceGate'), brass: t('brassGate'),
        boss: boss ? t(`boss_${boss}`) : '', loot: t('lootTime'), gears: loadSave().gears, surge: t('waveSurge'),
      },
      shake: loadSave().shake && !calm(),
      onCoin: coinSound,
      skins: look,
      lootMult: lootMult(loadSave()),
    }
    options.current = opts
    const renderer = createRenderer(el, opts)
    let shown = '', endedFor = 0, hold = 0
    let chest: ChestTier | null = test ? chestFor(level) : null
    /** The win's gears with the Badge's extra on Loot Time. */
    const pay = () => lootPayout(reward(s), s.level.gears, opts.lootMult ?? 1)
    // Read before any win is banked: only a first victory over an area brings a new Spring Piece.
    const area = springFor(level)
    const newSpring = demo === 'boss' || (area > 0 && !loadSave().springs.includes(area))
    // Seals count up in order, so this win brings a new one when fewer are held than its number.
    const seal = sealFor(level)
    const newSeal = !!seal && loadSave().actSeals.act2 < seal.n
    /** How the battle stood when it was decided, before the loot time. */
    let tally: { survivors: number; time: number } | null = null
    let summoned = false
    const staged = demo ? DEMO[demo] : null
    if (staged) {
      s.time = staged.time
      summoned = staged.summoned
      for (let i = 0; i < staged.survivors; i++) spawn(s, 'soldier', 60 + (i % 10) * 33, 300 + Math.floor(i / 10) * 28)
      // Rounded down, so the panel reads exactly the staged percentage.
      s.fortHp = Math.floor(s.level.fortHp * staged.fort)
      s.phase = demo === 'lose' ? 'lose' : 'win'
      if (demo === 'full') chest = null
    }
    setMusic(false)
    // Test links expose the live state so the screenshot script can stage a moment.
    if (test) Object.assign(window, { __battle: s })
    const stop = runLoop(el, renderer, (dt) => {
      const i = input.current
      const dir = (i.keys.has('right') ? 1 : 0) - (i.keys.has('left') ? 1 : 0)
      if (dir) i.x = clampX(i.x + dir * 390 * dt)
      if (hold > 0) { hold -= dt; return }
      const wanted = auto ? botInput(s) : { x: i.x, firing: i.pointer >= 0 || i.keys.size > 0, summon: i.summon }
      i.summon = false
      const before = s.phase
      step(s, wanted)
      if (s.events.some((e) => e.type === 'bossDown')) hold = HIT_STOP
      if (s.phase === 'win' && before !== 'win' && !test) chest = recordWin(level, pay())
      if (s.phase === 'lose' && before !== 'lose' && !test && !defeated) { defeated = true; recordLoss(level) }
      if (s.phase === 'play') tally = null
      else tally ??= { survivors: s.units.filter((u) => u.team === 0 && !u.dead).length, time: s.time }
      // 'scarab' is the event for any giant being called.
      if (s.events.some((e) => e.type === 'scarab')) summoned = true
      if (!test && s.events.some((e) => e.type === 'scarab')) writeSave(bumpQuest(loadSave(), ['summon'], Date.now()))
      renderer.handle(s.events)
      playEvents(s.events)
      s.events.length = 0

      // Let the last coins and splinters land before the result panel covers them.
      const ended = s.phase === 'win' || s.phase === 'lose'
      if (ended) endedFor += dt
      const next: Hud = {
        phase: ended && endedFor < 0.7 ? (s.phase === 'win' ? 'loot' : 'play') : s.phase,
        rage: Math.floor(s.rage * 20) / 20,
        fortPct: Math.ceil((s.fortHp / s.level.fortHp) * 100),
        gears: s.phase !== 'win' ? 0 : staged ? staged.gears : pay(),
        bonus: s.phase !== 'win' ? 0 : staged ? staged.bonus : pay() - s.level.gears,
        survivors: ended ? tally?.survivors ?? 0 : 0,
        time: ended ? Math.round(tally?.time ?? 0) : 0,
        stars: s.phase === 'win' ? winStars(tally?.time ?? s.time, summoned) : 0,
        hint: level === 1 && !loot && s.time < 2 && !i.moved,
        // A test battle shows what the win would give without banking it.
        springs: s.phase === 'win' && newSpring ? new Set([...loadSave().springs, area]).size : 0,
        seals: s.phase === 'win' && newSeal ? seal!.n : 0,
        chest: s.phase === 'win' ? chest : null,
        close: s.phase === 'lose' && nearMiss(s),
      }
      // A revived battle has to run its own ending delay again.
      if (!ended) endedFor = 0
      const key = JSON.stringify(next)
      if (key !== shown) { shown = key; setHud(next) }
    }, () => s, { paused: () => paused.current, speed: () => speed.current })
    return () => {
      stop()
      setMusic(true)
    }
    // A battle is remounted (App's key) rather than restarted, so labels stay as they were at the start.
  }, [level, loot, test, demo]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') return pause(!paused.current)
      // While paused, Space belongs to the focused dialog button.
      if (e.code === 'Space' && !paused.current) {
        e.preventDefault()
        if (!e.repeat) input.current.summon = true
      }
      const k = KEYS[e.code]
      if (k && !paused.current) { input.current.keys.add(k); input.current.moved = true }
    }
    const up = (e: KeyboardEvent) => { input.current.keys.delete(KEYS[e.code]) }
    const drop = () => { input.current.pointer = -1; input.current.keys.clear() }
    const hidden = () => { if (document.hidden) pause(true) }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', drop)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', drop)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [pause])

  const press = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('button, .veil')) return
    const i = input.current
    if (i.pointer >= 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    i.pointer = e.pointerId
    i.lastX = e.clientX
    // Double tap calls the giant.
    if (e.timeStamp - i.tapAt < 280 && Math.abs(e.clientX - i.tapX) < 40) i.summon = true
    i.tapAt = e.timeStamp
    i.tapX = e.clientX
  }
  const drag = (e: React.PointerEvent) => {
    const i = input.current
    if (e.pointerId !== i.pointer) return
    const el = canvas.current!
    const scale = Math.min(el.clientWidth / W, el.clientHeight / 780)
    // Relative drag with a little gain: the thumb never has to cover the cannon.
    i.x = clampX(i.x + ((e.clientX - i.lastX) / scale) * 1.25)
    if (Math.abs(e.clientX - i.tapX) > 24) i.moved = true
    i.lastX = e.clientX
  }
  const release = (e: React.PointerEvent) => {
    if (e.pointerId === input.current.pointer) input.current.pointer = -1
  }

  const canReward = noAds || adsAvailable()
  const triple = () => void watch('loot_x3_gears', () => {
    writeSave(tripleGears(loadSave(), hud.gears).meta)
    setTripled(true)
  })
  const comeBack = () => void watch('revive_knockback', () => {
    if (!battle.current || !revive(battle.current)) return
    revived.current = true
    input.current.pointer = -1
    setHud((h) => ({ ...h, phase: 'play', close: false }))
  })
  const toggleShake = () => {
    click()
    patchSave({ shake: !shake })
    setShake(!shake)
    if (options.current) options.current.shake = !shake && !calm()
  }
  /** ×1 → ×2 → ×3 as far as what is open; going past it says how to get the next one. */
  const toggleSpeed = () => {
    const next = (rate < top ? rate + 1 : 1) as 1 | 2 | 3
    if (next === 1 && top < 3) setTip((top + 1) as 2 | 3)
    speed.current = next
    writeSave({ ...loadSave(), battleSpeed: next })
    setRate(next)
  }

  return (
    <div className="screen battle" data-area={area} onPointerDown={press} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} role="img" aria-label={t('levelShort', level)} />
      {!over && (
        <>
          <button className="round-btn pause-btn" aria-label={t('pause')} onClick={() => { click(); pause(true) }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <rect x="4" y="3" width="4" height="14" rx="1.5" /><rect x="12" y="3" width="4" height="14" rx="1.5" />
            </svg>
          </button>
          <button className={`scarab-btn ${hud.rage >= 1 && hud.phase === 'play' ? 'ready' : ''}`}
            aria-disabled={hud.rage < 1} aria-label={`${t(CHAMP_NAME[champ])} ${Math.round(hud.rage * 100)}%`}
            onPointerDown={() => { input.current.summon = true }}>
            <i className="rage-ring" style={{ '--rage': hud.rage } as React.CSSProperties}><ChampIcon champ={champ} /></i>
            <span><b>{t(CHAMP_NAME[champ])}</b><em>{Math.round(hud.rage * 100)}%</em></span>
          </button>
        </>
      )}
      {!over && (
        <button className={`round-btn speed-btn ${rate > 1 ? 'on' : ''}`} aria-pressed={rate > 1} aria-label={`${t('speed')} ×${rate}`} onClick={() => { click(); toggleSpeed() }}>
          ×{rate}
        </button>
      )}
      {!over && tip && <p className="speed-tip" role="status">{t(tip === 2 ? 'speedNeed2' : 'speedNeed3')}</p>}
      {hud.hint && !isPaused && (
        <div className="drag-hint">
          <b>{t('dragHint')}</b>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#fff4df" stroke="#5a3419" strokeWidth="2.5" strokeLinejoin="round"
              d="M18 6c2 0 3.5 1.5 3.5 3.5V22l3-1c2-.5 3.500.500 4 2l3-.500c2 0 3 1 3.500 2.500l2.500 0c2 .200 3 1.500 3 3.500l-1.500 9c-1 4-4 7-8 7H24c-3 0-5-1.500-7-4l-8-11c-1.500-2-.500-4 1-4.500s3 0 4.500 2V9.5c0-2 1.500-3.500 3.500-3.500z" />
          </svg>
        </div>
      )}
      {isPaused && !over && (
        <div className="veil pause-veil">
          <div className="pause-panel" role="dialog" aria-modal="true" aria-label={t('pause')}>
            <h2 className="pause-ribbon"><span>{t('pause')}</span></h2>
            <p className="pause-badge">{t('levelShort', level)} · {t('enemyHpLeft', hud.fortPct)}</p>
            <div className="pause-quick">
              <button className="pause-tool" aria-pressed={sound} onClick={() => { click(); toggleSound() }}>
                <i>{sound ? <SoundIcon /> : <MuteIcon />}</i>
                <span>{t('sound')}</span><b>{t(sound ? 'soundOn' : 'soundOff')}</b>
              </button>
              <button className="pause-tool" aria-pressed={shake} onClick={toggleShake}>
                <i><ShakeIcon /></i>
                <span>{t('shake')}</span><b>{t(shake ? 'soundOn' : 'soundOff')}</b>
              </button>
              <button className="pause-tool close" onClick={() => { click(); pause(false) }}>
                <i><CloseIcon /></i>
                <span>{t('close')}</span><b>ESC</b>
              </button>
            </div>
            <button className="bevel amber" onClick={() => { click(); pause(false) }}><PlayIcon size={26} /><span>{t('resume')}</span></button>
            <div className="pause-pair">
              <button className="bevel sage" onClick={() => { click(); onPlay(level) }}><RetryIcon size={20} /><span>{t('retry')}</span></button>
              <button className="bevel brick" onClick={() => { click(); onLeave() }}><GateIcon size={22} /><span>{t('toLobby')}</span></button>
            </div>
          </div>
        </div>
      )}
      {over && (
        <ResultModal
          won={hud.phase === 'win'} level={level} last={level >= LEVELS.length} fortPct={hud.fortPct}
          gears={hud.gears} bonus={hud.bonus} tripled={tripled} stars={hud.stars} survivors={hud.survivors} time={hud.time}
          cannon={cards.cannon ?? 'chestnut'} chest={hud.chest} springs={hud.springs} seals={hud.seals} noAds={noAds}
          canTriple={canReward && !tripled} canRevive={hud.close && !revived.current && canReward}
          onTriple={triple} onRevive={comeBack} onNext={() => onPlay(level + 1)} onRetry={() => onPlay(level)}
          onUpgrade={() => onLeave('cards')} onLobby={() => onLeave()}
        />
      )}
    </div>
  )
}
