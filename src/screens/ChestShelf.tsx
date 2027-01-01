/** The chest tray under the diorama: three felt-lined bays and the popup of a chest that is not ready yet. */
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.ts'
import { AmberIcon, ChestArt, ClockIcon, KeyIcon, StarIcon } from '../ui/Icons.tsx'
import { chestTimeMult } from '../game/perks.ts'
import { Modal } from '../ui/Modal.tsx'
import { RewardMark } from '../ui/RewardMark.tsx'
import { useReward } from '../ui/useReward.ts'
import { adsAvailable } from '../monetization/hooks.ts'
import { clock } from '../ui/useNow.ts'
import { CHEST_TIME, canSpeedUp, chestLeft, chestReady, openChest, rushCost, speedUpChest, startUnlock, type ChestTier } from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Key } from '../i18n/index.ts'
import type { Actions } from './actions.ts'

const TIER_NAME = { wood: 'chestTierWood', bronze: 'chestTierBronze', royal: 'chestTierRoyal' } as const satisfies Record<ChestTier, Key>
/** "42:18", with hours only once there are any. */
const countdown = (ms: number) => clock(ms).replace(/^00:/, '')

/** A tier's wait with the player's discount: "13p", "2g", "1g 7p". */
function useDuration(mult: number) {
  const { t } = useApp()
  return (tier: ChestTier) => {
    const minutes = Math.round((CHEST_TIME[tier] * mult) / 60_000)
    const hours = Math.floor(minutes / 60), rest = minutes % 60
    return [hours && t('chestHour', hours), rest && t('chestMin', rest)].filter(Boolean).join(' ')
  }
}

function Bay({ slot, now, save, take, onDetail, onEmpty }: Actions & {
  slot: number; now: number; onDetail: () => void; onEmpty: () => void
}) {
  const { t } = useApp()
  const mult = chestTimeMult(save)
  const duration = useDuration(mult)
  const chest = save.chestSlots[slot]
  if (!chest) {
    return (
      <button className="slot empty" onClick={() => { click(); onEmpty() }}>
        <span className="bay-art ghost"><ChestArt tier="wood" /></span>
        <small className="bay-hint"><StarIcon size="1em" />{t('chestSlotHint')}</small>
      </button>
    )
  }
  const ready = chestReady(chest, now)
  const state = ready ? 'ready' : chest.readyAt === null ? 'locked' : 'unlocking'
  const left = chestLeft(chest, now, mult)
  return (
    <button className={`slot ${chest.tier} ${state}`}
      aria-label={`${t(`chest_${chest.tier}`)} · ${ready ? t('openChest') : state === 'locked' ? duration(chest.tier) : countdown(left)}`}
      onClick={() => { click(); if (ready) take((s, at) => openChest(s, slot, at)); else onDetail() }}>
      <small className="bay-tier">{t(TIER_NAME[chest.tier])}</small>
      {ready && <i className="sun" aria-hidden="true" />}
      <span className="bay-art">
        <ChestArt tier={chest.tier} />
        {ready && <><i className="spark a" /><i className="spark b" /><i className="spark c" /></>}
      </span>
      {ready ? (
        <span className="bay-foot go">{t('openChest')}</span>
      ) : state === 'locked' ? (
        <span className="bay-foot wait"><ClockIcon size="1.05em" />{duration(chest.tier)}</span>
      ) : (
        <span className="bay-foot gauge">
          <i style={{ width: `${Math.min(100, Math.max(6, (1 - left / (CHEST_TIME[chest.tier] * mult)) * 100))}%` }} />
          <b>{countdown(left)}</b>
        </span>
      )}
    </button>
  )
}

