/** The shop's popups: the confirm sheet, the chest odds and the Music Box pass. */
import { useState, type ReactNode } from 'react'
import { useApp } from '../../app-context.ts'
import { Modal } from '../../ui/Modal.tsx'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { AmberIcon, GearIcon, KeyIcon, LockIcon } from '../../ui/Icons.tsx'
import { skinArt } from '../../art/workshop.ts'
import { BUNDLES, bundleRefund, isBundle } from '../../game/skins.ts'
import { MONTHLY } from '../../game/perks.ts'
import { isSandbox, purchase, watchAd } from '../../monetization/hooks.ts'
import {
  PASS_STEP, PASS_TIERS, STARTER_AMBER, claimAllPass, claimPass, passReward, passState, passTier, shardTarget,
  type ChestTier, type PassTrack, type Reward,
} from '../../game/meta.ts'
import {
  COMMON_CARDS, PITY, RARE_CARDS, SHOP_CHESTS, VIP_AMBER, ZONE_OFFERS, buyShopChest, chestPrice, gemAmount, grantProduct,
  pityLeft, GEM_TIERS, KEY_PACK, STARTER2,
} from '../../game/shop.ts'
import { click } from '../../audio.ts'
import { CARD_ART, CHEST_ART } from './art.ts'
import { Buy, usePrice, useProductName, type Ask } from './parts.tsx'
import type { Actions } from '../actions.ts'

const usePercent = () => {
  const { lang } = useApp()
  return (v: number) => v.toLocaleString(lang, { style: 'percent', maximumFractionDigits: 1 })
}

/** Exactly what game/shop.ts rolls. */
function Odds({ tier }: { tier: ChestTier }) {
  const { t } = useApp()
  const pct = usePercent()
  const def = SHOP_CHESTS[tier]
  const row = (label: string, value: string) => <tr><th scope="row">{label}</th><td>{value}</td></tr>
  return (
    <table className="odds" data-odds={tier}>
      <tbody>
        {row(t('gears'), `${def.gears[0]}–${def.gears[1]}`)}
        {row(t('stacks'), `${def.stacks} × ${def.shards}`)}
        {row(t('oddsRare'), pct(def.rare))}
        {RARE_CARDS.map((id) => <tr key={id} className="sub"><th scope="row">{t(`card_${id}`)}</th><td>{pct(def.rare / RARE_CARDS.length)}</td></tr>)}
        {row(t('oddsCommon'), pct(1 - def.rare))}
        {COMMON_CARDS.map((id) => <tr key={id} className="sub"><th scope="row">{t(`card_${id}`)}</th><td>{pct((1 - def.rare) / COMMON_CARDS.length)}</td></tr>)}
      </tbody>
    </table>
  )
}

export function OddsModal({ onClose }: { onClose: () => void }) {
  const { t } = useApp()
  return (
    <Modal title={t('odds')} closeLabel={t('close')} onClose={onClose} className="odds-sheet">
      <p className="fine">{t('oddsNote')}</p>
      <p className="fine pity">{t('pityRule', PITY)}</p>
      {(['wood', 'bronze', 'royal'] as const).map((tier) => (
        <section key={tier}>
          <h3>{t(`chest_${tier}`)}</h3>
          <Odds tier={tier} />
        </section>
      ))}
    </Modal>
  )
}

