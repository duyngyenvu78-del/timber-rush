import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.ts'
import { AmberArt, AmberIcon, BundleArt, ChestArt, GearBagArt, GiftArt, GearIcon, KeyArt, KeyIcon, MonthlyArt, PassArt, VipArt } from '../ui/Icons.tsx'
import { TabHead } from '../ui/TabHead.tsx'
import { clock, useNow } from '../ui/useNow.ts'
import { STARTER_AMBER, dayKey, restorePurchases } from '../game/meta.ts'
import {
  GEAR_BAGS, GEM_TIERS, KEY_PACK, STARTER2, VIP_AMBER, buyGears, buyKeys, canClaimVip, claimDailyGift, claimVip, dailyGift, gemAmount, openZoneOffer,
  rollShopDay, zoneOffer,
} from '../game/shop.ts'
import { billingAvailable, restore } from '../monetization/hooks.ts'
import { click } from '../audio.ts'
import { ConfirmModal, OddsModal, PassModal } from './shop/modals.tsx'
import { ChestsSection } from './shop/ChestsSection.tsx'
import { MarketSection } from './shop/MarketSection.tsx'
import { SkinsSection } from './shop/SkinsSection.tsx'
import type { ShopGoto } from '../ui/WardrobeModal.tsx'
import { PerksSection } from './shop/PerksSection.tsx'
import { Buy, useProductName, type Ask } from './shop/parts.tsx'
import type { Actions, Trial } from './actions.ts'

export const SHOP_TABS = ['deals', 'perks', 'skins', 'chests', 'market', 'currency'] as const
export type ShopSection = (typeof SHOP_TABS)[number]
const LABEL = { deals: 'subDeals', perks: 'subPerks', chests: 'subChests', market: 'subMarket', currency: 'subCurrency', skins: 'subSkins' } as const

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

function KeyPack({ save, take, onAsk }: Pick<Actions, 'save' | 'take'> & { onAsk: (a: Ask) => void }) {
  const { t } = useApp()
  return (
    <article className="item key-pack" data-sku="golden_key_pack">
      <KeyArt />
      <div><h3>{t('p_golden_key_pack')}</h3><p>{t('keyNote')}</p></div>
      <div className="key-buys">
        {billingAvailable() && <Buy id="golden_key_pack" save={save} onAsk={onAsk} />}
        <button className="mini price buy-keys" disabled={save.amber < KEY_PACK.amber} onClick={() => { click(); take(buyKeys, t('goldenKey')) }}>
          <AmberIcon size="1.1em" />{KEY_PACK.amber}
        </button>
      </div>
    </article>
  )
}

function Deals({ save, take, now, onAsk, onPass, onPerks }: Actions & { now: number; onAsk: (a: Ask) => void; onPass: () => void; onPerks: () => void }) {
  const { t } = useApp()
  const name = useProductName()
  const paid = billingAvailable()
  const vip = paid || save.noAds
  const claimed = save.dailyFreeGiftClaimed
  const gift = dailyGift(now)
  const zone = paid ? zoneOffer(save, now) : null
  return (
    <>
      <article className="item gift" data-gift>
        <GiftArt />
        <div>
          <h3>{t('freeGift')}</h3>
          <p className="gift-what">
            {gift.gears ? <><GearIcon size="1.1em" />+{gift.gears}</> : <><AmberIcon size="1.1em" />+{gift.amber}</>}
          </p>
          {claimed && <p>{t('freeGiftDone')}</p>}
        </div>
        <button className="mini go free" disabled={claimed} onClick={() => { click(); take(claimDailyGift, t('freeGift')) }}>{t(claimed ? 'done' : 'take')}</button>
      </article>
      {!save.starterBought && paid && (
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
          <Buy id="first_purchase" save={save} onAsk={onAsk} big />
        </article>
      )}
      {save.starterBought && !save.starter2Bought && paid && (
        <article className="item hero starter2" data-sku="starter_bundle_2">
          <BundleArt />
          <div>
            <h3>{t('p_starter_bundle_2')}</h3>
            <ul>
              <li><AmberIcon size="1.1em" />+{STARTER2.amber}</li>
              <li><KeyIcon size="1.1em" />+{STARTER2.keys}</li>
              <li>{t('chest_royal')}</li>
            </ul>
          </div>
          <Buy id="starter_bundle_2" save={save} onAsk={onAsk} big />
        </article>
      )}
      <div className={`duo ${vip ? '' : 'single'}`}>
        {vip && (
          <article className="item stack product" data-sku="no_ads_vip">
            <VipArt />
            <h3>{t('vipTitle')}</h3>
            <p>{t('vipShort')}</p>
            <p className="perk">{t('vipDaily', VIP_AMBER)}</p>
            {save.noAds ? (
              <button className="mini go vip-claim" disabled={!canClaimVip(save, now)} onClick={() => { click(); take(claimVip, t('vipTitle')) }}>
                {t(canClaimVip(save, now) ? 'claimToday' : 'done')}
              </button>
            ) : <Buy id="no_ads_vip" save={save} onAsk={onAsk} />}
          </article>
        )}
        {/* The free track of the pass is open to everyone, store or not. */}
        <article className="item stack product" data-sku="timber_pass">
          <PassArt />
          <h3>{t('p_timber_pass')}</h3>
          <p>{t('passShort')}</p>
          <button className="mini pass-open" onClick={() => { click(); onPass() }}>{t('passOpen')}</button>
          {(paid || save.passPremium) && <Buy id="timber_pass" save={save} onAsk={onAsk} />}
        </article>
      </div>
      <button className="item perks-link" onClick={() => { click(); onPerks() }}>
        <MonthlyArt />
        <span><b>{t('p_monthly_vip')}</b><small>{t('perksTeaser')}</small></span>
        <i aria-hidden="true">›</i>
      </button>
      {paid && <KeyPack save={save} take={take} onAsk={onAsk} />}
      {zone && (
        <article className="item hero zone" data-sku={zone.sku}>
          <span className="ribbon-tag timer">{t('endsIn', clock(zone.left))}</span>
          <ChestArt tier="royal" />
          <div>
            <h3>{name(zone.sku)}</h3>
            <ul>
              <li>{t('chest_royal')}</li>
              <li><AmberIcon size="1.1em" />+{zone.amber}</li>
              <li><GearIcon size="1.1em" />+{zone.gears}</li>
            </ul>
          </div>
          <Buy id={zone.sku} save={save} onAsk={onAsk} big />
        </article>
      )}
    </>
  )
}

