/**
 * The wardrobe: everything the player can put on, one tap away from the lobby. A live stage on top, one row of
 * groups, then the sets or the pieces (what the player has comes first). Looks only: nothing here changes a battle.
 */
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.ts'
import { Modal } from './Modal.tsx'
import { SceneCanvas } from './SceneCanvas.tsx'
import { SkinPreviewStage } from './SkinPreviewStage.tsx'
import { SKIN_ART } from '../screens/shop/art.ts'
import {
  BUNDLES, BUNDLE_SKUS, RARITY, SKINS_OF, SKIN_IDS, kindOf, lookWith, type BundleSku, type Look, type SkinId, type SkinKind,
} from '../game/skins.ts'
import {
  canWear, comboReady, comboWorn, equipCombo, equipSkin, freeTrialLeft, lookOf, randomizeEquipped, resetDefaultSkins, takeFreeTrial,
} from '../game/shop.ts'
import { click } from '../audio.ts'
import type { Actions, Trial } from '../screens/actions.ts'

export const WARD_TABS = ['combo', 'squirrel', 'cannon', 'trail', 'unit', 'champ'] as const
export type WardTab = (typeof WARD_TABS)[number]
const LABEL = { combo: 'wardSets', squirrel: 'chipSquirrel', cannon: 'chipCannon', trail: 'wardTrail', unit: 'chipUnit', champ: 'chipChamp' } as const
/** Where "see it in the shop" lands. */
export type ShopGoto = { filter: 'combo' | SkinKind; id?: SkinId; bundle?: BundleSku }

type Props = Pick<Actions, 'save' | 'act'> & {
  start: WardTab
  now: number
  onClose: () => void
  onShop: (to: ShopGoto) => void
  onFight: (level: number, trial?: Trial) => void
}

