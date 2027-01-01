/** The chapter map: a walnut board, a felt progress tray and one wooden card per area. Picking a level starts it. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../app-context.ts'
import { click } from '../audio.ts'
import { ACT_SEALS, SPRING_PIECES } from '../data/story.ts'
import { CHAPTERS_PER_ACT, acts, chapters, type Chapter, type Stage } from '../game/chapters.ts'
import { LEVELS } from '../game/levels.ts'
import type { ActSeals } from '../storage.ts'
import { CloseIcon, CrownBossArt, MusicBoxArt, MusicShardArt, PadlockArt, ScrollCheckArt, WindSealArt } from './Icons.tsx'

/**
 * One faint emblem per biome: bench saw, flowerpot, running water, anvil, moon over the attic; then leaf, book,
 * koi, mushroom and windmill.
 */
const MOTIFS: ReactNode[] = [
  <><path d="M8 40l34-24 6 9-34 24z" /><path d="M14 49l4-7 3 3 4-7 3 3 4-7 3 3 4-7 3 3 4-7" /><circle cx="50" cy="17" r="8" /></>,
  <><path d="M18 34h28l-5 22H23z" /><path d="M14 27h36v8H14zM32 27V12" /><path d="M32 18c-12 2-14-8-14-10 9-1 14 3 14 10zm0-3c10 2 14-6 14-9-8-1-14 2-14 9z" /></>,
  <><path d="M32 5c9 12 13 17 13 23a13 13 0 0 1-26 0c0-6 4-11 13-23z" /><path d="M4 46q7-6 14 0t14 0 14 0 14 0M4 55q7-6 14 0t14 0 14 0 14 0" /></>,
  <><path d="M8 24h36c0 8-8 11-12 11v8l8 9H18l8-9v-8C17 35 9 32 8 24z" /><path d="M36 6l14 8-4 7-14-8zM40 19l-9 5" /></>,
  <><path d="M42 6a17 17 0 1 0 16 24A14 14 0 0 1 42 6z" /><path d="M4 56l18-17 12 11 10-8 16 14z" /><path d="M14 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" /></>,
  <><path d="M10 54C10 24 28 10 56 10c0 30-18 44-46 44z" /><path d="M8 58l30-30M22 44h14M28 38V26" /></>,
  <><path d="M32 16c-8-7-18-7-26-4v38c8-3 18-3 26 4 8-7 18-7 26-4V12c-8-3-18-3-26 4zM32 16v38" /></>,
  <><path d="M8 32c10-18 30-18 40 0-10 18-30 18-40 0zM48 32l12-12v24z" /><circle cx="19" cy="28" r="3" /></>,
  <><path d="M8 32C8 4 56 4 56 32z" /><path d="M25 32v18a7 7 0 0 0 14 0V32" /><circle cx="22" cy="22" r="4" /><circle cx="42" cy="20" r="5" /></>,
  <><path d="M22 58l4-30h12l4 30z" /><path d="M32 24L10 6M32 24L54 6M32 24L12 44M32 24l20 20" /><circle cx="32" cy="24" r="4" /></>,
]

