import { useMemo, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { CalendarIcon, GiantIcon, MapCompassArt, NutIcon, QuestIcon } from '../ui/Icons.tsx'
import { Modal } from '../ui/Modal.tsx'
import { RewardMark } from '../ui/RewardMark.tsx'
import { useReward } from '../ui/useReward.ts'
import { adsAvailable } from '../monetization/hooks.ts'
import { useNow } from '../ui/useNow.ts'
import { workshopScene } from '../art/scenes.ts'
import { cardArt } from '../art/workshop.ts'
import { LEVELS, getLevel } from '../game/levels.ts'
import { chapters } from '../game/chapters.ts'
import { QUEST_IDS, canClaimLogin, questState } from '../game/meta.ts'
import { lookOf } from '../game/shop.ts'
import { click } from '../audio.ts'
import type { Actions, Trial } from './actions.ts'
import { ChestShelf } from './ChestShelf.tsx'

export function ArenaTab({ onFight, onDaily, onQuests, onMap, fitting, ...actions }: Actions & {
  onFight: (level: number, trial?: Trial) => void; onDaily: () => void; onQuests: () => void; onMap: () => void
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
  const stages = chapters(LEVELS, save).find((c) => c.area === area)!.stages
  const { squirrel, cannon } = lookOf(save, now)
  const scene = useMemo(() => workshopScene(count, fitting, { squirrel, cannon }), [count, fitting, squirrel, cannon])
  return (
    <div className="arena">
      <div className="diorama">
        <SceneCanvas draw={scene} className="fill" label={story.title} />
        <button className="area-sign map-sign" aria-haspopup="dialog" title={t('chapterMapTitle')}
          aria-label={`${t('area', area)} · ${story.areas[area - 1]}. ${t('chapterMapTitle')}`} onClick={() => { click(); onMap() }}>
          <MapCompassArt />
          <span className="map-sign-name"><small>{t('area', area)}</small> · {story.areas[area - 1]}</span>
          <i className="map-sign-go" aria-hidden="true">›</i>
          <span className="map-sign-dots" aria-hidden="true">{stages.map((s) => <i key={s.level} className={s.state} />)}</span>
        </button>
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
      <ChestShelf now={now} {...actions} />
      <button className="cta" onClick={() => { click(); onFight(save.level) }}><NutIcon /><span>{t('fight', save.level)}</span><NutIcon /></button>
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