export function WardrobeModal({ save, act, start, now, onClose, onShop, onFight }: Props) {
  const { t } = useApp()
  const [tab, setTab] = useState<WardTab>(start)
  const [onlyMine, setOnlyMine] = useState(false)
  /** What is being looked at on the stage, over the equipped set. */
  const [tried, setTried] = useState<{ look: Look; id?: SkinId; bundle?: BundleSku }>({ look: {} })
  const chips = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    list.current!.scrollTop = 0
    chips.current!.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab, onlyMine])

  const worn: Look = lookOf(save, now)
  const look: Look = { ...worn, ...tried.look }
  const mine = (id: SkinId) => canWear(save, id, now)
  const free = freeTrialLeft(save, now)
  // Nothing picked yet: name what is worn in the group being browsed (the commander, for the sets).
  const named: SkinId = tried.id ?? look[tab === 'combo' ? 'squirrel' : tab] ?? SKINS_OF[tab === 'combo' ? 'squirrel' : tab][0]
  const title = tried.bundle ? t(`p_${tried.bundle}`) : t(`skin_${named}`)
  // Sorted by what is had only: putting something on never makes a card jump away from the finger.
  const pieces = tab === 'combo' ? [] : SKINS_OF[tab].filter((id) => !onlyMine || mine(id)).sort((a, b) => Number(mine(b)) - Number(mine(a)))
  const sets = tab !== 'combo' ? [] : BUNDLE_SKUS.filter((sku) => !onlyMine || comboReady(save, sku, now))
    .sort((a, b) => Number(comboReady(save, b, now)) - Number(comboReady(save, a, now)))
  const preview = (id: SkinId) => { click(); setTried((v) => ({ look: lookWith(v.bundle ? {} : v.look, id), id })) }
  const previewSet = (sku: BundleSku) => { click(); setTried({ look: BUNDLES[sku].skins.reduce(lookWith, {}), bundle: sku }) }
  const tryOut = (id: SkinId) => {
    click()
    act(takeFreeTrial)
    onFight(save.level, { skin: id })
  }

  return (
    <Modal title={t('wardrobe')} closeLabel={t('close')} onClose={onClose} className="wardrobe"
      aside={<span className="ward-count">{t('wardOwned', `${SKIN_IDS.filter(mine).length}/${SKIN_IDS.length}`)}</span>}>
      <SkinPreviewStage look={look} label={title}>
        <div className="stage-plate"><b>{title}</b></div>
      </SkinPreviewStage>
      <div className="ward-tabs" role="tablist" ref={chips}>
        {WARD_TABS.map((id) => (
          <button key={id} role="tab" data-ward={id} aria-selected={tab === id} onClick={() => { click(); setTab(id); setTried((v) => ({ look: v.look })) }}>{t(LABEL[id])}</button>
        ))}
      </div>
      <div className="ward-mine" role="radiogroup">
        {[true, false].map((v) => (
          <button key={String(v)} role="radio" aria-checked={onlyMine === v} data-mine={v ? 'only' : 'all'}
            onClick={() => { click(); setOnlyMine(v) }}>{t(v ? 'wardOnlyMine' : 'wardAll')}</button>
        ))}
      </div>
      <div className="ward-list" ref={list}>
        {tab === 'combo' ? (
          <>
            {sets.map((sku) => {
              const ready = comboReady(save, sku, now)
              const on = comboWorn(save, sku, now)
              return (
                <article key={sku} className={`item ward-set ${on ? 'in-use' : ''} ${tried.bundle === sku ? 'seen' : ''}`} data-set={sku}>
                  <h3>{t(`p_${sku}`)}</h3>
                  <button className="pics" aria-label={t(`p_${sku}`)} onClick={() => previewSet(sku)}>
                    {BUNDLES[sku].skins.map((id) => (
                      <span key={id} className={`pic ${RARITY[id]}`}>
                        <SceneCanvas draw={SKIN_ART[id]} />
                        {mine(id) && <b className="have">✓</b>}
                      </span>
                    ))}
                  </button>
                  {on ? <b className="worn-set">{t('setOn')}</b>
                    : ready ? <button className="mini wear-set" onClick={() => { click(); setTried({ look: {}, bundle: sku }); act((s, at) => equipCombo(s, sku, at)) }}>{t('wearSet')}</button>
                    : <button className="mini to-shop" onClick={() => { click(); onShop({ filter: 'combo', bundle: sku }) }}>{t('seeInShop')}</button>}
                </article>
              )
            })}
            {!sets.length && <p className="ward-empty">{t('wardNoSets')}</p>}
          </>
        ) : (
          <div className="ward-grid">
            {pieces.map((id) => {
              const had = mine(id)
              const on = worn[kindOf(id)] === id
              return (
                <article key={id} className={`item stack skin-tile ${RARITY[id]} ${on ? 'in-use' : ''} ${tried.id === id ? 'seen' : ''} ${had ? '' : 'missing'}`} data-ward-skin={id}>
                  <button className="pic" aria-pressed={tried.id === id} aria-label={t(`skin_${id}`)} onClick={() => preview(id)}>
                    <SceneCanvas draw={SKIN_ART[id]} />
                  </button>
                  <span className={`rarity ${RARITY[id]}`}>{t(`rarity_${RARITY[id]}`)}</span>
                  <h3>{t(`skin_${id}`)}</h3>
                  {on ? <b className="worn-set">{t('equipped')}</b>
                    : had ? <button className="mini wear-one" onClick={() => { click(); setTried({ look: {}, id }); act((s, at) => equipSkin(s, id, at)) }}>{t('wear')}</button>
                    : (
                      <>
                        <button className="mini to-shop" onClick={() => { click(); onShop({ filter: tab, id }) }}>{t('buyInShop')}</button>
                        {free && tab !== 'squirrel' && <button className="mini go try-one" onClick={() => tryOut(id)}>{t('tryFree')}</button>}
                      </>
                    )}
                </article>
              )
            })}
          </div>
        )}
      </div>
      <div className="ward-foot">
        <button className="mini ward-default" onClick={() => { click(); setTried({ look: {} }); act((s) => resetDefaultSkins(s)) }}>{t('wardDefault')}</button>
        <button className="mini go ward-random" onClick={() => { click(); setTried({ look: {} }); act((s, at) => randomizeEquipped(s, at)) }}>{t('wardRandom')}</button>
      </div>
    </Modal>
  )
}
