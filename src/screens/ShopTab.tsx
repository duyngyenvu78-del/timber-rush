import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { Modal } from '../ui/Modal.tsx'
import { AmberArt, AmberIcon, BundleArt, ChestArt, GearIcon, GiftArt, LockIcon, PassArt, ShardArt, VipArt } from '../ui/Icons.tsx'
import { TabHead } from '../ui/TabHead.tsx'
import { useNow } from '../ui/useNow.ts'
import { cardArt, chestArt } from '../art/workshop.ts'
import {
  AMBER_PACK, OFFERS, PASS_TIERS, STARTER_AMBER, buyOffer, canClaimFree, claimFree, claimPass, grantPurchase, hasGoldSkin, offerRefusal, ownsProduct,
  passReward, passState, restorePurchases, shardTarget, type OfferId, type PassTrack, type ProductId, type Reward, type Slot,
} from '../game/meta.ts'
import { billingAvailable, priceLabel, purchase, restore } from '../monetization/hooks.ts'
import { country } from '../platform/geo.ts'
import { click } from '../audio.ts'
import type { Actions } from './actions.ts'

/** Restore Purchases, shared by the shop and Settings. */
export function useRestore({ act }: Pick<Actions, 'act'>) {
  const { t } = useApp()
  const [note, setNote] = useState('')
  const run = useCallback(async () => {
    click()
    const owned = await restore()
    if (!owned) return
    let count = 0
    act((s) => {
      const result = restorePurchases(s, owned)
      count = result.restored
      return result.meta
    })
    setNote(count ? t('restored', count) : t('restoreNone'))
  }, [act, t])
  return { note, run }
}

function usePrice() {
  const { lang } = useApp()
  const [land, setLand] = useState<string | null>(null)
  useEffect(() => { void country().then(setLand) }, [])
  return (id: ProductId) => priceLabel(id, land, lang)
}

/* ---------- paid packs ---------- */

/** The price button of a paid product, or the owned mark in its place. */
function Buy({ id, save, take, big }: Pick<Actions, 'save' | 'take'> & { id: ProductId; big?: boolean }) {
  const { t } = useApp()
  const price = usePrice()
  const [busy, setBusy] = useState(false)
  const buy = async () => {
    click()
    setBusy(true)
    if (await purchase(id)) take((s, at) => grantPurchase(s, id, at), t(`p_${id}`))
    setBusy(false)
  }
  if (ownsProduct(save, id)) return <b className="owned">{t('owned')}</b>
  if (!billingAvailable()) return null
  return <button className={`mini gold buy ${big ? 'big' : ''}`} disabled={busy} onClick={() => void buy()}>{price(id)}</button>
}

function StarterCard(actions: Pick<Actions, 'save' | 'take'>) {
  const { t } = useApp()
  return (
    <article className="item hero" data-sku="first_purchase">
      <span className="ribbon-tag">{t('bestValue', 4)}</span>
      <BundleArt />
      <div>
        <h3>{t('p_first_purchase')}</h3>
        <ul>
          <li>{t('card_ember')}</li>
          <li><AmberIcon size="1.1em" />+{STARTER_AMBER}</li>
          <li>{t('chest_royal')}</li>
        </ul>
      </div>
      <Buy id="first_purchase" big {...actions} />
    </article>
  )
}

/* ---------- the Music Box pass ---------- */

function RewardChip({ reward, save }: { reward: Reward; save: Actions['save'] }) {
  const { t } = useApp()
  if ('gears' in reward) return <><GearIcon size="1.3em" />{reward.gears}</>
  if ('amber' in reward) return <><AmberIcon size="1.3em" />{reward.amber}</>
  const art = 'skin' in reward ? cardArt('chestnut') : 'chest' in reward ? chestArt(reward.chest, false) : cardArt(shardTarget(save, reward.shards))
  const label = 'skin' in reward ? t('skinGold') : 'chest' in reward ? t(`chest_${reward.chest}`) : t(`card_${shardTarget(save, reward.shards)}`)
  return <><span className="pic"><SceneCanvas draw={art} label={label} /></span>{'shards' in reward && `+${reward.n}`}</>
}

function PassModal({ save, act, take, onClose }: Actions & { onClose: () => void }) {
  const { t } = useApp()
  const cell = (tier: number, track: PassTrack) => {
    const state = passState(save, tier, track)
    return (
      <button className={`cell ${track} ${state}`} disabled={state !== 'ready'} data-tier={`${track}-${tier}`}
        onClick={() => { click(); take((s, at) => claimPass(s, tier, track, at)) }}>
        <RewardChip reward={passReward(tier, track)} save={save} />
        {state === 'claimed' ? <b>✓</b> : state === 'ready' ? null : <LockIcon size=".9em" />}
      </button>
    )
  }
  return (
    <Modal title={t('p_timber_pass')} closeLabel={t('close')} onClose={onClose}>
      <p>{t('passLead', save.passWins)}</p>
      {hasGoldSkin(save) && (
        <button className="row skin" onClick={() => { click(); act((s) => ({ ...s, goldOn: !s.goldOn })) }}>
          <span>{t('skinGold')}</span><b>{t(save.goldOn ? 'soundOn' : 'soundOff')}</b>
        </button>
      )}
      <ol className="pass">
        <li className="head"><span /><b>{t('passFree')}</b><b>{t('passRoyal')}</b></li>
        {Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map((tier) => (
          <li key={tier} className={tier <= save.passWins ? 'reached' : ''}>
            <span>{tier}</span>
            {cell(tier, 'free')}
            {cell(tier, 'royal')}
          </li>
        ))}
      </ol>
    </Modal>
  )
}

