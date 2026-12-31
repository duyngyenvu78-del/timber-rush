import { useMemo, useState } from 'react'
import { useApp } from '../app-context.ts'
import { SceneCanvas } from '../ui/SceneCanvas.tsx'
import { AmberIcon, GearIcon, LockIcon } from '../ui/Icons.tsx'
import { clock, useNow } from '../ui/useNow.ts'
import { cardArt, chestArt, foeArt, musicBoxShelf, workshopRoom, type Foe } from '../art/workshop.ts'
import { STORY } from '../data/story.ts'
import { LEVELS, getLevel } from '../game/levels.ts'
import { cardMods } from '../game/arsenal.ts'
import {
  AFK_CAP, AREAS, CARD_GROUPS, MAX_LEVEL, OFFERS, WORK_ITEMS, WORK_MAX, afkElapsed, afkPending, afkRate, buyOffer, canUpgrade,
  cardCost, claimAfk, equipCard, offerRefusal, shardTarget, upgradeCard, upgradeWork, workCost,
  type CardId, type OfferId, type Slot,
} from '../game/meta.ts'
import { click } from '../audio.ts'
import type { Actions } from './actions.ts'

/* ---------- market ---------- */

function OfferPicture({ id, target }: { id: OfferId; target?: CardId }) {
  if (id === 'amber') return <span className="token amber"><AmberIcon size="60%" /></span>
  const draw = target ? cardArt(target) : chestArt(id.replace('Chest', '') as 'wood' | 'bronze' | 'royal', false)
  return <span className="token plain"><SceneCanvas draw={draw} /></span>
}

export function ShopTab({ save, take }: Actions) {
  const { t } = useApp()
  return (
    <section className="page">
      <h2>{t('tabShop')}</h2>
      <p className="lead">{t('shopLead')}</p>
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
    </section>
  )
}

/* ---------- cards ---------- */

function CardRow({ id, slot, save, act }: Actions & { id: CardId; slot: Slot }) {
  const { t } = useApp()
  const card = save.cards[id]
  const art = useMemo(() => cardArt(id), [id])
  const cost = cardCost(card.level)
  const inUse = save.equipped[slot] === id
  const level = Math.max(1, card.level)
  const mods = cardMods('wood', level, level, level)
  const pct = (v: number) => Math.round((v - 1) * 100)
  const stats = slot === 'cannon' ? t('statFire', pct(1 / mods.every))
    : slot === 'soldier' ? t('statHp', pct(mods.unit))
      : `${t('statPower', pct(mods.champ))} · ${t('statRage', pct(mods.rage))}`
  return (
    <article className={`card ${inUse ? 'in-use' : ''} ${card.level ? '' : 'locked'}`} data-card={id}>
      <span className="pic"><SceneCanvas draw={art} label={t(`card_${id}`)} />{!card.level && <LockIcon size="1.4em" />}</span>
      <div className="info">
        <h3>{t(`card_${id}`)}</h3>
        <p>{t(`note_${id}`)}</p>
        <p className="stat">{card.level ? `${t('lv', card.level)}/${MAX_LEVEL} · ${stats}` : t('locked')}</p>
        {card.level < MAX_LEVEL && (
          <span className="bar" title={t('shards')}>
            <i style={{ width: `${Math.min(1, card.shards / cost.shards) * 100}%` }} />
            <em>{t('shards')} {card.shards}/{cost.shards}</em>
          </span>
        )}
      </div>
      <div className="buttons">
        {card.level > 0 && (
          <button className="mini equip" disabled={inUse} onClick={() => { click(); act((s) => equipCard(s, id)) }}>{t(inUse ? 'equipped' : 'equip')}</button>
        )}
        {card.level < MAX_LEVEL ? (
          <button className="mini go up" disabled={!canUpgrade(save, id)} onClick={() => { click(); act((s, at) => upgradeCard(s, id, at)) }}>
            <span>{t(card.level ? 'upgrade' : 'unlock')}</span>
            <span><GearIcon size="1em" />{cost.gears}</span>
          </button>
        ) : <b className="max">{t('maxed')}</b>}
      </div>
    </article>
  )
}

const GROUPS = [['cannon', 'groupCannon'], ['soldier', 'groupSoldier'], ['champ', 'groupChamp']] as const

export function CardsTab(actions: Actions) {
  const { t } = useApp()
  return (
    <section className="page">
      <h2>{t('tabCards')}</h2>
      <p className="lead">{t('cardsLead')}</p>
      {GROUPS.map(([slot, title]) => (
        <div className="group" key={slot}>
          <h4>{t(title)}</h4>
          {CARD_GROUPS[slot].map((id) => <CardRow key={id} id={id} slot={slot} {...actions} />)}
        </div>
      ))}
    </section>
  )
}

/* ---------- workshop ---------- */

