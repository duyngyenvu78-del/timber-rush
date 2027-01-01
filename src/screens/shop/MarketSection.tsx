import { useApp } from '../../app-context.ts'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { AmberIcon, GearIcon } from '../../ui/Icons.tsx'
import { RewardMark } from '../../ui/RewardMark.tsx'
import { useReward } from '../../ui/useReward.ts'
import { adsAvailable } from '../../monetization/hooks.ts'
import { buyMarket, offerCost, offerRefusal, rerollMarket, rerollPrice, rerollsPerDay } from '../../game/shop.ts'
import { freeRerolls } from '../../game/perks.ts'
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
  const free = freeRerolls(save), total = rerollsPerDay(save), cost = rerollPrice(save)
  return (
    <>
      <div className="market-head">
        <h4>{t('secMarket')}</h4>
        <span title={t('resetIn', reset)}>{t('resetIn', reset)}</span>
      </div>
      <div className="trio market">
        {save.dailyMarketOffers.map((o, i) => {
          const no = offerRefusal(save, i)
          const price = offerCost(save, o)
          const free = !price.gears && !price.amber
          return (
            <article key={i} className={`item stack offer ${o.sold ? 'sold' : ''}`} data-offer={i}>
              {o.off && <em className="off">−{o.off}%</em>}
              <span className="pic">{o.card ? <SceneCanvas draw={CARD_ART[o.card]} /> : <GearIcon size="2.4rem" />}</span>
              <strong>{o.card ? '×' : '+'}{o.amount}</strong>
              <h3>{o.card ? t(`card_${o.card}`) : t('gears')}</h3>
              <button className={`mini ${free ? 'go free' : 'price'}`} disabled={!!no} title={no && no !== 'sold' ? t(`need_${no}`) : undefined}
                onClick={() => { click(); take((s, at) => buyMarket(s, i, at)) }}>
                {o.sold ? t('done') : free ? t('free')
                  : price.gears ? <><GearIcon size="1.1em" />{price.gears}</> : <><AmberIcon size="1.1em" />{price.amber}</>}
              </button>
            </article>
          )
        })}
      </div>
      <div className="reroll">
        {used < free && <button className="mini go reroll-free" onClick={() => { click(); act((s, at) => rerollMarket(s, at)) }}>↻ {t('reroll')} · {t('free')}{free - used > 1 ? ` ×${free - used}` : ''}</button>}
        {used >= free && used < total && (
          <>
            {(save.noAds || adsAvailable()) && (
              <button className="mini go reroll-ad" onClick={() => { click(); void reward('market_reroll', () => act((s, at) => rerollMarket(s, at, true))) }}>
                <RewardMark noAds={save.noAds} />{t('reroll')}
              </button>
            )}
            <button className="mini price reroll-amber" disabled={save.amber < cost} onClick={() => { click(); act((s, at) => rerollMarket(s, at)) }}>
              ↻ <AmberIcon size="1.1em" />{cost}
            </button>
          </>
        )}
        {used >= total && <p className="note">{t('rerollDone')}</p>}
      </div>
    </>
  )
}
