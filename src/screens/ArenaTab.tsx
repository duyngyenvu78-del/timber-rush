import { useMemo, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { AmberIcon, CalendarIcon, GiantIcon, QuestIcon } from '../ui/Icons.tsx'
import { Modal } from '../ui/Modal.tsx'
import { RewardMark } from '../ui/RewardMark.tsx'
import { useReward } from '../ui/useReward.ts'
import { adsAvailable } from '../monetization/hooks.ts'
import { clock, useNow } from '../ui/useNow.ts'
import { workshopScene } from '../art/scenes.ts'
import { cardArt, chestArt } from '../art/workshop.ts'
import { getLevel } from '../game/levels.ts'
import { QUEST_IDS, canClaimLogin, canSpeedUp, chestLeft, chestReady, openChest, questState, rushCost, speedUpChest, startUnlock } from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Actions, Trial } from './actions.ts'

function ChestSlot({ slot, now, save, act, take }: Actions & { slot: number; now: number }) {
  const { t } = useApp()
  const reward = useReward(save.noAds)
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
            {canSpeedUp(chest, now) && (save.noAds || adsAvailable()) && (
              <button className="mini speedup" aria-label={t('speedup')} title={t('speedup')}
                onClick={() => { click(); void reward('chest_speedup_2h', () => act((s, at) => speedUpChest(s, slot, at))) }}>
                <RewardMark noAds={save.noAds} />−2h
              </button>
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
  onFight: (level: number, trial?: Trial) => void; onDaily: () => void; onQuests: () => void
  /** Spring Pieces the lobby has not shown yet. */
  fitting: number
}) {
  const { t, story } = useApp()
  const now = useNow()
  const { save } = actions
  const reward = useReward(save.noAds)
  const [trying, setTrying] = useState(false)
  const area = getLevel(save.level).area
  const count = save.springs.length
  const scene = useMemo(() => workshopScene(count, fitting), [count, fitting])
  return (
    <div className="arena">
      <div className="diorama">
        <SceneCanvas draw={scene} className="fill" label={story.title} />
        <div className="area-sign"><small>{t('area', area)}</small> · {story.areas[area - 1]}</div>
        <div className="side left">
          <button className="side-btn daily-btn" aria-label={t('daily')} title={t('daily')} onClick={() => { click(); onDaily() }}>
            <i className={`round-btn ${canClaimLogin(save, now) ? 'dot' : ''}`}><CalendarIcon /></i>
            <span>{t('sideDaily')}</span>
          </button>
          <button className="side-btn quest-btn" aria-label={t('quests')} title={t('quests')} onClick={() => { click(); onQuests() }}>
            <i className={`round-btn ${QUEST_IDS.some((q) => questState(save, q, now).ready) ? 'dot' : ''}`}><QuestIcon /></i>
            <span>{t('sideQuests')}</span>
          </button>
        </div>
        {(save.noAds || adsAvailable()) && (
          <div className="side right">
            <button className="side-btn trial-btn" aria-label={t('trial')} title={t('trial')} onClick={() => { click(); setTrying(true) }}>
              <i className="round-btn"><GiantIcon /></i>
              <span>{t('sideTrial')}</span>
            </button>
          </div>
        )}
      </div>
      <div className="chests">
        {save.chestSlots.map((_, i) => <ChestSlot key={i} slot={i} now={now} {...actions} />)}
      </div>
      <button className="cta" onClick={() => { click(); onFight(save.level) }}>{t('fight', save.level)}</button>
      {trying && (
        <Modal title={t('trial')} closeLabel={t('close')} onClose={() => setTrying(false)}>
          {(['dragonfly', 'turtle'] as const).map((champ) => {
            // Well above what the player has, to show what the giant grows into.
            const lv = Math.max(10, save.cards[champ].level)
            return (
              <article className="item" key={champ}>
                <span className="token plain"><SceneCanvas draw={cardArt(champ)} /></span>
                <div><h3>{t(`card_${champ}`)}</h3><p>{t('trialLead', lv)}</p></div>
                <button className="mini go trial-go" data-trial={champ}
                  onClick={() => { click(); void reward('trial_champion', () => onFight(save.level, { champ, lv })) }}>
                  <RewardMark noAds={save.noAds} />{t('trialGo')}
                </button>
              </article>
            )
          })}
        </Modal>
      )}
    </div>
  )
}
