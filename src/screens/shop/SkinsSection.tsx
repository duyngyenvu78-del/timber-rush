/** The wardrobe: a live stage on top, then the collector track, the filter chips and the tiles. */
import { useMemo, useState } from 'react'
import { useApp } from '../../app-context.ts'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { Modal } from '../../ui/Modal.tsx'
import { RewardMark } from '../../ui/RewardMark.tsx'
import { useReward } from '../../ui/useReward.ts'
import { AmberIcon, KeyIcon, LockIcon, TrophyArt } from '../../ui/Icons.tsx'
import { skinArt, stageScene } from '../../art/workshop.ts'
import {
  BUNDLES, BUNDLE_OFF, BUNDLE_SKUS, COLLECTOR, RARITY, SKINS_OF, SKIN_IDS, SKIN_KINDS, collectorPoints, kindOf, lookWith,
  type BundleSku, type Look, type SkinId, type SkinKind,
} from '../../game/skins.ts'
import { SKIN_PRICE, buySkin, claimCollector, collectorReady, equipSkin, freeTrialLeft, lookOf, takeFreeTrial } from '../../game/shop.ts'
import { monthlyActive } from '../../game/perks.ts'
import { adsAvailable, billingAvailable } from '../../monetization/hooks.ts'
import { click } from '../../audio.ts'
import { Buy, type Ask } from './parts.tsx'
import type { Actions, Trial } from '../actions.ts'

const SKIN_ART = Object.fromEntries(SKIN_IDS.map((id) => [id, skinArt(id)])) as Record<SkinId, ReturnType<typeof skinArt>>
const FILTERS = ['combo', ...SKIN_KINDS] as const
type Filter = (typeof FILTERS)[number]
const CHIP = { combo: 'chipCombo', cannon: 'chipCannon', trail: 'chipTrail', unit: 'chipUnit', squirrel: 'chipSquirrel', champ: 'chipChamp' } as const
const worn = (look: Look, id: SkinId) => look[kindOf(id)] === id

type Props = Pick<Actions, 'save' | 'act' | 'take'> & { now: number; onPass: () => void; onPerks: () => void; onAsk: (a: Ask) => void; onFight: (level: number, trial?: Trial) => void }

function SkinTile({ id, seen, save, act, now, onSee, onPass, onPerks }: Props & { id: SkinId; seen: boolean; onSee: () => void }) {
  const { t } = useApp()
  const owned = save.ownedSkins.includes(id)
  const lent = !owned && id === 'squirrel_emperor' && monthlyActive(save, now)
  const on = worn(lookOf(save, now), id)
  const price = SKIN_PRICE[id]
  const rarity = RARITY[id]
  return (
    <article className={`item stack skin-tile ${rarity} ${on ? 'in-use' : ''} ${seen ? 'seen' : ''}`} data-skin={id}>
      <button className="pic" aria-pressed={seen} aria-label={t(`skin_${id}`)} onClick={() => { click(); onSee() }}>
        <SceneCanvas draw={SKIN_ART[id]} />
      </button>
      <span className={`rarity ${rarity}`}>{t(`rarity_${rarity}`)}</span>
      <h3>{t(`skin_${id}`)}</h3>
      {lent && <p>{t('lent')}</p>}
      {owned || lent ? (
        <button className="mini equip" disabled={on} onClick={() => { click(); onSee(); act((s, at) => equipSkin(s, id, at)) }}>{t(on ? 'equipped' : 'equip')}</button>
      ) : price !== undefined ? (
        <button className="mini price buy-skin" disabled={save.amber < price} onClick={() => { click(); onSee(); act((s) => buySkin(s, id)) }}>
          {t('buy')} <AmberIcon size="1.1em" />{price}
        </button>
      ) : (
        <button className="mini from-pass" onClick={() => { click(); (id === 'cannon_master' ? onPerks : onPass)() }}>
          <LockIcon size="1em" />{id === 'cannon_master' ? t('badgeLv', 6) : t('fromPass')}
        </button>
      )}
      {id === 'trail_stardust' && !owned && <p className="also">{t('passAt', 10)}</p>}
    </article>
  )
}

function Bundle({ sku, seen, save, onSee, onAsk }: Pick<Props, 'save' | 'onAsk'> & { sku: BundleSku; seen: boolean; onSee: () => void }) {
  const { t } = useApp()
  const { skins, keys } = BUNDLES[sku]
  return (
    <article className={`item bundle ${seen ? 'seen' : ''}`} data-sku={sku}>
      <span className="ribbon-tag">−{BUNDLE_OFF}%</span>
      <h3>{t(`p_${sku}`)}</h3>
      <button className="pics" aria-pressed={seen} aria-label={t(`p_${sku}`)} onClick={() => { click(); onSee() }}>
        {skins.map((id) => (
          <span key={id} className={`pic ${RARITY[id]}`}>
            <SceneCanvas draw={SKIN_ART[id]} />
            {save.ownedSkins.includes(id) && <b className="have">✓</b>}
          </span>
        ))}
        {keys > 0 && <span className="pic keys"><KeyIcon size="1.7rem" /><small>×{keys}</small></span>}
      </button>
      <p>{skins.map((id) => t(`skin_${id}`)).join(' · ')}</p>
      {billingAvailable() && <Buy id={sku} save={save} onAsk={onAsk} big />}
    </article>
  )
}