function Currency({ save, take, onAsk }: Pick<Actions, 'save' | 'take'> & { onAsk: (a: Ask) => void }) {
  const { t } = useApp()
  return (
    <>
      {billingAvailable() && (
        <>
          <h4>{t('amber')}</h4>
          <div className="duo gems-grid">
            {GEM_TIERS.map((g, i) => (
              <article key={g.sku} className="item stack gems" data-sku={g.sku}>
                {!save.purchasedGemTiers.includes(g.sku) && <em>{t('firstDouble')}</em>}
                <AmberArt pile={i > 0} />
                <strong>+{gemAmount(save, g.sku)}</strong>
                <span className={`tag ${g.tag ?? 'none'}`}>{g.tag ? t(g.tag) : ''}</span>
                <Buy id={g.sku} save={save} onAsk={onAsk} />
              </article>
            ))}
          </div>
        </>
      )}
      <h4>{t('goldenKey')} · {save.goldenKeys}</h4>
      <KeyPack save={save} take={take} onAsk={onAsk} />
      <h4>{t('gearBags')}</h4>
      <div className="duo">
        {GEAR_BAGS.map((bag, i) => (
          <article key={bag.gears} className="item stack gems" data-bag={bag.gears}>
            <GearBagArt big={i > 0} />
            <strong>+{bag.gears}</strong>
            <h3>{t('gears')}</h3>
            <button className="mini price" disabled={save.amber < bag.amber} onClick={() => { click(); take((s) => buyGears(s, i)) }}>
              <AmberIcon size="1.1em" />{bag.amber}
            </button>
          </article>
        ))}
      </div>
    </>
  )
}

export function ShopTab(actions: Actions & { section: ShopSection; onSection: (s: ShopSection) => void; onFight: (level: number, trial?: Trial) => void
  goto?: ShopGoto | null; onWardrobe: () => void
}) {
  const { save, act, take, section, onSection } = actions
  const { t } = useApp()
  const now = useNow()
  const [ask, setAsk] = useState<Ask | null>(null)
  const [sheet, setSheet] = useState<'pass' | 'odds' | null>(null)
  const closeAsk = useCallback(() => setAsk(null), [])
  const closeSheet = useCallback(() => setSheet(null), [])
  const restored = useRestore(actions)
  const page = useRef<HTMLElement>(null)
  const chips = useRef<HTMLDivElement>(null)

  // A new day restocks the shop even while it is open; an area already won gets its offer on the first visit.
  const stale = dayKey(now) > save.shopDailyDate
  useEffect(() => { if (stale) act(rollShopDay) }, [stale, act])
  useEffect(() => act(openZoneOffer), [act])
  useEffect(() => {
    page.current!.scrollTop = 0
    chips.current!.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [section])

  return (
    <section className="page shop" ref={page} data-section={section}>
      <TabHead title={t('tabShop')}>
        {!save.dailyFreeGiftClaimed && (
          <button className="badge" onClick={() => { click(); onSection('deals') }}><GiftArt />{t('giftReady')}</button>
        )}
      </TabHead>
      <div className="subtabs" role="tablist" ref={chips}>
        {SHOP_TABS.map((id) => (
          <button key={id} role="tab" data-sub={id} aria-selected={section === id} onClick={() => { click(); onSection(id) }}>{t(LABEL[id])}</button>
        ))}
      </div>
      {section === 'deals' && <Deals save={save} act={act} take={take} now={now} onAsk={setAsk} onPass={() => setSheet('pass')} onPerks={() => onSection('perks')} />}
      {section === 'perks' && <PerksSection save={save} take={take} now={now} onAsk={setAsk} onPass={() => setSheet('pass')} />}
      {section === 'chests' && <ChestsSection save={save} now={now} onAsk={setAsk} />}
      {section === 'market' && <MarketSection save={save} act={act} take={take} now={now} />}
      {section === 'currency' && <Currency save={save} take={take} onAsk={setAsk} />}
      {section === 'skins' && (
        <SkinsSection goto={actions.goto} onWardrobe={actions.onWardrobe} save={save} act={act} take={take} now={now} onAsk={setAsk} onFight={actions.onFight}
          onPass={() => setSheet('pass')} onPerks={() => onSection('perks')} />
      )}
      <footer className="shop-foot">
        {billingAvailable() && <button className="restore" onClick={restored.run}>↻ {t('restore')}</button>}
        <button className="odds-open" onClick={() => { click(); setSheet('odds') }}>{t('odds')}</button>
      </footer>
      {restored.note && <p className="note" role="status">{restored.note}</p>}
      {sheet === 'pass' && <PassModal save={save} take={take} onAsk={setAsk} onClose={closeSheet} />}
      {sheet === 'odds' && <OddsModal onClose={closeSheet} />}
      {ask && <ConfirmModal ask={ask} save={save} take={take} onClose={closeAsk} />}
    </section>
  )
}
