/** Popups of the retention loop: what you got, the 7-day gift and the daily quests. */
import { useApp } from '../app-context.ts'
import { Modal } from '../ui/Modal.tsx'
import { AmberIcon, GearIcon, KeyIcon } from '../ui/Icons.tsx'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { useNow } from '../ui/useNow.ts'
import { cardArt, chestArt, skinArt } from '../art/workshop.ts'
import {
  LOGIN_GIFTS, QUESTS, QUEST_IDS, canClaimLogin, claimLogin, claimQuest, questState, type Gift, type Loot,
} from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Actions } from './actions.ts'

export function LootModal({ loot, title, onClose }: { loot: Loot; title?: string; onClose: () => void }) {
  const { t } = useApp()
  return (
    <Modal title={title ?? t('gotTitle')} closeLabel={t('close')} onClose={onClose}>
      <ul className="loot">
        {!!loot.gears && <li className="gears"><GearIcon size="1.6em" /><span>{t('gears')}</span><b>+{loot.gears}</b></li>}
        {!!loot.amber && <li className="amber"><AmberIcon size="1.6em" /><span>{t('amber')}</span><b>+{loot.amber}</b></li>}
        {loot.shards?.map(([id, n]) => (
          <li key={id}><span className="pic"><SceneCanvas draw={cardArt(id)} /></span><span>{t(`card_${id}`)}</span><b>+{n}</b></li>
        ))}
        {loot.unlocked && <li><span className="pic"><SceneCanvas draw={cardArt(loot.unlocked)} /></span><span>{t('gotCard', t(`card_${loot.unlocked}`))}</span></li>}
        {!!loot.keys && <li className="keys"><KeyIcon size="1.6em" /><span>{t('goldenKey')}</span><b>+{loot.keys}</b></li>}
        {loot.skin && <li><span className="pic"><SceneCanvas draw={skinArt(loot.skin)} /></span><span>{t(`skin_${loot.skin}`)}</span></li>}
        {loot.chests?.map((tier, i) => (
          <li key={i}><span className="pic"><SceneCanvas draw={chestArt(tier, false)} /></span><span>{t(`chest_${tier}`)}</span><b>+1</b></li>
        ))}
      </ul>
      <button className="cta" onClick={() => { click(); onClose() }}>{t('ok')}</button>
    </Modal>
  )
}

export function DailyModal({ save, take, onClose }: Actions & { onClose: () => void }) {
  const { t } = useApp()
  const now = useNow()
  const can = canClaimLogin(save, now)
  const label = (g: Gift) => ('gears' in g ? <><GearIcon size="1.5em" />+{g.gears}</>
    : 'amber' in g ? <><AmberIcon size="1.5em" />+{g.amber}</>
      : 'card' in g ? <><span className="pic"><SceneCanvas draw={cardArt(g.card)} /></span>{t(`card_${g.card}`)}</>
        : <><span className="pic"><SceneCanvas draw={chestArt(g.chest, false)} /></span>{t(`chest_${g.chest}`)}</>)
  return (
    <Modal title={t('daily')} closeLabel={t('close')} onClose={onClose}>
      <ol className="days">
        {LOGIN_GIFTS.map((gift, i) => {
          // After day 7 the track wraps, so a full row stays ticked until tomorrow.
          const done = i + 1 < save.loginDay || (!can && save.loginDay === 1)
          return (
            <li key={i} className={done ? 'done' : can && i + 1 === save.loginDay ? 'today' : ''}>
              <small>{done ? '✓ ' : ''}{t('day', i + 1)}</small>
              <div className={'amber' in gift ? 'amber-gift' : ''}>{label(gift)}</div>
            </li>
          )
        })}
      </ol>
      {can
        ? <button className="cta claim-day" onClick={() => { click(); take(claimLogin) }}>{t('claim')}</button>
        : <p>{t('claimed')}</p>}
    </Modal>
  )
}

export function QuestModal({ save, act, onClose }: Actions & { onClose: () => void }) {
  const { t } = useApp()
  const now = useNow()
  return (
    <Modal title={t('quests')} closeLabel={t('close')} onClose={onClose}>
      <ul className="quests">
        {QUEST_IDS.map((id) => {
          const q = questState(save, id, now)
          return (
            <li key={id}>
              <div>
                <strong>{t(`quest_${id}`)}</strong>
                <span className="reward">
                  <GearIcon size="1em" />{QUESTS[id].gears}
                  {QUESTS[id].amber > 0 && <><AmberIcon size="1em" />{QUESTS[id].amber}</>}
                </span>
                <span className="bar"><i style={{ width: `${(q.have / q.goal) * 100}%` }} /><em>{q.have}/{q.goal}</em></span>
              </div>
              <button className="mini go" disabled={!q.ready} onClick={() => { click(); act((s, at) => claimQuest(s, id, at)) }}>
                {q.claimed ? t('done') : t('take')}
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