function Collector({ save, take }: Pick<Actions, 'save' | 'take'>) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const points = collectorPoints(save.ownedSkins)
  const next = COLLECTOR.find((c) => !save.collectorClaimed.includes(c.at))
  const ready = !!collectorReady(save)
  return (
    <>
      <button className={`collector ${ready ? 'ready' : ''}`} onClick={() => { click(); setOpen(true) }}>
        <TrophyArt />
        <span>{t('collector')}</span>
        <span className="bar"><i style={{ width: `${Math.min(100, (points / (next?.at ?? points)) * 100)}%` }} /><em>{next ? `${Math.min(points, next.at)}/${next.at}` : points}</em></span>
      </button>
      {open && (
        <Modal title={t('collector')} closeLabel={t('close')} onClose={() => setOpen(false)} className="collector-sheet">
          <p className="fine">{t('collectorLead')}</p>
          <ul className="quests">
            {COLLECTOR.map((c) => (
              <li key={c.at}>
                <div>
                  <strong>{c.at} ★</strong>
                  <span className="reward">
                    {c.amber && <><AmberIcon size="1em" />{c.amber}</>}
                    {c.keys && <><KeyIcon size="1em" />{c.keys}</>}
                    {c.frame && <em className={`frame-chip ${c.frame}`}>{t(`frame_${c.frame}`)}</em>}
                  </span>
                </div>
                <button className="mini go" disabled={collectorReady(save)?.at !== c.at} onClick={() => { click(); setOpen(false); take(claimCollector, t('collector')) }}>
                  {t(save.collectorClaimed.includes(c.at) ? 'done' : 'take')}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  )
}

export function SkinsSection(props: Props) {
  const { save, act, now, onFight } = props
  const { t } = useApp()
  const reward = useReward(save.noAds)
  const [filter, setFilter] = useState<Filter>('combo')
  /** What is on the stage beyond the equipped set, and the piece named under it. */
  const [tried, setTried] = useState<{ look: Look; id?: SkinId; bundle?: BundleSku }>({ look: {} })
  const look: Look = { ...lookOf(save, now), ...tried.look }
  const key = `${look.cannon}|${look.trail}|${look.unit}|${look.squirrel}|${look.champ}`
  const stage = useMemo(() => stageScene(look), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const focus = tried.id ?? look.cannon!
  const free = freeTrialLeft(save, now)
  // The commander never enters the field, so there is nothing to try in a battle.
  const playable = kindOf(focus) !== 'squirrel' && !worn(lookOf(save, now), focus) && (free || save.noAds || adsAvailable())
  const tryOut = () => {
    const go = () => onFight(save.level, { skin: focus })
    click()
    if (free) { act(takeFreeTrial); go() } else void reward('trial_skin', go)
  }
  const see = (id: SkinId) => setTried((v) => ({ look: lookWith(v.bundle ? {} : v.look, id), id }))
  return (
    <>
      <div className="stage" data-focus={focus}>
        <SceneCanvas draw={stage} label={t(`skin_${focus}`)} />
        <div className="stage-plate">
          <span className={`rarity ${RARITY[focus]}`}>{t(`rarity_${RARITY[focus]}`)}</span>
          <b>{tried.bundle ? t(`p_${tried.bundle}`) : t(`skin_${focus}`)}</b>
          {playable && !tried.bundle && (
            <button className="mini go try-skin" onClick={tryOut}>
              {free ? t('tryFree') : <><RewardMark noAds={save.noAds} />{t('trySkin')}</>}
            </button>
          )}
        </div>
      </div>
      <Collector save={save} take={props.take} />
      <div className="filters" role="tablist">
        {FILTERS.map((id) => (
          <button key={id} role="tab" data-filter={id} aria-selected={filter === id} onClick={() => { click(); setFilter(id) }}>{t(CHIP[id])}</button>
        ))}
      </div>
      {filter === 'combo' ? BUNDLE_SKUS.map((sku) => (
        <Bundle key={sku} sku={sku} save={save} onAsk={props.onAsk} seen={tried.bundle === sku}
          onSee={() => setTried({ look: BUNDLES[sku].skins.reduce(lookWith, {}), id: BUNDLES[sku].skins[0], bundle: sku })} />
      )) : (
        <div className="duo">
          {SKINS_OF[filter as SkinKind].map((id) => <SkinTile key={id} {...props} id={id} seen={tried.id === id} onSee={() => see(id)} />)}
        </div>
      )}
      <p className="note">{t('skinNote')}</p>
    </>
  )
}