export function WorkshopTab({ save, act, take }: Actions) {
  const { t, lang } = useApp()
  const now = useNow()
  const openArea = getLevel(save.level).area
  const [area, setArea] = useState(openArea)
  const levels = save.workshopLevels[area - 1]
  const count = save.springs.length
  // Keyed on the levels as text: the save is re-read after every action.
  const key = levels.join('')
  const room = useMemo(() => workshopRoom(area, [...key].map(Number), count), [area, key, count])
  const pending = afkPending(save, now)
  const elapsed = afkElapsed(save, now)
  return (
    <div className="workshop">
      <div className="areas" role="tablist">
        {Array.from({ length: AREAS }, (_, i) => i + 1).map((n) => (
          <button key={n} role="tab" aria-selected={n === area} className={n === area ? 'on' : ''} disabled={n > openArea}
            aria-label={STORY[lang].areas[n - 1]} onClick={() => { click(); setArea(n) }}>
            {n > openArea ? <LockIcon size="1.1em" /> : n}
          </button>
        ))}
      </div>
      <div className="diorama">
        <SceneCanvas draw={room} className="fill" label={STORY[lang].areas[area - 1]} />
        <div className="area-sign">{STORY[lang].areas[area - 1]}</div>
      </div>
      <div className="afk">
        <div>
          <b>{clock(elapsed >= AFK_CAP ? AFK_CAP : Math.floor(elapsed / 1000) * 1000)} / {clock(AFK_CAP)}</b>
          <small><GearIcon size="1em" />+{pending} · {t('perHour', afkRate(save))}</small>
        </div>
        <button className="mini go harvest" disabled={!pending} onClick={() => { click(); take(claimAfk, t('harvested')) }}>{t('harvest')}</button>
      </div>
      <div className="parts">
        {WORK_ITEMS.map((item, i) => {
          const level = levels[i]
          const full = level >= WORK_MAX
          return (
            <button key={item} className="part" data-part={item} disabled={full || save.gears < workCost(area, level)}
              onClick={() => { click(); act((s, at) => upgradeWork(s, area, i, getLevel(s.level).area, at)) }}>
              <strong>{t(`part_${item}`)}</strong>
              <span className="pips" aria-label={t('lv', level)}>{[0, 1, 2].map((k) => <i key={k} className={k < level ? 'on' : ''} />)}</span>
              <span className="cost">{full ? t('maxed') : <><GearIcon size="1em" />{workCost(area, level)}</>}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- journal ---------- */

const firstLevel = (test: (l: (typeof LEVELS)[number]) => boolean) => LEVELS.find(test)?.id ?? 1
/** Where the journal first learns of each foe. */
const FOES: { id: 'enemy' | 'armored' | 'bomber'; level: number }[] = [
  { id: 'enemy', level: 1 },
  { id: 'armored', level: firstLevel((l) => !!l.boss || l.spawners.some((s) => s.kind === 'armored')) },
  { id: 'bomber', level: firstLevel((l) => !!l.boss?.kami) },
]
const BOSSES = LEVELS.flatMap((l) => (l.boss ? [{ id: l.boss.kind, level: l.id }] : []))

function FoeRow({ id, level, seen, name, note }: { id: Foe; level: number; seen: boolean; name: string; note: string }) {
  const { t } = useApp()
  const art = useMemo(() => foeArt(id), [id])
  return (
    <article className={`item ${seen ? '' : 'locked'}`}>
      <span className="token portrait">{seen ? <SceneCanvas draw={art} label={name} /> : <LockIcon size="50%" />}</span>
      <div><h3>{seen ? name : t('unmet')}</h3><p>{seen ? note : t('fromLevel', level)}</p></div>
    </article>
  )
}

export function BookTab({ save }: Actions) {
  const { t, lang } = useApp()
  const story = STORY[lang]
  const here = getLevel(save.level).area - 1
  const count = save.springs.length
  const shelf = useMemo(() => musicBoxShelf(count), [count])
  return (
    <section className="page">
      <h2>{t('tabBook')}</h2>
      <p className="lead">{t('bookLead')}</p>
      <h4>{t('bookPieces', count)}</h4>
      <div className="paper shelf"><SceneCanvas draw={shelf} label={t('musicBox')} /></div>
      <h4>{t('bookFoes')}</h4>
      {FOES.map((f) => <FoeRow key={f.id} {...f} seen={save.level >= f.level} name={t(`foe_${f.id}`)} note={t(`foe_${f.id}d`)} />)}
      <h4>{t('bookBosses')}</h4>
      {BOSSES.map((b) => <FoeRow key={b.id} {...b} seen={save.level >= b.level} name={t(`boss_${b.id}`)} note={t(`boss_${b.id}d`)} />)}
      <h4>{t('bookStory')}</h4>
      <div className="paper"><h3>{story.title}</h3><p>{story.synopsis}</p></div>
      <h4>{t('bookAreas')}</h4>
      {story.areas.map((name, i) => (
        <article className={`item ${i > here ? 'locked' : ''}`} key={name}>
          <span className="token wood">{i > here ? <LockIcon size="55%" /> : <b>{i + 1}</b>}</span>
          <div>
            <h3>{name}{i >= here && <em>{t(i > here ? 'bookLocked' : 'bookHere')}</em>}</h3>
            <p>{story.areaNotes[i]}</p>
          </div>
        </article>
      ))}
    </section>
  )
}
