import { useApp } from '../../app-context.ts'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { AmberIcon, GearIcon } from '../../ui/Icons.tsx'
import { RewardMark } from '../../ui/RewardMark.tsx'
import { useReward } from '../../ui/useReward.ts'
import { adsAvailable } from '../../monetization/hooks.ts'
import { REROLLS_PER_DAY, REROLL_AMBER, buyMarket, offerRefusal, rerollMarket } from '../../game/shop.ts'
import { click } from '../../audio.ts'
import { CARD_ART } from './art.ts'
import type { Actions } from '../actions.ts'

/** Time left until local midnight, when the market restocks. */
function untilTomorrow(now: number) {
  const next = new Date(now)
  next.setHours(24, 0, 0, 0)
  const minutes = Math.ceil((next.getTime() - now) / 60_000)
  return [Math.floor(minutes / 60), minutes % 60].map((v) => String(v).padStart(2, '0')).join(':')
}

export function MarketSection({ save, act, take, now }: Actions & { now: number }) {
  const { t } = useApp()
  const reward = useReward(save.noAds)
  const reset = untilTomorrow(now)
  const used = save.dailyShopRerollsUsed
  return (
    <>
      <div className="market-head">
        <h4>{t('secMarket')}</h4>
        <span title={t('resetIn', reset)}>{t('resetIn', reset)}</span>
      </div>
      <div className="trio market">
        {save.dailyMarketOffers.map((o, i) => {
          const no = offerRefusal(save, i)
          const free = !o.cost.gears && !o.cost.amber
          return (
            <article key={i} className={`item stack offer ${o.sold ? 'sold' : ''}`} data-offer={i}>
              {o.off && <em className="off">−{o.off}%</em>}
              <span className="pic">{o.card ? <SceneCanvas draw={CARD_ART[o.card]} /> : <GearIcon size="2.4rem" />}</span>
              <strong>{o.card ? '×' : '+'}{o.amount}</strong>
              <h3>{o.card ? t(`card_${o.card}`) : t('gears')}</h3>
              <button className={`mini ${free ? 'go free' : 'price'}`} disabled={!!no} title={no && no !== 'sold' ? t(`need_${no}`) : undefined}
                onClick={() => { click(); take((s, at) => buyMarket(s, i, at)) }}>
                {o.sold ? t('done') : free ? t('free')
                  : o.cost.gears ? <><GearIcon size="1.1em" />{o.cost.gears}</> : <><AmberIcon size="1.1em" />{o.cost.amber}</>}
              </button>
            </article>
          )
        })}
      </div>
      <div className="reroll">
        {used === 0 && <button className="mini go reroll-free" onClick={() => { click(); act((s, at) => rerollMarket(s, at)) }}>↻ {t('reroll')} · {t('free')}</button>}
        {used > 0 && used < REROLLS_PER_DAY && (
          <>
            {(save.noAds || adsAvailable()) && (
              <button className="mini go reroll-ad" onClick={() => { click(); void reward('market_reroll', () => act((s, at) => rerollMarket(s, at, true))) }}>
                <RewardMark noAds={save.noAds} />{t('reroll')}
              </button>
            )}
            <button className="mini price reroll-amber" disabled={save.amber < REROLL_AMBER} onClick={() => { click(); act((s, at) => rerollMarket(s, at)) }}>
              ↻ <AmberIcon size="1.1em" />{REROLL_AMBER}
            </button>
          </>
        )}
        {used >= REROLLS_PER_DAY && <p className="note">{t('rerollDone')}</p>}
      </div>
    </>
  )
}