/* ---------- the free market (gears and amber only) ---------- */

/** Time left until local midnight, when the market's gift comes back. */
function untilTomorrow(now: number) {
  const next = new Date(now)
  next.setHours(24, 0, 0, 0)
  const minutes = Math.ceil((next.getTime() - now) / 60_000)
  return [Math.floor(minutes / 60), minutes % 60].map((v) => String(v).padStart(2, '0')).join(':')
}

function OfferTile({ id, save, take, children }: Pick<Actions, 'save' | 'take'> & { id: OfferId; children?: ReactNode }) {
  const { t } = useApp()
  const o = OFFERS.find((o) => o.id === id)!
  const slot = id.endsWith('Shards') ? (id.replace('Shards', '') as Slot) : undefined
  const no = offerRefusal(save, id)
  return (
    <article className="item stack" data-offer={id}>
      {slot ? <ShardArt slot={slot} /> : id === 'amber' ? <AmberArt /> : <ChestArt tier={id.replace('Chest', '') as 'wood' | 'bronze' | 'royal'} />}
      {children ?? <h3>{t(`offer_${id}`)}</h3>}
      {slot && <p>{t('forCard', t(`card_${shardTarget(save, slot)}`))}</p>}
      {no && <p className="warn">{t(`need_${no}`)}</p>}
      <button className="mini price" disabled={!!no} onClick={() => { click(); take((s) => buyOffer(s, id)) }}>
        {o.gears ? <><GearIcon size="1.1em" />{o.gears}</> : <><AmberIcon size="1.1em" />{o.amber}</>}
      </button>
    </article>
  )
}

export function ShopTab(actions: Actions) {
  const { save, act, take } = actions
  const { t } = useApp()
  const now = useNow()
  const [pass, setPass] = useState(false)
  const closePass = useCallback(() => setPass(false), [])
  const restored = useRestore(actions)
  const market = useRef<HTMLDivElement>(null)
  const free = canClaimFree(save, now)
  const paid = billingAvailable()
  const vip = paid || save.noAds
  const first = !save.amberPackBought
  const reset = untilTomorrow(now)
  return (
    <section className="page shop">
      <TabHead title={t('tabShop')}>
        {free && (
          <button className="badge" onClick={() => { click(); market.current?.scrollIntoView({ behavior: 'smooth' }) }}>
            <GiftArt />{t('giftReady')}
          </button>
        )}
      </TabHead>
      {!save.starterBought && paid && <StarterCard save={save} take={take} />}
      <div className={`duo ${vip ? '' : 'single'}`}>
        {vip && (
          <article className="item stack product" data-sku="no_ads_vip">
            <VipArt />
            <h3>{t('vipTitle')}</h3>
            <p>{t('vipShort')}</p>
            <Buy id="no_ads_vip" save={save} take={take} />
          </article>
        )}
        {/* The free track of the pass is open to everyone, store or not. */}
        <article className="item stack product" data-sku="timber_pass">
          <PassArt />
          <h3>{t('p_timber_pass')}</h3>
          <p>{t('passShort')}</p>
          <button className="mini pass-open" onClick={() => { click(); setPass(true) }}>{t('passOpen')}</button>
          <Buy id="timber_pass" save={save} take={take} />
        </article>
      </div>
      <h4>{t('amber')}</h4>
      <div className="duo">
        {paid && (
          <article className="item stack gems" data-sku="amber_pack">
            {first && <em>{t('firstDouble')}</em>}
            <AmberArt pile />
            <strong>+{AMBER_PACK * (first ? 2 : 1)}</strong>
            <h3>{t('p_amber_pack')}</h3>
            <Buy id="amber_pack" save={save} take={take} />
          </article>
        )}
        <OfferTile id="amber" save={save} take={take}>
          <strong>+5</strong>
          <h3>{t('amber')}</h3>
        </OfferTile>
      </div>
      <div className="market-head" ref={market}>
        <h4>{t('secMarket')}</h4>
        <span aria-label={t('resetIn', reset)} title={t('resetIn', reset)}>↻ {reset}</span>
      </div>
      <article className="item gift">
        <GiftArt />
        <div><h3>{t('freeGift')}</h3>{!free && <p>{t('freeGiftDone')}</p>}</div>
        <button className="mini go price free" disabled={!free} onClick={() => { click(); take(claimFree, t('freeGift')) }}>{t(free ? 'take' : 'done')}</button>
      </article>
      <div className="trio">
        {OFFERS.filter((o) => o.id !== 'amber').map((o) => <OfferTile key={o.id} id={o.id} save={save} take={take} />)}
      </div>
      {paid && <button className="row restore" onClick={restored.run}><span>{t('restore')}</span><b>↻</b></button>}
      {restored.note && <p className="note" role="status">{restored.note}</p>}
      {pass && <PassModal save={save} act={act} take={take} onClose={closePass} />}
    </section>
  )
}
