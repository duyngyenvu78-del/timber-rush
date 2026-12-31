import { useApp } from '../../app-context.ts'
import { AmberIcon, ChestArt } from '../../ui/Icons.tsx'
import { RewardMark } from '../../ui/RewardMark.tsx'
import { adsAvailable } from '../../monetization/hooks.ts'
import { BULK, SHOP_CHESTS, chestPrice, freeChestLeft, pityLeft, PITY } from '../../game/shop.ts'
import type { ChestTier } from '../../game/meta.ts'
import { click } from '../../audio.ts'
import type { Ask } from './parts.tsx'
import type { Actions } from '../actions.ts'

export function ChestsSection({ save, now, onAsk }: Pick<Actions, 'save'> & { now: number; onAsk: (a: Ask) => void }) {
  const { t } = useApp()
  const free = freeChestLeft(save, now) > 0 && (save.noAds || adsAvailable())
  const open = (tier: ChestTier, count = 1, gift = false) => { click(); onAsk({ kind: 'chest', tier, count, free: gift }) }
  const price = (tier: ChestTier, count = 1) => <><AmberIcon size="1.1em" />{chestPrice(tier, count)}</>
  const holds = (tier: ChestTier) => <p>{t('stacksOf', `${SHOP_CHESTS[tier].stacks} × ${SHOP_CHESTS[tier].shards}`)}</p>
  return (
    <>
      <div className="duo">
        <article className="item stack" data-chest="wood">
          <ChestArt tier="wood" />
          <h3>{t('chest_wood')}</h3>
          {holds('wood')}
          {free ? (
            <button className="mini go free-chest" onClick={() => open('wood', 1, true)}><RewardMark noAds={save.noAds} />{t('free')}</button>
          ) : (
            <button className="mini price open-1" onClick={() => open('wood')}>{price('wood')}</button>
          )}
        </article>
        <article className="item stack" data-chest="bronze">
          <ChestArt tier="bronze" />
          <h3>{t('chest_bronze')}</h3>
          {holds('bronze')}
          <button className="mini price open-1" onClick={() => open('bronze')}>{price('bronze')}</button>
        </article>
      </div>
      <article className="item royal" data-chest="royal">
        <ChestArt tier="royal" />
        <div>
          <h3>{t('chest_royal')}</h3>
          {holds('royal')}
          <span className="bar pity-bar">
            <i style={{ width: `${(save.chestPityRoyal / PITY) * 100}%` }} />
            <em>{save.chestPityRoyal}/{PITY}</em>
          </span>
          <p className="pity-note">{t('pityLeft', pityLeft(save))}</p>
        </div>
        <button className="mini price open-1" onClick={() => open('royal')}><b>×1</b>{price('royal')}</button>
        <button className="mini gold open-10" onClick={() => open('royal', BULK)}><em>−10%</em><b>×{BULK}</b>{price('royal', BULK)}</button>
      </article>
    </>
  )
}