/** Start the timer, cut it short with an ad, or pay amber to open at once. */
function ChestDetail({ slot, now, save, act, take, onClose }: Actions & { slot: number; now: number; onClose: () => void }) {
  const { t } = useApp()
  const mult = chestTimeMult(save)
  const duration = useDuration(mult)
  const reward = useReward(save.noAds)
  const chest = save.chestSlots[slot]
  if (!chest) return null
  const ready = chestReady(chest, now)
  const cost = rushCost(chest, now, mult)
  return (
    <Modal title={t(`chest_${chest.tier}`)} closeLabel={t('close')} onClose={onClose} className="chest-info">
      <div className="chest-info-bay">
        <ChestArt tier={chest.tier} />
        <b>{ready ? '' : chest.readyAt === null ? <><ClockIcon size="1em" />{duration(chest.tier)}</> : countdown(chestLeft(chest, now, mult))}</b>
      </div>
      {ready ? (
        <button className="mini go" onClick={() => { click(); onClose(); take((s, at) => openChest(s, slot, at)) }}>{t('openChest')}</button>
      ) : (
        <div className="chest-info-actions">
          {chest.readyAt === null && (
            <button className="mini go start" onClick={() => { click(); act((s, at) => startUnlock(s, slot, at)); onClose() }}>{t('unlockChest')}</button>
          )}
          {canSpeedUp(chest, now) && (save.noAds || adsAvailable()) && (
            <button className="mini speedup" aria-label={t('speedup')} title={t('speedup')}
              onClick={() => { click(); void reward('chest_speedup_2h', () => act((s, at) => speedUpChest(s, slot, at))) }}>
              <RewardMark noAds={save.noAds} />−{t('chestHour', 2)}
            </button>
          )}
          <button className="mini amber-btn" disabled={save.amber < cost} aria-label={t('rush', cost)}
            onClick={() => { click(); onClose(); take((s, at) => openChest(s, slot, at, true)) }}>
            <AmberIcon size="1.1em" />{cost}
          </button>
          {save.goldenKeys > 0 && (
            <button className="mini gold use-key" onClick={() => { click(); onClose(); take((s, at) => openChest(s, slot, at, 'key'), undefined, chest.tier) }}>
              <KeyIcon size="1.1em" />{t('useKey', save.goldenKeys)}
            </button>
          )}
        </div>
      )}
    </Modal>
  )
}

export function ChestShelf({ now, ...actions }: Actions & { now: number }) {
  const { t } = useApp()
  const duration = useDuration(chestTimeMult(actions.save))
  const [detail, setDetail] = useState<number | null>(null)
  const [help, setHelp] = useState(false)
  /** Counts taps on empty bays, so another tap restarts the toast. */
  const [toast, setToast] = useState(0)
  const helpRef = useRef<HTMLDivElement>(null)
  const slots = actions.save.chestSlots
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(0), 2200)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    if (!help) return
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !helpRef.current?.contains(e.target as Node)) setHelp(false)
    }
    addEventListener('pointerdown', away)
    addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away) }
  }, [help])
  return (
    <section className="chest-tray" aria-label={t('chestTrayTitle')}>
      <h3 className="tray-plate">{t('chestTrayTitle')}</h3>
      <div className="tray-tools" ref={helpRef}>
        <span className="tray-count">{slots.filter(Boolean).length}/{slots.length}</span>
        <button className="tray-help" aria-label={t('chestHelp')} aria-expanded={help} onClick={() => { click(); setHelp((v) => !v) }}>?</button>
        {help && (
          <div className="tray-pop" role="note">
            <p>{t('chestHelpDesc')}</p>
            <p>{(['wood', 'bronze', 'royal'] as const).map((tier) => <span key={tier}>{t(TIER_NAME[tier])} <b>{duration(tier)}</b></span>)}</p>
          </div>
        )}
      </div>
      {!!toast && <p className="tray-toast" role="status">{t('chestSlotToast')}</p>}
      <div className="chests">
        {slots.map((_, i) => <Bay key={i} slot={i} now={now} {...actions} onDetail={() => setDetail(i)} onEmpty={() => setToast((n) => n + 1)} />)}
      </div>
      {detail !== null && <ChestDetail slot={detail} now={now} {...actions} onClose={() => setDetail(null)} />}
    </section>
  )
}
