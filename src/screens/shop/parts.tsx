import { useEffect, useState } from 'react'
import { useApp } from '../../app-context.ts'
import { priceLabel } from '../../monetization/hooks.ts'
import { country } from '../../platform/geo.ts'
import { GEM_TIERS } from '../../game/shop.ts'
import { ownsProduct, type ChestTier, type GemSku, type Meta, type ProductId, type ZoneSku } from '../../game/meta.ts'
import { click } from '../../audio.ts'

/** What the player is about to agree to; the confirm sheet spells it out. */
export type Ask = { kind: 'iap'; sku: ProductId } | { kind: 'chest'; tier: ChestTier; count: number; free: boolean }

export function usePrice() {
  const { lang } = useApp()
  const [land, setLand] = useState<string | null>(null)
  useEffect(() => { void country().then(setLand) }, [])
  return (id: ProductId) => priceLabel(id, land, lang)
}

export function useProductName() {
  const { t, story } = useApp()
  return (id: ProductId) => {
    const gem = GEM_TIERS.find((g) => g.sku === id)
    if (gem) return t('p_amber', gem.amber)
    if (id.startsWith('zone_')) return t('zonePack', story.areas[Number(id.slice(5)) - 1])
    return t(`p_${id as Exclude<ProductId, GemSku | ZoneSku>}`)
  }
}

/** The price button of a paid product (opens the confirm sheet), or the owned mark in its place. */
export function Buy({ id, save, onAsk, big }: { id: ProductId; save: Meta; onAsk: (a: Ask) => void; big?: boolean }) {
  const { t } = useApp()
  const price = usePrice()
  if (ownsProduct(save, id)) return <b className="owned">{t('owned')}</b>
  return <button className={`mini gold buy ${big ? 'big' : ''}`} onClick={() => { click(); onAsk({ kind: 'iap', sku: id }) }}>{price(id)}</button>
}
