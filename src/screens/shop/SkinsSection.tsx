import { useApp } from '../../app-context.ts'
import { SceneCanvas } from '../../ui/SceneCanvas.tsx'
import { AmberIcon, LockIcon } from '../../ui/Icons.tsx'
import { CANNON_SKINS, UNIT_SKINS, type SkinId } from '../../game/meta.ts'
import { SKIN_PRICE, buySkin, equipSkin } from '../../game/shop.ts'
import { click } from '../../audio.ts'
import { SKIN_ART } from './art.ts'
import type { Actions } from '../actions.ts'

function SkinTile({ id, save, act, onPass }: Pick<Actions, 'save' | 'act'> & { id: SkinId; onPass: () => void }) {
  const { t } = useApp()
  const owned = save.ownedSkins.includes(id)
  const worn = save.equippedCannonSkin === id || save.equippedUnitSkin === id
  const price = SKIN_PRICE[id]
  return (
    <article className={`item stack skin-tile ${worn ? 'in-use' : ''}`} data-skin={id}>
      <span className="pic"><SceneCanvas draw={SKIN_ART[id]} label={t(`skin_${id}`)} /></span>
      <h3>{t(`skin_${id}`)}</h3>
      {owned ? (
        <button className="mini equip" disabled={worn} onClick={() => { click(); act((s) => equipSkin(s, id)) }}>{t(worn ? 'equipped' : 'equip')}</button>
      ) : price !== undefined ? (
        <button className="mini price buy-skin" disabled={save.amber < price} onClick={() => { click(); act((s) => buySkin(s, id)) }}>
          {t('buy')} <AmberIcon size="1.1em" />{price}
        </button>
      ) : (
        <button className="mini from-pass" onClick={() => { click(); onPass() }}><LockIcon size="1em" />{t('fromPass')}</button>
      )}
    </article>
  )
}

export function SkinsSection({ save, act, onPass }: Pick<Actions, 'save' | 'act'> & { onPass: () => void }) {
  const { t } = useApp()
  return (
    <>
      <h4>{t('skinCannons')}</h4>
      <div className="duo">{CANNON_SKINS.map((id) => <SkinTile key={id} id={id} save={save} act={act} onPass={onPass} />)}</div>
      <h4>{t('skinHats')}</h4>
      <div className="trio">{UNIT_SKINS.map((id) => <SkinTile key={id} id={id} save={save} act={act} onPass={onPass} />)}</div>
      <p className="note">{t('skinNote')}</p>
    </>
  )
}
