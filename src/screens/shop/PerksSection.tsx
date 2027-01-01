/** The privileges: the monthly card, the two lasting packs and the Carpenter Badge. None adds strength. */
import type { ReactNode } from 'react'
import { useApp } from '../../app-context.ts'
import { AmberIcon, BadgeArt, GearIcon, KeyArt, KeyIcon, MonthlyArt, PassArt, VipArt } from '../../ui/Icons.tsx'
import {
  BADGE_STEPS, MONTHLY, MONTH_DAYS, badgeLevel, dailyKeys, monthlyActive, monthlyDaysLeft,
} from '../../game/perks.ts'
import {
  VIP_AMBER, canClaimKeys, canClaimMonthly, canClaimVip, canClaimWeekly, claimKeys, claimMonthly, claimVip, claimWeekly,
} from '../../game/shop.ts'
import { billingAvailable, isSandbox } from '../../monetization/hooks.ts'
import { click } from '../../audio.ts'
import { Buy, usePrice, type Ask } from './parts.tsx'
import type { Actions } from '../actions.ts'

const List = ({ items }: { items: ReactNode[] }) => <ul className="perk-list">{items.map((v, i) => <li key={i}>{v}</li>)}</ul>

export function PerksSection({ save, take, now, onAsk, onPass }: Pick<Actions, 'save' | 'take'> & { now: number; onAsk: (a: Ask) => void; onPass: () => void }) {
  const { t } = useApp()
  const price = usePrice()
  const paid = billingAvailable()
  const active = monthlyActive(save, now)
  const level = badgeLevel(save)
  const next = BADGE_STEPS[level]
  const claim = (label: string, rule: Parameters<Actions['take']>[0], title: string, cls: string) => (
    <button className={`mini go ${cls}`} onClick={() => { click(); take(rule, title) }}>{label}</button>
  )
  return (
    <>
      <p className="key-count"><KeyIcon size="1.5rem" />{t('goldenKey')}: <b>{save.goldenKeys}</b></p>

      <article className="item monthly" data-sku="monthly_vip">
        <header>
          <MonthlyArt />
          <div>
            <h3>{t('p_monthly_vip')}</h3>
            <span className="days-left">{active ? t('daysLeft', monthlyDaysLeft(save, now)) : t('daysLong', MONTH_DAYS)}</span>
          </div>
        </header>
        <p className="gives"><span>{t('monthNow')}</span><b><AmberIcon size="1.1em" />+{MONTHLY.amber}</b><b><KeyIcon size="1.1em" />+{MONTHLY.keys}</b></p>
        <p className="gives"><span>{t('monthDaily')}</span><b><AmberIcon size="1.1em" />+{MONTHLY.dailyAmber}</b><b><GearIcon size="1.1em" />+{MONTHLY.dailyGears}</b></p>
        <List items={[t('perkAfk'), t('perkQueue'), t('perkX3'), t('perkEmperor')]} />
        {active && (canClaimMonthly(save, now)
          ? claim(t('claimToday'), claimMonthly, t('p_monthly_vip'), 'monthly-claim')
          : <button className="mini monthly-claim" disabled>{t('done')}</button>)}
        {paid && (
          <button className="mini gold big buy" onClick={() => { click(); onAsk({ kind: 'iap', sku: 'monthly_vip' }) }}>
            {active ? `${t('renew')} · ` : ''}{price('monthly_vip')}
          </button>
        )}
      </article>

      <article className="item perk-card" data-sku="no_ads_vip">
        <header><VipArt /><h3>{t('p_no_ads_vip')}</h3></header>
        <List items={[t('p_no_ads_vipd'), t('vipDaily', VIP_AMBER), t('perkChest', 15), t('perkReroll', 20), t('perkTrial'), t('perkFrame')]} />
        {save.noAds ? (
          <button className="mini go vip-claim" disabled={!canClaimVip(save, now)} onClick={() => { click(); take(claimVip, t('vipTitle')) }}>
            {t(canClaimVip(save, now) ? 'claimToday' : 'done')}
          </button>
        ) : paid && <Buy id="no_ads_vip" save={save} onAsk={onAsk} big />}
      </article>

      <article className="item perk-card" data-sku="timber_pass">
        <header><PassArt /><h3>{t('p_timber_pass')}</h3></header>
        <List items={[t('passKeys'), t('passTrail'), t('passGold'), t('passBonus')]} />
        <button className="mini pass-open" onClick={() => { click(); onPass() }}>{t('passOpen')}</button>
        {(paid || save.passPremium) && <Buy id="timber_pass" save={save} onAsk={onAsk} />}
      </article>

      <article className="item badge-card" data-badge={level}>
        <header>
          <BadgeArt level={level} />
          <div>
            <h3>{t('badgeTitle')}</h3>
            <b className="vip-lv">{t('badgeLv', level)}</b>
          </div>
        </header>
        <span className="bar badge-bar">
          <i style={{ width: `${next ? (save.perkPoints / next) * 100 : 100}%` }} />
          <em>{next ? `${save.perkPoints}/${next}` : t('maxed')}</em>
        </span>
        <p className="fine">{t('badgeHow')}</p>
        <ol className="badge-steps">
          {BADGE_STEPS.map((at, i) => (
            <li key={at} className={i < level ? 'open' : ''} data-step={i + 1}>
              <b>{i < level ? '✓' : i + 1}</b>
              <span>{t(`badge${(i + 1) as 1 | 2 | 3 | 4 | 5 | 6}`)}</span>
              <small>{at}</small>
            </li>
          ))}
        </ol>
        {canClaimKeys(save, now) && claim(`${t('claimKeys')} +${dailyKeys(save)}`, claimKeys, t('goldenKey'), 'keys-claim')}
        {canClaimWeekly(save, now) && claim(t('weeklyChest'), claimWeekly, t('weeklyChest'), 'weekly-claim')}
      </article>
      <div className="key-strip"><KeyArt /><p>{t('keyNote')}</p></div>
      {isSandbox() && <p className="note">{t('sandboxNote')}</p>}
    </>
  )
}