export function ConfirmModal({ ask, save, take, onClose }: Pick<Actions, 'save' | 'take'> & { ask: Ask; onClose: () => void }) {
  const { t } = useApp()
  const price = usePrice()
  const name = useProductName()
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    click()
    setBusy(true)
    if (ask.kind === 'iap') {
      if (await purchase(ask.sku)) take((s, at) => grantProduct(s, ask.sku, at), name(ask.sku))
    } else if (!ask.free || await watchAd('shop_free_chest', save.noAds)) {
      take((s, at) => buyShopChest(s, ask.tier, at, ask.count, ask.free), t(`chest_${ask.tier}`), ask.tier)
    }
    onClose()
  }

  const line = (icon: ReactNode, text: string) => <li>{icon}<span>{text}</span></li>
  const amber = <AmberIcon size="1.3em" />, gears = <GearIcon size="1.3em" />
  const pic = (draw: (typeof CHEST_ART)['wood']) => <span className="pic"><SceneCanvas draw={draw} /></span>

  if (ask.kind === 'iap') {
    const gem = GEM_TIERS.find((g) => g.sku === ask.sku)
    const zone = ZONE_OFFERS.find((z) => z.sku === ask.sku)
    return (
      <Modal title={name(ask.sku)} closeLabel={t('close')} onClose={onClose} className="confirm">
        <p className="fine">{t('contents')}</p>
        <ul className="loot">
          {gem && line(amber, `+${gemAmount(save, gem.sku)} ${t('amber')}`)}
          {zone && <>{line(pic(CHEST_ART.royal), t('chest_royal'))}{line(amber, `+${zone.amber} ${t('amber')}`)}{line(gears, `+${zone.gears} ${t('gears')}`)}</>}
          {ask.sku === 'first_purchase' && <>{line(pic(CARD_ART.ember), t('card_ember'))}{line(amber, `+${STARTER_AMBER} ${t('amber')}`)}{line(pic(CHEST_ART.royal), t('chest_royal'))}</>}
          {ask.sku === 'no_ads_vip' && <>{line(<b>×2</b>, t('p_no_ads_vipd'))}{line(amber, t('vipDaily', VIP_AMBER))}</>}
          {ask.sku === 'timber_pass' && <>{line(pic(CHEST_ART.royal), t('p_timber_passd'))}{line(<KeyIcon size="1.3em" />, t('passKeys'))}{line(pic(skinArt('trail_stardust')), t('passTrail'))}{line(pic(skinArt('cannon_gold')), t('passGold'))}{line(<b>+15%</b>, t('passBonus'))}</>}
          {ask.sku === 'monthly_vip' && <>
            {line(amber, `${t('monthNow')}: +${MONTHLY.amber} ${t('amber')}`)}{line(<KeyIcon size="1.3em" />, `+${MONTHLY.keys} ${t('goldenKey')}`)}
            {line(gears, `${t('monthDaily')}: +${MONTHLY.dailyGears} ${t('gears')} +${MONTHLY.dailyAmber} ${t('amber')}`)}
            {line(<b>×3</b>, `${t('perkAfk')} · ${t('perkQueue')} · ${t('perkEmperor')}`)}
          </>}
          {ask.sku === 'golden_key_pack' && line(<KeyIcon size="1.3em" />, `+${KEY_PACK.keys} ${t('goldenKey')}`)}
          {ask.sku === 'starter_bundle_2' && <>{line(amber, `+${STARTER2.amber} ${t('amber')}`)}{line(<KeyIcon size="1.3em" />, `+${STARTER2.keys} ${t('goldenKey')}`)}{line(pic(CHEST_ART.royal), t('chest_royal'))}</>}
          {isBundle(ask.sku) && <>
            {BUNDLES[ask.sku].skins.map((id) => <li key={id}>{pic(skinArt(id))}<span>{t(`skin_${id}`)}{save.ownedSkins.includes(id) ? ' ✓' : ''}</span></li>)}
            {BUNDLES[ask.sku].keys > 0 && line(<KeyIcon size="1.3em" />, `+${BUNDLES[ask.sku].keys} ${t('goldenKey')}`)}
            {bundleRefund(save.ownedSkins, ask.sku) > 0 && line(amber, t('bundleBack', bundleRefund(save.ownedSkins, ask.sku)))}
          </>}
        </ul>
        {/* The chest in a pack is an ordinary Arena chest. */}
        {(zone || ask.sku === 'first_purchase' || ask.sku === 'starter_bundle_2') && <p className="fine">{t('chestSlotNote')}</p>}
        {isSandbox() && <p className="warn sandbox-note">{t('sandboxNote')}</p>}
        <button className="cta confirm-ok" disabled={busy} onClick={() => void confirm()}>{price(ask.sku)}</button>
        <button className="link confirm-no" onClick={() => { click(); onClose() }}>{t('cancel')}</button>
      </Modal>
    )
  }

  const cost = ask.free ? 0 : chestPrice(ask.tier, ask.count)
  const short = save.amber < cost
  return (
    <Modal title={`${t(`chest_${ask.tier}`)}${ask.count > 1 ? ` ×${ask.count}` : ''}`} closeLabel={t('close')} onClose={onClose} className="confirm">
      {ask.tier === 'royal' && <p className="fine pity">{t('pityLeft', pityLeft(save))}</p>}
      <Odds tier={ask.tier} />
      {short && <p className="warn">{t('need_amber')}</p>}
      <button className="cta confirm-ok" disabled={busy || short} onClick={() => void confirm()}>
        {ask.free ? t('free') : <><AmberIcon size="1em" /> {cost}</>}
      </button>
      <button className="link confirm-no" onClick={() => { click(); onClose() }}>{t('cancel')}</button>
    </Modal>
  )
}