export function ChapterMapModal({ level, springs, actSeals, onPlay, onClose }: {
  level: number; springs: number[]; actSeals: ActSeals; onPlay: (level: number) => void; onClose: () => void
}) {
  const { t, story } = useApp()
  const all = chapters(LEVELS, { level, springs, actSeals })
  const groups = acts(all)
  const here = all.find((c) => c.state !== 'done') ?? all[all.length - 1]
  const [act, setAct] = useState(() => groups.findIndex((g) => g.includes(here)))
  const [pick, setPick] = useState<number | null>(null)
  /** A tap on something locked: which card shakes, and a counter so it shakes again. */
  const [denied, setDenied] = useState<{ area: number; n: number } | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const total = LEVELS.length
  const cleared = all.reduce((n, c) => n + c.stages.filter((s) => s.state === 'done').length, 0)
  const seals = (n: number) => actSeals[`act${n}` as keyof ActSeals] ?? 0
  /** What the act on show gives back: Spring Pieces in the first, seals after it. */
  const reward = act === 0
    ? { icon: <MusicBoxArt />, name: t('musicBox'), piece: t('springPiece'), have: springs.length, of: SPRING_PIECES }
    : { icon: <WindSealArt />, name: t('windSeal'), piece: t('windSeal'), have: seals(act + 1), of: ACT_SEALS }

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  useEffect(() => {
    if (!denied) return
    const timer = setTimeout(() => setDenied(null), 1800)
    return () => clearTimeout(timer)
  }, [denied])
  // Brings the chapter being played into the middle of the list.
  useLayoutEffect(() => {
    const box = list.current
    const card = box?.querySelector<HTMLElement>('[data-here]')
    if (!box || !card) return
    const top = card.offsetTop - (box.clientHeight - card.offsetHeight) / 2
    box.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [act])
  // The play bar opens under its card; keep it on screen.
  useLayoutEffect(() => {
    list.current?.querySelector('.map-pick')?.scrollIntoView({ block: 'nearest' })
  }, [pick])

  const tap = (chapter: Chapter, stage?: Stage) => {
    click()
    if (stage && stage.state !== 'locked') setPick(stage.level === pick ? null : stage.level)
    else if (stage || chapter.state === 'locked') setDenied((d) => ({ area: chapter.area, n: (d?.n ?? 0) + 1 }))
  }

  return createPortal(
    <div className="veil map-veil" onClick={onClose}>
      <div className="map-panel" role="dialog" aria-modal="true" aria-label={t('chapterMapTitle')} onClick={(e) => e.stopPropagation()}>
        <h2 className="map-ribbon"><span>{t('chapterMapTitle')}</span></h2>
        <button className="map-close" aria-label={t('close')} onClick={() => { click(); onClose() }}><CloseIcon /></button>
        <div className="map-board">
          {['a', 'b', 'c', 'd'].map((c) => <i key={c} className={`res-rivet ${c}`} aria-hidden="true" />)}
          <div className="map-total">
            <span className="map-stat">
              <ScrollCheckArt />
              <span>{t('chapterProgress')}<b>{cleared}/{total}</b></span>
            </span>
            <span className="map-stat">
              {reward.icon}
              <span>{reward.name}<b aria-label={`${reward.piece} ${reward.have}/${reward.of}`}>{reward.have}/{reward.of}</b></span>
            </span>
            {groups.length > 1 && (
              <div className="map-acts" role="tablist">
                {groups.map((_, i) => (
                  <button key={i} role="tab" aria-selected={i === act} className={i === act ? 'on' : ''} onClick={() => { click(); setAct(i); setPick(null) }}>
                    {t('actLabel', i + 1)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="map-paper">
            <div className="map-list" ref={list}>
              {groups[act].map((chapter) => {
                const { area, state, stages } = chapter
                const name = story.areas[area - 1] ?? t('area', area)
                const boss = [...stages].reverse().find((s) => s.boss)?.boss
                const motif = (area - 1) % MOTIFS.length
                // The area's place inside its act, and whether that piece or seal is back.
                const nth = ((area - 1) % CHAPTERS_PER_ACT) + 1
                const back = area <= SPRING_PIECES ? springs.includes(area) : seals(act + 1) >= nth
                const picked = stages.find((s) => s.level === pick)
                const shook = denied?.area === area ? (denied.n % 2 ? 'deny-a' : 'deny-b') : ''
                return (
                  <article key={area} data-area={area} data-here={chapter.area === here.area || undefined}
                    className={`map-card zone-${motif + 1} ${state} ${shook}`} onClick={() => tap(chapter)}>
                    <div className="map-face">
                      <svg className="map-motif" viewBox="0 0 64 64" aria-hidden="true">{MOTIFS[motif]}</svg>
                      <span className="map-crest" role="img" aria-label={`${t('area', area)} · ${state === 'locked' ? t('bookLocked') : t('zoneUnlocked')}`}>
                        <b>{String(area).padStart(2, '0')}</b>
                        {state === 'locked' && <PadlockArt />}
                      </span>
                      <div className="map-body">
                        <h3>{name}</h3>
                        {boss && <p>{t('bossLabel', t(`boss_${boss}`))}</p>}
                        <ol className="map-path">
                          {stages.map((s) => (
                            <li key={s.level} className={`${s.state} ${s.boss ? 'boss' : ''}`}>
                              <button data-level={s.level} className={s.level === pick ? 'picked' : ''}
                                aria-label={`${t('levelShort', s.level)}${s.state === 'locked' ? ` · ${t('locked')}` : ''}`}
                                aria-current={s.state === 'current' ? 'step' : undefined}
                                onClick={(e) => { e.stopPropagation(); tap(chapter, s) }}>
                                {s.boss ? <CrownBossArt /> : s.state === 'locked' ? <PadlockArt /> : <span>{s.level}</span>}
                                {s.state === 'done' && <em aria-hidden="true">✓</em>}
                              </button>
                            </li>
                          ))}
                        </ol>
                      </div>
                      <span className={`map-shard ${back ? 'won' : ''}`} role="img"
                        aria-label={`${area <= SPRING_PIECES ? t('springPiece') : t('windSeal')} ${back ? 1 : 0}/1`}>
                        {area <= SPRING_PIECES ? <MusicShardArt /> : <WindSealArt />}
                      </span>
                    </div>
                    {picked && (
                      <div className="map-pick" onClick={(e) => e.stopPropagation()}>
                        <span>
                          <b>{t('levelShort', picked.level)} · {name}</b>
                          <small>{picked.boss ? t('bossLabel', t(`boss_${picked.boss}`)) : picked.state === 'done' ? t('replayStage') : t('bookHere')}</small>
                        </span>
                        <button className="map-play" onClick={() => { click(); onPlay(picked.level) }}>{t('playStage', picked.level)}</button>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
          {denied && <p className="map-toast" role="status">{t('chapterLockedToast')}</p>}
        </div>
      </div>
    </div>,
    document.getElementById('root')!,
  )
}
