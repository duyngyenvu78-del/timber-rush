import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { Modal } from '../ui/Modal.tsx'
import { AmberIcon, BoltIcon, BoxIcon, GearIcon, LockIcon } from '../ui/Icons.tsx'
import { useNow } from '../ui/useNow.ts'
import { cardArt, chestArt } from '../art/workshop.ts'
import {
  AMBER_PACK, OFFERS, PASS_TIERS, buyOffer, canClaimFree, claimFree, claimPass, grantPurchase, hasGoldSkin, offerRefusal, ownsProduct,
  passReward, passState, restorePurchases, shardTarget, type CardId, type OfferId, type PassTrack, type ProductId, type Reward, type Slot,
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

function ProductPicture({ id }: { id: ProductId }) {
  if (id === 'first_purchase') return <span className="token plain"><SceneCanvas draw={cardArt('ember')} /></span>
  if (id === 'no_ads_vip') return <span className="token red"><BoltIcon size="65%" /></span>
  if (id === 'timber_pass') return <span className="token sage"><BoxIcon size="65%" /></span>
  return <span className="token amber"><AmberIcon size="60%" /></span>
}

function ProductRow({ id, save, take, onPass }: Pick<Actions, 'save' | 'take'> & { id: ProductId; onPass?: () => void }) {
  const { t } = useApp()
  const price = usePrice()
  const [busy, setBusy] = useState(false)
  const owned = ownsProduct(save, id)
  const amber = AMBER_PACK * (save.amberPackBought ? 1 : 2)
  const buy = async () => {
    click()
    setBusy(true)
    if (await purchase(id)) take((s, at) => grantPurchase(s, id, at), t(`p_${id}`))
    setBusy(false)
  }
  return (
    <article className="item product" data-sku={id}>
      <ProductPicture id={id} />
      <div>
        <h3>{t(`p_${id}`)}{id === 'amber_pack' && !save.amberPackBought && <em>{t('firstDouble')}</em>}</h3>
        <p>{t(`p_${id}d`, amber)}</p>
        {onPass && <button className="link pass-open" onClick={() => { click(); onPass() }}>{t('passOpen')}</button>}
      </div>
      {owned ? <b className="owned">{t('owned')}</b> : billingAvailable() && (
        <button className="mini go price buy" disabled={busy} onClick={() => void buy()}>{price(id)}</button>
      )}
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

function OfferPicture({ id, target }: { id: OfferId; target?: CardId }) {
  if (id === 'amber') return <span className="token amber"><AmberIcon size="60%" /></span>
  const draw = target ? cardArt(target) : chestArt(id.replace('Chest', '') as 'wood' | 'bronze' | 'royal', false)
  return <span className="token plain"><SceneCanvas draw={draw} /></span>
}

export function ShopTab(actions: Actions) {
  const { save, act, take } = actions
  const { t } = useApp()
  const now = useNow()
  const [pass, setPass] = useState(false)
  const closePass = useCallback(() => setPass(false), [])
  const restored = useRestore(actions)
  const free = canClaimFree(save, now)
  const paid = billingAvailable()
  return (
    <section className="page shop">
      <h2>{t('tabShop')}</h2>
      <p className="lead">{t('shopLead')}</p>
      <h4>{t('secSpecial')}</h4>
      {!save.starterBought && paid && <ProductRow id="first_purchase" save={save} take={take} />}
      {(paid || save.noAds) && <ProductRow id="no_ads_vip" save={save} take={take} />}
      {/* The free track of the pass is open to everyone, store or not. */}
      <ProductRow id="timber_pass" save={save} take={take} onPass={() => setPass(true)} />
      {paid && <ProductRow id="amber_pack" save={save} take={take} />}
      <h4>{t('secMarket')}</h4>
      <article className="item">
        <span className="token wood"><BoxIcon size="60%" /></span>
        <div><h3>{t('freeGift')}</h3>{!free && <p>{t('freeGiftDone')}</p>}</div>
        <button className="mini go price free" disabled={!free} onClick={() => { click(); take(claimFree, t('freeGift')) }}>{t(free ? 'take' : 'done')}</button>
      </article>
      {OFFERS.map((o) => {
        const target = o.id.endsWith('Shards') ? shardTarget(save, o.id.replace('Shards', '') as Slot) : undefined
        const no = offerRefusal(save, o.id)
        return (
          <article className="item" key={o.id}>
            <OfferPicture id={o.id} target={target} />
            <div>
              <h3>{t(`offer_${o.id}`)}</h3>
              <p>{target ? t('forCard', t(`card_${target}`)) : t(o.id === 'amber' ? 'amberNote' : 'toSlot')}</p>
              {no && <p className="warn">{t(`need_${no}`)}</p>}
            </div>
            <button className="mini price" disabled={!!no} onClick={() => { click(); take((s) => buyOffer(s, o.id)) }}>
              {o.gears ? <><GearIcon size="1.1em" />{o.gears}</> : <><AmberIcon size="1.1em" />{o.amber}</>}
            </button>
          </article>
        )
      })}
      {paid && <button className="row restore" onClick={restored.run}><span>{t('restore')}</span><b>↻</b></button>}
      {restored.note && <p className="note" role="status">{restored.note}</p>}
      {pass && <PassModal save={save} act={act} take={take} onClose={closePass} />}
    </section>
  )
}
