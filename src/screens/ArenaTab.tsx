import { useMemo } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { AmberIcon, CalendarIcon, QuestIcon } from '../ui/Icons.tsx'
import { clock, useNow } from '../ui/useNow.ts'
import { workshopScene } from '../art/scenes.ts'
import { chestArt } from '../art/workshop.ts'
import { STORY } from '../data/story.ts'
import { getLevel } from '../game/levels.ts'
import { QUEST_IDS, canClaimLogin, chestLeft, chestReady, openChest, questState, rushCost, startUnlock } from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Actions } from './actions.ts'

function ChestSlot({ slot, now, save, act, take }: Actions & { slot: number; now: number }) {
  const { t } = useApp()
  const chest = save.chestSlots[slot]
  const ready = !!chest && chestReady(chest, now)
  const tier = chest?.tier ?? null
  const art = useMemo(() => chestArt(tier, ready), [tier, ready])
  if (!chest) return <div className="slot empty"><small>{t('chest')}</small></div>
  const cost = rushCost(chest, now)
  const name = t(`chest_${chest.tier}`)
  return (
    <div className={`slot ${chest.tier} ${ready ? 'ready' : ''}`}>
      <small>{name}</small>
      <SceneCanvas draw={art} className="chest-art" label={name} />
      <b className="timer">{ready ? '' : clock(chestLeft(chest, now))}</b>
      <div className="slot-actions">
        {ready ? (
          <button className="mini go" onClick={() => { click(); take((s, at) => openChest(s, slot, at)) }}>{t('openChest')}</button>
        ) : (
          <>
            {chest.readyAt === null && (
              <button className="mini" onClick={() => { click(); act((s, at) => startUnlock(s, slot, at)) }}>{t('unlockChest')}</button>
            )}
            <button className="mini amber-btn" disabled={save.amber < cost} aria-label={t('rush', cost)}
              onClick={() => { click(); take((s, at) => openChest(s, slot, at, true)) }}>
              <AmberIcon size="1.1em" />{cost}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export function ArenaTab({ onFight, onDaily, onQuests, fitting, ...actions }: Actions & {
  onFight: (level: number) => void; onDaily: () => void; onQuests: () => void
  /** Spring Pieces the lobby has not shown yet. */
  fitting: number
}) {
  const { t, lang } = useApp()
  const now = useNow()
  const { save } = actions
  const area = getLevel(save.level).area
  const count = save.springs.length
  const scene = useMemo(() => workshopScene(count, fitting), [count, fitting])
  return (
    <div className="arena">
      <div className="diorama">
        <SceneCanvas draw={scene} className="fill" label={STORY[lang].title} />
        <div className="area-sign"><small>{t('area', area)}</small> · {STORY[lang].areas[area - 1]}</div>
        <div className="side">
          <button className={`round-btn daily-btn ${canClaimLogin(save, now) ? 'dot' : ''}`} aria-label={t('daily')} onClick={() => { click(); onDaily() }}>
            <CalendarIcon />
          </button>
          <button className={`round-btn quest-btn ${QUEST_IDS.some((q) => questState(save, q, now).ready) ? 'dot' : ''}`} aria-label={t('quests')} onClick={() => { click(); onQuests() }}>
            <QuestIcon />
          </button>
        </div>
      </div>
      <div className="chests">
        {save.chestSlots.map((_, i) => <ChestSlot key={i} slot={i} now={now} {...actions} />)}
      </div>
      <button className="cta" onClick={() => { click(); onFight(save.level) }}>{t('fight', save.level)}</button>
    </div>
  )
}