/* ---------- the Music Box pass ---------- */

const PASS_SKINS = { cannon_gold: skinArt('cannon_gold'), trail_stardust: skinArt('trail_stardust') }

function RewardChip({ reward, save }: { reward: Reward; save: Actions['save'] }) {
  const { t } = useApp()
  if ('gears' in reward) return <><GearIcon size="1.3em" />{reward.gears}</>
  if ('amber' in reward) return <><AmberIcon size="1.3em" />{reward.amber}</>
  if ('keys' in reward) return <><KeyIcon size="1.5em" />{reward.keys}</>
  const card = 'shards' in reward ? shardTarget(save, reward.shards) : 'chestnut'
  const art = 'skin' in reward ? PASS_SKINS[reward.skin as keyof typeof PASS_SKINS] : 'chest' in reward ? CHEST_ART[reward.chest] : CARD_ART[card]
  const label = 'skin' in reward ? t(`skin_${reward.skin}`) : 'chest' in reward ? t(`chest_${reward.chest}`) : t(`card_${card}`)
  return <><span className="pic"><SceneCanvas draw={art} label={label} /></span>{'shards' in reward && `+${reward.n}`}</>
}

export function PassModal({ save, take, onAsk, onClose }: Pick<Actions, 'save' | 'take'> & { onAsk: (a: Ask) => void; onClose: () => void }) {
  const { t } = useApp()
  const reached = passTier(save)
  const waiting = Array.from({ length: PASS_TIERS }, (_, i) => i + 1)
    .some((tier) => passState(save, tier, 'free') === 'ready' || passState(save, tier, 'royal') === 'ready')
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
    <Modal title={t('p_timber_pass')} closeLabel={t('close')} onClose={onClose} className="pass-sheet">
      <p>{t('passLead', reached)}</p>
      <span className="bar pass-bar">
        <i style={{ width: `${reached >= PASS_TIERS ? 100 : (save.passPoints % PASS_STEP) * (100 / PASS_STEP)}%` }} />
        <em>{reached >= PASS_TIERS ? t('maxed') : `${save.passPoints % PASS_STEP}/${PASS_STEP}`}</em>
      </span>
      <div className="pass-actions">
        <button className="mini go claim-all" disabled={!waiting} onClick={() => { click(); take(claimAllPass) }}>{t('claimAll')}</button>
        {!save.passPremium && <Buy id="timber_pass" save={save} onAsk={onAsk} />}
      </div>
      <ol className="pass">
        <li className="head"><span /><b>{t('passFree')}</b><b>{t('passRoyal')}</b></li>
        {Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map((tier) => (
          <li key={tier} className={`${tier <= reached ? 'reached' : ''} ${tier === PASS_TIERS ? 'last' : ''}`}>
            <span>{tier}</span>
            {cell(tier, 'free')}
            {cell(tier, 'royal')}
          </li>
        ))}
      </ol>
    </Modal>
  )
}
